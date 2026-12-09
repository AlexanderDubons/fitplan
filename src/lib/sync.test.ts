import { afterEach, describe, expect, it } from 'vitest'
import type { Plan, UserProfile, WorkoutLog } from '@/types'
import { addLog, createDb, saveProfile, setActivePlan, SETTINGS_ID, syncKey, type FitPlanDb } from './db'
import { generatePlan } from './generator'
import { syncAll } from './sync'
import { makeProfile } from './generator.test'
import { memoryServer } from '@/test/memoryServer'

// Все временные метки — относительно реального «сейчас»: addLog/saveProfile ставят Date.now()
const T = Date.now() + 10_000

const log = (title: string): WorkoutLog => ({ date: Date.now(), planDayTitle: title, exercises: [], durationMin: 40 })

describe('syncAll — два устройства через общий сервер', () => {
  const dbs: FitPlanDb[] = []
  const device = (name: string) => {
    const d = createDb(`sync-test-${name}-${Math.random().toString(36).slice(2)}`)
    dbs.push(d)
    return d
  }
  afterEach(async () => {
    await Promise.all(dbs.splice(0).map((d) => d.delete()))
  })

  const profile: UserProfile = makeProfile({ daysPerWeek: 2 })
  const plan1: Plan = generatePlan(profile, { createdAt: 100 })
  const plan2: Plan = generatePlan(makeProfile({ daysPerWeek: 4 }), { createdAt: 200 })

  it('первое устройство заливает данные, второе скачивает', async () => {
    const a = device('a')
    const b = device('b')
    const { repo, records } = memoryServer()
    await saveProfile(profile, a)
    await setActivePlan(plan1, a)
    await addLog(log('A1'), a)

    const r1 = await syncAll({ db: a, repo, now: T + 1000 })
    expect(r1.pushed).toBe(3)
    expect(records.size).toBe(3)

    const r2 = await syncAll({ db: b, repo, now: T + 1001 })
    expect(r2.applied).toBe(3)
    expect((await b.profile.get('me'))?.daysPerWeek).toBe(2)
    expect((await b.plans.toArray())[0]?.id).toBe(plan1.id)
    expect((await b.settings.get(SETTINGS_ID))?.activePlanId).toBe(plan1.id)
    expect(await b.logs.count()).toBe(1)
    expect((await b.settings.get(SETTINGS_ID))?.lastSyncAt).toBe(T + 1001)
  })

  it('повторная синхронизация без изменений ничего не передаёт', async () => {
    const a = device('a')
    const { repo } = memoryServer()
    await saveProfile(profile, a)
    await syncAll({ db: a, repo, now: T + 1000 })
    const r = await syncAll({ db: a, repo, now: T + 2000 })
    expect(r.pushed).toBe(0)
    expect(r.applied).toBe(0)
  })

  it('изменение на втором устройстве приходит на первое, удаление реплицируется', async () => {
    const a = device('a')
    const b = device('b')
    const { repo, records } = memoryServer()
    await saveProfile(profile, a)
    await setActivePlan(plan1, a)
    const logId = await addLog(log('A1'), a)
    await syncAll({ db: a, repo, now: T + 1000 })
    await syncAll({ db: b, repo, now: T + 1001 })

    const bLog = (await b.logs.toArray())[0]!
    await b.logs.update(bLog.id!, { durationMin: 55, updatedAt: T + 2000 })
    await syncAll({ db: b, repo, now: T + 2001 })
    expect(records.get(`log:${bLog.uuid}`)?.data).toMatchObject({ durationMin: 55 })
    await syncAll({ db: a, repo, now: T + 2002 })
    expect((await a.logs.get(logId))?.durationMin).toBe(55)

    // A удаляет запись (tombstone новее изменения на B — иначе LWW «воскресил» бы её)
    const uuid = (await a.logs.get(logId))!.uuid!
    await a.logs.delete(logId)
    await a.tombstones.put({ key: syncKey.log(uuid), deletedAt: T + 2500 })
    await syncAll({ db: a, repo, now: T + 3000 })
    expect(records.has(`log:${bLog.uuid}`)).toBe(false)
    const r = await syncAll({ db: b, repo, now: T + 3001 })
    expect(r.deleted).toBe(1)
    expect(await b.logs.count()).toBe(0)
  })

  it('замена плана на одном устройстве обновляет активный план на другом', async () => {
    const a = device('a')
    const b = device('b')
    const { repo } = memoryServer()
    await saveProfile(profile, a)
    await setActivePlan(plan1, a)
    await syncAll({ db: a, repo, now: T + 1000 })
    await syncAll({ db: b, repo, now: T + 1001 })

    await setActivePlan(plan2, a)
    await syncAll({ db: a, repo, now: T + 2000 })
    await syncAll({ db: b, repo, now: T + 2001 })

    expect((await b.plans.toArray()).map((p) => p.id)).toEqual([plan2.id])
    expect((await b.settings.get(SETTINGS_ID))?.activePlanId).toBe(plan2.id)
  })

  it('конфликт одной записи: побеждает более поздняя версия на обоих устройствах', async () => {
    const a = device('a')
    const b = device('b')
    const { repo } = memoryServer()
    await saveProfile(profile, a)
    await addLog(log('L'), a)
    await syncAll({ db: a, repo, now: T + 1000 })
    await syncAll({ db: b, repo, now: T + 1001 })

    await a.logs.update((await a.logs.toArray())[0]!.id!, { durationMin: 30, updatedAt: T + 5000 })
    await b.logs.update((await b.logs.toArray())[0]!.id!, { durationMin: 90, updatedAt: T + 6000 })
    await syncAll({ db: a, repo, now: T + 7000 })
    await syncAll({ db: b, repo, now: T + 7001 })
    await syncAll({ db: a, repo, now: T + 7002 })

    expect((await a.logs.toArray())[0]?.durationMin).toBe(90)
    expect((await b.logs.toArray())[0]?.durationMin).toBe(90)
  })

  it('разные планы, созданные офлайн на двух устройствах: остаётся самый свежий', async () => {
    const a = device('a')
    const b = device('b')
    const { repo, tombs } = memoryServer()
    await saveProfile(profile, a)
    await saveProfile(profile, b)
    await setActivePlan({ ...plan1, updatedAt: T + 1000 }, a)
    await setActivePlan({ ...plan2, updatedAt: T + 2000 }, b)
    await syncAll({ db: a, repo, now: T + 3000 })
    await syncAll({ db: b, repo, now: T + 3001 })
    await syncAll({ db: a, repo, now: T + 3002 })

    expect((await a.plans.toArray()).map((p) => p.id)).toEqual([plan2.id])
    expect((await b.plans.toArray()).map((p) => p.id)).toEqual([plan2.id])
    expect(tombs.has(`plan:${plan1.id}`)).toBe(true)
    expect((await a.settings.get(SETTINGS_ID))?.activePlanId).toBe(plan2.id)
  })
})
