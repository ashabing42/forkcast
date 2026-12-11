import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { starterRecipes } from '../data/starterRecipes'

const samples = starterRecipes.length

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

/** Goes to Find new and searches. */
function search(words: string) {
  act(() => {
    fireEvent.click(screen.getByRole('button', { name: /Find new/ }))
  })
  fireEvent.change(screen.getByLabelText('Find new recipes'), { target: { value: words } })
  fireEvent.submit(screen.getByRole('search'))
}

beforeEach(() => window.history.replaceState(null, '', '/recipes'))
afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
  window.localStorage.clear()
})

describe('Recipes', () => {
  it('opens on My recipes, with our starter recipes, without using any Spoonacular points', () => {
    const fetchMock = server({})
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'My recipes' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mine' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /^Find new\s*\(Premium\)$/ })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getAllByRole('link', { name: /min/ })).toHaveLength(samples)
    expect(screen.queryByText(/Serves/)).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('marks our made-up recipes as samples, and lets you delete one and undo it', () => {
    server({})
    render(<App />)
    expect(screen.getByText(`${samples} sample recipes to get you started`)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Chickpea & spinach curry/ })).toHaveTextContent('Sample')
    act(() => {
      fireEvent.click(screen.getByRole('link', { name: /Chickpea & spinach curry/ }))
    })
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete this recipe' }))
    })
    // Are you sure? It's easy to tap by mistake.
    expect(screen.getByRole('dialog', { name: 'Delete Chickpea & spinach curry?' })).toBeInTheDocument()
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'No, keep it' }))
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete this recipe' }))
    })
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Yes, delete it' }))
    })
    expect(window.location.pathname).toBe('/recipes')
    expect(screen.getByText('Deleted Chickpea & spinach curry.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Chickpea & spinach curry/ })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /min/ })).toHaveLength(samples - 1)
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getAllByRole('link', { name: /min/ })).toHaveLength(samples)
    window.localStorage.clear()
  })

  it('offers the samples back when every one is deleted', () => {
    window.localStorage.setItem(
      'forkcast:deleted-samples',
      JSON.stringify(starterRecipes.map((r) => r.slug)),
    )
    server({})
    render(<App />)
    expect(screen.getByRole('heading', { name: 'No recipes yet' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bring back the sample recipes' }))
    expect(screen.getAllByRole('link', { name: /min/ })).toHaveLength(samples)
    window.localStorage.clear()
  })

  it('finds a recipe in My recipes by name', () => {
    server({})
    render(<App />)
    fireEvent.change(screen.getByLabelText('Search my recipes'), { target: { value: 'lentil soup' } })
    expect(screen.getAllByRole('link', { name: /min/ })).toHaveLength(1)
    expect(screen.getByText('Tomato & red lentil soup')).toBeInTheDocument()
  })

  it('has "Add a recipe", which shows the ways to add one', () => {
    server({})
    render(<App />)
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Add a recipe' }))
    })
    expect(window.location.pathname).toBe('/recipes/add')
    expect(screen.getByRole('heading', { name: 'Add a recipe' })).toBeInTheDocument()
    expect(screen.getByText('Paste a link')).toBeInTheDocument()
    expect(screen.getByText('Step by step')).toBeInTheDocument()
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
    act(() => {
      fireEvent.click(screen.getByRole('link', { name: 'My recipes' }))
    })
    expect(window.location.pathname).toBe('/recipes')
  })

  it('shows popular recipes that fit you as soon as Find new opens, then searches your words', async () => {
    const fetchMock = server({ '/api/recipes': [200, [curry]], '/api/recipes?q=soup': [200, [soup]] })
    render(<App />)
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /Find new/ }))
    })
    expect(await screen.findByText('Prawn curry')).toBeInTheDocument()
    expect(screen.getByText('Popular recipes for you')).toBeInTheDocument()
    expect(screen.getByText(/Premium\. Free while/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Find new recipes'), { target: { value: ' soup ' } })
    fireEvent.submit(screen.getByRole('search'))
    expect(await screen.findByText('Spoonacular soup')).toBeInTheDocument()
    expect(screen.getByText('Recipes for “soup”')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('filters by meal, time and diet, and offers to clear them when nothing matches', async () => {
    const fetchMock = server({
      '/api/recipes': [200, [curry]],
      '/api/recipes?meal=dinner': [200, [curry]],
      '/api/recipes?meal=dinner&maxMinutes=30': [200, [soup]],
      '/api/recipes?diet=Vegan&meal=dinner&maxMinutes=30': [200, []],
    })
    render(<App />)
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /Find new/ }))
    })
    await screen.findByText('Prawn curry')
    fireEvent.click(screen.getByRole('button', { name: 'Dinner' }))
    expect(screen.getByRole('button', { name: 'Dinner' })).toHaveAttribute('aria-pressed', 'true')
    await screen.findByText('Prawn curry')
    fireEvent.click(screen.getByRole('button', { name: 'Under 30 min' }))
    expect(await screen.findByText('Spoonacular soup')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Vegan' }))
    expect(await screen.findByText('Nothing matches all of that')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(await screen.findByText('Prawn curry')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Any meal' })).toHaveAttribute('aria-pressed', 'true')
    expect(fetchMock).toHaveBeenCalledTimes(5)
  })

  it('starts with your diet picked', async () => {
    window.localStorage.setItem('forkcast:preferences', JSON.stringify({ diet: ['Vegetarian'], avoid: [] }))
    const fetchMock = server({ '/api/recipes?diet=Vegetarian': [200, [curry]] })
    render(<App />)
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /Find new/ }))
    })
    expect(await screen.findByText('Prawn curry')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Vegetarian' })).toHaveAttribute('aria-pressed', 'true')
    expect(fetchMock).toHaveBeenCalledWith('/api/recipes?diet=Vegetarian', expect.anything())
  })

  it('shows more results when there are more', async () => {
    const page = (from: number) => Array.from({ length: 12 }, (_, i) => ({ ...soup, id: from + i, title: `Soup ${from + i}` }))
    server({ '/api/recipes': [200, page(1)], '/api/recipes?offset=12': [200, page(13).slice(0, 3)] })
    render(<App />)
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /Find new/ }))
    })
    await screen.findByText('Soup 12')
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }))
    expect(await screen.findByText('Soup 15')).toBeInTheDocument()
    expect(screen.getByText('Soup 1')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument()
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
      fireEvent.click(screen.getByRole('link', { name: 'Find new' }))
    })
    expect(window.location.pathname).toBe('/recipes/find')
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
    // The first call is the popular recipes when Find new opens; the search is the second.
    let calls = 0
    const fetchMock = vi.fn(async () => {
      calls += 1
      if (calls === 2) throw new Error('offline')
      return new Response(JSON.stringify([soup]), { status: 200 })
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    search('soup')
    expect(await screen.findByText(/Check your signal/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Spoonacular soup')).toBeInTheDocument()
  })
})
