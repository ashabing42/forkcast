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
  /** What one tin holds (g or ml), so "400 g chopped tomatoes" and "1 tin" add up, and the list says "2 tins". */
  tin?: number
}

const foods: Record<string, Food> = {
  // Fruit and veg
  apple: { section: 'fruit-veg', gramsEach: 150 },
  avocado: { section: 'fruit-veg', gramsEach: 170 },
  banana: { section: 'fruit-veg', gramsEach: 120 },
  'baby potatoes': { section: 'fruit-veg' },
  'baby spinach': { section: 'fruit-veg' },
  'baking potato': { section: 'fruit-veg', plural: 'baking potatoes', gramsEach: 250 },
  blueberries: { section: 'fruit-veg' },
  broccoli: { section: 'fruit-veg', plural: 'broccoli', gramsEach: 350 },
  'butternut squash': { section: 'fruit-veg', plural: 'butternut squashes', gramsEach: 1000 },
  carrot: { section: 'fruit-veg', gramsEach: 80 },
  'celery stick': { section: 'fruit-veg', gramsEach: 40 },
  'cherry tomatoes': { section: 'fruit-veg' },
  coriander: { section: 'fruit-veg', plural: 'coriander' },
  cucumber: { section: 'fruit-veg', gramsEach: 300 },
  'fresh ginger': { section: 'fruit-veg' },
  garlic: { section: 'fruit-veg', plural: 'garlic' },
  'garlic clove': { section: 'fruit-veg', gramsEach: 5 },
  'green beans': { section: 'fruit-veg' },
  lemon: { section: 'fruit-veg', gramsEach: 100 },
  lime: { section: 'fruit-veg', gramsEach: 70 },
  'little gem lettuce': { section: 'fruit-veg', plural: 'little gem lettuces' },
  mushrooms: { section: 'fruit-veg' },
  onion: { section: 'fruit-veg', gramsEach: 150 },
  potato: { section: 'fruit-veg', plural: 'potatoes', gramsEach: 200 },
  'red onion': { section: 'fruit-veg', gramsEach: 150 },
  'red pepper': { section: 'fruit-veg', gramsEach: 150 },
  'spring onion': { section: 'fruit-veg', gramsEach: 15 },
  'sweet potato': { section: 'fruit-veg', plural: 'sweet potatoes', gramsEach: 250 },
  tomato: { section: 'fruit-veg', plural: 'tomatoes', gramsEach: 100 },

  // Meat and fish
  'beef mince': { section: 'meat-fish' },
  'beef stir-fry strips': { section: 'meat-fish' },
  'chicken breast': { section: 'meat-fish', gramsEach: 150 },
  'chicken thigh': { section: 'meat-fish' },
  'salmon fillet': { section: 'meat-fish', gramsEach: 120 },
  'turkey mince': { section: 'meat-fish' },
  'white fish fillet': { section: 'meat-fish', gramsEach: 140 },

  // Dairy, eggs and chilled
  butter: { section: 'dairy-chilled' },
  cheddar: { section: 'dairy-chilled' },
  egg: { section: 'dairy-chilled', gramsEach: 60 },
  feta: { section: 'dairy-chilled' },
  'firm tofu': { section: 'dairy-chilled' },
  'greek yogurt': { section: 'dairy-chilled' },
  halloumi: { section: 'dairy-chilled' },
  hummus: { section: 'dairy-chilled' },
  milk: { section: 'dairy-chilled' },
  mozzarella: { section: 'dairy-chilled' },
  parmesan: { section: 'dairy-chilled' },
  'single cream': { section: 'dairy-chilled' },
  'soured cream': { section: 'dairy-chilled' },
  'soya milk': { section: 'dairy-chilled' },

  // Bread
  'sliced bread': { section: 'bakery' },
  flatbread: { section: 'bakery' },
  'tortilla wrap': { section: 'bakery' },

  // Tins and jars
  chickpeas: { section: 'tins', tin: 400 },
  'black beans': { section: 'tins', tin: 400 },
  'black olives': { section: 'tins' },
  'cannellini beans': { section: 'tins', tin: 400 },
  'chopped tomatoes': { section: 'tins', tin: 400 },
  'coconut milk': { section: 'tins', tin: 400 },
  passata: { section: 'tins' },
  'tinned sweetcorn': { section: 'tins' },
  'tinned tuna': { section: 'tins' },

  // Rice, pasta and dry food
  'basmati rice': { section: 'dry-food', gramsPerCup: 185 },
  'baking powder': { section: 'dry-food' },
  'chia seeds': { section: 'dry-food' },
  cornflour: { section: 'dry-food' },
  'dried chickpeas': { section: 'dry-food', gramsPerCup: 200 },
  'caster sugar': { section: 'dry-food', gramsPerCup: 200 },
  'cocoa powder': { section: 'dry-food' },
  couscous: { section: 'dry-food', gramsPerCup: 175 },
  'dried noodles': { section: 'dry-food' },
  'egg noodles': { section: 'dry-food' },
  granola: { section: 'dry-food' },
  'pitted dates': { section: 'dry-food' },
  penne: { section: 'dry-food' },
  'plain flour': { section: 'dry-food', gramsPerCup: 125 },
  'pumpkin seeds': { section: 'dry-food' },
  raisins: { section: 'dry-food', gramsPerCup: 145 },
  'red lentils': { section: 'dry-food', gramsPerCup: 190 },
  'risotto rice': { section: 'dry-food', gramsPerCup: 200 },
  'rolled oats': { section: 'dry-food', gramsPerCup: 90 },
  'self-raising flour': { section: 'dry-food', gramsPerCup: 125 },
  'small pasta shapes': { section: 'dry-food' },
  spaghetti: { section: 'dry-food' },

  // Oils, sauces and spreads
  'curry paste': { section: 'oils-sauces' },
  'green pesto': { section: 'oils-sauces' },
  honey: { section: 'oils-sauces' },
  'maple syrup': { section: 'oils-sauces' },
  mayonnaise: { section: 'oils-sauces' },
  'olive oil': { section: 'oils-sauces' },
  'peanut butter': { section: 'oils-sauces' },
  'soy sauce': { section: 'oils-sauces' },
  'sweet chilli sauce': { section: 'oils-sauces' },
  'thai green curry paste': { section: 'oils-sauces' },
  'tomato purée': { section: 'oils-sauces' },
  'vegetable oil': { section: 'oils-sauces' },
  'vanilla extract': { section: 'oils-sauces' },

  // Herbs, spices and stock
  'black pepper': { section: 'herbs-spices' },
  'chilli flakes': { section: 'herbs-spices' },
  'chilli powder': { section: 'herbs-spices' },
  'dried mixed herbs': { section: 'herbs-spices' },
  'dried oregano': { section: 'herbs-spices' },
  'fajita seasoning': { section: 'herbs-spices' },
  'ground cinnamon': { section: 'herbs-spices' },
  'ground cumin': { section: 'herbs-spices' },
  'ground turmeric': { section: 'herbs-spices' },
  salt: { section: 'herbs-spices' },
  'smoked paprika': { section: 'herbs-spices' },
  'vegetable stock cube': { section: 'herbs-spices' },
  'vegetable stock': { section: 'herbs-spices' },
  'chicken stock': { section: 'herbs-spices' },

  // Frozen
  'frozen berries': { section: 'frozen' },
  'frozen peas': { section: 'frozen' },
}

/**
 * Other ways recipes say a food we know, so they're added together on the list: "garbanzo beans" are
 * chickpeas, "medium curry paste" is curry paste. Spoonacular's (American) names are here too.
 */
const sameAs: Record<string, string> = {
  'canned tomatoes': 'chopped tomatoes',
  'tinned tomatoes': 'chopped tomatoes',
  'tinned chopped tomatoes': 'chopped tomatoes',
  'canned chopped tomatoes': 'chopped tomatoes',
  'diced tomatoes': 'chopped tomatoes',
  'canned diced tomatoes': 'chopped tomatoes',
  'garbanzo beans': 'chickpeas',
  'canned chickpeas': 'chickpeas',
  'tinned chickpeas': 'chickpeas',
  'clove garlic': 'garlic clove',
  'cloves garlic': 'garlic clove',
  'garlic cloves': 'garlic clove',
  'medium curry paste': 'curry paste',
  'mild curry paste': 'curry paste',
  'grated parmesan': 'parmesan',
  'parmesan cheese': 'parmesan',
  'scallion': 'spring onion',
  'green onion': 'spring onion',
  'red bell pepper': 'red pepper',
  'extra virgin olive oil': 'olive oil',
  'ground beef': 'beef mince',
  'minced beef': 'beef mince',
  'boneless skinless chicken breast': 'chicken breast',
  'boneless skinless chicken thigh': 'chicken thigh',
  'kosher salt': 'salt',
  'sea salt': 'salt',
  'ground black pepper': 'black pepper',
  'ginger': 'fresh ginger',
  'yellow onion': 'onion',
  'brown onion': 'onion',
  'lemons': 'lemon',
  'limes': 'lime',
  'cilantro': 'coriander',
  'fresh cilantro': 'coriander',
  'pitted black olives': 'black olives',
  'soy milk': 'soya milk',
  'soymilk': 'soya milk',
  'cornstarch': 'cornflour',
  'corn starch': 'cornflour',
  'ground turkey': 'turkey mince',
  'minced turkey': 'turkey mince',
  'tofu': 'firm tofu',
  'extra firm tofu': 'firm tofu',
  'pesto': 'green pesto',
  'basil pesto': 'green pesto',
  'green thai curry paste': 'thai green curry paste',
  'red pepper flakes': 'chilli flakes',
  'crushed red pepper flakes': 'chilli flakes',
  'chili flakes': 'chilli flakes',
  'chili powder': 'chilli powder',
  'canned black beans': 'black beans',
  'tinned black beans': 'black beans',
  'canned cannellini beans': 'cannellini beans',
  'white beans': 'cannellini beans',
  'tomato passata': 'passata',
  'pure vanilla extract': 'vanilla extract',
  'celery': 'celery stick',
  'celery stalk': 'celery stick',
  'pepitas': 'pumpkin seeds',
  'russet potato': 'baking potato',
  'cod fillet': 'white fish fillet',
  'haddock fillet': 'white fish fillet',
}

/** Words that say how a food is prepared, not what it is: "finely chopped onion" is onion. */
const preparedAs = new Set(['fresh', 'chopped', 'diced', 'minced', 'sliced', 'grated', 'finely', 'roughly', 'large', 'medium', 'small', 'ripe', 'peeled'])

/** A food we know by this name, or by its one-of form: "eggs" → "egg", "tomatoes" → "tomato". */
function knownAs(name: string): string | null {
  for (const form of [name, name.replace(/es$/, ''), name.replace(/s$/, '')]) {
    const k = sameAs[form] ?? form
    if (foods[k]) return k
  }
  return null
}

/**
 * The name we file a food under, so the same food from different recipes ends up on one line and
 * matches the pantry: lower case, single spaces, no notes in brackets or after a comma
 * ("chickpeas (1 tin), drained" → "chickpeas"), and the name we know it by
 * ("garlic cloves" → "garlic clove", "finely chopped onion" → "onion"). Foods we don't know keep their name.
 */
export function foodKey(name: string) {
  const simple = name.trim().toLowerCase().replace(/\s+/g, ' ')
  const plain =
    simple
      .replace(/\([^)]*\)/g, ' ')
      .split(',')[0]
      .replace(/\s+/g, ' ')
      .trim() || simple
  const known = knownAs(plain)
  if (known) return known
  // Take off how it's prepared, a word at a time, as long as what's left is a food we know.
  const words = plain.split(' ')
  for (let i = 1; i < words.length && preparedAs.has(words[i - 1]); i++) {
    const rest = knownAs(words.slice(i).join(' '))
    if (rest) return rest
  }
  return plain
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
  const known = foods[key]
  if (known?.plural && name.trim().toLowerCase() === key) return known.plural
  // Already plural: recipes often say "2 garlic cloves" or "3 eggs", filed as "garlic clove" and "egg".
  if (known && name.trim().toLowerCase().replace(/\s+/g, ' ') !== key) return name
  if (/(s|sh|ch|x)$/.test(name)) return `${name}es`
  return `${name}s`
}
