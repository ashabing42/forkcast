import { describe, expect, it } from 'vitest'
import { guessDiet, guessMeals, guessNeeds, readIngredient, readMinutes, readRecipeText, readServes } from './recipeText'

const amount = (line: string) => {
  const { amount, unit, name } = readIngredient(line)
  return { amount, unit, name }
}

describe('reading one ingredient', () => {
  it('reads metric amounts, with or without a space', () => {
    expect(amount('200g onion, finely chopped')).toEqual({ amount: 200, unit: 'g', name: 'onion' })
    expect(amount('400 ml coconut milk')).toEqual({ amount: 400, unit: 'ml', name: 'coconut milk' })
    expect(amount('1.5kg potatoes')).toEqual({ amount: 1500, unit: 'g', name: 'potatoes' })
    expect(amount('1 litre vegetable stock')).toEqual({ amount: 1000, unit: 'ml', name: 'vegetable stock' })
  })

  it('converts pounds, ounces and cups', () => {
    expect(amount('1 lb beef mince')).toEqual({ amount: 455, unit: 'g', name: 'beef mince' })
    expect(amount('8 oz spaghetti')).toEqual({ amount: 225, unit: 'g', name: 'spaghetti' })
    // Rice is weighed by the cup; something we don't know is measured instead.
    expect(amount('1 1/2 cups basmati rice')).toEqual({ amount: 280, unit: 'g', name: 'basmati rice' })
    expect(amount('½ cup orange juice')).toEqual({ amount: 120, unit: 'ml', name: 'orange juice' })
  })

  it('keeps spoons and pinches as they are', () => {
    expect(amount('2 tbsp olive oil')).toEqual({ amount: 2, unit: 'tbsp', name: 'olive oil' })
    expect(amount('1 teaspoon ground cumin')).toEqual({ amount: 1, unit: 'tsp', name: 'ground cumin' })
    expect(amount('¼ tsp chilli flakes')).toEqual({ amount: 0.25, unit: 'tsp', name: 'chilli flakes' })
    expect(amount('a pinch of salt')).toEqual({ amount: 1, unit: 'pinch', name: 'salt' })
  })

  it('counts things, ignoring sizes', () => {
    expect(amount('3 large eggs')).toEqual({ amount: 3, unit: '', name: 'eggs' })
    expect(amount('2 onions')).toEqual({ amount: 2, unit: '', name: 'onions' })
    expect(amount('2 garlic cloves, crushed')).toEqual({ amount: 2, unit: '', name: 'garlic cloves' })
    expect(amount('2-3 carrots')).toEqual({ amount: 3, unit: '', name: 'carrots' })
  })

  it('weighs tins by what is inside', () => {
    expect(amount('2 x 400g tins chopped tomatoes')).toEqual({ amount: 800, unit: 'g', name: 'chopped tomatoes' })
    expect(amount('1 (400 g) tin chickpeas, drained')).toEqual({ amount: 400, unit: 'g', name: 'chickpeas' })
    expect(amount('1 tin coconut milk')).toEqual({ amount: 1, unit: 'tin', name: 'coconut milk' })
  })

  it('leaves "to taste" without an amount', () => {
    expect(amount('Salt and pepper, to taste')).toEqual({ amount: null, unit: '', name: 'salt and pepper' })
    expect(readIngredient('  • 200g rice ').text).toBe('200g rice')
  })
})

describe('reading a whole recipe', () => {
  it('sorts a recipe with headings', () => {
    const draft = readRecipeText(`Mum's chilli
Serves 4
Takes 1 hr 10 mins

Ingredients
- 500g beef mince
- 1 onion
For the topping:
- 100 g cheddar

Method
1. Soak the beans overnight.
2. Brown the mince in a large pan.
3. Bake in the oven for 30 minutes.`)
    expect(draft.title).toBe("Mum's chilli")
    expect(draft.serves).toBe(4)
    expect(draft.minutes).toBe(70)
    expect(draft.ingredients).toEqual(['500g beef mince', '1 onion', '100 g cheddar'])
    expect(draft.steps).toEqual(['Soak the beans overnight.', 'Brown the mince in a large pan.', 'Bake in the oven for 30 minutes.'])
    expect(draft.prep).toBe('Soak the beans overnight.')
    expect(guessNeeds(draft.steps)).toEqual(['Oven', 'Hob'])
  })

  it('copes without headings', () => {
    const draft = readRecipeText(`Quick pasta
200 g pasta
1 tbsp pesto
Cook the pasta in boiling water for 10 minutes, then drain it.
Stir in the pesto and serve.`)
    expect(draft.title).toBe('Quick pasta')
    expect(draft.ingredients).toEqual(['200 g pasta', '1 tbsp pesto'])
    expect(draft.steps).toHaveLength(2)
  })

  it('reads servings and times', () => {
    expect(readServes('Serves 4-6')).toBe(4)
    expect(readServes('Makes 12')).toBe(12)
    expect(readServes('6 portions')).toBe(6)
    expect(readMinutes('45 minutes')).toBe(45)
    expect(readMinutes('1½ hours')).toBe(90)
  })
})

describe('guessing diets and meals', () => {
  const diet = (...lines: string[]) => guessDiet(lines.map(readIngredient))

  it('guesses diets from the ingredients', () => {
    expect(diet('1 onion', '400 g chickpeas', '200 ml coconut milk', '150 g rice')).toEqual(['Vegetarian', 'Vegan', 'Gluten free', 'Dairy free'])
    expect(diet('2 eggs', '200 g spaghetti')).toEqual(['Vegetarian', 'Dairy free'])
    expect(diet('500 g chicken thighs', '50 g butter')).toEqual(['Gluten free'])
    expect(diet('2 tbsp soy sauce', '200 g tofu')).toEqual(['Vegetarian', 'Vegan', 'Dairy free'])
  })

  it('guesses meals, with dinner when it cannot tell', () => {
    expect(guessMeals('Breakfast Brunch Pancakes')).toEqual(['breakfast'])
    expect(guessMeals('Lentil soup')).toEqual(['lunch', 'dinner'])
    expect(guessMeals('Nan’s stew')).toEqual(['dinner'])
  })
})
