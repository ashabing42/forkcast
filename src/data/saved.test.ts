import { afterEach, describe, expect, it, vi } from 'vitest'
import { syncSaved } from './account'
import { haveIt, readPantry } from './pantry'
import { CAME_FROM_ACCOUNT, lastChanged } from './saved'

type Row = { name: string; data: unknown; updated_at: string }

/** Stands in for the account's saved_data table. */
function fakeAccount(rows: Row[], { broken = false } = {}) {
  const sent: Row[] = []
  const table = {
    select: () => ({
      eq: async () => (broken ? { data: null, error: { message: 'relation "saved_data" does not exist' } } : { data: rows, error: null }),
    }),
    upsert: async (row: Row) => {
      if (broken) return { error: { message: 'no table' } }
      sent.push(row)
      return { error: null }
    },
  }
  return { sb: { from: () => table } as unknown as Parameters<typeof syncSaved>[0], sent }
}

const iso = (ms: number) => new Date(ms).toISOString()

afterEach(() => {
  window.localStorage.clear()
  vi.useRealTimers()
})

describe('Keeping the pantry, list and cooking in your account', () => {
  it('sends what is on this phone when the account has nothing yet', async () => {
    haveIt('Basmati rice')
    const { sb, sent } = fakeAccount([])
    await syncSaved(sb, 'me')
    expect(sent.map((r) => r.name)).toEqual(['pantry'])
    expect(sent[0].data).toMatchObject({ 'basmati rice': { status: 'have' } })
  })

  it('brings down a newer pantry from another phone, and shows it', async () => {
    vi.useFakeTimers({ now: 1_000 })
    haveIt('Basmati rice')
    const heard = vi.fn()
    window.addEventListener(CAME_FROM_ACCOUNT, heard)
    const newer = { 'olive oil': { key: 'olive oil', name: 'Olive oil', status: 'have', keepStocked: false, onList: false } }
    const { sb, sent } = fakeAccount([{ name: 'pantry', data: newer, updated_at: iso(5_000) }])
    await syncSaved(sb, 'me')
    window.removeEventListener(CAME_FROM_ACCOUNT, heard)
    expect(sent).toEqual([])
    expect(Object.keys(readPantry())).toEqual(['olive oil'])
    expect(lastChanged('pantry')).toBe(5_000)
    expect(heard).toHaveBeenCalled()
  })

  it('sends ticks made without signal when they are newer than the account', async () => {
    vi.useFakeTimers({ now: 9_000 })
    haveIt('Basmati rice')
    const { sb, sent } = fakeAccount([{ name: 'pantry', data: {}, updated_at: iso(5_000) }])
    await syncSaved(sb, 'me')
    expect(sent).toHaveLength(1)
    expect(sent[0].updated_at).toBe(iso(9_000))
    expect(Object.keys(readPantry())).toEqual(['basmati rice'])
  })

  it('keeps working on the phone if the account table is not set up yet', async () => {
    haveIt('Basmati rice')
    const { sb, sent } = fakeAccount([], { broken: true })
    await expect(syncSaved(sb, 'me')).resolves.toBeUndefined()
    expect(sent).toEqual([])
    expect(Object.keys(readPantry())).toEqual(['basmati rice'])
  })
})
