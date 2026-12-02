// Real recipes, from Spoonacular. The app never talks to Spoonacular directly: it asks our own
// little server (worker/ in this repo) at /api/recipes, which keeps the Spoonacular key hidden.

/** One recipe in a list of results: just enough to choose from. */
export type RecipeSummary = {
  id: number
  title: string
  /** Web address of a photo, or null when there isn't one. */
  image: string | null
  minutes: number | null
  serves: number | null
  /** Short diet labels, like "Vegan". */
  diet: string[]
}

export type Ingredient = {
  /** What to show, metric where possible: "200 g onion". */
  text: string
  name: string
  amount: number | null
  unit: string
}

export type Recipe = RecipeSummary & {
  ingredients: Ingredient[]
  steps: string[]
  equipment: string[]
  /** Where the recipe was first published, for credit. */
  source: { name: string; url: string } | null
}

/** Why recipes couldn't be fetched. Each one gets its own friendly message on screen. */
export type RecipeProblem = 'not-set-up' | 'limit' | 'not-found' | 'unavailable'

export type ApiResult<T> = { ok: true; data: T } | { ok: false; problem: RecipeProblem }

async function getJson<T>(path: string): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, { headers: { accept: 'application/json' } })
    const body: unknown = await response.json().catch(() => null)
    if (response.ok) return { ok: true, data: body as T }
    const problem = (body as { problem?: RecipeProblem } | null)?.problem
    return { ok: false, problem: problem ?? 'unavailable' }
  } catch {
    // No signal, or our server didn't answer.
    return { ok: false, problem: 'unavailable' }
  }
}

/** Search for recipes. With no words, returns popular recipes to start with. */
export function searchRecipes(query: string): Promise<ApiResult<RecipeSummary[]>> {
  const words = query.trim()
  return getJson(words ? `/api/recipes?q=${encodeURIComponent(words)}` : '/api/recipes')
}

export function getRecipe(id: number): Promise<ApiResult<Recipe>> {
  return getJson(`/api/recipes/${id}`)
}
