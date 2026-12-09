// What goes into each sample recipe in the planner (planner.ts), so the shopping list has something
// real to add up. Made up, like the sample recipes themselves, until plans use real recipes.
// Amounts are for the number of people in `serves`. An empty unit means "this many of them": 2 onions.
// An amount of null means "to taste" or "a pinch": it never goes on the list as an amount.

export type ListIngredient = { name: string; amount: number | null; unit: string }

export type RecipeIngredients = { serves: number; ingredients: ListIngredient[] }

function i(amount: number | null, unit: string, name: string): ListIngredient {
  return { name, amount, unit }
}

export const sampleIngredients: Record<string, RecipeIngredients> = {
  // Breakfast
  porridge: {
    serves: 2,
    ingredients: [i(100, 'g', 'rolled oats'), i(400, 'ml', 'milk'), i(1, '', 'apple'), i(1, 'tsp', 'ground cinnamon'), i(1, 'tbsp', 'honey')],
  },
  'overnight-oats': {
    serves: 2,
    ingredients: [i(100, 'g', 'rolled oats'), i(200, 'ml', 'milk'), i(150, 'g', 'greek yogurt'), i(150, 'g', 'frozen berries'), i(1, 'tbsp', 'honey')],
  },
  'eggs-toast': {
    serves: 2,
    ingredients: [i(4, '', 'egg'), i(4, 'slice', 'sliced bread'), i(10, 'g', 'butter'), i(2, 'tbsp', 'milk')],
  },
  'yogurt-bowl': {
    serves: 2,
    ingredients: [i(300, 'g', 'greek yogurt'), i(2, '', 'banana'), i(60, 'g', 'granola'), i(1, 'tbsp', 'honey')],
  },
  shakshuka: {
    serves: 2,
    ingredients: [
      i(1, 'tbsp', 'olive oil'),
      i(1, '', 'onion'),
      i(1, '', 'red pepper'),
      i(2, '', 'garlic clove'),
      i(1, 'tsp', 'ground cumin'),
      i(1, 'tin', 'chopped tomatoes'),
      i(4, '', 'egg'),
      i(2, 'slice', 'sliced bread'),
    ],
  },

  // Lunch
  'lentil-soup': {
    serves: 2,
    ingredients: [
      i(1, 'tbsp', 'olive oil'),
      i(1, '', 'onion'),
      i(1, '', 'carrot'),
      i(1, '', 'garlic clove'),
      i(1, 'tsp', 'ground cumin'),
      i(100, 'g', 'red lentils'),
      i(1, 'tin', 'chopped tomatoes'),
      i(1, '', 'vegetable stock cube'),
      i(null, '', 'salt'),
    ],
  },
  'chicken-wrap': {
    serves: 2,
    ingredients: [
      i(200, 'g', 'chicken breast'),
      i(4, '', 'tortilla wrap'),
      i(1, '', 'little gem lettuce'),
      i(2, '', 'tomato'),
      i(2, 'tbsp', 'mayonnaise'),
      i(1, 'tsp', 'olive oil'),
    ],
  },
  'tuna-pasta': {
    serves: 2,
    ingredients: [
      i(150, 'g', 'penne'),
      i(1, 'tin', 'tinned tuna'),
      i(1, 'tin', 'tinned sweetcorn'),
      i(0.5, '', 'red onion'),
      i(0.5, '', 'cucumber'),
      i(3, 'tbsp', 'mayonnaise'),
    ],
  },
  'halloumi-bowl': {
    serves: 2,
    ingredients: [
      i(225, 'g', 'halloumi'),
      i(120, 'g', 'couscous'),
      i(0.5, '', 'cucumber'),
      i(150, 'g', 'cherry tomatoes'),
      i(1, '', 'lemon'),
      i(1, 'tbsp', 'olive oil'),
    ],
  },
  'cheese-toastie': {
    serves: 2,
    ingredients: [i(4, 'slice', 'sliced bread'), i(100, 'g', 'cheddar'), i(2, '', 'spring onion'), i(20, 'g', 'butter')],
  },

  // Snacks
  hummus: {
    serves: 2,
    ingredients: [i(200, 'g', 'hummus'), i(3, '', 'carrot')],
  },
  'energy-balls': {
    serves: 4,
    ingredients: [i(100, 'g', 'rolled oats'), i(150, 'g', 'pitted dates'), i(2, 'tbsp', 'peanut butter'), i(1, 'tbsp', 'cocoa powder')],
  },
  'apple-pb': {
    serves: 2,
    ingredients: [i(2, '', 'apple'), i(2, 'tbsp', 'peanut butter')],
  },
  'banana-bread': {
    serves: 8,
    ingredients: [
      i(3, '', 'banana'),
      i(225, 'g', 'self-raising flour'),
      i(100, 'g', 'butter'),
      i(100, 'g', 'caster sugar'),
      i(2, '', 'egg'),
    ],
  },

  // Dinner
  curry: {
    serves: 2,
    ingredients: [
      i(1, 'tbsp', 'vegetable oil'),
      i(1, '', 'onion'),
      i(2, '', 'garlic clove'),
      i(2, 'tbsp', 'curry paste'),
      i(1, 'tin', 'chopped tomatoes'),
      i(120, 'g', 'dried chickpeas'),
      i(200, 'ml', 'coconut milk'),
      i(150, 'g', 'baby spinach'),
      i(150, 'g', 'basmati rice'),
    ],
  },
  'stir-fry': {
    serves: 2,
    ingredients: [
      i(300, 'g', 'beef stir-fry strips'),
      i(1, '', 'broccoli'),
      i(2, '', 'garlic clove'),
      i(20, 'g', 'fresh ginger'),
      i(3, 'tbsp', 'soy sauce'),
      i(1, 'tsp', 'honey'),
      i(1, 'tbsp', 'vegetable oil'),
      i(150, 'g', 'basmati rice'),
    ],
  },
  bolognese: {
    serves: 2,
    ingredients: [
      i(1, 'tbsp', 'olive oil'),
      i(1, '', 'onion'),
      i(1, '', 'carrot'),
      i(2, '', 'garlic clove'),
      i(250, 'g', 'beef mince'),
      i(1, 'tin', 'chopped tomatoes'),
      i(1, 'tbsp', 'tomato purée'),
      i(1, 'tsp', 'dried oregano'),
      i(200, 'g', 'spaghetti'),
      i(20, 'g', 'parmesan'),
    ],
  },
  salmon: {
    serves: 2,
    ingredients: [
      i(2, '', 'salmon fillet'),
      i(400, 'g', 'baby potatoes'),
      i(150, 'g', 'green beans'),
      i(1, '', 'lemon'),
      i(1, 'tbsp', 'olive oil'),
    ],
  },
  'chicken-tray': {
    serves: 2,
    ingredients: [
      i(4, '', 'chicken thigh'),
      i(400, 'g', 'baby potatoes'),
      i(1, '', 'red onion'),
      i(1, '', 'red pepper'),
      i(1, '', 'lemon'),
      i(2, 'tbsp', 'olive oil'),
      i(1, 'tsp', 'dried mixed herbs'),
    ],
  },
  risotto: {
    serves: 2,
    ingredients: [
      i(150, 'g', 'risotto rice'),
      i(250, 'g', 'mushrooms'),
      i(1, '', 'onion'),
      i(1, '', 'garlic clove'),
      i(1, '', 'vegetable stock cube'),
      i(20, 'g', 'butter'),
      i(30, 'g', 'parmesan'),
      i(1, 'tbsp', 'olive oil'),
    ],
  },
  fajitas: {
    serves: 2,
    ingredients: [
      i(300, 'g', 'chicken breast'),
      i(2, '', 'red pepper'),
      i(1, '', 'onion'),
      i(2, 'tsp', 'fajita seasoning'),
      i(4, '', 'tortilla wrap'),
      i(100, 'ml', 'soured cream'),
      i(1, 'tbsp', 'olive oil'),
    ],
  },
  dal: {
    serves: 2,
    ingredients: [
      i(150, 'g', 'red lentils'),
      i(1, '', 'onion'),
      i(2, '', 'garlic clove'),
      i(1, 'tsp', 'ground turmeric'),
      i(1, 'tsp', 'ground cumin'),
      i(100, 'g', 'baby spinach'),
      i(150, 'g', 'basmati rice'),
      i(1, 'tbsp', 'vegetable oil'),
      i(null, '', 'salt'),
    ],
  },
}
