import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleApi } from './api.ts'
import { checkLink, durationMinutes, recipeFromPage, stepsFrom } from './importRecipe.ts'

const page = (data: unknown, extra = '') => `<!doctype html><html><head>
<meta property="og:site_name" content="Good Food Site">
<script type="application/ld+json">${JSON.stringify(data)}</script>${extra}</head><body>Hello</body></html>`

const curry = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebPage', name: 'Curry page' },
    {
      '@type': ['Recipe'],
      name: 'Chickpea &amp; spinach curry',
      recipeYield: ['4', '4 servings'],
      totalTime: 'PT1H5M',
      recipeCategory: 'Dinner, Main course',
      recipeIngredient: ['2 x 400g tins chickpeas', '1 tbsp <b>curry</b> paste'],
      recipeInstructions: [
        { '@type': 'HowToSection', name: 'For the curry', itemListElement: [{ '@type': 'HowToStep', text: 'Fry the onion.' }] },
        { '@type': 'HowToStep', text: 'Add the chickpeas &amp; simmer.' },
      ],
      image: { url: 'https://images.example/curry.jpg' },
    },
  ],
}

afterEach(() => vi.unstubAllGlobals())

describe('reading a recipe from a link', () => {
  it('finds the recipe in the page data, wherever it is', () => {
    const r = recipeFromPage(page(curry), new URL('https://www.goodfood.example/recipes/curry'))
    expect(r).toEqual({
      title: 'Chickpea & spinach curry',
      serves: 4,
      minutes: 65,
      ingredients: ['2 x 400g tins chickpeas', '1 tbsp curry paste'],
      steps: ['Fry the onion.', 'Add the chickpeas & simmer.'],
      mealHint: 'Dinner, Main course Chickpea & spinach curry',
      image: 'https://images.example/curry.jpg',
      source: { name: 'Good Food Site', url: 'https://www.goodfood.example/recipes/curry' },
    })
  })

  it('says when a page has no recipe', () => {
    expect(recipeFromPage('<html><body>Just a blog</body></html>', new URL('https://blog.example/'))).toBeNull()
    expect(recipeFromPage(page({ '@type': 'Article', name: 'News' }), new URL('https://blog.example/'))).toBeNull()
  })

  it('reads steps written as one block of text, and times in words', () => {
    expect(stepsFrom('<p>1. Boil the kettle.</p><p>2. Make the tea.</p>')).toEqual(['Boil the kettle.', 'Make the tea.'])
    expect(durationMinutes('PT45M')).toBe(45)
    expect(durationMinutes('1 hour 20 mins')).toBe(80)
    expect(durationMinutes('P0DT0H0M')).toBeNull()
  })

  it('only opens ordinary web addresses', () => {
    expect(checkLink('https://www.bbcgoodfood.com/recipes/x').hostname).toBe('www.bbcgoodfood.com')
    for (const bad of ['ftp://x.com/a', 'http://localhost/a', 'http://127.0.0.1/a', 'http://192.168.1.2/', 'http://10.0.0.1/', 'https://user:pw@x.com/', 'http://[::1]/', 'not a link', 'https://x.com:8080/']) {
      expect(() => checkLink(bad), bad).toThrow()
    }
  })

  it('answers /api/import without needing the Spoonacular key', async () => {
    const fetchMock = vi.fn(async () => new Response(page(curry), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }))
    vi.stubGlobal('fetch', fetchMock)
    const response = await handleApi(new Request('https://forkcast.example/api/import?url=' + encodeURIComponent('https://goodfood.example/curry')), {})
    expect(response?.status).toBe(200)
    expect(((await response!.json()) as { title: string }).title).toBe('Chickpea & spinach curry')
    expect(String(fetchMock.mock.calls[0]?.[0 as never])).toBe('https://goodfood.example/curry')
  })

  it('says why a link could not be read', async () => {
    const ask = (url: string) => handleApi(new Request('https://forkcast.example/api/import?url=' + encodeURIComponent(url)), {})
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } })))
    let response = await ask('https://blog.example/post')
    expect(response?.status).toBe(422)
    expect(await response?.json()).toEqual({ problem: 'not-a-recipe' })
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 403 })))
    response = await ask('https://blocked.example/r')
    expect(await response?.json()).toEqual({ problem: 'unreachable' })
    response = await ask('http://localhost:8787/')
    expect(await response?.json()).toEqual({ problem: 'bad-link' })
  })
})
