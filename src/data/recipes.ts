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

/** One recipe that could go in a plan: the summary, plus what the planner needs to pick. */
export type PlanCandidate = RecipeSummary & {
  /** Grams of protein in one portion, or null when Spoonacular doesn't say. */
  protein: number | null
  /** The equipment its steps use: "oven", "frying pan". */
  equipment: string[]
}

/** Your diet and foods to avoid, as sent to our server. */
export type Filters = {
  /** "Vegetarian", "Gluten free"… */
  diet: string[]
  /** Foods to leave out: "peanuts", "mushrooms". */
  avoid: string[]
  /** Only for plans: the least protein a portion should have. */
  minProtein?: number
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

/** Diet, foods to avoid and protein as address parameters: "diet=Vegan&avoid=peanuts". */
export function filtersToParams(filters: Filters, params = new URLSearchParams()) {
  if (filters.diet.length) params.set('diet', filters.diet.join(','))
  if (filters.avoid.length) params.set('avoid', filters.avoid.join(','))
  if (filters.minProtein) params.set('minProtein', String(filters.minProtein))
  return params
}

/** The other way round, for our server. Anything odd is dropped. */
export function filtersFromParams(params: URLSearchParams): Filters {
  const list = (key: string) =>
    (params.get(key) ?? '')
      .split(',')
      .map((s) => s.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 10)
  const minProtein = Number(params.get('minProtein'))
  const filters: Filters = { diet: list('diet'), avoid: list('avoid') }
  return minProtein > 0 && minProtein < 200 ? { ...filters, minProtein: Math.round(minProtein) } : filters
}

/** How many recipes one search brings back. Each uses a little of Spoonacular's daily allowance. */
export const RESULTS_PER_PAGE = 12

/** The extra choices on Find new: which meal, how quick, and which page of results. */
export type SearchOptions = {
  /** breakfast, lunch, dinner or snacks */
  meal?: string
  /** Ready in this many minutes or less. */
  maxMinutes?: number
  /** Skip this many results: "Show more". */
  offset?: number
}

const SEARCH_MEALS = ['breakfast', 'lunch', 'dinner', 'snacks']

export function searchOptionsToParams(options: SearchOptions, params = new URLSearchParams()) {
  if (options.meal) params.set('meal', options.meal)
  if (options.maxMinutes) params.set('maxMinutes', String(options.maxMinutes))
  if (options.offset) params.set('offset', String(options.offset))
  return params
}

/** The other way round, for our server. Anything odd is dropped. */
export function searchOptionsFromParams(params: URLSearchParams): SearchOptions {
  const options: SearchOptions = {}
  const meal = params.get('meal') ?? ''
  if (SEARCH_MEALS.includes(meal)) options.meal = meal
  const maxMinutes = Number(params.get('maxMinutes'))
  if (Number.isInteger(maxMinutes) && maxMinutes > 0 && maxMinutes <= 240) options.maxMinutes = maxMinutes
  const offset = Number(params.get('offset'))
  if (Number.isInteger(offset) && offset > 0 && offset <= 900) options.offset = offset
  return options
}

/** Search for recipes that fit your diet. With no words, returns popular recipes to start with. */
export function searchRecipes(
  query: string,
  filters: Filters = { diet: [], avoid: [] },
  options: SearchOptions = {},
): Promise<ApiResult<RecipeSummary[]>> {
  const params = filtersToParams(filters)
  const words = query.trim()
  if (words) params.set('q', words)
  searchOptionsToParams(options, params)
  const qs = params.toString()
  return getJson(qs ? `/api/recipes?${qs}` : '/api/recipes')
}

/** Spoonacular recipes that could go in a plan for one meal, already fitting your diet. */
export function findPlanCandidates(meal: string, filters: Filters): Promise<ApiResult<PlanCandidate[]>> {
  const params = filtersToParams(filters)
  params.set('meal', meal)
  return getJson(`/api/plan-recipes?${params}`)
}

/** Several full recipes at once, by number. */
export function getRecipes(ids: number[]): Promise<ApiResult<Recipe[]>> {
  return getJson(`/api/recipes/bulk?ids=${ids.join(',')}`)
}

export function getRecipe(id: number): Promise<ApiResult<Recipe>> {
  return getJson(`/api/recipes/${id}`)
}

// --- Reading a recipe from a link (our own server, no Spoonacular) -------------------------------

/** What our server found on a recipe page, as text. The app reads the amounts (recipeText.ts). */
export type ImportedRecipe = {
  title: string
  serves: number | null
  minutes: number | null
  ingredients: string[]
  steps: string[]
  /** The page's category and keywords, which hint at the meal: "Breakfast", "Dinner". */
  mealHint: string
  image: string | null
  source: { name: string; url: string }
}

/** Why a link couldn't be read. Each one gets its own friendly message. */
export type ImportProblem = 'bad-link' | 'unreachable' | 'not-a-recipe'

export async function importFromLink(link: string): Promise<{ ok: true; data: ImportedRecipe } | { ok: false; problem: ImportProblem }> {
  try {
    const response = await fetch(`/api/import?url=${encodeURIComponent(link.trim())}`, { headers: { accept: 'application/json' } })
    const body: unknown = await response.json().catch(() => null)
    if (response.ok && body && typeof body === 'object' && 'title' in body) return { ok: true, data: body as ImportedRecipe }
    const problem = (body as { problem?: ImportProblem } | null)?.problem
    return { ok: false, problem: problem === 'bad-link' || problem === 'not-a-recipe' ? problem : 'unreachable' }
  } catch {
    return { ok: false, problem: 'unreachable' }
  }
}
