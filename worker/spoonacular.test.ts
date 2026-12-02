import { describe, expect, it } from 'vitest'
import { dietLabels, toIngredient, toRecipe } from './spoonacular.ts'

describe('turning Spoonacular recipes into Forkcast recipes', () => {
  it('uses metric amounts so the shopping list can add them up', () => {
    expect(
      toIngredient({
        name: 'onion',
        original: '1 cup chopped onion',
        amount: 1,
        unit: 'cup',
        measures: { metric: { amount: 160.00001, unitShort: 'g' } },
      }),
    ).toEqual({ text: '160 g onion', name: 'onion', amount: 160, unit: 'g' })
  })

  it("keeps the recipe's own words when there's no amount", () => {
    expect(toIngredient({ name: 'salt', original: 'Salt to taste', measures: { metric: {} } }).text).toBe(
      'Salt to taste',
    )
  })

  it('gives short diet labels, without saying vegetarian for vegan food', () => {
    expect(dietLabels({ id: 1, diets: ['vegan', 'lacto ovo vegetarian', 'gluten free', 'whole 30'] })).toEqual([
      'Vegan',
      'Gluten free',
    ])
  })

  it('collects every step and the equipment they need', () => {
    const recipe = toRecipe({
      id: 7,
      title: ' Chickpea curry ',
      image: 'https://img.spoonacular.com/recipes/7-556x370.jpg',
      readyInMinutes: 35,
      servings: 2,
      sourceName: 'A blog',
      sourceUrl: 'https://example.com/curry',
      extendedIngredients: [{ name: 'chickpeas', measures: { metric: { amount: 400, unitShort: 'g' } } }],
      analyzedInstructions: [
        { steps: [{ step: 'Fry the onion.', equipment: [{ name: 'frying pan' }] }, { step: 'Add the chickpeas.' }] },
        { steps: [{ step: 'Serve.', equipment: [{ name: 'frying pan' }] }] },
      ],
    })
    expect(recipe).toMatchObject({
      id: 7,
      title: 'Chickpea curry',
      minutes: 35,
      serves: 2,
      steps: ['Fry the onion.', 'Add the chickpeas.', 'Serve.'],
      equipment: ['frying pan'],
      ingredients: [{ text: '400 g chickpeas' }],
      source: { name: 'A blog', url: 'https://example.com/curry' },
    })
  })
})
