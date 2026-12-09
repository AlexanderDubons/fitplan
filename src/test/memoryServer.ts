import type { Tombstone } from '@/types'
import type { RemoteRecord, SyncRepo } from '@/lib/sync'

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T

/** Сервер в памяти для тестов синхронизации: хранит записи и tombstones, чистит записи по tombstones */
export function memoryServer() {
  const records = new Map<string, RemoteRecord>()
  const tombs = new Map<string, Tombstone>()
  const repo: SyncRepo = {
    async pull() {
      return { records: clone([...records.values()]), tombstones: clone([...tombs.values()]) }
    },
    async push(recs, ts) {
      for (const r of recs) records.set(r.key, clone(r))
      for (const t of ts) {
        const cur = tombs.get(t.key)
        if (!cur || cur.deletedAt < t.deletedAt) {
          tombs.set(t.key, clone(t))
          records.delete(t.key)
        }
      }
    },
  }
  return { records, tombs, repo }
}
