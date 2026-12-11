import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { forgetOnline } from '../data/onlineRecipes'
import { starterRecipes } from '../data/starterRecipes'
import { NewPlan } from './NewPlan'

const wednesday = new Date(2026, 11, 2)

// Spoonacular can't be reached in tests unless a test says otherwise.
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{"problem":"unavailable"}', { status: 502 })))
})

afterEach(() => {
  vi.unstubAllGlobals()
  forgetOnline()
  window.localStorage.clear()
  window.history.replaceState(null, '', '/')
})

const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next' }))
const question = () => screen.getByRole('heading', { level: 1 }).textContent
const toRecipes = () => {
  next()
  next()
}

describe('NewPlan', () => {
  it('asks 3 questions, with a back button on every step', () => {
    render(<NewPlan today={wednesday} />)
    expect(screen.getByText('New plan · Step 1 of 3')).toBeInTheDocument()
    expect(question()).toBe('When are we cooking?')
    next()
    expect(question()).toBe('Who’s eating, and when?')
    next()
    expect(question()).toBe('Where should recipes come from?')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(question()).toBe('Who’s eating, and when?')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(question()).toBe('When are we cooking?')
  })

  it('asks when, how many days and which days on one screen, like getting started', () => {
    render(<NewPlan today={wednesday} />)
    expect(screen.getByRole('button', { name: 'Tomorrow' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Today' })).toBeInTheDocument()
    expect(screen.getByText('Thu 3 → Wed 9 (7 days)')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Number of days'), { target: { value: '5' } })
    expect(screen.getByText('Thu 3 → Mon 7 (5 days)')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Saturday 5 December, planned' }))
    expect(screen.getByText('Planning 4 of 5 days. Off: Sat 5.')).toBeInTheDocument()
  })

  it('can start today', () => {
    render(<NewPlan today={wednesday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(screen.getByText('Wed 2 → Tue 8 (7 days)')).toBeInTheDocument()
  })

  it('needs a date when Pick a date is chosen', () => {
    const { container } = render(<NewPlan today={wednesday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pick a date' }))
    expect(container.querySelector('input[type="date"]')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Tomorrow' }))
    expect(container.querySelector('input[type="date"]')).not.toBeInTheDocument()
  })

  it("asks who's eating and which meals on one screen, and needs at least one meal", () => {
    render(<NewPlan today={wednesday} />)
    next()
    expect(screen.getByRole('button', { name: 'Snacks' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Dinner' }))
    expect(screen.getByText('Pick at least one meal.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
  })

  it('offers My recipes, Search new recipes or a mix, starting from your last choice', () => {
    window.localStorage.setItem('forkcast:plan-choices', JSON.stringify({ days: 7, meals: ['dinner'], mix: 'new' }))
    render(<NewPlan today={wednesday} />)
    toRecipes()
    expect(screen.getByRole('radio', { name: /My recipes/ })).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByRole('radio', { name: /Search new recipes/ })).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(screen.getByRole('radio', { name: /A mix of the two/ }))
    expect(screen.getByRole('radio', { name: /A mix of the two/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /Search new recipes/ })).toHaveAttribute('aria-checked', 'false')
    expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
  })

  it('remembers your choices for next time and goes home', async () => {
    render(<NewPlan today={wednesday} />)
    fireEvent.change(screen.getByLabelText('Number of days'), { target: { value: '4' } })
    next()
    fireEvent.click(screen.getByRole('button', { name: 'Snacks' }))
    next()
    fireEvent.click(screen.getByRole('radio', { name: /Search new recipes/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    // Our recipe search is down in tests, so it asks first.
    fireEvent.click(await screen.findByRole('button', { name: 'Make the plan with my recipes' }))
    await waitFor(() => expect(window.location.pathname).toBe('/'))
    expect(JSON.parse(window.localStorage.getItem('forkcast:plan-choices')!)).toEqual({
      days: 4,
      meals: ['dinner', 'snacks'],
      mix: 'new',
    })
  })

  it('asks how many people, starting from your settings, and keeps it with the plan', async () => {
    window.localStorage.setItem('forkcast:preferences', JSON.stringify({ people: 3, done: true }))
    render(<NewPlan today={wednesday} />)
    next()
    expect(screen.getByText('3 people')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'One more person' }))
    expect(screen.getByText('4 people')).toBeInTheDocument()
    next()
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Make the plan with my recipes' }))
    await waitFor(() => expect(JSON.parse(window.localStorage.getItem('forkcast:plan')!).people).toBe(4))
    // Changing it for one plan doesn't change your settings.
    expect(JSON.parse(window.localStorage.getItem('forkcast:preferences')!).people).toBe(3)
  })

  it('says so when none of your recipes fit, instead of making an empty plan', async () => {
    // The vegan breakfasts are the chia pudding and the banana pancakes.
    window.localStorage.setItem('forkcast:preferences', JSON.stringify({ diet: ['Vegan'], avoid: 'chia, bananas', done: true }))
    render(<NewPlan today={wednesday} />)
    next()
    fireEvent.click(screen.getByRole('button', { name: 'Dinner' }))
    fireEvent.click(screen.getByRole('button', { name: 'Breakfast' }))
    next()
    fireEvent.click(screen.getByRole('radio', { name: /My recipes/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    expect(await screen.findByText(/None of your recipes fit these meals/)).toBeInTheDocument()
    expect(window.localStorage.getItem('forkcast:plan')).toBeNull()
  })

  it('fills new recipes from Spoonacular, asking only for ones that fit your diet', async () => {
    window.localStorage.setItem('forkcast:preferences', JSON.stringify({ diet: ['Vegetarian', 'High protein'], avoid: 'peanuts', done: true }))
    const results = [1, 2, 3, 4, 5, 6, 7, 8].map((id) => ({
      id, title: `Veggie dish ${id}`, image: null, minutes: 30, serves: 4, diet: ['Vegetarian'], protein: 30, equipment: ['frying pan'],
    }))
    const fetchMock = vi.fn(async (url: string) =>
      url.startsWith('/api/plan-recipes') ? new Response(JSON.stringify(results)) : new Response('[]'),
    )
    vi.stubGlobal('fetch', fetchMock)
    render(<NewPlan today={wednesday} />)
    toRecipes()
    fireEvent.click(screen.getByRole('radio', { name: /Search new recipes/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    await waitFor(() => expect(window.location.pathname).toBe('/'))
    const plan = JSON.parse(window.localStorage.getItem('forkcast:plan')!)
    expect(plan.days.map((d: { meals: { recipeId: string }[] }) => d.meals[0].recipeId)).toEqual(
      ['sp:1', 'sp:2', 'sp:3', 'sp:4', 'sp:5', 'sp:6', 'sp:7'],
    )
    const asked = String(fetchMock.mock.calls[0][0])
    expect(asked).toContain('meal=dinner')
    expect(asked).toContain('diet=Vegetarian')
    expect(asked).toContain('avoid=peanuts')
    expect(asked).toContain('minProtein=25')
  })

  it("asks first when our recipe search isn't answering, and can try again", async () => {
    render(<NewPlan today={wednesday} />)
    toRecipes()
    fireEvent.click(screen.getByRole('radio', { name: /Search new recipes/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    expect(await screen.findByRole('heading', { level: 1, name: "We can't find new recipes right now" })).toBeInTheDocument()
    expect(screen.getByText('Plan with my recipes')).toBeInTheDocument()
    expect(window.localStorage.getItem('forkcast:plan')).toBeNull()

    const results = [1, 2, 3, 4, 5, 6, 7, 8].map((id) => ({
      id, title: `Dish ${id}`, image: null, minutes: 30, serves: 4, diet: [], protein: 30, equipment: [],
    }))
    vi.stubGlobal('fetch', vi.fn(async (url: string) =>
      url.startsWith('/api/plan-recipes') ? new Response(JSON.stringify(results)) : new Response('[]'),
    ))
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(window.location.pathname).toBe('/'))
    expect(JSON.parse(window.localStorage.getItem('forkcast:plan')!).days[0].meals[0].recipeId).toBe('sp:1')
  })

  it('goes back to the recipe question from the search-down question', async () => {
    render(<NewPlan today={wednesday} />)
    toRecipes()
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    await screen.findByRole('heading', { level: 1, name: "We can't find new recipes right now" })
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(question()).toBe('Where should recipes come from?')
  })

  /** Seven days of dinner from My recipes, with only the first 5 samples left: more days than those have dinners. */
  const askForTooMany = async () => {
    window.localStorage.setItem('forkcast:deleted-samples', JSON.stringify(starterRecipes.slice(5).map((r) => r.slug)))
    render(<NewPlan today={wednesday} />)
    toRecipes()
    fireEvent.click(screen.getByRole('radio', { name: /My recipes/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Not quite enough recipes' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /^New ideas/ })).toHaveAttribute('aria-checked', 'true')
  }

  it('asks before repeating your recipes, and can make a shorter plan', async () => {
    await askForTooMany()
    expect(screen.getByText(/^You asked for 7 days of dinner from your recipes, but only \d+ fit/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: /^Make a shorter plan/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    await waitFor(() => expect(window.location.pathname).toBe('/'))
    const plan = JSON.parse(window.localStorage.getItem('forkcast:plan')!)
    const ids = plan.days.map((d: { meals: { recipeId: string }[] }) => d.meals[0].recipeId)
    expect(plan.length).toBeLessThan(7)
    expect(new Set(ids).size).toBe(ids.length)
    expect(plan.notes).toBeUndefined()
  })

  it('repeats your favourites without a note, when you choose that', async () => {
    await askForTooMany()
    fireEvent.click(screen.getByRole('radio', { name: /^Repeat my favourites/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    await waitFor(() => expect(window.location.pathname).toBe('/'))
    const plan = JSON.parse(window.localStorage.getItem('forkcast:plan')!)
    expect(plan.length).toBe(7)
    expect(plan.notes ?? []).not.toContainEqual(expect.objectContaining({ kind: 'repeats' }))
  })

  it('fills the other days with new ideas', async () => {
    await askForTooMany()
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    await waitFor(() => expect(window.location.pathname).toBe('/'))
    const plan = JSON.parse(window.localStorage.getItem('forkcast:plan')!)
    const ids: string[] = plan.days.map((d: { meals: { recipeId: string }[] }) => d.meals[0].recipeId)
    // Search is down in tests, so the new ideas are Forkcast's own, and the plan says so.
    expect(new Set(ids).size).toBe(7)
    expect(plan.mix).toBe('mix')
    expect(plan.notes).toContainEqual({ meal: 'dinner', kind: 'offline' })
  })
})
