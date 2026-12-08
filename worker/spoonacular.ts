// Talks to Spoonacular and turns its answers into Forkcast's own simpler recipe shape.
// Runs on our server only, so the key never reaches the browser.
import { RESULTS_PER_PAGE, type Filters, type Ingredient, type PlanCandidate, type Recipe, type RecipeProblem, type RecipeSummary, type SearchOptions } from '../src/data/recipes.ts'

const BASE = 'https://api.spoonacular.com'

/** How many results one search returns. Each result uses a little of the free daily allowance. */
export const RESULTS_PER_SEARCH = RESULTS_PER_PAGE

type SpoonacularMeasure = { amount?: number; unitShort?: string }
type SpoonacularIngredient = {
  name?: string
  nameClean?: string | null
  original?: string
  amount?: number
  unit?: string
  measures?: { metric?: SpoonacularMeasure }
}
type SpoonacularStep = { step?: string; equipment?: { name?: string }[] }
type SpoonacularRecipe = {
  id: number
  title?: string
  image?: string | null
  readyInMinutes?: number | null
  servings?: number | null
  diets?: string[]
  vegetarian?: boolean
  vegan?: boolean
  glutenFree?: boolean
  dairyFree?: boolean
  sourceName?: string | null
  sourceUrl?: string | null
  extendedIngredients?: SpoonacularIngredient[]
  analyzedInstructions?: { steps?: SpoonacularStep[] }[]
  nutrition?: { nutrients?: { name?: string; amount?: number; unit?: string }[] }
}

export class SpoonacularError extends Error {
  readonly problem: RecipeProblem
  /** Extra detail for us when something's wrong, like "the key was refused". Not shown to users. */
  readonly detail?: string
  constructor(problem: RecipeProblem, detail?: string) {
    super(problem)
    this.problem = problem
    this.detail = detail
  }
}

async function call(path: string, params: Record<string, string>, apiKey: string): Promise<unknown> {
  const url = new URL(path, BASE)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  // The key goes in a header, not the address, so it never shows up in logs.
  const response = await fetch(url, { headers: { 'x-api-key': apiKey } })
  if (response.ok) return response.json()
  if (response.status === 402) throw new SpoonacularError('limit') // today's free allowance is used up
  if (response.status === 401) throw new SpoonacularError('not-set-up', 'key-refused') // the key is wrong or was replaced
  if (response.status === 404) throw new SpoonacularError('not-found')
  throw new SpoonacularError('unavailable')
}

const intoleranceFor: Record<string, string[]> = {
  nuts: ['peanut', 'tree nut'],
  nut: ['peanut', 'tree nut'],
  peanut: ['peanut'],
  peanuts: ['peanut'],
  'tree nuts': ['tree nut'],
  dairy: ['dairy'],
  lactose: ['dairy'],
  gluten: ['gluten'],
  wheat: ['wheat'],
  egg: ['egg'],
  eggs: ['egg'],
  fish: ['seafood'],
  seafood: ['seafood', 'shellfish'],
  shellfish: ['shellfish'],
  soy: ['soy'],
  soya: ['soy'],
  sesame: ['sesame'],
}

/** Your diet and foods to avoid, in the words Spoonacular's search understands. */
export function filterParams(f: Filters): Record<string, string> {
  const params: Record<string, string> = {}
  const diet = f.diet.map((d) => d.toLowerCase())
  // Vegan already means vegetarian; Spoonacular reads a comma as "and".
  if (diet.includes('vegan')) params.diet = 'vegan'
  else if (diet.includes('vegetarian')) params.diet = 'vegetarian'
  const intolerances = new Set<string>()
  if (diet.includes('gluten free')) intolerances.add('gluten')
  if (diet.includes('dairy free')) intolerances.add('dairy')
  // Allergies Spoonacular knows by name are safer as intolerances: "nuts" leaves out peanut butter too.
  for (const thing of f.avoid) for (const i of intoleranceFor[thing.toLowerCase()] ?? []) intolerances.add(i)
  if (intolerances.size) params.intolerances = [...intolerances].join(',')
  if (f.avoid.length) params.excludeIngredients = f.avoid.join(',')
  return params
}

export async function search(
  query: string,
  apiKey: string,
  filters: Filters = { diet: [], avoid: [] },
  options: SearchOptions = {},
): Promise<RecipeSummary[]> {
  const params: Record<string, string> = {
    number: String(RESULTS_PER_SEARCH),
    addRecipeInformation: 'true',
    // Forkcast always shows exact steps, so skip recipes that don't have them.
    instructionsRequired: 'true',
    ...filterParams(filters),
  }
  if (query) params.query = query
  else params.sort = 'popularity'
  if (options.meal && mealTypes[options.meal]) params.type = mealTypes[options.meal]
  if (options.maxMinutes) params.maxReadyTime = String(options.maxMinutes)
  if (options.offset) params.offset = String(options.offset)
  const body = (await call('/recipes/complexSearch', params, apiKey)) as { results?: SpoonacularRecipe[] }
  return (body.results ?? []).map(toSummary)
}

/** How many recipes to look at when filling a plan: plenty to choose from, without using much of the allowance. */
export const CANDIDATES_PER_MEAL = 20

/** Spoonacular's names for our meals. */
const mealTypes: Record<string, string> = { breakfast: 'breakfast', lunch: 'main course', dinner: 'main course', snacks: 'snack' }

/**
 * Recipes that could go in a plan for one meal: they already fit your diet and foods to avoid.
 * Each comes with its protein and the equipment its steps use, so the app can pick.
 * Only the summary: the full recipe is fetched when it's needed (see `recipes`).
 */
export async function planCandidates(meal: string, filters: Filters, apiKey: string): Promise<PlanCandidate[]> {
  const params: Record<string, string> = {
    number: String(CANDIDATES_PER_MEAL),
    addRecipeInformation: 'true',
    addRecipeInstructions: 'true',
    addRecipeNutrition: 'true',
    instructionsRequired: 'true',
    sort: 'random',
    ...filterParams(filters),
  }
  if (mealTypes[meal]) params.type = mealTypes[meal]
  if (filters.minProtein) params.minProtein = String(filters.minProtein)
  const body = (await call('/recipes/complexSearch', params, apiKey)) as { results?: SpoonacularRecipe[] }
  return (body.results ?? []).map(toCandidate)
}

/** Several full recipes at once, which uses less of the daily allowance than one at a time. */
export async function recipes(ids: number[], apiKey: string): Promise<Recipe[]> {
  if (!ids.length) return []
  const body = (await call('/recipes/informationBulk', { ids: ids.join(','), includeNutrition: 'false' }, apiKey)) as SpoonacularRecipe[]
  return (Array.isArray(body) ? body : []).map(toRecipe)
}

export async function recipe(id: number, apiKey: string): Promise<Recipe> {
  const body = (await call(`/recipes/${id}/information`, { includeNutrition: 'false' }, apiKey)) as SpoonacularRecipe
  return toRecipe(body)
}

const dietNames: Record<string, string> = {
  vegan: 'Vegan',
  vegetarian: 'Vegetarian',
  'lacto ovo vegetarian': 'Vegetarian',
  'gluten free': 'Gluten free',
  'dairy free': 'Dairy free',
  pescatarian: 'Pescatarian',
}

/** Turns Spoonacular's diet list into a few short, friendly labels, most specific first. */
export function dietLabels(r: SpoonacularRecipe): string[] {
  const labels = new Set<string>()
  for (const d of r.diets ?? []) {
    const name = dietNames[d.toLowerCase()]
    if (name) labels.add(name)
  }
  if (r.vegan) labels.add('Vegan')
  else if (r.vegetarian) labels.add('Vegetarian')
  if (r.glutenFree) labels.add('Gluten free')
  if (r.dairyFree) labels.add('Dairy free')
  // "Vegan" already says "Vegetarian".
  if (labels.has('Vegan')) labels.delete('Vegetarian')
  return [...labels]
}

export function toSummary(r: SpoonacularRecipe): RecipeSummary {
  return {
    id: r.id,
    title: (r.title ?? 'Untitled recipe').trim(),
    image: r.image || null,
    minutes: r.readyInMinutes ?? null,
    serves: r.servings ?? null,
    diet: dietLabels(r),
  }
}

/** Rounds to something you'd write on a card: 2, 0.5, 250, 1.25. */
function tidy(n: number): number {
  if (n >= 10) return Math.round(n)
  return Math.round(n * 100) / 100
}

/** Metric where we can (the shopping list adds things up in grams), Spoonacular's own wording otherwise. */
export function toIngredient(i: SpoonacularIngredient): Ingredient {
  const name = (i.nameClean || i.name || '').trim()
  const metric = i.measures?.metric
  if (metric?.amount && name) {
    const amount = tidy(metric.amount)
    const unit = (metric.unitShort ?? '').trim()
    return { text: [amount, unit, name].filter(Boolean).join(' '), name, amount, unit }
  }
  return { text: (i.original ?? name).trim(), name, amount: i.amount ?? null, unit: (i.unit ?? '').trim() }
}

function stepsAndEquipment(r: SpoonacularRecipe) {
  const steps: string[] = []
  const equipment = new Set<string>()
  for (const part of r.analyzedInstructions ?? []) {
    for (const s of part.steps ?? []) {
      const text = s.step?.trim()
      if (text) steps.push(text)
      for (const e of s.equipment ?? []) if (e.name) equipment.add(e.name)
    }
  }
  return { steps, equipment: [...equipment] }
}

/** Grams of protein in one portion, from Spoonacular's nutrition, or null when it doesn't say. */
export function proteinOf(r: SpoonacularRecipe): number | null {
  const p = r.nutrition?.nutrients?.find((n) => n.name?.toLowerCase() === 'protein')
  return typeof p?.amount === 'number' ? Math.round(p.amount) : null
}

export function toCandidate(r: SpoonacularRecipe): PlanCandidate {
  return { ...toSummary(r), protein: proteinOf(r), equipment: stepsAndEquipment(r).equipment }
}

export function toRecipe(r: SpoonacularRecipe): Recipe {
  const { steps, equipment } = stepsAndEquipment(r)
  return {
    ...toSummary(r),
    ingredients: (r.extendedIngredients ?? []).map(toIngredient).filter((i) => i.text),
    steps,
    equipment,
    source: r.sourceUrl ? { name: r.sourceName || 'the original recipe', url: r.sourceUrl } : null,
  }
}
