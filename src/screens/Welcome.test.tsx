import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../App'
import { setAccountForTests } from '../data/account'
import { buildShoppingList, planRecipe } from '../data/shoppingList'
import { cookRecipe } from '../data/cook'
import { buildPlan, defaultChoices } from '../data/planner'
import { loadPreferences } from '../data/preferences'

const signedIn = { available: true, ready: true, user: { name: 'Aisling O Example', email: 'a@example.com' } }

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
  it('comes first the first time you are signed in, then lands on Tonight', () => {
    act(() => setAccountForTests(signedIn))
    open('/plan')
    expect(screen.getByText(/Welcome, Aisling!/)).toBeInTheDocument()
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
    fireEvent.click(screen.getByRole('button', { name: 'One fewer person' }))
    expect(screen.getByRole('button', { name: 'One fewer person' })).toBeDisabled()
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
    })

    expect(window.location.pathname).toBe('/')
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
    expect(loadPreferences()).toEqual({
      people: 1,
      diet: ['Vegetarian'],
      avoid: 'peanuts',
      equipment: ['Oven', 'Hob', 'Air fryer'],
      done: true,
    })
  })

  it('lets you skip the diet and kitchen questions', () => {
    act(() => setAccountForTests(signedIn))
    open('/')
    fireEvent.click(screen.getByRole('button', { name: 'Vegan' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip this question' }))
    fireEvent.click(screen.getByRole('button', { name: 'Oven' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip this question' }))
    expect(screen.queryByRole('button', { name: 'Skip this question' })).not.toBeInTheDocument()
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
    })
    expect(loadPreferences()).toMatchObject({ people: 2, diet: [], equipment: ['Oven', 'Hob'], done: true })
  })

  it("isn't asked when signed out, or once answered", () => {
    const first = open('/')
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
    first.unmount()
    window.localStorage.setItem('forkcast:preferences', JSON.stringify({ done: true }))
    act(() => setAccountForTests(signedIn))
    open('/')
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
    expect(screen.queryAllByText(/Getting started/)).toHaveLength(0)
  })

  it('has one coral main action on every step', () => {
    open('/welcome')
    for (let i = 0; i < 3; i++) {
      expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
      if (i < 2) next()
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
