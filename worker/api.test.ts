import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleApi } from './api.ts'

const KEY = 'test-key'
const get = (path: string, env = { SPOONACULAR_API_KEY: KEY }) =>
  handleApi(new Request(`https://forkcast.example${path}`), env)

function spoonacularAnswers(status: number, body: unknown = {}) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => vi.unstubAllGlobals())

describe('our recipe server', () => {
  it("leaves the app's own pages alone", async () => {
    expect(await get('/plan')).toBeNull()
  })

  it('says recipes are not set up when the key is missing', async () => {
    const response = await get('/api/recipes', {} as { SPOONACULAR_API_KEY: string })
    expect(response?.status).toBe(503)
    expect(await response?.json()).toEqual({ problem: 'not-set-up', detail: 'key-missing' })
  })

  it('searches Spoonacular with the key in a header, never in the address', async () => {
    const fetchMock = spoonacularAnswers(200, { results: [{ id: 1, title: 'Soup', readyInMinutes: 20 }] })
    const response = await get('/api/recipes?q=soup')
    expect(await response?.json()).toEqual([{ id: 1, title: 'Soup', image: null, minutes: 20, serves: null, diet: [] }])
    const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit]
    expect(url.toString()).toContain('query=soup')
    expect(url.toString()).not.toContain(KEY)
    expect(init.headers).toEqual({ 'x-api-key': KEY })
  })

  it('asks for popular recipes when there are no search words', async () => {
    const fetchMock = spoonacularAnswers(200, { results: [] })
    await get('/api/recipes')
    expect(String(fetchMock.mock.calls[0]?.[0 as never])).toContain('sort=popularity')
  })

  it('explains when the daily allowance is used up', async () => {
    spoonacularAnswers(402)
    const response = await get('/api/recipes/123')
    expect(response?.status).toBe(429)
    expect(await response?.json()).toEqual({ problem: 'limit' })
  })

  it("doesn't know other addresses", async () => {
    expect((await get('/api/nope'))?.status).toBe(404)
  })

  it('passes your diet and foods to avoid on to the search', async () => {
    const fetchMock = spoonacularAnswers(200, { results: [] })
    await get('/api/recipes?q=curry&diet=Vegan,Gluten%20free&avoid=nuts,mushrooms')
    const url = new URL(String(fetchMock.mock.calls[0]?.[0 as never]))
    expect(url.searchParams.get('diet')).toBe('vegan')
    expect(url.searchParams.get('intolerances')).toBe('gluten,peanut,tree nut')
    expect(url.searchParams.get('excludeIngredients')).toBe('nuts,mushrooms')
  })

  it('passes the meal, how quick and which page on to the search, and drops anything odd', async () => {
    const fetchMock = spoonacularAnswers(200, { results: [] })
    await get('/api/recipes?meal=breakfast&maxMinutes=30&offset=12')
    const url = new URL(String(fetchMock.mock.calls[0]?.[0 as never]))
    expect(url.searchParams.get('type')).toBe('breakfast')
    expect(url.searchParams.get('maxReadyTime')).toBe('30')
    expect(url.searchParams.get('offset')).toBe('12')

    await get('/api/recipes?meal=pudding&maxMinutes=-5&offset=abc')
    const odd = new URL(String(fetchMock.mock.calls[1]?.[0 as never]))
    expect(odd.searchParams.has('type')).toBe(false)
    expect(odd.searchParams.has('maxReadyTime')).toBe(false)
    expect(odd.searchParams.has('offset')).toBe(false)
  })

  it('finds recipes for a plan, with protein and equipment, for one meal', async () => {
    const fetchMock = spoonacularAnswers(200, {
      results: [
        {
          id: 5, title: 'Tofu bowl', readyInMinutes: 25, servings: 2, vegan: true,
          nutrition: { nutrients: [{ name: 'Protein', amount: 31.4, unit: 'g' }] },
          analyzedInstructions: [{ steps: [{ step: 'Fry.', equipment: [{ name: 'frying pan' }] }] }],
        },
      ],
    })
    const response = await get('/api/plan-recipes?meal=dinner&diet=Vegan&minProtein=25')
    expect(await response?.json()).toEqual([
      { id: 5, title: 'Tofu bowl', image: null, minutes: 25, serves: 2, diet: ['Vegan'], protein: 31, equipment: ['frying pan'] },
    ])
    const url = new URL(String(fetchMock.mock.calls[0]?.[0 as never]))
    expect(url.searchParams.get('type')).toBe('main course')
    expect(url.searchParams.get('minProtein')).toBe('25')
    expect(url.searchParams.get('diet')).toBe('vegan')
  })

  it('refuses plan recipes for a meal it does not know', async () => {
    expect((await get('/api/plan-recipes?meal=elevenses'))?.status).toBe(404)
  })

  it('fetches several recipes at once for a plan', async () => {
    const fetchMock = spoonacularAnswers(200, [{ id: 1, title: 'A' }, { id: 2, title: 'B' }])
    const response = await get('/api/recipes/bulk?ids=1,2,2,x')
    expect(((await response!.json()) as { id: number }[]).map((r: { id: number }) => r.id)).toEqual([1, 2])
    const url = new URL(String(fetchMock.mock.calls[0]?.[0 as never]))
    expect(url.pathname).toBe('/recipes/informationBulk')
    expect(url.searchParams.get('ids')).toBe('1,2')
  })
})

describe('the limit on how often one visitor can ask', () => {
  afterEach(() => vi.unstubAllGlobals())

  const limiter = (allow: boolean) => ({ limit: vi.fn(async () => ({ success: allow })) })
  const ask = (path: string, env: object) =>
    handleApi(new Request(`https://forkcast.example${path}`, { headers: { 'cf-connecting-ip': '203.0.113.7' } }), env)

  it('lets a visitor ask while they are under the limit, counting them by their address', async () => {
    spoonacularAnswers(200, { results: [] })
    const RECIPE_LIMIT = limiter(true)
    const response = await ask('/api/recipes?q=soup', { SPOONACULAR_API_KEY: KEY, RECIPE_LIMIT })
    expect(response?.status).toBe(200)
    expect(RECIPE_LIMIT.limit).toHaveBeenCalledWith({ key: '203.0.113.7' })
  })

  it('asks them to wait a minute when they ask too often, without calling Spoonacular', async () => {
    const fetchMock = spoonacularAnswers(200, { results: [] })
    const response = await ask('/api/recipes?q=soup', { SPOONACULAR_API_KEY: KEY, RECIPE_LIMIT: limiter(false) })
    expect(response?.status).toBe(429)
    expect(response?.headers.get('retry-after')).toBe('60')
    expect(await response?.json()).toEqual({ problem: 'unavailable', detail: 'too-many' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('limits reading recipe links too', async () => {
    const fetchMock = spoonacularAnswers(200, {})
    const response = await ask('/api/import?url=https://example.com/soup', { RECIPE_LIMIT: limiter(false) })
    expect(response?.status).toBe(429)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('never blocks anyone if the limiter itself breaks', async () => {
    spoonacularAnswers(200, { results: [] })
    const RECIPE_LIMIT = { limit: vi.fn(async () => Promise.reject(new Error('down'))) }
    expect((await ask('/api/recipes?q=soup', { SPOONACULAR_API_KEY: KEY, RECIPE_LIMIT }))?.status).toBe(200)
  })
})
