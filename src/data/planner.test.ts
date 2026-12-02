import { describe, expect, it } from 'vitest'
import { buildPlan, rangeInWords, swapMeal } from './planner'

const thursday = new Date(2026, 11, 3)

describe('planner', () => {
  it('says the plan dates in words', () => {
    expect(rangeInWords(thursday, 6)).toBe('Thu 3 → Tue 8 (6 days)')
    expect(rangeInWords(new Date(2026, 11, 29), 7)).toBe('Tue 29 Dec → Mon 4 Jan (7 days)')
  })

  it('plans nothing on a day off', () => {
    const plan = buildPlan(thursday, { days: 4, meals: ['dinner'], mix: 'mix' }, ['2026-12-04'])
    expect(plan.days.map((d) => d.off)).toEqual([false, true, false, false])
    expect(plan.days[1].meals).toEqual([])
  })

  it('does not repeat a recipe while there are others to choose from', () => {
    const plan = buildPlan(thursday, { days: 7, meals: ['dinner'], mix: 'mix' })
    const ids = plan.days.map((d) => d.meals[0].recipeId)
    expect(new Set(ids).size).toBe(7)
  })

  it('swaps in a recipe that is not already in the plan', () => {
    const plan = buildPlan(thursday, { days: 3, meals: ['dinner'], mix: 'mine' })
    const swapped = swapMeal(plan, '2026-12-03', 'dinner')
    const ids = swapped.days.map((d) => d.meals[0].recipeId)
    expect(ids[0]).not.toBe(plan.days[0].meals[0].recipeId)
    expect(new Set(ids).size).toBe(3)
    expect(swapped.days[0].meals[0].swapped).toBe(true)
  })
})
