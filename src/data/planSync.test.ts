import { afterEach, describe, expect, it } from 'vitest'
import { syncPlan } from './account'
import { buildPlan, defaultChoices, planChangedAt, readSavedPlan, savePlan, type Plan } from './planner'

type PlanRow = { user_id?: string; plan: Plan; updated_at: string }

/** Stands in for the account's plans table. */
function fakeAccount(row: PlanRow | null, { broken = false } = {}) {
  const sent: PlanRow[] = []
  const table = {
    select: () => ({
      eq: () => ({
        maybeSingle: async () => (broken ? { data: null, error: { message: 'no signal' } } : { data: row, error: null }),
      }),
    }),
    upsert: async (r: PlanRow) => {
      sent.push(r)
      return { error: null }
    },
  }
  return { sb: { from: () => table } as unknown as Parameters<typeof syncPlan>[0], sent }
}

const at = (iso: string) => Date.parse(iso)
const planFrom = (day: number) => buildPlan(new Date(2026, 11, day), defaultChoices)

afterEach(() => window.localStorage.clear())

describe('Keeping the plan in your account, between phones', () => {
  it('sends the plan on this phone when the account has none', async () => {
    savePlan(planFrom(3))
    const { sb, sent } = fakeAccount(null)
    await syncPlan(sb, 'me')
    expect(sent).toHaveLength(1)
    expect(sent[0].plan.start).toBe('2026-12-03')
  })

  it('never replaces a newer plan from another phone with an older one from this phone', async () => {
    savePlan(planFrom(3), { changedAt: at('2026-12-05T10:00:00Z') })
    const { sb, sent } = fakeAccount({ plan: planFrom(8), updated_at: '2026-12-08T10:00:00Z' })
    await syncPlan(sb, 'me')
    expect(sent).toHaveLength(0)
    expect(readSavedPlan()?.start).toBe('2026-12-08')
    expect(planChangedAt()).toBe(at('2026-12-08T10:00:00Z'))
  })

  it('sends this phone’s plan when it is the newer one', async () => {
    savePlan(planFrom(8), { changedAt: at('2026-12-08T12:00:00Z') })
    const { sb, sent } = fakeAccount({ plan: planFrom(3), updated_at: '2026-12-03T10:00:00Z' })
    await syncPlan(sb, 'me')
    expect(sent).toHaveLength(1)
    expect(sent[0].plan.start).toBe('2026-12-08')
    expect(sent[0].updated_at).toBe('2026-12-08T12:00:00.000Z')
  })

  it("a sample plan from getting started never replaces the plan in your account, however new it is", async () => {
    savePlan({ ...planFrom(9), sample: true })
    const { sb, sent } = fakeAccount({ plan: planFrom(3), updated_at: '2026-12-03T10:00:00Z' })
    await syncPlan(sb, 'me')
    expect(sent).toHaveLength(0)
    expect(readSavedPlan()?.start).toBe('2026-12-03')
    expect(readSavedPlan()?.sample).toBeUndefined()
  })

  it('changes nothing either way when the account cannot be reached', async () => {
    savePlan(planFrom(3))
    const { sb, sent } = fakeAccount(null, { broken: true })
    await syncPlan(sb, 'me')
    expect(sent).toHaveLength(0)
    expect(readSavedPlan()?.start).toBe('2026-12-03')
  })
})
