import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../App'
import { setAccountForTests } from '../data/account'
import { buildShoppingList, planRecipe } from '../data/shoppingList'
import { cookRecipe } from '../data/cook'
import { buildPlan, defaultChoices } from '../data/planner'
import { loadPreferences } from '../data/preferences'

const signedIn = { available: true, ready: true, user: { name: 'Aisling', email: 'a@example.com' } }
const signedOut = { available: true, ready: true, user: null }

function open(path: string) {
  window.history.replaceState(null, '', path)
  return render(<App />)
}

const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next' }))
const question = () => screen.getByRole('heading', { level: 1 }).textContent
const step = () => document.querySelector('.new-plan__step')?.textContent

afterEach(() => {
  act(() => setAccountForTests({ available: false, ready: true, user: null }))
  window.localStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('Getting started', () => {
  it('goes from the landing page through 5 steps to a sample plan on home, with no sign-in', async () => {
    act(() => setAccountForTests(signedOut))
    open('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Healthy and homemade, without the homework.' })).toBeInTheDocument()
    act(() => {
      fireEvent.click(screen.getAllByRole('link', { name: 'Get started' })[0])
    })
    expect(window.location.pathname).toBe('/start')
    expect(document.querySelector('.tab-bar')).not.toBeInTheDocument()

    // 1: kitchen, oven and hob picked to start, just Next
    expect(question()).toBe("What's in your kitchen?")
    expect(step()).toBe('Getting started · Step 1 of 5')
    expect(screen.getByRole('button', { name: 'Oven' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Hob' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: /Skip/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Air fryer' }))
    act(() => next())

    // 2: when, how many days and which days, on one screen
    expect(window.location.pathname).toBe('/start/plan')
    expect(question()).toBe('When are we cooking?')
    expect(step()).toBe('Getting started · Step 2 of 5')
    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    fireEvent.change(screen.getByLabelText('Number of days'), { target: { value: '9' } })
    expect(screen.getAllByRole('button', { name: /planned$/ })).toHaveLength(9)
    // Switch every day off: it asks for at least one.
    for (const day of screen.getAllByRole('button', { name: /planned$/ })) fireEvent.click(day)
    expect(screen.getByText('Switch on at least one day.')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: /day off$/ })[0])
    for (const day of screen.getAllByRole('button', { name: /day off$/ })) fireEvent.click(day)
    next()

    // 3: people and meals
    expect(question()).toBe('Who’s eating, and when?')
    expect(step()).toBe('Getting started · Step 3 of 5')
    fireEvent.click(screen.getByRole('button', { name: 'One more person' }))
    // Back keeps your answers.
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(question()).toBe('When are we cooking?')
    expect(screen.getByRole('button', { name: 'Today' })).toHaveAttribute('aria-pressed', 'true')
    next()
    next()

    // 4: what you like to eat, last, with no skip
    expect(question()).toBe('What do you like to eat?')
    expect(step()).toBe('Getting started · Step 4 of 5')
    expect(screen.queryByRole('button', { name: /Skip/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Vegetarian' }))
    fireEvent.change(screen.getByLabelText('Anything to leave out?'), { target: { value: 'peanuts ' } })
    // Back to people and meals, and forward again, keeps the answers.
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(question()).toBe('Who’s eating, and when?')
    next()
    expect(screen.getByRole('button', { name: 'Vegetarian' })).toHaveAttribute('aria-pressed', 'true')
    next()

    // 5: the sample plan note pops up in front, with two buttons
    expect(step()).toBe('Getting started · Step 5 of 5')
    expect(screen.getByRole('dialog', { name: 'Your sample plan' })).toBeInTheDocument()
    expect(screen.getByText(/Forkcast comes with some sample recipes built in/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log in to add recipes' })).toHaveClass('button--primary')
    fireEvent.click(screen.getByRole('button', { name: 'See sample plan' }))

    await waitFor(() => expect(window.location.pathname).toBe('/'))
    expect(await screen.findByRole('heading', { name: 'Coming up' })).toBeInTheDocument()
    expect(loadPreferences()).toEqual({
      people: 3,
      diet: ['Vegetarian'],
      avoid: 'peanuts',
      equipment: ['Oven', 'Hob', 'Air fryer'],
      done: true,
    })
    const saved = JSON.parse(window.localStorage.getItem('forkcast:plan')!)
    expect(saved.people).toBe(3)
    expect(saved.length).toBe(9)
    // Starting today: tonight is the first day of the plan.
    const now = new Date()
    expect(saved.start).toBe(
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    )
  })

  it('"Log in to add recipes" makes the sample plan, then opens Add a recipe', async () => {
    act(() => setAccountForTests(signedIn))
    open('/start/plan')
    next()
    next()
    next()
    fireEvent.click(screen.getByRole('button', { name: 'Log in to add recipes' }))
    await waitFor(() => expect(window.location.pathname).toBe('/recipes/add'))
    expect(question()).toBe('Add a recipe')
    expect(window.localStorage.getItem('forkcast:plan')).not.toBeNull()
  })

  it('signed out, "Log in to add recipes" asks to sign in on Add a recipe', async () => {
    act(() => setAccountForTests(signedOut))
    open('/start/plan')
    next()
    next()
    next()
    fireEvent.click(screen.getByRole('button', { name: 'Log in to add recipes' }))
    await waitFor(() => expect(window.location.pathname).toBe('/recipes/add'))
    expect(screen.getByRole('heading', { name: 'Sign in to add your recipes' })).toBeInTheDocument()
  })

  it('goes back from the first plan question to the kitchen question', () => {
    open('/start/plan')
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    })
    expect(window.location.pathname).toBe('/start')
    expect(question()).toBe("What's in your kitchen?")
  })

  it('treats no diet and no kitchen picks as no restrictions and an oven and a hob', () => {
    open('/start')
    fireEvent.click(screen.getByRole('button', { name: 'Oven' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hob' }))
    act(() => next())
    expect(question()).toBe('When are we cooking?')
    expect(loadPreferences()).toMatchObject({ people: 2, diet: [], avoid: '', equipment: ['Oven', 'Hob'], done: true })
  })

  it('sends people who are signed in straight to home', () => {
    act(() => setAccountForTests(signedIn))
    open('/')
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
  })

  it('has one coral main action on every step', () => {
    open('/start')
    expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
    act(() => next())
    for (let i = 0; i < 4; i++) {
      expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
      if (i < 3) next()
    }
  })
})

describe('Settings, in Account', () => {
  it('changes your answers straight away', () => {
    open('/account')
    expect(screen.getByRole('heading', { level: 1, name: 'Account' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'One more person' }))
    fireEvent.click(screen.getByRole('button', { name: 'Dairy free' }))
    fireEvent.click(screen.getByRole('button', { name: 'Microwave' }))
    expect(screen.getByText('3 people')).toBeInTheDocument()
    expect(loadPreferences()).toMatchObject({ people: 3, diet: ['Dairy free'], equipment: ['Oven', 'Hob', 'Microwave'] })
  })
})

describe('Number of people', () => {
  const plan = buildPlan(new Date(2026, 11, 3), defaultChoices)

  it('sizes the shopping list and cooking from Settings when the plan does not say', () => {
    window.localStorage.setItem('forkcast:preferences', JSON.stringify({ people: 4 }))
    expect(cookRecipe('curry')!.people).toBe(4)
    const forFour = buildShoppingList(plan, planRecipe)
    const forTwo = buildShoppingList({ ...plan, people: 2 }, planRecipe)
    expect(forFour).toEqual(buildShoppingList(plan, planRecipe, 4))
    expect(forFour).not.toEqual(forTwo)
  })

  it("uses the plan's own number over Settings", () => {
    window.localStorage.setItem('forkcast:preferences', JSON.stringify({ people: 4 }))
    expect(buildShoppingList({ ...plan, people: 2 }, planRecipe)).toEqual(
      buildShoppingList({ ...plan, people: 2 }, planRecipe, 2),
    )
    expect(buildPlan(new Date(2026, 11, 3), defaultChoices, [], 3).people).toBe(3)
  })
})
