import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

const curry = { id: 7, title: 'Prawn curry', image: null, minutes: 35, serves: 2, diet: ['Gluten free'] }
const soup = { id: 8, title: 'Spoonacular soup', image: null, minutes: 20, serves: 4, diet: [] }

/** Pretends to be our recipe server. */
function server(answers: Record<string, [number, unknown]>) {
  const fetchMock = vi.fn(async (path: string) => {
    const [status, body] = answers[path] ?? [404, { problem: 'not-found' }]
    return new Response(JSON.stringify(body), { status })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function search(words: string) {
  fireEvent.change(screen.getByLabelText('Search more recipes'), { target: { value: words } })
  fireEvent.click(screen.getByRole('button', { name: 'Search' }))
}

beforeEach(() => window.history.replaceState(null, '', '/recipes'))
afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

describe('Recipes', () => {
  it('shows our starter recipes without using any Spoonacular points', () => {
    const fetchMock = server({})
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Recipes' })).toBeInTheDocument()
    expect(screen.getByText('Starter recipes')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /min/ })).toHaveLength(5)
    expect(screen.getByText('Premium')).toBeInTheDocument()
    expect(screen.queryByText(/Serves/)).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('puts My recipes and "Add a recipe" first, then starter recipes, then search', () => {
    server({})
    render(<App />)
    const headings = screen.getAllByText(/^(My recipes|Starter recipes|Search more recipes)$/).map((el) => el.textContent)
    expect(headings).toEqual(['My recipes', 'Starter recipes', 'Search more recipes'])
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Add a recipe' }))
    })
    expect(window.location.pathname).toBe('/recipes/add')
    expect(screen.getByRole('heading', { name: 'Add a recipe' })).toBeInTheDocument()
    expect(screen.getByText('Paste a link from a recipe website')).toBeInTheDocument()
  })

  it('opens a starter recipe with its amounts and steps', () => {
    server({})
    render(<App />)
    act(() => {
      fireEvent.click(screen.getByRole('link', { name: /Egg fried rice/ }))
    })
    expect(window.location.pathname).toBe('/recipes/egg-fried-rice')
    expect(screen.getByText('Recipe · Serves 2')).toBeInTheDocument()
    expect(screen.getByText('150 g basmati rice')).toBeInTheDocument()
    expect(screen.getByText('A Forkcast starter recipe.')).toBeInTheDocument()
  })

  it('searches Spoonacular only when asked', async () => {
    const fetchMock = server({ '/api/recipes?q=soup': [200, [soup]] })
    render(<App />)
    search(' soup ')
    expect(await screen.findByText('Spoonacular soup')).toBeInTheDocument()
    expect(screen.getByText('Recipes for “soup”')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("doesn't search for nothing", () => {
    const fetchMock = server({})
    render(<App />)
    search('   ')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('opens a search result with its ingredients and steps, and goes back to the list', async () => {
    server({
      '/api/recipes?q=curry': [200, [curry]],
      '/api/recipes/7': [
        200,
        {
          ...curry,
          ingredients: [{ text: '400 g prawns', name: 'prawns', amount: 400, unit: 'g' }],
          steps: ['Fry the onion.', 'Add the prawns.'],
          equipment: ['frying pan'],
          source: { name: 'A blog', url: 'https://example.com/curry' },
        },
      ],
    })
    render(<App />)
    search('curry')
    const link = await screen.findByRole('link', { name: /Prawn curry/ })
    act(() => {
      fireEvent.click(link)
    })
    expect(window.location.pathname).toBe('/recipes/7')
    expect(await screen.findByText('400 g prawns')).toBeInTheDocument()
    expect(screen.getByText('Recipe · Serves 2')).toBeInTheDocument()
    expect(screen.getByText('Add the prawns.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'A blog' })).toHaveAttribute('href', 'https://example.com/curry')

    act(() => {
      fireEvent.click(screen.getByRole('link', { name: '‹ All recipes' }))
    })
    expect(window.location.pathname).toBe('/recipes')
    expect(screen.getByText('Prawn curry')).toBeInTheDocument()
  })

  it('says search is nearly here until the key is added', async () => {
    server({ '/api/recipes?q=soup': [503, { problem: 'not-set-up' }] })
    render(<App />)
    search('soup')
    expect(await screen.findByText('Recipes are nearly here')).toBeInTheDocument()
  })

  it('explains when the daily allowance is used up', async () => {
    server({ '/api/recipes?q=soup': [429, { problem: 'limit' }] })
    render(<App />)
    search('soup')
    expect(await screen.findByText(/Try again tomorrow/)).toBeInTheDocument()
  })

  it('offers to try again when the recipe library is out of reach', async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error('offline'))
    fetchMock.mockResolvedValue(new Response(JSON.stringify([soup]), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    search('soup')
    expect(await screen.findByText(/Check your signal/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Spoonacular soup')).toBeInTheDocument()
  })
})
