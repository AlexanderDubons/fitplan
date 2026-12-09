import type { SupabaseClient } from '@supabase/supabase-js'
import type { Tombstone } from '@/types'
import type { RemoteRecord, SyncRepo } from './sync'

interface RecordRow {
  kind: RemoteRecord['kind']
  key: string
  updated_at: number | string
  data: unknown
}

interface TombstoneRow {
  key: string
  deleted_at: number | string
}

/** Реализация SyncRepo поверх таблиц sync_records / sync_tombstones (RLS: только свои строки) */
export function createSupabaseRepo(client: SupabaseClient, userId: string): SyncRepo {
  return {
    async pull() {
      const [recs, tombs] = await Promise.all([
        client.from('sync_records').select('kind,key,updated_at,data').eq('user_id', userId),
        client.from('sync_tombstones').select('key,deleted_at').eq('user_id', userId),
      ])
      if (recs.error) throw new Error(`Не удалось получить данные с сервера: ${recs.error.message}`)
      if (tombs.error) throw new Error(`Не удалось получить удаления с сервера: ${tombs.error.message}`)
      const records: RemoteRecord[] = (recs.data as RecordRow[]).map((r) => ({
        kind: r.kind,
        key: r.key,
        updatedAt: Number(r.updated_at),
        data: r.data,
      }))
      const tombstones: Tombstone[] = (tombs.data as TombstoneRow[]).map((t) => ({ key: t.key, deletedAt: Number(t.deleted_at) }))
      return { records, tombstones }
    },

    async push(records, tombstones) {
      const errors: string[] = []
      // 1. tombstones → 2. удаление соответствующих записей → 3. upsert записей
      // (порядок важен: запись новее удаления не должна быть удалена)
      if (tombstones.length) {
        const t = await client
          .from('sync_tombstones')
          .upsert(
            tombstones.map((x) => ({ user_id: userId, key: x.key, deleted_at: x.deletedAt })),
            { onConflict: 'user_id,key' },
          )
        if (t.error) errors.push(t.error.message)
        const d = await client.from('sync_records').delete().eq('user_id', userId).in('key', tombstones.map((x) => x.key))
        if (d.error) errors.push(d.error.message)
      }
      if (records.length) {
        const r = await client
          .from('sync_records')
          .upsert(
            records.map((x) => ({ user_id: userId, kind: x.kind, key: x.key, updated_at: x.updatedAt, data: x.data })),
            { onConflict: 'user_id,kind,key' },
          )
        if (r.error) errors.push(r.error.message)
      }
      if (errors.length) throw new Error(`Не удалось отправить данные: ${errors.join('; ')}`)
    },
  }
}
