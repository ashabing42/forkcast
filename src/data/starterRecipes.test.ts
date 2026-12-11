import { describe, expect, it } from 'vitest'
import { food, foodKey } from './foods'
import { recipeById, STARTER } from './recipeBook'
import { mealTypes } from './planner'
import { starterRecipes } from './starterRecipes'

describe('starter recipes', () => {
  it('has at least 25 sample recipes, each with its own address', () => {
    expect(starterRecipes.length).toBeGreaterThanOrEqual(25)
    expect(new Set(starterRecipes.map((r) => r.slug)).size).toBe(starterRecipes.length)
  })

  it('files every ingredient under a food the shopping list knows, so it lands in the right part of the shop', () => {
    for (const r of starterRecipes) {
      for (const i of r.ingredients) expect(food(i.name).section, `${r.slug}: ${i.name} → ${foodKey(i.name)}`).not.toBe('other')
    }
  })

  it('gives every one its meals, protein and equipment, and steps to follow', () => {
    for (const r of starterRecipes) {
      const plan = recipeById(STARTER + r.slug)!
      expect(plan.meals.length, r.slug).toBeGreaterThan(0)
      expect(plan.protein, r.slug).not.toBeNull()
      expect(r.steps.length, r.slug).toBeGreaterThan(2)
      expect(r.ingredients.length, r.slug).toBeGreaterThan(2)
    }
  })

  it('has samples for every meal, including vegan and gluten-free ones', () => {
    for (const meal of mealTypes) {
      const forMeal = starterRecipes.map((r) => recipeById(STARTER + r.slug)!).filter((r) => r.meals.includes(meal))
      expect(forMeal.length, meal).toBeGreaterThanOrEqual(3)
      expect(forMeal.some((r) => r.diet.includes('Vegan')), `vegan ${meal}`).toBe(true)
      expect(forMeal.some((r) => r.diet.includes('Gluten free')), `gluten-free ${meal}`).toBe(true)
    }
  })

  it('merges the same food from different samples into one shopping-list line', () => {
    expect(foodKey('chickpeas (1 tin), drained')).toBe('chickpeas')
    expect(foodKey('ripe bananas')).toBe('banana')
    expect(foodKey('chicken breasts')).toBe('chicken breast')
    expect(foodKey('black beans (1 tin), drained')).toBe('black beans')
    expect(foodKey('white fish fillets (cod or haddock)')).toBe('white fish fillet')
    expect(foodKey('grated cheddar')).toBe('cheddar')
    expect(foodKey('ripe avocados')).toBe('avocado')
  })
})
