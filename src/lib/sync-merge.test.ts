import { describe, expect, it } from 'vitest'
import { mergeRecords, type Versioned } from './sync'

const v = <T>(key: string, updatedAt: number, data: T): Versioned<T> => ({ key, updatedAt, data })

describe('mergeRecords — last-write-wins с tombstones', () => {
  it('локальная новее → push, удалённая новее → apply, равные → ничего', () => {
    const m = mergeRecords([v('a', 2, 'L2'), v('b', 1, 'L1'), v('c', 5, 'L5')], [v('a', 1, 'R1'), v('b', 3, 'R3'), v('c', 5, 'R5')], new Map())
    expect(m.toPush.map((x) => x.key)).toEqual(['a'])
    expect(m.toApply.map((x) => x.key)).toEqual(['b'])
    expect(m.toPush.concat(m.toApply).some((x) => x.key === 'c')).toBe(false)
  })

  it('только локальная → push, только удалённая → apply', () => {
    const m = mergeRecords([v('a', 1, 'L')], [v('b', 1, 'R')], new Map())
    expect(m.toPush.map((x) => x.key)).toEqual(['a'])
    expect(m.toApply.map((x) => x.key)).toEqual(['b'])
    expect(m.toDeleteLocal).toEqual([])
  })

  it('tombstone скрывает устаревшие версии, но не новее удаления', () => {
    const tombs = new Map([['a', 10], ['b', 10]])
    const m = mergeRecords([v('a', 5, 'old-local'), v('b', 12, 'new-local')], [v('a', 7, 'old-remote'), v('b', 11, 'mid-remote')], tombs)
    expect(m.toDeleteLocal).toEqual(['a'])
    expect(m.toPush.map((x) => x.key)).toEqual(['b'])
    expect(m.toApply.map((x) => x.key)).toEqual([])
  })

  it('запись, изменённая после удаления на сервере, воскрешается локально', () => {
    const tombs = new Map([['x', 10]])
    const m = mergeRecords([], [v('x', 15, 'reborn')], tombs)
    expect(m.toApply.map((x) => x.data)).toEqual(['reborn'])
  })

  it('пустые входы', () => {
    const m = mergeRecords([], [], new Map())
    expect(m).toEqual({ toPush: [], toApply: [], toDeleteLocal: [] })
  })
})
