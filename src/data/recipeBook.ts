// Every recipe the planner can pick from, in one shape: what it's called, which meals it suits,
// what diets it fits, roughly how much protein a portion has, what it needs in the kitchen, and
// what goes into it. Plans, the shopping list, cook mode and Tonight all look recipes up here.
//
// Two kinds of recipe live here for now:
// - My recipes: the ones you added yourself (ownRecipes.ts), then the starter recipes
//   (starterRecipes.ts) minus any you've deleted (myRecipes.ts).
// - Forkcast's own suggestions: the made-up recipes we've had since the first sample plan. They're
//   what "New ones" picks from until plans can use Spoonacular.
import type { Equipment } from './preferences'
import type { DietLabel } from './recipeRules'
import type { MealType } from './planner'
import { dishPhoto } from './dishPhotos'
import { deletedSamples } from './myRecipes'
import { isOnline, onlineRecipe } from './onlineRecipes'
import { allOwnRecipes, ownRecipe, type OwnRecipe } from './ownRecipes'
import { fullDiet, needsFrom } from './recipeRules'
import { sampleIngredients, type ListIngredient } from './sampleIngredients'
import { sampleSteps } from './sampleSteps'
import { starterRecipes, type StarterRecipe } from './starterRecipes'

export type { DietLabel } from './recipeRules'

export type PlanRecipe = {
  id: string
  name: string
  /** The meals it suits: most recipes suit one, some (a soup) suit lunch or dinner. */
  meals: MealType[]
  minutes: number
  /** How many people the amounts are for. */
  serves: number
  /** mine = in My recipes. new = a suggestion you haven't saved. */
  source: 'mine' | 'new'
  /** The diets it fits. Vegan always comes with Vegetarian and Dairy free too. */
  diet: DietLabel[]
  /** Roughly how many grams of protein in one portion. null when we don't know. */
  protein: number | null
  /** The kitchen equipment it can't be made without (Oven, Hob…). Pans and knives are assumed. */
  needs: Equipment[]
  ingredients: ListIngredient[]
  /** What to get out: pans, tins, the oven. */
  equipment: string[]
  steps: string[]
  /** Something to do ahead, like "Soak the chickpeas the night before". */
  prep?: string
  /** Web address of a photo of the dish, or null for the grey placeholder. */
  image: string | null
}

// --- Forkcast's own suggestions ---------------------------------------------------------------

type Suggestion = {
  id: string
  name: string
  meals: MealType[]
  minutes: number
  diet: DietLabel[]
  protein: number
  needs: Equipment[]
  prep?: string
}

const V: DietLabel = 'Vegetarian'
const VG: DietLabel = 'Vegan'
const GF: DietLabel = 'Gluten free'
const DF: DietLabel = 'Dairy free'

// Protein is a rough count per portion from the main ingredients, good enough to tell a
// high-protein meal from a light one. Never shown as an exact number.
const suggestions: Suggestion[] = [
  { id: 'porridge', name: 'Apple & cinnamon porridge', meals: ['breakfast'], minutes: 10, diet: [V], protein: 13, needs: ['Hob'] },
  { id: 'overnight-oats', name: 'Overnight oats with berries', meals: ['breakfast'], minutes: 5, diet: [V], protein: 17, needs: [], prep: 'Make it the night before' },
  { id: 'eggs-toast', name: 'Scrambled eggs on toast', meals: ['breakfast'], minutes: 10, diet: [V], protein: 19, needs: ['Hob'] },
  { id: 'yogurt-bowl', name: 'Yogurt, banana & granola', meals: ['breakfast'], minutes: 5, diet: [V], protein: 18, needs: [] },
  { id: 'shakshuka', name: 'Quick shakshuka', meals: ['breakfast'], minutes: 20, diet: [V, DF], protein: 17, needs: ['Hob'] },

  { id: 'lentil-soup', name: 'Red lentil soup', meals: ['lunch'], minutes: 30, diet: [VG, GF], protein: 13, needs: ['Hob'] },
  { id: 'chicken-wrap', name: 'Chicken & salad wraps', meals: ['lunch'], minutes: 15, diet: [DF], protein: 33, needs: ['Hob'] },
  { id: 'tuna-pasta', name: 'Tuna pasta salad', meals: ['lunch'], minutes: 20, diet: [DF], protein: 26, needs: ['Hob'] },
  { id: 'halloumi-bowl', name: 'Halloumi & couscous bowl', meals: ['lunch'], minutes: 20, diet: [V], protein: 32, needs: ['Hob'] },
  { id: 'cheese-toastie', name: 'Cheese & onion toastie', meals: ['lunch'], minutes: 10, diet: [V], protein: 19, needs: ['Hob'] },

  { id: 'hummus', name: 'Hummus & carrot sticks', meals: ['snacks'], minutes: 5, diet: [VG, GF], protein: 8, needs: [] },
  { id: 'energy-balls', name: 'Oat & date energy balls', meals: ['snacks'], minutes: 15, diet: [VG], protein: 5, needs: [] },
  { id: 'apple-pb', name: 'Apple & peanut butter', meals: ['snacks'], minutes: 5, diet: [VG, GF], protein: 5, needs: [] },
  { id: 'banana-bread', name: 'Easy banana bread', meals: ['snacks'], minutes: 60, diet: [V], protein: 4, needs: ['Oven'] },

  { id: 'curry', name: 'Chickpea & spinach curry', meals: ['dinner'], minutes: 70, diet: [VG, GF], protein: 15, needs: ['Hob'], prep: 'Soak the chickpeas the night before' },
  { id: 'stir-fry', name: 'Beef & broccoli stir-fry', meals: ['dinner'], minutes: 25, diet: [DF], protein: 38, needs: ['Hob'], prep: 'Move the beef to the fridge the night before' },
  { id: 'bolognese', name: 'Spaghetti bolognese', meals: ['dinner'], minutes: 40, diet: [], protein: 38, needs: ['Hob'] },
  { id: 'salmon', name: 'Lemon salmon with potatoes', meals: ['dinner'], minutes: 30, diet: [GF, DF], protein: 30, needs: ['Oven', 'Hob'] },
  { id: 'chicken-tray', name: 'Chicken & veg traybake', meals: ['dinner'], minutes: 45, diet: [GF, DF], protein: 40, needs: ['Oven'] },
  { id: 'risotto', name: 'Mushroom risotto', meals: ['dinner'], minutes: 35, diet: [V, GF], protein: 12, needs: ['Hob'] },
  { id: 'fajitas', name: 'Chicken fajitas', meals: ['dinner'], minutes: 25, diet: [], protein: 42, needs: ['Hob'] },
  { id: 'dal', name: 'Spinach dal with rice', meals: ['dinner'], minutes: 30, diet: [VG, GF], protein: 22, needs: ['Hob'] },
]

function fromSuggestion(s: Suggestion): PlanRecipe {
  const { serves, ingredients } = sampleIngredients[s.id]
  const { equipment, steps } = sampleSteps[s.id]
  return { ...s, diet: fullDiet(s.diet), serves, source: 'new', ingredients, equipment, steps, image: dishPhoto(s.id)?.src ?? null }
}

/** Forkcast's own suggestions: what "New ones" picks from. */
export const suggestedRecipes: PlanRecipe[] = suggestions.map(fromSuggestion)

// --- Starter recipes (in My recipes) ----------------------------------------------------------

/** Plans refer to a starter recipe as "starter:" and its slug. */
export const STARTER = 'starter:'

// Starter recipes say what diets they fit but not the rest, so it's written down here.
const starterExtras: Record<string, { protein: number; needs: Equipment[]; meals: MealType[]; prep?: string }> = {
  'chickpea-spinach-curry': { protein: 15, needs: ['Hob'], meals: ['dinner'], prep: 'Soak the chickpeas the night before' },
  'tomato-red-lentil-soup': { protein: 14, needs: ['Hob'], meals: ['lunch', 'dinner'] },
  'lemon-herb-chicken-traybake': { protein: 40, needs: ['Oven'], meals: ['dinner'] },
  'egg-fried-rice': { protein: 19, needs: ['Hob'], meals: ['dinner'] },
  'creamy-mushroom-pasta': { protein: 20, needs: ['Hob'], meals: ['dinner'] },
  // Added 11 Dec 2026
  'banana-oat-pancakes': { protein: 10, needs: ['Hob'], meals: ['breakfast'] },
  'avocado-egg-toast': { protein: 18, needs: ['Hob'], meals: ['breakfast'] },
  'berry-chia-pudding': { protein: 9, needs: [], meals: ['breakfast'], prep: 'Make it the night before' },
  'spinach-feta-omelette': { protein: 24, needs: ['Hob'], meals: ['breakfast'] },
  'greek-chickpea-salad': { protein: 17, needs: [], meals: ['lunch'] },
  'minestrone-soup': { protein: 12, needs: ['Hob'], meals: ['lunch', 'dinner'] },
  'cheesy-jacket-potatoes': { protein: 17, needs: ['Oven', 'Hob'], meals: ['lunch', 'dinner'] },
  'black-bean-quesadillas': { protein: 25, needs: ['Hob'], meals: ['lunch'] },
  'butternut-squash-soup': { protein: 6, needs: ['Oven', 'Hob'], meals: ['lunch'] },
  'chicken-noodle-soup': { protein: 38, needs: ['Hob'], meals: ['lunch', 'dinner'] },
  'crispy-roasted-chickpeas': { protein: 8, needs: ['Oven'], meals: ['snacks'] },
  'banana-oat-cookies': { protein: 4, needs: ['Oven'], meals: ['snacks'] },
  'guacamole-veg-sticks': { protein: 4, needs: [], meals: ['snacks'] },
  'sweet-potato-black-bean-chilli': { protein: 16, needs: ['Hob'], meals: ['dinner'] },
  'turkey-meatball-spaghetti': { protein: 40, needs: ['Hob'], meals: ['dinner'] },
  'thai-green-chicken-curry': { protein: 38, needs: ['Hob'], meals: ['dinner'] },
  'tofu-veg-noodles': { protein: 24, needs: ['Hob'], meals: ['dinner'] },
  'baked-fish-lemon-tomatoes': { protein: 30, needs: ['Oven'], meals: ['dinner'], prep: 'Move the fish to the fridge the night before, if it\'s frozen' },
  'lentil-shepherds-pie': { protein: 16, needs: ['Oven', 'Hob'], meals: ['dinner'] },
  'veggie-flatbread-pizzas': { protein: 22, needs: ['Oven'], meals: ['dinner'] },
  'pesto-pasta-tomatoes': { protein: 17, needs: ['Hob'], meals: ['dinner'] },
}

function fromStarter(r: StarterRecipe): PlanRecipe {
  const extra = starterExtras[r.slug]
  return {
    id: STARTER + r.slug,
    name: r.title,
    meals: extra?.meals ?? ['dinner'],
    minutes: r.minutes ?? 30,
    serves: r.serves ?? 2,
    source: 'mine',
    diet: fullDiet(r.diet),
    protein: extra?.protein ?? null,
    needs: extra?.needs ?? needsFrom(r.equipment),
    ingredients: r.ingredients.map(({ name, amount, unit }) => ({ name, amount, unit })),
    equipment: r.equipment,
    steps: r.steps,
    image: r.image,
    ...(extra?.prep ? { prep: extra.prep } : {}),
  }
}

const starters: PlanRecipe[] = starterRecipes.map(fromStarter)

// --- Recipes you added (in My recipes) -----------------------------------------------------------

/** Plans refer to a recipe you added as "own-…", the same as its web address. */
export const OWN = 'own-'

function fromOwn(r: OwnRecipe): PlanRecipe {
  return {
    id: r.id,
    name: r.title,
    meals: r.meals,
    minutes: r.minutes ?? 30,
    serves: r.serves,
    source: 'mine',
    diet: fullDiet(r.diet),
    protein: null,
    needs: r.needs,
    ingredients: r.ingredients.map(({ name, amount, unit }) => ({ name, amount, unit })),
    equipment: [],
    steps: r.steps,
    image: r.image,
    ...(r.prep ? { prep: r.prep } : {}),
  }
}

/**
 * Your recipes: the ones you added, newest first, then the starter recipes you haven't deleted.
 * Yours come first, so a plan uses them before the samples.
 */
export function myRecipes(): PlanRecipe[] {
  const deleted = deletedSamples()
  const own = allOwnRecipes()
    .filter((r) => !r.deleted)
    .sort((a, b) => b.added - a.added)
    .map(fromOwn)
  return [...own, ...starters.filter((r) => !deleted.includes(r.id.slice(STARTER.length)))]
}

// --- Looking recipes up -----------------------------------------------------------------------

const everything = new Map([...suggestedRecipes, ...starters].map((r) => [r.id, r]))

/**
 * Any recipe a plan might name. A deleted starter recipe is still found, so a plan made before
 * you deleted it keeps working.
 */
export function recipeById(id: string): PlanRecipe | undefined {
  if (id.startsWith(OWN)) {
    const own = ownRecipe(id)
    return own ? fromOwn(own) : undefined
  }
  return isOnline(id) ? onlineRecipe(id) : everything.get(id)
}

/** The recipes to pick from for one source: yours, Forkcast's suggestions, or both. */
export function recipesFrom(source: 'mine' | 'new'): PlanRecipe[] {
  return source === 'mine' ? myRecipes() : suggestedRecipes
}
