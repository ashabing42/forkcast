import { afterEach, describe, expect, it } from 'vitest'
import { forgetOnline } from './onlineRecipes'
import { buildPlan, rangeInWords, recipeById, swapMeal, type Plan } from './planner'
import type { Rules } from './recipeRules'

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

describe('picking recipes that fit your settings', () => {
  const rules = (diet: Rules['diet'] = [], avoid = '', equipment: Rules['equipment'] = ['Oven', 'Hob']): Rules => ({ diet, avoid, equipment })
  const picked = (plan: Plan) => plan.days.flatMap((d) => d.meals.map((m) => recipeById(m.recipeId)!))

  afterEach(() => {
    window.localStorage.clear()
    forgetOnline()
  })

  it('only offers vegetarian recipes to a vegetarian, for every meal', () => {
    const plan = buildPlan(thursday, { days: 7, meals: ['breakfast', 'lunch', 'dinner', 'snacks'], mix: 'mix' }, [], 2, {
      rules: rules(['Vegetarian']),
    })
    expect(picked(plan).length).toBeGreaterThan(0)
    expect(picked(plan).every((r) => r.diet.includes('Vegetarian'))).toBe(true)
  })

  it('only offers vegan recipes to a vegan', () => {
    const plan = buildPlan(thursday, { days: 7, meals: ['dinner'], mix: 'mix' }, [], 2, { rules: rules(['Vegan']) })
    expect(picked(plan).every((r) => r.diet.includes('Vegan'))).toBe(true)
  })

  it('leaves out foods you avoid, and groups like "nuts"', () => {
    const plan = buildPlan(thursday, { days: 7, meals: ['dinner', 'snacks'], mix: 'mix' }, [], 2, {
      rules: rules([], 'mushrooms, nuts'),
    })
    const names = picked(plan).flatMap((r) => r.ingredients.map((i) => i.name.toLowerCase()))
    expect(names.some((n) => n.includes('mushroom') || n.includes('peanut'))).toBe(false)
  })

  it('leaves out recipes that need equipment you do not have', () => {
    const plan = buildPlan(thursday, { days: 7, meals: ['dinner'], mix: 'mix' }, [], 2, { rules: rules([], '', ['Hob']) })
    expect(picked(plan).some((r) => r.needs.includes('Oven'))).toBe(false)
  })

  it('picks high-protein recipes first, and only those when there are enough', () => {
    const plan = buildPlan(thursday, { days: 4, meals: ['dinner'], mix: 'new' }, [], 2, { rules: rules(['High protein']) })
    expect(picked(plan).every((r) => (r.protein ?? 0) >= 25)).toBe(true)
    expect(plan.notes).toBeUndefined()
  })

  it('tops up with other recipes when there are not enough high-protein ones, and says so', () => {
    const plan = buildPlan(thursday, { days: 4, meals: ['dinner'], mix: 'mine' }, [], 2, {
      rules: rules(['Vegetarian', 'High protein']),
    })
    expect(picked(plan).every((r) => r.diet.includes('Vegetarian'))).toBe(true)
    expect(plan.notes).toContainEqual({ meal: 'dinner', kind: 'few-high-protein' })
  })

  it('only uses your own recipes for My recipes', () => {
    const plan = buildPlan(thursday, { days: 5, meals: ['dinner'], mix: 'mine' })
    expect(picked(plan).every((r) => r.source === 'mine')).toBe(true)
    expect(new Set(picked(plan).map((r) => r.id)).size).toBe(5)
  })

  it('repeats recipes when there are not enough of yours, and says so', () => {
    // Lentil soup, the sweet potato chilli and the lentil shepherd's pie.
    const plan = buildPlan(thursday, { days: 7, meals: ['dinner'], mix: 'mine' }, [], 2, { rules: rules(['Vegan', 'Gluten free']) })
    expect(new Set(picked(plan).map((r) => r.id)).size).toBe(3)
    expect(picked(plan)).toHaveLength(7)
    expect(plan.notes).toContainEqual({ meal: 'dinner', kind: 'repeats' })
  })

  it('leaves a meal out, and says so, when nothing fits', () => {
    // The vegan breakfasts are the chia pudding and the banana pancakes.
    const plan = buildPlan(thursday, { days: 3, meals: ['breakfast', 'dinner'], mix: 'mine' }, [], 2, { rules: rules(['Vegan'], 'chia, bananas') })
    expect(plan.mealTypes).toEqual(['dinner'])
    expect(plan.notes).toContainEqual({ meal: 'breakfast', kind: 'none' })
  })

  it('takes turns between yours and new ones in a mix', () => {
    const plan = buildPlan(thursday, { days: 4, meals: ['dinner'], mix: 'mix' })
    expect(picked(plan).map((r) => r.source)).toEqual(['mine', 'new', 'mine', 'new'])
  })

  it('uses Spoonacular recipes for new ones when it has them, keeping only their numbers', () => {
    const online = (id: number, protein: number) => ({
      id: `sp:${id}`, name: `Recipe ${id}`, source: 'new' as const, protein, diet: [], needs: ['Hob' as const], ingredients: [],
    })
    const plan = buildPlan(thursday, { days: 3, meals: ['dinner'], mix: 'new' }, [], 2, {
      rules: rules(),
      online: { dinner: [online(1, 30), online(2, 30), online(3, 30), online(4, 30)] },
    })
    expect(plan.days.map((d) => d.meals[0].recipeId)).toEqual(['sp:1', 'sp:2', 'sp:3'])
    expect(plan.pools?.dinner).toEqual(['sp:1', 'sp:2', 'sp:3', 'sp:4'])
    // Swapping picks the one left over, without asking Spoonacular again.
    expect(swapMeal(plan, '2026-12-03', 'dinner').days[0].meals[0].recipeId).toBe('sp:4')
  })

  it("says so when Spoonacular can't be reached, and uses Forkcast's own recipes", () => {
    const plan = buildPlan(thursday, { days: 3, meals: ['dinner'], mix: 'new' }, [], 2, { rules: rules(), onlineFailed: ['dinner'] })
    expect(plan.notes).toContainEqual({ meal: 'dinner', kind: 'offline' })
    expect(picked(plan)).toHaveLength(3)
  })

  it('swaps only for recipes that follow the same rules', () => {
    const plan = buildPlan(thursday, { days: 2, meals: ['dinner'], mix: 'new' }, [], 2, { rules: rules(['Vegan']) })
    let p = plan
    for (let i = 0; i < 5; i++) {
      p = swapMeal(p, '2026-12-03', 'dinner')
      expect(recipeById(p.days[0].meals[0].recipeId)?.diet).toContain('Vegan')
    }
  })
})
