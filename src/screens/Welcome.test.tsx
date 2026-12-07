import { act, fireEvent, render, screen } from '@testing-library/react'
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

afterEach(() => {
  act(() => setAccountForTests({ available: false, ready: true, user: null }))
  window.localStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('Getting started', () => {
  it('goes from the landing page through the questions to a first plan, with no sign-in', () => {
    act(() => setAccountForTests(signedOut))
    open('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Healthy and homemade, without the homework.' })).toBeInTheDocument()
    act(() => {
      fireEvent.click(screen.getAllByRole('link', { name: 'Get started' })[0])
    })
    expect(window.location.pathname).toBe('/start')
    expect(question()).toBe("Anything you don't eat?")
    expect(document.querySelector('.tab-bar')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Vegetarian' }))
    fireEvent.change(screen.getByLabelText('Anything else to leave out?'), { target: { value: 'peanuts ' } })
    next()

    expect(question()).toBe("What's in your kitchen?")
    // Oven and hob are picked to start with.
    expect(screen.getByRole('button', { name: 'Oven' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Hob' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Air fryer' }))
    next()

    expect(question()).toBe('How many people do you cook for?')
    expect(screen.getByText('Getting started · Step 3 of 8')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'One more person' }))
    act(() => next())

    // Then the plan questions, counted on as one flow, without asking about people again.
    expect(window.location.pathname).toBe('/start/plan')
    expect(question()).toBe('When do you want to start?')
    expect(screen.getByText('Getting started · Step 4 of 8')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Day after' }))
    next()
    expect(question()).toBe('How many days are you planning for?')
    fireEvent.change(screen.getByLabelText('Number of days'), { target: { value: '9' } })
    next()
    expect(question()).toBe('Which days?')
    next()
    expect(question()).toBe('Which meals?')
    expect(screen.getByText('Getting started · Step 7 of 8')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'A mix' })).not.toBeInTheDocument()
    // Back skips the people step too.
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(question()).toBe('Which days?')
    next()
    next()

    // Last: where the recipes come from.
    expect(question()).toBe('Want to add your own recipes?')
    expect(screen.getByText('Getting started · Step 8 of 8')).toBeInTheDocument()
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Show me a plan from starter recipes' }))
    })

    expect(window.location.pathname).toBe('/plan')
    expect(JSON.parse(window.localStorage.getItem('forkcast:plan')!).length).toBe(9)
    expect(screen.getByRole('heading', { level: 1, name: 'Your plan' })).toBeInTheDocument()
    expect(screen.getByText(/for 3 people/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Make shopping list' })).toHaveClass('button--primary')
    expect(loadPreferences()).toEqual({
      people: 3,
      diet: ['Vegetarian'],
      avoid: 'peanuts',
      equipment: ['Oven', 'Hob', 'Air fryer'],
      done: true,
    })
    expect(JSON.parse(window.localStorage.getItem('forkcast:plan')!).people).toBe(3)

    // Coming back to the main address now goes to Tonight, not the landing page.
    act(() => {
      fireEvent.click(screen.getByRole('link', { name: 'Tonight' }))
    })
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
  })

  it('says adding your own recipes is nearly here, and still makes a plan', () => {
    open('/start/plan')
    for (let i = 0; i < 4; i++) next()
    fireEvent.click(screen.getByRole('button', { name: 'Add my own recipes' }))
    expect(question()).toBe('Adding your own recipes is nearly here')
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Use starter recipes for now' }))
    })
    expect(window.location.pathname).toBe('/plan')
  })

  it('goes back from the first plan question to the people question', () => {
    open('/start/plan')
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    })
    expect(window.location.pathname).toBe('/start')
    expect(question()).toBe('How many people do you cook for?')
  })

  it('lets you skip the diet and kitchen questions', () => {
    open('/start')
    fireEvent.click(screen.getByRole('button', { name: 'Vegan' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip this question' }))
    fireEvent.click(screen.getByRole('button', { name: 'Oven' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip this question' }))
    expect(screen.queryByRole('button', { name: 'Skip this question' })).not.toBeInTheDocument()
    act(() => next())
    expect(loadPreferences()).toMatchObject({ people: 2, diet: [], equipment: ['Oven', 'Hob'], done: true })
  })

  it('sends people who are signed in straight to Tonight', () => {
    act(() => setAccountForTests(signedIn))
    open('/')
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
  })

  it('has one coral main action on every step', () => {
    open('/start')
    for (let i = 0; i < 3; i++) {
      expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
      act(() => next())
    }
    for (let i = 0; i < 5; i++) {
      expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
      if (i < 4) next()
    }
  })
})

describe('Settings', () => {
  it('changes your answers straight away', () => {
    open('/settings')
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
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
