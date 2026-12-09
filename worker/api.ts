// Our own small server for the app. It answers /api/recipes so the browser never needs the Spoonacular key.
//   GET /api/recipes          popular recipes to start with
//   GET /api/recipes?q=curry  search
//   GET /api/recipes/123      one recipe, with ingredients and steps
//   GET /api/recipes/bulk?ids=1,2,3            several recipes at once (for a plan)
//   GET /api/plan-recipes?meal=dinner&diet=…   recipes that could go in a plan
//   GET /api/import?url=https://…              reads a recipe from a recipe website (no Spoonacular)
// Search and plan recipes take diet=Vegan,Gluten free and avoid=peanuts,mushrooms.
import { filtersFromParams, searchOptionsFromParams, type RecipeProblem } from '../src/data/recipes.ts'
import { importRecipe, ImportError, type ImportProblem } from './importRecipe.ts'
import { planCandidates, recipe, recipes, search, SpoonacularError } from './spoonacular.ts'

const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks']

/** Cloudflare's rate limiter (see "ratelimits" in wrangler.jsonc). Missing on a computer, where nothing is limited. */
export type RateLimiter = { limit(options: { key: string }): Promise<{ success: boolean }> }

export type Env = {
  /** Set in Cloudflare as a secret (see docs/deployment.md). Never in a file. */
  SPOONACULAR_API_KEY?: string
  /**
   * How often one visitor may ask for something that costs Spoonacular points, or read a recipe link.
   * Answers we already have (kept for an hour) don't count. It stops one person, or a script, using up
   * the whole day's free allowance for everyone.
   */
  RECIPE_LIMIT?: RateLimiter
}

/** Who's asking, for the rate limit: their internet address, as Cloudflare sees it. */
function visitor(request: Request): string {
  return request.headers.get('cf-connecting-ip') ?? 'unknown'
}

/** True when this visitor has asked too often in the last minute. Never blocks if the limiter itself fails. */
async function tooMany(request: Request, env: Env): Promise<boolean> {
  if (!env.RECIPE_LIMIT) return false
  try {
    const { success } = await env.RECIPE_LIMIT.limit({ key: visitor(request) })
    return !success
  } catch {
    return false
  }
}

/** Asked too often: wait a minute. Told apart from "today's allowance is used up" (limit). */
function slowDown(): Response {
  return new Response(JSON.stringify({ problem: 'unavailable', detail: 'too-many' }), {
    status: 429,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '60' },
  })
}

/** Answers are kept for an hour, so looking at the same recipe twice doesn't use up the daily allowance. */
const KEEP_FOR_SECONDS = 60 * 60

// Cloudflare's shared cache. It doesn't exist when running on a computer, so everything works without it.
type EdgeCache = { match(r: Request): Promise<Response | undefined>; put(r: Request, res: Response): Promise<void> }
function edgeCache(): EdgeCache | undefined {
  return (globalThis as { caches?: { default?: EdgeCache } }).caches?.default
}

const statusFor: Record<RecipeProblem, number> = {
  'not-set-up': 503,
  limit: 429,
  'not-found': 404,
  unavailable: 502,
}

function json(body: unknown, status = 200, cacheSeconds = 0): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cacheSeconds ? `public, max-age=${cacheSeconds}` : 'no-store',
    },
  })
}

function problem(p: RecipeProblem, detail?: string): Response {
  return json(detail ? { problem: p, detail } : { problem: p }, statusFor[p])
}

/** Returns a response for /api/... addresses, or null for anything else (the app's own pages). */
export async function handleApi(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url)
  if (!url.pathname.startsWith('/api/')) return null
  if (request.method !== 'GET') return json({ problem: 'not-found' }, 405)

  // Reading a recipe from a link needs no Spoonacular key, and uses none of its points.
  if (url.pathname.replace(/\/$/, '') === '/api/import') {
    if (await tooMany(request, env)) return slowDown()
    return importFromLink(url.searchParams.get('url') ?? '')
  }

  const match = url.pathname.match(/^\/api\/(recipes|plan-recipes)(?:\/(\d+|bulk))?\/?$/)
  if (!match || (match[1] === 'plan-recipes' && match[2])) return problem('not-found')
  const meal = url.searchParams.get('meal') ?? ''
  if (match[1] === 'plan-recipes' && !MEALS.includes(meal)) return problem('not-found')
  const ids =
    match[2] === 'bulk'
      ? [...new Set((url.searchParams.get('ids') ?? '').split(',').map(Number))].filter((n) => Number.isInteger(n) && n > 0).slice(0, 30)
      : []
  if (match[2] === 'bulk' && !ids.length) return problem('not-found')

  const apiKey = env.SPOONACULAR_API_KEY?.trim()
  if (!apiKey) return problem('not-set-up', 'key-missing')

  const cache = edgeCache()
  const cacheKey = new Request(url.toString(), { method: 'GET' })
  const cached = await cache?.match(cacheKey)
  if (cached) return cached
  // Only questions that would reach Spoonacular count towards the limit.
  if (await tooMany(request, env)) return slowDown()

  try {
    const filters = filtersFromParams(url.searchParams)
    const data =
      match[1] === 'plan-recipes'
        ? await planCandidates(meal, filters, apiKey)
        : match[2] === 'bulk'
          ? await recipes(ids, apiKey)
          : match[2]
            ? await recipe(Number(match[2]), apiKey)
            : await search((url.searchParams.get('q') ?? '').trim().slice(0, 100), apiKey, filters, searchOptionsFromParams(url.searchParams))
    const response = json(data, 200, KEEP_FOR_SECONDS)
    await cache?.put(cacheKey, response.clone())
    return response
  } catch (error) {
    if (error instanceof SpoonacularError) return problem(error.problem, error.detail)
    return problem('unavailable')
  }
}

const importStatus: Record<ImportProblem, number> = { 'bad-link': 400, unreachable: 502, 'not-a-recipe': 422 }

async function importFromLink(link: string): Promise<Response> {
  if (!link || link.length > 2000) return json({ problem: 'bad-link' }, 400)
  try {
    return json(await importRecipe(link))
  } catch (error) {
    const p: ImportProblem = error instanceof ImportError ? error.problem : 'unreachable'
    return json({ problem: p }, importStatus[p])
  }
}
