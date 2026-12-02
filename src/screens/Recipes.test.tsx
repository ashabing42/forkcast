import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

const curry = { id: 7, title: 'Chickpea curry', image: null, minutes: 35, serves: 2, diet: ['Vegan'] }
const soup = { id: 8, title: 'Tomato soup', image: null, minutes: 20, serves: 4, diet: [] }

/** Pretends to be our recipe server. */
function server(answers: Record<string, [number, unknown]>) {
  const fetchMock = vi.fn(async (path: string) => {
    const [status, body] = answers[path] ?? [404, { problem: 'not-found' }]
    return new Response(JSON.stringify(body), { status })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

beforeEach(() => window.history.replaceState(null, '', '/recipes'))
afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

describe('Recipes', () => {
  it('shows popular recipes to start with', async () => {
    server({ '/api/recipes': [200, [curry, soup]] })
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Recipes' })).toBeInTheDocument()
    expect(await screen.findByText('Chickpea curry')).toBeInTheDocument()
    expect(screen.getByText('Popular to start with')).toBeInTheDocument()
    expect(screen.queryByText(/Serves/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Recipes' })).toHaveAttribute('aria-current', 'page')
  })

  it('searches for recipes', async () => {
    const fetchMock = server({ '/api/recipes': [200, [curry]], '/api/recipes?q=soup': [200, [soup]] })
    render(<App />)
    await screen.findByText('Chickpea curry')
    fireEvent.change(screen.getByLabelText('Find a recipe'), { target: { value: ' soup ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText('Tomato soup')).toBeInTheDocument()
    expect(screen.getByText('Recipes for “soup”')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenLastCalledWith('/api/recipes?q=soup', expect.anything())
  })

  it('opens a recipe with its ingredients and steps, and goes back to the list', async () => {
    server({
      '/api/recipes': [200, [curry]],
      '/api/recipes/7': [
        200,
        {
          ...curry,
          ingredients: [{ text: '400 g chickpeas', name: 'chickpeas', amount: 400, unit: 'g' }],
          steps: ['Fry the onion.', 'Add the chickpeas.'],
          equipment: ['frying pan'],
          source: { name: 'A blog', url: 'https://example.com/curry' },
        },
      ],
    })
    render(<App />)
    const link = await screen.findByRole('link', { name: /Chickpea curry/ })
    act(() => {
      fireEvent.click(link)
    })
    expect(window.location.pathname).toBe('/recipes/7')
    expect(await screen.findByText('400 g chickpeas')).toBeInTheDocument()
    // The recipe page says how many people these amounts are for; the list doesn't.
    expect(screen.getByText('Recipe · Serves 2')).toBeInTheDocument()
    expect(screen.getByText('Add the chickpeas.')).toBeInTheDocument()
    expect(screen.getByText('frying pan')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'A blog' })).toHaveAttribute('href', 'https://example.com/curry')

    act(() => {
      fireEvent.click(screen.getByRole('link', { name: '‹ All recipes' }))
    })
    expect(window.location.pathname).toBe('/recipes')
    expect(screen.getByText('Chickpea curry')).toBeInTheDocument()
  })

  it('says recipes are nearly here until the key is added', async () => {
    server({ '/api/recipes': [503, { problem: 'not-set-up' }] })
    render(<App />)
    expect(await screen.findByText('Recipes are nearly here')).toBeInTheDocument()
  })

  it('explains when the daily allowance is used up', async () => {
    server({ '/api/recipes': [429, { problem: 'limit' }] })
    render(<App />)
    expect(await screen.findByText(/Try again tomorrow/)).toBeInTheDocument()
  })

  it('offers to try again when the recipe library is out of reach', async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error('offline'))
    fetchMock.mockResolvedValue(new Response(JSON.stringify([soup]), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    expect(await screen.findByText(/Check your signal/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Tomato soup')).toBeInTheDocument()
  })
})
