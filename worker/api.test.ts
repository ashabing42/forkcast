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
})
