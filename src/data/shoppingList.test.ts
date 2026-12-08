import { afterEach, describe, expect, it } from 'vitest'
import type { Plan } from './planner'
import { myRecipes, suggestedRecipes } from './recipeBook'
import { buildShoppingList, loadListState, planRecipe, saveListState, whereItGoes, type RecipeForList } from './shoppingList'

/** A plan with these dinners, one a day from Thu 3 Dec. */
function planOf(recipeIds: string[], extra: Partial<Plan> = {}): Plan {
  return {
    start: '2026-12-03',
    length: recipeIds.length,
    mix: 'mix',
    mealTypes: ['dinner'],
    days: recipeIds.map((id, n) => ({ day: `2026-12-${String(3 + n).padStart(2, '0')}`, off: false, meals: [{ meal: 'dinner', recipeId: id }] })),
    ...extra,
  }
}

const made = (recipes: Record<string, RecipeForList>) => (id: string) => recipes[id]
const line = (lines: ReturnType<typeof buildShoppingList>, name: string) => lines.find((l) => l.name === name)

afterEach(() => window.localStorage.clear())

describe('shopping list', () => {
  it('knows what goes into every recipe', () => {
    expect([...suggestedRecipes, ...myRecipes()].filter((r) => !r.ingredients.length || !r.steps.length).map((r) => r.id)).toEqual([])
  })

  it('adds the same food together across the plan', () => {
    const lines = buildShoppingList(planOf(['curry', 'dal', 'stir-fry']), planRecipe)
    expect(line(lines, 'Basmati rice')).toMatchObject({ amount: '450 g', section: 'dry-food' })
    expect(line(lines, 'Basmati rice')?.recipes).toEqual(['Chickpea & spinach curry', 'Spinach dal with rice', 'Beef & broccoli stir-fry'])
    expect(line(lines, 'Onions')?.amount).toBe('2')
    expect(line(lines, 'Garlic cloves')?.amount).toBe('6')
    expect(line(lines, 'Baby spinach')?.amount).toBe('250 g')
    expect(lines.filter((l) => l.name.toLowerCase().includes('rice'))).toHaveLength(1)
  })

  it('leaves out days that are off', () => {
    const plan = planOf(['curry', 'dal'])
    plan.days[1] = { ...plan.days[1], off: true, meals: [] }
    expect(line(buildShoppingList(plan, planRecipe), 'Red lentils')).toBeUndefined()
  })

  it('scales to the number of people and rounds counted things up', () => {
    const lines = buildShoppingList(planOf(['curry']), planRecipe, 3)
    expect(line(lines, 'Onions')?.amount).toBe('2') // 1.5 onions: you can't buy half
    expect(line(lines, 'Basmati rice')?.amount).toBe('230 g') // 225 g, rounded up
    expect(line(lines, 'Chopped tomatoes')?.amount).toBe('2 tins')
  })

  it('converts to grams and millilitres, and adds spoons to millilitres', () => {
    const lines = buildShoppingList(
      planOf(['a', 'b']),
      made({
        a: { name: 'A', serves: 2, ingredients: [{ name: 'Milk', amount: 1, unit: 'l' }, { name: 'flour', amount: 1, unit: 'kg' }] },
        b: { name: 'B', serves: 2, ingredients: [{ name: 'milk', amount: 2, unit: 'tbsp' }, { name: 'Flour', amount: 250, unit: 'g' }] },
      }),
    )
    expect(line(lines, 'Milk')?.amount).toBe('1.1 litres') // 1030 ml, rounded up
    expect(line(lines, 'Flour')?.amount).toBe('1.3 kg')
  })

  it('keeps spoons as spoons when that is all a food uses', () => {
    const lines = buildShoppingList(planOf(['curry', 'dal', 'stir-fry']), planRecipe)
    expect(line(lines, 'Vegetable oil')?.amount).toBe('3 tbsp')
    expect(line(lines, 'Ground cumin')?.amount).toBe('1 tsp')
  })

  it('turns weighed amounts into things to count, when it knows what one weighs', () => {
    const lines = buildShoppingList(
      planOf(['a', 'b']),
      made({
        a: { name: 'A', serves: 2, ingredients: [{ name: 'onion', amount: 2, unit: '' }] },
        b: { name: 'B', serves: 2, ingredients: [{ name: 'onion', amount: 150, unit: 'g' }] },
      }),
    )
    expect(lines).toHaveLength(1)
    expect(line(lines, 'Onions')?.amount).toBe('3')
  })

  it('keeps cups separate from grams when it does not know the weight, rather than guess', () => {
    const lines = buildShoppingList(
      planOf(['a', 'b']),
      made({
        a: { name: 'A', serves: 2, ingredients: [{ name: 'mystery grain', amount: 1, unit: 'cup' }] },
        b: { name: 'B', serves: 2, ingredients: [{ name: 'mystery grain', amount: 200, unit: 'g' }, { name: 'basmati rice', amount: 1, unit: 'cup' }] },
      }),
    )
    expect(lines.filter((l) => l.name === 'Mystery grain').map((l) => l.amount).sort()).toEqual(['200 g', '240 ml'])
    expect(line(lines, 'Basmati rice')?.amount).toBe('190 g') // 185 g, rounded up
  })

  it('never puts an amount on "to taste"', () => {
    const lines = buildShoppingList(planOf(['dal']), planRecipe)
    expect(line(lines, 'Salt')).toMatchObject({ amount: null, cupboard: true })
  })

  it('asks about cupboard food first, and puts fresh food straight on the list', () => {
    const lines = buildShoppingList(planOf(['curry']), planRecipe)
    expect(whereItGoes(line(lines, 'Basmati rice')!, undefined)).toBe('ask')
    expect(whereItGoes(line(lines, 'Basmati rice')!, 'have')).toBe('check')
    expect(whereItGoes(line(lines, 'Baby spinach')!, undefined)).toBe('buy')
  })

  it('files foods it does not know under Other', () => {
    const lines = buildShoppingList(planOf(['a']), made({ a: { name: 'A', serves: 2, ingredients: [{ name: 'Gochujang', amount: 1, unit: 'jar' }] } }))
    expect(lines[0]).toMatchObject({ name: 'Gochujang', amount: '1 jar', section: 'other', cupboard: false })
  })

  it('remembers ticks for this plan only', () => {
    const plan = planOf(['curry'])
    saveListState({ ...loadListState(plan), ticked: ['onion|count'] })
    expect(loadListState(plan).ticked).toEqual(['onion|count'])
    expect(loadListState({ ...plan, start: '2026-12-10' }).ticked).toEqual([])
  })
})

describe('shopping list: the same food written differently', () => {
  const recipes: Record<string, RecipeForList> = {
    a: {
      name: 'Curry',
      serves: 2,
      ingredients: [
        { name: 'garlic cloves', amount: 2, unit: '' },
        { name: 'chopped tomatoes (1 tin)', amount: 400, unit: 'g' },
        { name: 'chickpeas (1 tin), drained', amount: 400, unit: 'g' },
        { name: 'chicken thighs (skin on, bone in)', amount: 4, unit: '' },
      ],
    },
    b: {
      name: 'Soup',
      serves: 2,
      ingredients: [
        { name: 'garlic clove', amount: 1, unit: '' },
        { name: 'chopped tomatoes', amount: 1, unit: 'can' },
        { name: 'Garbanzo beans', amount: 1, unit: 'tin' },
      ],
    },
  }

  it('makes one line for each food, in the right part of the shop', () => {
    const lines = buildShoppingList(planOf(['a', 'b']), made(recipes), 2)
    expect(lines.filter((l) => l.food === 'garlic clove')).toHaveLength(1)
    expect(line(lines, 'Garlic cloves')?.amount).toBe('3')
    expect(line(lines, 'Chicken thighs')).toMatchObject({ amount: '4', section: 'meat-fish' })
  })

  it('counts tinned food in tins, whether the recipe says grams or tins', () => {
    const lines = buildShoppingList(planOf(['a', 'b']), made(recipes), 2)
    expect(lines.filter((l) => l.food === 'chopped tomatoes')).toHaveLength(1)
    expect(line(lines, 'Chopped tomatoes')).toMatchObject({ amount: '2 tins', section: 'tins' })
    expect(line(lines, 'Chickpeas')).toMatchObject({ amount: '2 tins', section: 'tins' })
  })
})
