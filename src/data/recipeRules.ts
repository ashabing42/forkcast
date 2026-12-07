// Which recipes you can be offered, from what you told us in Settings (PRD 3.1 and 3.3).
//
// Hard rules, never broken: vegetarian, vegan, gluten free, dairy free, foods to leave out, and
// equipment you don't have. A recipe that breaks one is never suggested.
// A preference, followed where it can be: high protein. Plans pick high-protein recipes first and
// only use others when there aren't enough.
import type { MealType } from './planner'
import type { Diet, Equipment, Preferences } from './preferences'
import type { PlanRecipe } from './recipeBook'
import type { Filters } from './recipes'

/** The diets a recipe can fit. High protein isn't here: it's worked out from the protein. */
export type DietLabel = Exclude<Diet, 'High protein'>

/** Vegan food is vegetarian and dairy free too, even if the recipe only says "Vegan". */
export function fullDiet(diet: string[]): DietLabel[] {
  const out = new Set(diet.filter((d): d is DietLabel => ['Vegetarian', 'Vegan', 'Gluten free', 'Dairy free'].includes(d)))
  if (out.has('Vegan')) {
    out.add('Vegetarian')
    out.add('Dairy free')
  }
  return [...out]
}

/** Works out what a recipe needs from its "Get out" list: an oven, a pan on the hob, a microwave… */
export function needsFrom(equipment: string[]): Equipment[] {
  const text = equipment.join(' | ').toLowerCase()
  const needs = new Set<Equipment>()
  if (/\boven\b|roasting tin|baking (tray|sheet|dish)|loaf tin/.test(text)) needs.add('Oven')
  if (/saucepan|frying|\bwok\b|\bpot\b|skillet|\bpan\b|\bhob\b|stove/.test(text)) needs.add('Hob')
  if (/microwave/.test(text)) needs.add('Microwave')
  if (/air fryer/.test(text)) needs.add('Air fryer')
  if (/slow cooker|crock ?pot/.test(text)) needs.add('Slow cooker')
  if (/thermomix/.test(text)) needs.add('Thermomix')
  return [...needs]
}

/** The rules a plan was made with. Kept with the plan, so swaps follow the same rules. */
export type Rules = {
  diet: Diet[]
  /** Foods to leave out, in your own words: "peanuts, mushrooms". */
  avoid: string
  equipment: Equipment[]
}

export function rulesFrom(prefs: Pick<Preferences, 'diet' | 'avoid' | 'equipment'>): Rules {
  return { diet: [...prefs.diet], avoid: prefs.avoid, equipment: [...prefs.equipment] }
}

/** "peanuts, mushrooms and coriander" → ["peanuts", "mushrooms", "coriander"] */
export function avoidList(avoid: string): string[] {
  return avoid
    .toLowerCase()
    .split(/,|;|\/|\band\b|\bor\b|\n/)
    .map((s) => s.replace(/^\s*(no|not|without)\s+/, '').trim())
    .filter((s) => s.length >= 3)
}

// Words that stand for a group of foods, so "nuts" also leaves out peanut butter and almonds.
const families: Record<string, string[]> = {
  nut: ['peanut', 'almond', 'walnut', 'cashew', 'hazelnut', 'pecan', 'pistachio', 'macadamia', 'brazil nut', 'pine nut'],
  dairy: ['milk', 'butter', 'cheese', 'cheddar', 'parmesan', 'halloumi', 'mozzarella', 'feta', 'cream', 'yogurt', 'yoghurt'],
  lactose: ['milk', 'butter', 'cheese', 'cheddar', 'parmesan', 'halloumi', 'mozzarella', 'cream', 'yogurt', 'yoghurt'],
  gluten: ['flour', 'bread', 'pasta', 'penne', 'spaghetti', 'couscous', 'wrap', 'tortilla', 'soy sauce', 'granola', 'oats', 'noodle'],
  wheat: ['flour', 'bread', 'pasta', 'penne', 'spaghetti', 'couscous', 'wrap', 'tortilla', 'noodle'],
  fish: ['salmon', 'tuna', 'cod', 'haddock', 'mackerel', 'sardine', 'anchov', 'prawn', 'fish sauce'],
  shellfish: ['prawn', 'shrimp', 'crab', 'lobster', 'mussel', 'clam', 'scallop', 'squid'],
  seafood: ['salmon', 'tuna', 'cod', 'haddock', 'prawn', 'shrimp', 'crab', 'mussel', 'squid'],
  meat: ['beef', 'chicken', 'pork', 'lamb', 'bacon', 'ham', 'sausage', 'mince', 'turkey', 'chorizo'],
  pork: ['pork', 'bacon', 'ham', 'sausage', 'chorizo', 'pancetta'],
  egg: ['egg', 'mayonnaise'],
  soy: ['soy', 'soya', 'tofu', 'edamame'],
  sesame: ['sesame', 'tahini', 'hummus'],
}

/** "Mushrooms" → "mushroom", "tomatoes" → "tomato", "peanuts" → "peanut". */
function singular(word: string) {
  if (/oes$/.test(word)) return word.slice(0, -2)
  if (/[^s]s$/.test(word)) return word.slice(0, -1)
  return word
}

/** The words to look for in a recipe's ingredients for one thing you avoid. */
function wordsFor(thing: string): string[] {
  const one = singular(thing)
  const family = families[one] ?? families[thing] ?? []
  return [one, ...family]
}

/** The first food you avoid that this recipe uses, or null. */
export function avoidedIn(recipe: Pick<PlanRecipe, 'name' | 'ingredients'>, avoid: string): string | null {
  const things = avoidList(avoid)
  if (!things.length) return null
  const text = [recipe.name, ...recipe.ingredients.map((i) => i.name)].join(' | ').toLowerCase()
  for (const thing of things) {
    if (wordsFor(thing).some((w) => text.includes(w))) return thing
  }
  return null
}

/** Why you can't be offered this recipe, or null if it fits. */
export function breaksRules(recipe: PlanRecipe, rules: Rules): string | null {
  for (const d of rules.diet) {
    if (d === 'High protein') continue
    if (!recipe.diet.includes(d)) return `Not ${d.toLowerCase()}`
  }
  const missing = recipe.needs.find((e) => !rules.equipment.includes(e))
  if (missing) return `Needs ${missing === 'Hob' ? 'a hob' : `a ${missing.toLowerCase()}`}`
  const avoided = avoidedIn(recipe, rules.avoid)
  if (avoided) return `Has ${avoided}`
  return null
}

/** The least protein a high-protein portion has, by meal. Snacks and breakfasts are smaller. */
export const highProteinFrom: Record<MealType, number> = { breakfast: 15, lunch: 25, dinner: 25, snacks: 10 }

export function wantsHighProtein(rules: Rules) {
  return rules.diet.includes('High protein')
}

export function isHighProtein(recipe: Pick<PlanRecipe, 'protein'>, meal: MealType) {
  return recipe.protein !== null && recipe.protein >= highProteinFrom[meal]
}

/** What our server passes on to Spoonacular for a search or a plan. */
export function filtersFor(rules: Rules, meal?: MealType): Filters {
  const diet = rules.diet.filter((d) => d !== 'High protein')
  const filters: Filters = { diet, avoid: avoidList(rules.avoid) }
  return meal && wantsHighProtein(rules) ? { ...filters, minProtein: highProteinFrom[meal] } : filters
}
