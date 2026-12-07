// What Forkcast knows about each food: which part of the shop it's in, how to say more than one,
// and roughly what one weighs. The shopping list uses this to group, add up and convert amounts.
// Foods we don't know yet still go on the list, under "Other".

export type ShopSection =
  | 'fruit-veg'
  | 'meat-fish'
  | 'dairy-chilled'
  | 'bakery'
  | 'frozen'
  | 'tins'
  | 'dry-food'
  | 'oils-sauces'
  | 'herbs-spices'
  | 'other'

/** In the order you'd usually walk round a supermarket. */
export const shopSections: { id: ShopSection; name: string }[] = [
  { id: 'fruit-veg', name: 'Fruit and veg' },
  { id: 'meat-fish', name: 'Meat and fish' },
  { id: 'dairy-chilled', name: 'Dairy, eggs and chilled' },
  { id: 'bakery', name: 'Bread' },
  { id: 'tins', name: 'Tins and jars' },
  { id: 'dry-food', name: 'Rice, pasta and dry food' },
  { id: 'oils-sauces', name: 'Oils, sauces and spreads' },
  { id: 'herbs-spices', name: 'Herbs, spices and stock' },
  { id: 'frozen', name: 'Frozen' },
  { id: 'other', name: 'Other' },
]

/**
 * Cupboard food that lasts across many plans. You often have it already, so the list asks
 * ("Check if you have these at home") before adding it. See PRD 3.4.
 */
export const cupboardSections: ShopSection[] = ['dry-food', 'oils-sauces', 'herbs-spices']

type Food = {
  section: ShopSection
  /** How to say more than one, when it isn't just adding "s". */
  plural?: string
  /** Roughly what one weighs, so "150 g onion" and "2 onions" can be added together. */
  gramsEach?: number
  /** What a cup of it weighs, for recipes that measure in cups. */
  gramsPerCup?: number
}

const foods: Record<string, Food> = {
  // Fruit and veg
  apple: { section: 'fruit-veg', gramsEach: 150 },
  banana: { section: 'fruit-veg', gramsEach: 120 },
  'baby potatoes': { section: 'fruit-veg' },
  'baby spinach': { section: 'fruit-veg' },
  broccoli: { section: 'fruit-veg', plural: 'broccoli', gramsEach: 350 },
  carrot: { section: 'fruit-veg', gramsEach: 80 },
  'cherry tomatoes': { section: 'fruit-veg' },
  cucumber: { section: 'fruit-veg', gramsEach: 300 },
  'fresh ginger': { section: 'fruit-veg' },
  garlic: { section: 'fruit-veg', plural: 'garlic' },
  'garlic clove': { section: 'fruit-veg', gramsEach: 5 },
  'green beans': { section: 'fruit-veg' },
  lemon: { section: 'fruit-veg', gramsEach: 100 },
  'little gem lettuce': { section: 'fruit-veg', plural: 'little gem lettuces' },
  mushrooms: { section: 'fruit-veg' },
  onion: { section: 'fruit-veg', gramsEach: 150 },
  'red onion': { section: 'fruit-veg', gramsEach: 150 },
  'red pepper': { section: 'fruit-veg', gramsEach: 150 },
  'spring onion': { section: 'fruit-veg', gramsEach: 15 },
  tomato: { section: 'fruit-veg', plural: 'tomatoes', gramsEach: 100 },

  // Meat and fish
  'beef mince': { section: 'meat-fish' },
  'beef stir-fry strips': { section: 'meat-fish' },
  'chicken breast': { section: 'meat-fish', gramsEach: 150 },
  'chicken thigh': { section: 'meat-fish' },
  'salmon fillet': { section: 'meat-fish', gramsEach: 120 },

  // Dairy, eggs and chilled
  butter: { section: 'dairy-chilled' },
  cheddar: { section: 'dairy-chilled' },
  egg: { section: 'dairy-chilled', gramsEach: 60 },
  'greek yogurt': { section: 'dairy-chilled' },
  halloumi: { section: 'dairy-chilled' },
  hummus: { section: 'dairy-chilled' },
  milk: { section: 'dairy-chilled' },
  parmesan: { section: 'dairy-chilled' },
  'single cream': { section: 'dairy-chilled' },
  'soured cream': { section: 'dairy-chilled' },

  // Bread
  'sliced bread': { section: 'bakery' },
  'tortilla wrap': { section: 'bakery' },

  // Tins and jars
  chickpeas: { section: 'tins' },
  'chopped tomatoes': { section: 'tins' },
  'coconut milk': { section: 'tins' },
  'tinned sweetcorn': { section: 'tins' },
  'tinned tuna': { section: 'tins' },

  // Rice, pasta and dry food
  'basmati rice': { section: 'dry-food', gramsPerCup: 185 },
  'caster sugar': { section: 'dry-food', gramsPerCup: 200 },
  'cocoa powder': { section: 'dry-food' },
  couscous: { section: 'dry-food', gramsPerCup: 175 },
  granola: { section: 'dry-food' },
  'pitted dates': { section: 'dry-food' },
  penne: { section: 'dry-food' },
  'plain flour': { section: 'dry-food', gramsPerCup: 125 },
  'red lentils': { section: 'dry-food', gramsPerCup: 190 },
  'risotto rice': { section: 'dry-food', gramsPerCup: 200 },
  'rolled oats': { section: 'dry-food', gramsPerCup: 90 },
  'self-raising flour': { section: 'dry-food', gramsPerCup: 125 },
  spaghetti: { section: 'dry-food' },

  // Oils, sauces and spreads
  'curry paste': { section: 'oils-sauces' },
  honey: { section: 'oils-sauces' },
  mayonnaise: { section: 'oils-sauces' },
  'olive oil': { section: 'oils-sauces' },
  'peanut butter': { section: 'oils-sauces' },
  'soy sauce': { section: 'oils-sauces' },
  'tomato purée': { section: 'oils-sauces' },
  'vegetable oil': { section: 'oils-sauces' },

  // Herbs, spices and stock
  'black pepper': { section: 'herbs-spices' },
  'dried mixed herbs': { section: 'herbs-spices' },
  'dried oregano': { section: 'herbs-spices' },
  'fajita seasoning': { section: 'herbs-spices' },
  'ground cinnamon': { section: 'herbs-spices' },
  'ground cumin': { section: 'herbs-spices' },
  'ground turmeric': { section: 'herbs-spices' },
  salt: { section: 'herbs-spices' },
  'vegetable stock cube': { section: 'herbs-spices' },

  // Frozen
  'frozen berries': { section: 'frozen' },
  'frozen peas': { section: 'frozen' },
}

/** The name we file a food under: lower case, single spaces. */
export function foodKey(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, ' ')
}

export function food(name: string): Food {
  const key = foodKey(name)
  // "Eggs" and "tomatoes" are filed as "egg" and "tomato".
  const singular = [key, key.replace(/es$/, ''), key.replace(/s$/, '')]
  for (const k of singular) if (foods[k]) return foods[k]
  return { section: 'other' }
}

/** "onion" → "onions", "tomato" → "tomatoes". */
export function plural(name: string) {
  const key = foodKey(name)
  const known = foods[key]?.plural
  if (known) return known
  // Already plural: recipes often say "2 garlic cloves" or "3 eggs", filed as "garlic clove" and "egg".
  if (!foods[key] && (foods[key.replace(/es$/, '')] || foods[key.replace(/s$/, '')])) return name
  if (/(s|sh|ch|x)$/.test(name)) return `${name}es`
  return `${name}s`
}
