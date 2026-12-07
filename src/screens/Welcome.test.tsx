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
  it('goes from the landing page through 8 steps to a first plan, with no sign-in', async () => {
    act(() => setAccountForTests(signedOut))
    open('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Healthy and homemade, without the homework.' })).toBeInTheDocument()
    act(() => {
      fireEvent.click(screen.getAllByRole('link', { name: 'Get started' })[0])
    })
    expect(window.location.pathname).toBe('/start')
    expect(document.querySelector('.tab-bar')).not.toBeInTheDocument()

    // 1: what you like to eat
    expect(question()).toBe('What do you like to eat?')
    expect(step()).toBe('Getting started · Step 1 of 8')
    fireEvent.click(screen.getByRole('button', { name: 'Vegetarian' }))
    fireEvent.change(screen.getByLabelText('Anything to leave out?'), { target: { value: 'peanuts ' } })
    expect(screen.getByPlaceholderText("Allergies or foods you don't eat, like peanuts")).toBeInTheDocument()
    next()

    // 2: how many people
    expect(question()).toBe('How many people do you cook for?')
    expect(step()).toBe('Getting started · Step 2 of 8')
    fireEvent.click(screen.getByRole('button', { name: 'One more person' }))
    act(() => next())

    // 3 to 6: the plan questions, without asking about people again
    expect(window.location.pathname).toBe('/start/plan')
    expect(question()).toBe('When do you want to start?')
    expect(step()).toBe('Getting started · Step 3 of 8')
    fireEvent.click(screen.getByRole('button', { name: 'Day after' }))
    next()
    expect(question()).toBe('How many days are you planning for?')
    expect(step()).toBe('Getting started · Step 4 of 8')
    fireEvent.change(screen.getByLabelText('Number of days'), { target: { value: '9' } })
    next()
    expect(question()).toBe('Which days?')
    expect(step()).toBe('Getting started · Step 5 of 8')
    next()
    expect(question()).toBe('Which meals?')
    expect(step()).toBe('Getting started · Step 6 of 8')
    expect(screen.queryByRole('button', { name: 'A mix' })).not.toBeInTheDocument()
    // Back skips the people step too.
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(question()).toBe('Which days?')
    next()
    next()

    // 7: kitchen, oven and hob picked to start
    expect(question()).toBe("What's in your kitchen?")
    expect(step()).toBe('Getting started · Step 7 of 8')
    expect(screen.getByRole('button', { name: 'Oven' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Hob' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Air fryer' }))
    next()

    // 8: add your own recipes, or skip for now
    expect(question()).toBe('Add your own recipes')
    expect(step()).toBe('Getting started · Step 8 of 8')
    expect(screen.getByRole('button', { name: 'Add my own recipes' })).toHaveClass('button--primary')
    fireEvent.click(screen.getByRole('button', { name: 'Skip for now' }))
    expect(screen.getByRole('dialog', { name: 'Good to know' })).toHaveTextContent('Forkcast is designed to work with all of your recipes')
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))

    await waitFor(() => expect(window.location.pathname).toBe('/'))
    expect(await screen.findByRole('heading', { name: 'The rest of your plan' })).toBeInTheDocument()
    expect(screen.getByText(/for 3 people/)).toBeInTheDocument()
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

    // Coming back to the main address now goes to Tonight, not the landing page.
    act(() => {
      fireEvent.click(screen.getByRole('link', { name: 'Home' }))
    })
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
  })

  it('goes from "Add my own recipes" to adding one, then back to make a plan that uses it', async () => {
    act(() => setAccountForTests(signedOut))
    open('/start/plan')
    for (let i = 0; i < 5; i++) next()
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Add my own recipes' }))
    })
    // Adding a recipe works signed out: it's kept on the phone.
    expect(window.location.pathname).toBe('/recipes/add')
    expect(question()).toBe('Add a recipe')
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /Paste or type it/ }))
    })
    fireEvent.change(screen.getByLabelText('The recipe'), {
      target: { value: 'Nan’s stew\nServes 4\n\nIngredients\n500 g beef\n2 carrots\n\nMethod\nBrown the beef in a pan.\nAdd the carrots and simmer for an hour.' },
    })
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Sort it out' }))
    })
    expect(question()).toBe('Check your recipe')
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Save to My recipes' }))
    })
    expect(screen.getByText('Saved to My recipes.')).toBeInTheDocument()
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    })
    // Back on the last question, with the recipe counted.
    expect(window.location.pathname).toBe('/start/plan')
    expect(step()).toBe('Getting started · Step 8 of 8')
    expect(screen.getByText(/You've added one recipe: Nan’s stew/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add another recipe' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    await waitFor(() => expect(window.location.pathname).toBe('/'))
    const saved = JSON.parse(window.localStorage.getItem('forkcast:plan')!)
    expect(saved.days[0].meals[0].recipeId).toMatch(/^own-/)
    expect(window.sessionStorage.getItem('forkcast:adding-from-start')).toBeNull()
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
    expect(screen.queryByRole('button', { name: 'Skip this question' })).not.toBeInTheDocument()
    act(() => next())
    for (let i = 0; i < 4; i++) next()
    fireEvent.click(screen.getByRole('button', { name: 'Oven' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip this question' }))
    expect(question()).toBe('Add your own recipes')
    expect(loadPreferences()).toMatchObject({ people: 2, diet: [], equipment: ['Oven', 'Hob'], done: true })
  })

  it('sends people who are signed in straight to Tonight', () => {
    act(() => setAccountForTests(signedIn))
    open('/')
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
  })

  it('has one coral main action on every step', () => {
    open('/start')
    for (let i = 0; i < 2; i++) {
      expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
      act(() => next())
    }
    for (let i = 0; i < 6; i++) {
      expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
      if (i < 5) next()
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
