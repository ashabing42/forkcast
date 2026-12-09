import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { cookRecipe, leftToCheck, toCheck, wasCooked } from '../data/cook'
import { haveIt, addToPantry, readPantry, setKeepStocked } from '../data/pantry'
import { dayKey, type Plan } from '../data/planner'
import { emptyListState, saveListState } from '../data/shoppingList'
import { forgetOnline, fromSpoonacular, keepOnline } from '../data/onlineRecipes'
import { Cook } from './Cook'

afterEach(() => window.localStorage.clear())

const button = (name: string | RegExp) => screen.getByRole('button', { name })

/** Through the first screen and every step, to the leftovers check. */
function cookToTheEnd() {
  fireEvent.click(button('Start step 1'))
  for (let i = 0; i < 6; i++) fireEvent.click(button('Next'))
  fireEvent.click(button('Cooked it'))
}

describe('Cook mode recipe', () => {
  it('scales amounts to the number of people, and rounds counted things sensibly', () => {
    const forFour = cookRecipe('curry', 4)!
    expect(forFour.ingredients.find((i) => i.food === 'basmati rice')?.amount).toBe('300 g')
    expect(forFour.ingredients.find((i) => i.food === 'onion')).toMatchObject({ name: 'Onions', amount: '2' })
    expect(forFour.ingredients.find((i) => i.food === 'chopped tomatoes')?.amount).toBe('2 tins')
    expect(cookRecipe('dal')!.ingredients.find((i) => i.food === 'salt')?.amount).toBe('to taste')
  })

  it('converts ounces, pounds and cups to grams, and keeps pinches as they are', () => {
    keepOnline([
      {
        ...fromSpoonacular({
          id: 9, title: 'Online stew', image: null, minutes: 60, serves: 4, diet: [], equipment: ['pot'], steps: ['Cook it.'], source: null,
          ingredients: [
            { text: '', name: 'beef', amount: 1, unit: 'lb' },
            { text: '', name: 'cheddar', amount: 4, unit: 'oz' },
            { text: '', name: 'basmati rice', amount: 1, unit: 'cup' },
            { text: '', name: 'salt', amount: 1, unit: 'pinch' },
            { text: '', name: 'eggs', amount: 2, unit: 'large' },
          ],
        }),
      },
    ])
    const forTwo = cookRecipe('sp:9', 2)!
    const amount = (food: string) => forTwo.ingredients.find((i) => i.food === food)?.amount
    expect(amount('beef')).toBe('225 g')
    expect(amount('cheddar')).toBe('55 g')
    expect(amount('basmati rice')).toBe('95 g')
    expect(amount('salt')).toBe('½ pinch')
    expect(amount('egg')).toBe('1')
    expect(forTwo.steps).toEqual(['Cook it.'])
    forgetOnline()
  })

  it('only asks about things that might have some left (weighed food), not spoonfuls, tins or onions', () => {
    expect(toCheck(cookRecipe('curry')!).map((i) => i.food)).toEqual(['dried chickpeas', 'coconut milk', 'baby spinach', 'basmati rice'])
  })
})

describe('Cook', () => {
  it('starts with the ingredients and what to get out, and one coral button', () => {
    render(<Cook recipeId="curry" plan={null} />)
    expect(screen.getByRole('heading', { name: 'Chickpea & spinach curry' })).toBeInTheDocument()
    expect(screen.getByText('For 2 people')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Ingredients' })).toHaveTextContent('Basmati rice150 g')
    expect(screen.getByRole('region', { name: 'Get out' })).toHaveTextContent('Large frying pan')
    expect(button('Start step 1')).toHaveClass('button--primary')
    expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
  })

  it('shows one step per screen, with Next and Back', () => {
    render(<Cook recipeId="curry" plan={null} />)
    fireEvent.click(button('Start step 1'))
    expect(screen.getByRole('heading', { name: 'Step 1' })).toBeInTheDocument()
    expect(screen.getByText(/Drain the soaked chickpeas/)).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
    fireEvent.click(button('Next'))
    expect(screen.getByRole('heading', { name: 'Step 2' })).toBeInTheDocument()
    fireEvent.click(button('Back'))
    expect(screen.getByRole('heading', { name: 'Step 1' })).toBeInTheDocument()
    fireEvent.click(button('Back'))
    expect(button('Start step 1')).toBeInTheDocument()
  })

  it('remembers the step, so you can leave and come back', () => {
    const { unmount } = render(<Cook recipeId="curry" plan={null} />)
    fireEvent.click(button('Start step 1'))
    fireEvent.click(button('Next'))
    fireEvent.click(button('Next'))
    unmount()
    render(<Cook recipeId="curry" plan={null} />)
    expect(screen.getByRole('heading', { name: 'Step 3' })).toBeInTheDocument()
  })

  it('shows the ingredients from any step', () => {
    render(<Cook recipeId="curry" plan={null} />)
    fireEvent.click(button('Start step 1'))
    fireEvent.click(button('See ingredients'))
    expect(screen.getByRole('dialog', { name: 'Ingredients' })).toHaveTextContent('Coconut milk200 ml')
  })

  it('the last step says Cooked it, marks the meal cooked and asks what is left', () => {
    render(<Cook recipeId="curry" plan={null} />)
    cookToTheEnd()
    expect(wasCooked('curry', dayKey(new Date()))).toBe(true)
    expect(screen.getByRole('heading', { name: 'Dried chickpeas' })).toBeInTheDocument()
    expect(screen.getByText(/You used 120 g\. Finished, or how much is left\?/)).toBeInTheDocument()
    expect(screen.getByText('1 of 4')).toBeInTheDocument()
  })

  it('puts leftovers in the pantry and takes finished things out', () => {
    haveIt('basmati rice')
    setKeepStocked('basmati rice', true)
    render(<Cook recipeId="curry" plan={null} />)
    cookToTheEnd()
    fireEvent.click(button('Finished')) // dried chickpeas
    fireEvent.click(button('About half left')) // coconut milk
    fireEvent.click(button('Enter amount')) // spinach
    fireEvent.change(screen.getByLabelText('How much is left?'), { target: { value: '50' } })
    fireEvent.click(button('Save'))
    fireEvent.click(button('Finished')) // rice

    const pantry = readPantry()
    expect(pantry['coconut milk']).toMatchObject({ status: 'have', amount: { value: 200, unit: 'ml' } })
    expect(pantry['baby spinach']).toMatchObject({ status: 'have', amount: { value: 50, unit: 'g' } })
    // Finished: it ran out. Keep stocked, so it'll go on the next list.
    expect(pantry['basmati rice']).toMatchObject({ status: 'out', keepStocked: true })

    expect(screen.getByRole('heading', { name: /Enjoy your chickpea/ })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: "What's left" })).toHaveTextContent('Baby spinachAbout 50 g left')
    expect(button('Back to tonight')).toHaveClass('button--primary')
  })

  it('finished things the pantry never knew about are just used up', () => {
    render(<Cook recipeId="curry" plan={null} />)
    cookToTheEnd()
    for (let i = 0; i < 4; i++) fireEvent.click(button('Finished'))
    expect(readPantry()).toEqual({})
  })

  it('skipping the check takes off what was used, where the pantry knew how much', () => {
    addToPantry('basmati rice', { value: 500, unit: 'g' })
    addToPantry('coconut milk', { value: 200, unit: 'ml' })
    render(<Cook recipeId="curry" plan={null} />)
    cookToTheEnd()
    fireEvent.click(button('Skip these questions'))
    expect(readPantry()['basmati rice'].amount).toEqual({ value: 350, unit: 'g' })
    expect(readPantry()['coconut milk'].status).toBe('out')
    expect(screen.getByText("Next time you open Pantry, it'll ask how much is left.")).toBeInTheDocument()
    expect(leftToCheck().map((c) => c.food)).toEqual(['dried chickpeas', 'coconut milk', 'baby spinach', 'basmati rice'])
  })

  it("warns about things on the list that weren't bought", () => {
    const plan: Plan = {
      start: '2026-12-03',
      length: 1,
      mix: 'mine',
      mealTypes: ['dinner'],
      days: [{ day: '2026-12-03', off: false, meals: [{ meal: 'dinner', recipeId: 'curry' }] }],
    }
    // Shopping has started (the onion is ticked), but the spinach wasn't bought.
    saveListState({ ...emptyListState(plan), ticked: ['onion|count'] })
    render(<Cook recipeId="curry" plan={plan} />)
    expect(screen.getByRole('note')).toHaveTextContent(/Not bought yet: .*baby spinach/)
  })

  it("says so when it can't find the recipe", () => {
    render(<Cook recipeId="nope" plan={null} />)
    expect(screen.getByRole('heading', { name: "We can't find that recipe" })).toBeInTheDocument()
  })
})
