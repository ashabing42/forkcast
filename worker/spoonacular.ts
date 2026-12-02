// Talks to Spoonacular and turns its answers into Forkcast's own simpler recipe shape.
// Runs on our server only, so the key never reaches the browser.
import type { Ingredient, Recipe, RecipeProblem, RecipeSummary } from '../src/data/recipes.ts'

const BASE = 'https://api.spoonacular.com'

/** How many results one search returns. Each result uses a little of the free daily allowance. */
export const RESULTS_PER_SEARCH = 12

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

export async function search(query: string, apiKey: string): Promise<RecipeSummary[]> {
  const params: Record<string, string> = {
    number: String(RESULTS_PER_SEARCH),
    addRecipeInformation: 'true',
    // Forkcast always shows exact steps, so skip recipes that don't have them.
    instructionsRequired: 'true',
  }
  if (query) params.query = query
  else params.sort = 'popularity'
  const body = (await call('/recipes/complexSearch', params, apiKey)) as { results?: SpoonacularRecipe[] }
  return (body.results ?? []).map(toSummary)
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

export function toRecipe(r: SpoonacularRecipe): Recipe {
  const steps: string[] = []
  const equipment = new Set<string>()
  for (const part of r.analyzedInstructions ?? []) {
    for (const s of part.steps ?? []) {
      const text = s.step?.trim()
      if (text) steps.push(text)
      for (const e of s.equipment ?? []) if (e.name) equipment.add(e.name)
    }
  }
  return {
    ...toSummary(r),
    ingredients: (r.extendedIngredients ?? []).map(toIngredient).filter((i) => i.text),
    steps,
    equipment: [...equipment],
    source: r.sourceUrl ? { name: r.sourceName || 'the original recipe', url: r.sourceUrl } : null,
  }
}
