// How to cook each sample recipe in the planner (planner.ts), for cook mode. Made up, like the
// sample recipes and their ingredients (sampleIngredients.ts), until plans use real recipes.
// Steps are written for the recipe's own number of people, with exact amounts left to the
// ingredients list, so they still read right when the plan is for more or fewer people.

export type RecipeMethod = {
  /** What you'll need out on the side: pans, tins, the oven. */
  equipment: string[]
  /** One thing to do per step, in plain words. */
  steps: string[]
}

export const sampleSteps: Record<string, RecipeMethod> = {
  // Breakfast
  porridge: {
    equipment: ['small saucepan', 'wooden spoon'],
    steps: [
      'Peel the apple if you like, then grate it or chop it small.',
      'Put the oats, milk, apple and cinnamon in the pan.',
      'Heat over a medium heat, stirring all the time, for 4 to 5 minutes until thick and creamy.',
      'Spoon into bowls and drizzle the honey on top.',
    ],
  },
  'overnight-oats': {
    equipment: ['2 jars or bowls with lids'],
    steps: [
      'Split the oats between the jars.',
      'Stir the milk and yogurt into each one.',
      'Put the lids on and leave in the fridge overnight.',
      'In the morning, stir, then add the berries and honey on top.',
    ],
  },
  'eggs-toast': {
    equipment: ['small non-stick pan', 'bowl', 'toaster'],
    steps: [
      'Crack the eggs into a bowl. Add the milk and beat with a fork.',
      'Put the bread in the toaster.',
      'Melt half the butter in the pan over a low heat. Pour in the eggs.',
      'Stir slowly with a spatula for 2 to 3 minutes, until just set but still soft. Take off the heat.',
      'Butter the toast and spoon the eggs on top.',
    ],
  },
  'yogurt-bowl': {
    equipment: ['2 bowls', 'knife'],
    steps: ['Spoon the yogurt into the bowls.', 'Slice the bananas and put them on top.', 'Sprinkle over the granola and drizzle with honey.'],
  },
  shakshuka: {
    equipment: ['large frying pan with a lid', 'chopping board', 'knife'],
    steps: [
      'Peel and slice the onion. Slice the pepper. Peel and crush the garlic.',
      'Heat the oil in the pan over a medium heat. Fry the onion and pepper for 5 minutes until soft.',
      'Add the garlic and cumin. Stir for 1 minute.',
      'Pour in the tomatoes and simmer for 5 minutes.',
      'Make 4 little dips in the sauce and crack an egg into each one.',
      'Put the lid on and cook for 5 to 6 minutes, until the whites are set. Serve with the bread.',
    ],
  },

  // Lunch
  'lentil-soup': {
    equipment: ['large saucepan', 'sieve', 'hand blender'],
    steps: [
      'Peel and chop the onion and carrot. Peel and crush the garlic.',
      'Heat the oil in the pan over a medium heat. Fry the onion and carrot for 5 minutes.',
      'Add the garlic and cumin. Stir for 1 minute.',
      'Rinse the lentils in the sieve. Add them to the pan with the tomatoes.',
      'Crumble in the stock cube and add 600 ml of boiling water.',
      'Bring to the boil, then simmer for 20 minutes until the lentils are soft.',
      'Blend until smooth. Taste, and add a pinch of salt if it needs it.',
    ],
  },
  'chicken-wrap': {
    equipment: ['frying pan', 'chopping board', 'knife'],
    steps: [
      'Slice the chicken into thin strips.',
      'Heat the oil in the pan over a medium-high heat. Fry the chicken for 6 to 8 minutes until cooked through.',
      'Meanwhile, shred the lettuce and slice the tomatoes.',
      'Spread mayonnaise on each wrap. Add the lettuce, tomato and chicken.',
      'Fold in the bottom, then roll up tightly.',
    ],
  },
  'tuna-pasta': {
    equipment: ['large saucepan', 'colander', 'large bowl'],
    steps: [
      'Cook the pasta in a pan of boiling water for 10 to 12 minutes.',
      'Drain, then rinse under cold water until cool.',
      'Meanwhile, chop the red onion and cucumber small. Drain the tuna and sweetcorn.',
      'Put everything in the bowl with the mayonnaise and mix well.',
    ],
  },
  'halloumi-bowl': {
    equipment: ['bowl', 'frying pan', 'kettle'],
    steps: [
      'Put the couscous in the bowl. Pour over 150 ml of boiling water, cover with a plate and leave for 5 minutes.',
      'Meanwhile, chop the cucumber and halve the tomatoes.',
      'Cut the halloumi into slices. Fry in the oil for 2 minutes on each side until golden.',
      'Fluff up the couscous with a fork. Squeeze in the lemon juice and stir in the vegetables.',
      'Put the halloumi on top.',
    ],
  },
  'cheese-toastie': {
    equipment: ['frying pan', 'grater'],
    steps: [
      'Grate the cheese. Slice the spring onions.',
      'Butter one side of each slice of bread.',
      'Put 2 slices butter side down. Top with cheese and spring onion, then the other slices, butter side up.',
      'Cook in the pan over a medium heat for 3 minutes on each side, until golden and melted.',
    ],
  },

  // Snacks
  hummus: {
    equipment: ['knife', 'peeler'],
    steps: ['Peel the carrots and cut them into sticks.', 'Spoon the hummus into a bowl and dip away.'],
  },
  'energy-balls': {
    equipment: ['food processor', 'tub with a lid'],
    steps: [
      'Put the oats, dates, peanut butter and cocoa in the food processor.',
      'Blitz until it sticks together when you press it.',
      'Roll into 12 small balls.',
      'Keep them in the tub in the fridge for up to a week.',
    ],
  },
  'apple-pb': {
    equipment: ['knife', 'chopping board'],
    steps: ['Core the apples and cut them into slices.', 'Serve with the peanut butter for dipping.'],
  },
  'banana-bread': {
    equipment: ['oven', '2 lb loaf tin', 'baking paper', 'large bowl'],
    steps: [
      'Heat the oven to 180°C (160°C fan). Line the loaf tin with baking paper.',
      'Melt the butter. Mash the bananas in the bowl.',
      'Stir in the butter, sugar and eggs.',
      'Add the flour and mix until just combined.',
      'Pour into the tin and bake for 50 minutes, until a skewer comes out clean.',
      'Leave to cool in the tin for 10 minutes before slicing.',
    ],
  },

  // Dinner
  curry: {
    equipment: ['large frying pan', '2 saucepans', 'sieve'],
    steps: [
      'Drain the soaked chickpeas and rinse them. Put them in a saucepan, cover with fresh water and boil for 10 minutes, then simmer for 40 to 45 minutes until soft. Drain.',
      'While they simmer, rinse the rice, then cook it in a pan of boiling water for 10 to 12 minutes. Drain.',
      'Meanwhile, peel and chop the onion. Peel and crush the garlic.',
      'Heat the oil in the frying pan over a medium heat. Fry the onion for 5 minutes until soft.',
      'Add the garlic and curry paste. Stir for 1 minute.',
      'Add the chickpeas to the pan with the tomatoes and coconut milk. Simmer for 10 minutes, stirring now and then.',
      'Stir in the spinach until it wilts, about 1 minute. Serve with the rice.',
    ],
  },
  'stir-fry': {
    equipment: ['wok or large frying pan', 'saucepan', 'sieve'],
    steps: [
      'Rinse the rice, then cook it in a pan of boiling water for 10 to 12 minutes. Drain.',
      'Meanwhile, cut the broccoli into small florets. Peel and grate the ginger and garlic.',
      'Mix the soy sauce and honey in a cup.',
      'Heat the oil in the wok over a high heat. Fry the beef for 2 minutes, then lift it out onto a plate.',
      'Add the broccoli and 2 tablespoons of water. Stir-fry for 3 minutes.',
      'Add the garlic and ginger for 30 seconds, then put the beef back with the sauce. Toss for 1 minute and serve with the rice.',
    ],
  },
  bolognese: {
    equipment: ['large frying pan', 'large saucepan', 'colander', 'grater'],
    steps: [
      'Peel and chop the onion and carrot small. Peel and crush the garlic.',
      'Heat the oil in the frying pan over a medium heat. Fry the onion and carrot for 5 minutes.',
      'Add the mince and garlic. Fry for 5 minutes, breaking up the mince, until browned all over.',
      'Stir in the tomatoes, tomato purée and oregano. Simmer for 20 minutes.',
      'Meanwhile, cook the spaghetti in a pan of boiling water for 10 to 12 minutes. Drain.',
      'Grate the parmesan. Serve the sauce on the spaghetti with the cheese on top.',
    ],
  },
  salmon: {
    equipment: ['oven', 'roasting tin', 'saucepan'],
    steps: [
      'Heat the oven to 200°C (180°C fan).',
      'Halve the potatoes. Toss them in the tin with half the oil. Roast for 20 minutes.',
      'Put the salmon in the tin next to the potatoes. Drizzle with the rest of the oil and squeeze over half the lemon.',
      'Roast for 12 to 15 minutes more, until the salmon flakes easily.',
      'Meanwhile, cook the green beans in a pan of boiling water for 4 minutes. Drain.',
      'Serve with the rest of the lemon cut into wedges.',
    ],
  },
  'chicken-tray': {
    equipment: ['oven', 'roasting tin'],
    steps: [
      'Heat the oven to 200°C (180°C fan).',
      'Halve the potatoes. Peel the onion and cut it into wedges. Cut the pepper into chunks.',
      'Put the vegetables and chicken in the tin. Add the oil and herbs, and mix with your hands.',
      'Cut the lemon in half, squeeze the juice over everything, and put the halves in the tin.',
      'Turn the chicken skin side up. Roast for 40 minutes, until golden and cooked through.',
    ],
  },
  risotto: {
    equipment: ['large saucepan', 'jug', 'kettle', 'grater'],
    steps: [
      'Crumble the stock cube into the jug and add 750 ml of boiling water.',
      'Peel and chop the onion. Peel and crush the garlic. Slice the mushrooms.',
      'Heat the oil and half the butter in the pan over a medium heat. Fry the onion for 5 minutes.',
      'Add the mushrooms and garlic. Fry for 5 minutes.',
      'Stir in the rice for 1 minute. Add a ladle of stock and stir until it soaks in.',
      'Keep adding stock a ladle at a time, stirring, for about 20 minutes, until the rice is soft.',
      'Grate the parmesan. Stir it in with the rest of the butter. Rest for 2 minutes before serving.',
    ],
  },
  fajitas: {
    equipment: ['large frying pan', 'chopping board', 'knife'],
    steps: [
      'Slice the chicken into strips. Slice the peppers and onion.',
      'Toss the chicken with the fajita seasoning.',
      'Heat the oil in the pan over a high heat. Fry the chicken for 5 minutes.',
      'Add the peppers and onion. Fry for 5 more minutes, until the chicken is cooked through.',
      'Warm the wraps in a dry pan or the microwave for a few seconds.',
      'Fill the wraps with the chicken and veg, and add a spoon of soured cream.',
    ],
  },
  dal: {
    equipment: ['large saucepan', 'saucepan', 'sieve'],
    steps: [
      'Rinse the lentils and rice separately in the sieve.',
      'Cook the rice in a pan of boiling water for 10 to 12 minutes. Drain.',
      'Meanwhile, peel and chop the onion. Peel and crush the garlic.',
      'Heat the oil in the large pan. Fry the onion for 5 minutes, then add the garlic, turmeric and cumin for 1 minute.',
      'Add the lentils and 600 ml of water. Simmer for 20 minutes, stirring now and then, until thick.',
      'Stir in the spinach until it wilts. Add a pinch of salt and serve with the rice.',
    ],
  },
}
