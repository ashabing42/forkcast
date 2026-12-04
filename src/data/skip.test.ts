import { afterEach, describe, expect, it } from 'vitest'
import { goingOffNudges } from './perishables'
import { buildPlan, type Plan } from './planner'
import { emptyListState, listId, saveListState } from './shoppingList'
import { moveMeal, shoppingStarted, skipMeal } from './skip'

const thursday = new Date(2026, 11, 3)

/** A dinner-only plan from Thursday 3 December, one recipe a day. */
function dinners(...recipeIds: string[]): Plan {
  return {
    start: '2026-12-03',
    length: recipeIds.length,
    mix: 'mix',
    mealTypes: ['dinner'],
    days: recipeIds.map((recipeId, i) => ({
      day: `2026-12-0${3 + i}`,
      off: false,
      meals: [{ meal: 'dinner', recipeId }],
    })),
  }
}

const dinnerOn = (plan: Plan) => plan.days.map((d) => d.meals.find((m) => m.meal === 'dinner')?.recipeId ?? '-')

afterEach(() => window.localStorage.clear())

describe('skipping a meal', () => {
  it('moves every later dinner on a day and makes the plan a day longer', () => {
    const plan = dinners('curry', 'risotto', 'dal')
    const skipped = skipMeal(plan, '2026-12-03', 'dinner')
    expect(dinnerOn(skipped)).toEqual(['-', 'curry', 'risotto', 'dal'])
    expect(skipped.length).toBe(4)
    expect(skipped.stretchedBy).toBe(1)
    expect(skipped.days[3].day).toBe('2026-12-06')
    expect(skipped.days[0].skipped).toEqual([{ meal: 'dinner', recipeId: 'curry' }])
    expect(skipped.days[1].meals[0].plannedFor).toBe('2026-12-03')
  })

  it('keeps the same shopping list, ticks and all', () => {
    const plan = dinners('curry', 'risotto', 'dal')
    expect(listId(skipMeal(plan, '2026-12-03', 'dinner'))).toBe(listId(plan))
  })

  it('jumps over days off and meals skipped before', () => {
    const plan = buildPlan(thursday, { days: 4, meals: ['dinner'], mix: 'mix' }, ['2026-12-04'])
    const once = skipMeal(plan, '2026-12-05', 'dinner')
    const twice = skipMeal(once, '2026-12-03', 'dinner')
    const before = dinnerOn(plan)
    // Thu, (Fri off), Sat skipped, Sun, then two new days.
    expect(dinnerOn(twice)).toEqual(['-', '-', '-', before[0], before[2], before[3]])
    expect(twice.days[1].off).toBe(true)
    expect(twice.stretchedBy).toBe(2)
  })

  it('only moves the kind of meal you skipped', () => {
    const plan = buildPlan(thursday, { days: 3, meals: ['lunch', 'dinner'], mix: 'mix' })
    const skipped = skipMeal(plan, '2026-12-03', 'dinner')
    expect(skipped.days.slice(0, 3).map((d) => d.meals.find((m) => m.meal === 'lunch')?.recipeId)).toEqual(
      plan.days.map((d) => d.meals[0].recipeId),
    )
    expect(skipped.days[3].meals.map((m) => m.meal)).toEqual(['dinner'])
  })

  it('moves a meal with fresh food earlier so it is cooked in time', () => {
    // The spinach for the dal keeps until Sunday. Skipping Thursday would push the dal to Monday.
    const plan = dinners('curry', 'bolognese', 'risotto', 'dal')
    const skipped = skipMeal(plan, '2026-12-03', 'dinner')
    expect(dinnerOn(skipped)).toEqual(['-', 'curry', 'bolognese', 'dal', 'risotto'])
    expect(goingOffNudges(skipped, '2026-12-03')).toEqual([])
  })

  it('warns when fresh food cannot be fitted in time', () => {
    // Mince, salmon and chicken all keep until Saturday: one of them can't make it.
    const plan = dinners('bolognese', 'salmon', 'chicken-tray')
    const skipped = skipMeal(plan, '2026-12-03', 'dinner')
    expect(dinnerOn(skipped)).toEqual(['-', 'bolognese', 'salmon', 'chicken-tray'])
    expect(goingOffNudges(skipped, '2026-12-03')).toEqual([
      { text: 'Your chicken needs using by Saturday. Move the chicken & veg traybake earlier, freeze it, or let it go.' },
    ])
  })

  it('does not warn about meals that were planned late to begin with', () => {
    expect(goingOffNudges(dinners('curry', 'risotto', 'dal', 'bolognese', 'salmon'), '2026-12-03')).toEqual([])
  })
})

describe('moving a meal', () => {
  it('swaps places with the meal on the other day', () => {
    const moved = moveMeal(dinners('curry', 'risotto', 'dal'), '2026-12-03', 'dinner', '2026-12-05')
    expect(dinnerOn(moved)).toEqual(['dal', 'risotto', 'curry'])
  })

  it('fills a skipped night', () => {
    const skipped = skipMeal(dinners('curry', 'risotto'), '2026-12-03', 'dinner')
    const moved = moveMeal(skipped, '2026-12-05', 'dinner', '2026-12-03')
    expect(dinnerOn(moved)).toEqual(['risotto', 'curry', '-'])
    expect(moved.days[0].skipped).toEqual([])
  })
})

describe('the plan lock', () => {
  it('starts when you tick the first thing on the list', () => {
    const plan = dinners('curry', 'risotto')
    expect(shoppingStarted(plan)).toBe(false)
    saveListState({ ...emptyListState(plan), ticked: ['onion|count'] })
    expect(shoppingStarted(plan)).toBe(true)
    expect(shoppingStarted(skipMeal(plan, '2026-12-03', 'dinner'))).toBe(true)
  })
})
