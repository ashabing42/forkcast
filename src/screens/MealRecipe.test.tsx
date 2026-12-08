import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { emptyListState, saveListState } from '../data/shoppingList'
import { dinnersFrom } from '../test/plans'
import { MealRecipe } from './MealRecipe'

const plan = dinnersFrom(new Date(2026, 11, 3), ['curry', 'stir-fry'], { people: 2 })

afterEach(() => window.localStorage.clear())

describe('MealRecipe', () => {
  it('shows the recipe card with what you need and the ingredients, then Start cooking', () => {
    render(<MealRecipe recipeId="curry" plan={plan} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Chickpea & spinach curry' })).toBeInTheDocument()
    expect(screen.getByText(/for 2 people/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'You will need' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Ingredients' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Method' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start cooking' })).toHaveAttribute('href', '/cook/curry')
    expect(screen.getByRole('link', { name: 'Start cooking' })).toHaveClass('button--primary')
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    expect(screen.queryByText('Not bought yet')).not.toBeInTheDocument()
  })

  it('marks what is not bought yet once shopping has started', () => {
    saveListState({ ...emptyListState(plan), ticked: ['onion|count'] })
    render(<MealRecipe recipeId="curry" plan={plan} />)
    expect(screen.getAllByText('Not bought yet').length).toBeGreaterThan(0)
  })

  it("says so when the recipe isn't in the plan any more", () => {
    render(<MealRecipe recipeId="no-such-thing" plan={plan} />)
    expect(screen.getByRole('heading', { name: "We can't find that recipe" })).toBeInTheDocument()
  })
})
