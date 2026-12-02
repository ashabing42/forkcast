// Our own small server for the app. It answers /api/recipes so the browser never needs the Spoonacular key.
//   GET /api/recipes          popular recipes to start with
//   GET /api/recipes?q=curry  search
//   GET /api/recipes/123      one recipe, with ingredients and steps
import type { RecipeProblem } from '../src/data/recipes.ts'
import { recipe, search, SpoonacularError } from './spoonacular.ts'

export type Env = {
  /** Set in Cloudflare as a secret (see docs/deployment.md). Never in a file. */
  SPOONACULAR_API_KEY?: string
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

  const match = url.pathname.match(/^\/api\/recipes(?:\/(\d+))?\/?$/)
  if (!match) return problem('not-found')

  const apiKey = env.SPOONACULAR_API_KEY?.trim()
  if (!apiKey) return problem('not-set-up', 'key-missing')

  const cache = edgeCache()
  const cacheKey = new Request(url.toString(), { method: 'GET' })
  const cached = await cache?.match(cacheKey)
  if (cached) return cached

  try {
    const data = match[1]
      ? await recipe(Number(match[1]), apiKey)
      : await search((url.searchParams.get('q') ?? '').trim().slice(0, 100), apiKey)
    const response = json(data, 200, KEEP_FOR_SECONDS)
    await cache?.put(cacheKey, response.clone())
    return response
  } catch (error) {
    if (error instanceof SpoonacularError) return problem(error.problem, error.detail)
    return problem('unavailable')
  }
}
