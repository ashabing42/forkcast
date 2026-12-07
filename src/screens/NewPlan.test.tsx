import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { forgetOnline } from '../data/onlineRecipes'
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

describe('NewPlan', () => {
  it('starts tomorrow and never offers today', () => {
    render(<NewPlan today={wednesday} />)
    expect(question()).toBe('When do you want to start?')
    expect(screen.getByRole('button', { name: 'Tomorrow' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: 'Today' })).not.toBeInTheDocument()
    expect(screen.getByText('Starting Thursday 3 December')).toBeInTheDocument()
  })

  it('hides the date picker again when you go back to Tomorrow', () => {
    const { container } = render(<NewPlan today={wednesday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pick a date' }))
    expect(container.querySelector('input[type="date"]')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Tomorrow' }))
    expect(container.querySelector('input[type="date"]')).not.toBeInTheDocument()
  })

  it('asks how many days with a dropdown, and shows the dates', () => {
    render(<NewPlan today={wednesday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Day after' }))
    next()
    expect(question()).toBe('How many days are you planning for?')
    expect(screen.getByText('Fri 4 → Thu 10 (7 days)')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Number of days'), { target: { value: '5' } })
    expect(screen.getByText('Fri 4 → Tue 8 (5 days)')).toBeInTheDocument()
  })

  it('has a back button on every step', () => {
    render(<NewPlan today={wednesday} />)
    next()
    next()
    expect(question()).toBe('Which days?')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(question()).toBe('How many days are you planning for?')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(question()).toBe('When do you want to start?')
  })

  it('shows the day circles only for "Just some days"', () => {
    render(<NewPlan today={wednesday} />)
    next()
    next()
    expect(screen.queryByRole('button', { name: /planned$/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Just some days' }))
    fireEvent.click(screen.getByRole('button', { name: 'Saturday 5 December, planned' }))
    expect(screen.getByRole('button', { name: 'Saturday 5 December, day off' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('Planning 6 of 7 days. Off: Sat 5.')).toBeInTheDocument()
  })

  it('offers snacks and needs at least one meal', () => {
    render(<NewPlan today={wednesday} />)
    next()
    next()
    next()
    next()
    expect(question()).toBe('Which meals?')
    expect(screen.getByRole('button', { name: 'Snacks' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Dinner' }))
    expect(screen.getByText('Pick at least one meal.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Make my plan' })).toBeDisabled()
  })

  it('remembers your choices for next time and opens your plan', async () => {
    render(<NewPlan today={wednesday} />)
    next()
    fireEvent.change(screen.getByLabelText('Number of days'), { target: { value: '4' } })
    next()
    next()
    next()
    fireEvent.click(screen.getByRole('button', { name: 'Snacks' }))
    fireEvent.click(screen.getByRole('button', { name: 'New ones' }))
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    // Our recipe search is down in tests, so it asks first.
    fireEvent.click(await screen.findByRole('button', { name: 'Make the plan with my recipes' }))
    await waitFor(() => expect(window.location.pathname).toBe('/plan'))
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
    next()
    next()
    expect(question()).toBe('How many people?')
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

  it('has exactly one coral main action', () => {
    render(<NewPlan today={wednesday} />)
    expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
  })

  it("says so when none of your recipes fit, instead of making an empty plan", async () => {
    window.localStorage.setItem('forkcast:preferences', JSON.stringify({ diet: ['Vegan'], done: true }))
    render(<NewPlan today={wednesday} />)
    next()
    next()
    next()
    next()
    fireEvent.click(screen.getByRole('button', { name: 'Dinner' }))
    fireEvent.click(screen.getByRole('button', { name: 'Breakfast' }))
    fireEvent.click(screen.getByRole('button', { name: 'My recipes' }))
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
    next()
    next()
    next()
    next()
    fireEvent.click(screen.getByRole('button', { name: 'New ones' }))
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    await waitFor(() => expect(window.location.pathname).toBe('/plan'))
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
    next()
    next()
    next()
    next()
    fireEvent.click(screen.getByRole('button', { name: 'New ones' }))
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
    await waitFor(() => expect(window.location.pathname).toBe('/plan'))
    expect(JSON.parse(window.localStorage.getItem('forkcast:plan')!).days[0].meals[0].recipeId).toBe('sp:1')
  })

  /** Seven days of dinner from My recipes: more days than our sample dinners. */
  const askForTooMany = async () => {
    render(<NewPlan today={wednesday} />)
    next()
    next()
    next()
    next()
    fireEvent.click(screen.getByRole('button', { name: 'My recipes' }))
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Not quite enough recipes' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /^New ideas/ })).toHaveAttribute('aria-checked', 'true')
  }

  it('asks before repeating your recipes, and can make a shorter plan', async () => {
    await askForTooMany()
    expect(screen.getByText(/^You asked for 7 days of dinner from your recipes, but only \d+ fit/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: /^Make a shorter plan/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    await waitFor(() => expect(window.location.pathname).toBe('/plan'))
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
    await waitFor(() => expect(window.location.pathname).toBe('/plan'))
    const plan = JSON.parse(window.localStorage.getItem('forkcast:plan')!)
    expect(plan.length).toBe(7)
    expect(plan.notes ?? []).not.toContainEqual(expect.objectContaining({ kind: 'repeats' }))
  })

  it('fills the other days with new ideas', async () => {
    await askForTooMany()
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    await waitFor(() => expect(window.location.pathname).toBe('/plan'))
    const plan = JSON.parse(window.localStorage.getItem('forkcast:plan')!)
    const ids: string[] = plan.days.map((d: { meals: { recipeId: string }[] }) => d.meals[0].recipeId)
    // Search is down in tests, so the new ideas are Forkcast's own, and the plan says so.
    expect(new Set(ids).size).toBe(7)
    expect(plan.mix).toBe('mix')
    expect(plan.notes).toContainEqual({ meal: 'dinner', kind: 'offline' })
  })
})
