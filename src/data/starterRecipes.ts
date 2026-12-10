// Starter recipes: written by us, built into the app, so every new user has something to cook
// straight away. They cost no Spoonacular points and never expire. (PRD 3.2.0)
import { dishPhoto } from './dishPhotos'
import type { Ingredient, Recipe } from './recipes'

export type StarterRecipe = Omit<Recipe, 'id'> & {
  /** Used in the web address: /recipes/chickpea-spinach-curry */
  slug: string
}

/** "200 g onion" → an ingredient. Amounts are for the recipe's own number of people. */
function ing(amount: number | null, unit: string, name: string): Ingredient {
  const text = [amount, unit, name].filter((part) => part !== null && part !== '').join(' ')
  return { text, name, amount, unit }
}

export const starterRecipes: StarterRecipe[] = [
  {
    slug: 'chickpea-spinach-curry',
    title: 'Chickpea & spinach curry',
    image: dishPhoto('chickpea-spinach-curry')?.src ?? null,
    minutes: 70,
    serves: 2,
    diet: ['Vegan'],
    ingredients: [
      ing(1, 'tbsp', 'vegetable oil'),
      ing(1, '', 'onion'),
      ing(2, '', 'garlic cloves'),
      ing(2, 'tbsp', 'medium curry paste'),
      ing(400, 'g', 'chopped tomatoes (1 tin)'),
      ing(120, 'g', 'dried chickpeas, soaked overnight'),
      ing(200, 'ml', 'coconut milk'),
      ing(150, 'g', 'baby spinach'),
      ing(150, 'g', 'basmati rice'),
    ],
    steps: [
      'Drain the soaked chickpeas and rinse them. Put them in a saucepan, cover with fresh water and boil for 10 minutes, then simmer for 40 to 45 minutes until soft. Drain.',
      'While they simmer, rinse the rice, then cook it in a pan of boiling water for 10 to 12 minutes. Drain.',
      'Meanwhile, peel and chop the onion. Peel and crush the garlic.',
      'Heat the oil in a large frying pan over a medium heat. Fry the onion for 5 minutes until soft.',
      'Add the garlic and curry paste. Stir for 1 minute.',
      'Add the tomatoes, chickpeas and coconut milk. Simmer for 10 minutes, stirring now and then.',
      'Stir in the spinach until it wilts, about 1 minute. Serve with the rice.',
    ],
    equipment: ['large frying pan', '2 saucepans', 'sieve'],
    source: null,
  },
  {
    slug: 'tomato-red-lentil-soup',
    title: 'Tomato & red lentil soup',
    image: dishPhoto('tomato-red-lentil-soup')?.src ?? null,
    minutes: 35,
    serves: 2,
    diet: ['Vegan', 'Gluten free'],
    ingredients: [
      ing(1, 'tbsp', 'olive oil'),
      ing(1, '', 'onion'),
      ing(1, '', 'carrot'),
      ing(1, '', 'garlic clove'),
      ing(1, 'tsp', 'ground cumin'),
      ing(100, 'g', 'red lentils'),
      ing(400, 'g', 'chopped tomatoes (1 tin)'),
      ing(600, 'ml', 'vegetable stock (gluten-free stock cube)'),
    ],
    steps: [
      'Peel and chop the onion and carrot. Peel and crush the garlic.',
      'Heat the oil in a large saucepan over a medium heat. Fry the onion and carrot for 5 minutes.',
      'Add the garlic and cumin. Stir for 1 minute.',
      'Rinse the lentils. Add them to the pan with the tomatoes and stock.',
      'Bring to the boil, then turn down the heat and simmer for 20 minutes, until the lentils are soft.',
      'Blend until smooth. Taste, and add a pinch of salt if it needs it.',
    ],
    equipment: ['large saucepan', 'hand blender'],
    source: null,
  },
  {
    slug: 'lemon-herb-chicken-traybake',
    title: 'Lemon & herb chicken traybake',
    image: dishPhoto('lemon-herb-chicken-traybake')?.src ?? null,
    minutes: 45,
    serves: 2,
    diet: ['Gluten free', 'Dairy free'],
    ingredients: [
      ing(4, '', 'chicken thighs (skin on, bone in)'),
      ing(400, 'g', 'baby potatoes'),
      ing(1, '', 'red onion'),
      ing(1, '', 'red pepper'),
      ing(1, '', 'lemon'),
      ing(2, 'tbsp', 'olive oil'),
      ing(1, 'tsp', 'dried mixed herbs'),
    ],
    steps: [
      'Heat the oven to 200°C (180°C fan).',
      'Halve the potatoes. Peel the onion and cut it into wedges. Cut the pepper into chunks.',
      'Put the vegetables and chicken in a roasting tin. Add the oil and herbs, and mix with your hands.',
      'Cut the lemon in half, squeeze the juice over everything, and put the halves in the tin.',
      'Turn the chicken skin side up. Roast for 40 minutes, until the chicken is golden and cooked through.',
    ],
    equipment: ['oven', 'roasting tin'],
    source: null,
  },
  {
    slug: 'egg-fried-rice',
    title: 'Egg fried rice with peas',
    image: dishPhoto('egg-fried-rice')?.src ?? null,
    minutes: 20,
    serves: 2,
    diet: ['Vegetarian', 'Dairy free'],
    ingredients: [
      ing(150, 'g', 'basmati rice'),
      ing(3, '', 'eggs'),
      ing(150, 'g', 'frozen peas'),
      ing(3, '', 'spring onions'),
      ing(1, 'tbsp', 'vegetable oil'),
      ing(2, 'tbsp', 'soy sauce'),
    ],
    steps: [
      'Rinse the rice, then cook it in a pan of boiling water for 10 minutes. Add the peas for the last 2 minutes. Drain well.',
      'Meanwhile, slice the spring onions. Beat the eggs in a bowl.',
      'Heat the oil in a large frying pan or wok over a high heat. Add the rice and peas and fry for 2 minutes.',
      'Push the rice to one side. Pour the eggs into the empty side and stir until just set, about 1 minute.',
      'Mix the egg through the rice. Add the soy sauce and spring onions, and stir for 1 more minute.',
    ],
    equipment: ['saucepan', 'sieve', 'large frying pan or wok'],
    source: null,
  },
  {
    slug: 'creamy-mushroom-pasta',
    title: 'Creamy mushroom pasta',
    image: dishPhoto('creamy-mushroom-pasta')?.src ?? null,
    minutes: 25,
    serves: 2,
    diet: ['Vegetarian'],
    ingredients: [
      ing(200, 'g', 'penne'),
      ing(250, 'g', 'mushrooms'),
      ing(1, '', 'garlic clove'),
      ing(1, 'tbsp', 'olive oil'),
      ing(150, 'ml', 'single cream'),
      ing(30, 'g', 'grated parmesan (or a vegetarian hard cheese)'),
      ing(50, 'g', 'baby spinach'),
    ],
    steps: [
      'Cook the pasta in a large pan of boiling water for 10 to 12 minutes. Keep a mugful of the water, then drain.',
      'Meanwhile, slice the mushrooms. Peel and crush the garlic.',
      'Heat the oil in a large frying pan over a medium-high heat. Fry the mushrooms for 6 minutes until golden.',
      'Add the garlic and stir for 1 minute. Pour in the cream and bring to a gentle bubble.',
      'Stir in the spinach, cheese and pasta. Add a splash of the pasta water if it looks thick.',
    ],
    equipment: ['large saucepan', 'colander', 'large frying pan'],
    source: null,
  },
]

export function starterRecipe(slug: string): StarterRecipe | undefined {
  return starterRecipes.find((r) => r.slug === slug)
}
