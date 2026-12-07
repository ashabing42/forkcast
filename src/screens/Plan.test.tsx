import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { readSavedPlan } from '../data/planner'
import { dinnersFrom } from '../test/plans'
import { emptyListState, saveListState } from '../data/shoppingList'
import { Plan } from './Plan'

const thursday = new Date(2026, 11, 3)
const plan = dinnersFrom(thursday, ['curry', 'stir-fry', '', 'bolognese'])

afterEach(() => window.localStorage.clear())

describe('Plan', () => {
  it('shows only the planned days, with their meals', () => {
    render(<Plan plan={plan} />)
    expect(screen.getByText('Thu 3 → Sun 6 (4 days)')).toBeInTheDocument()
    expect(screen.getByText(/3 of 4 days planned/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Thursday 3' })).toHaveTextContent('Chickpea & spinach curry')
    expect(screen.queryByRole('region', { name: 'Saturday 5' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('region')).toHaveLength(3)
  })

  it('swaps a meal and says so', () => {
    render(<Plan plan={plan} today={thursday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change Chickpea & spinach curry' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Swap for another meal' }))
    expect(screen.queryByRole('heading', { name: 'Chickpea & spinach curry' })).not.toBeInTheDocument()
    expect(screen.getByText('Just swapped')).toBeInTheDocument()
  })

  it('skips a meal: the rest move on a day and the plan gets longer', () => {
    render(<Plan plan={plan} today={thursday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change Chickpea & spinach curry' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Skip this meal' }))
    expect(screen.getByRole('status')).toHaveTextContent('Skipped dinner on Thursday 3.')
    expect(screen.getByRole('status')).toHaveTextContent('the plan now ends Monday 7')
    expect(screen.getByText('Thu 3 → Mon 7 (5 days)')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Thursday 3' })).toHaveTextContent('Skipped: the chickpea & spinach curry moved on')
    // The beef for the stir-fry keeps until Saturday, so the stir-fry goes first and the curry after it.
    expect(screen.getByRole('region', { name: 'Friday 4' })).toHaveTextContent('Beef & broccoli stir-fry')
    expect(screen.getByRole('region', { name: 'Sunday 6' })).toHaveTextContent('Chickpea & spinach curry')
    expect(screen.getByRole('region', { name: 'Monday 7' })).toHaveTextContent('Spaghetti bolognese')
    expect(readSavedPlan()?.length).toBe(5)

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByRole('region', { name: 'Thursday 3' })).toHaveTextContent('Chickpea & spinach curry')
    expect(readSavedPlan()?.length).toBe(4)
  })

  it('moves a meal to another day', () => {
    render(<Plan plan={plan} today={thursday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change Chickpea & spinach curry' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Move to another day' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Sunday 6/ }))
    expect(screen.getByRole('region', { name: 'Sunday 6' })).toHaveTextContent('Chickpea & spinach curry')
    expect(screen.getByRole('status')).toHaveTextContent('Moved to Sunday 6.')
  })

  it('does not offer a swap once shopping has started', () => {
    saveListState({ ...emptyListState(plan), ticked: ['onion|count'] })
    render(<Plan plan={plan} today={thursday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change Chickpea & spinach curry' }))
    const sheet = screen.getByRole('dialog')
    expect(sheet).toHaveTextContent('not swapped')
    expect(within(sheet).queryByRole('button', { name: 'Swap for another meal' })).not.toBeInTheDocument()
    expect(within(sheet).getByRole('button', { name: 'Move to another day' })).toBeInTheDocument()
    expect(within(sheet).getByRole('button', { name: 'Skip this meal' })).toBeInTheDocument()
  })

  it('leaves meals on days gone by as they are', () => {
    render(<Plan plan={plan} today={new Date(2026, 11, 4)} />)
    expect(screen.queryByRole('button', { name: 'Change Chickpea & spinach curry' })).not.toBeInTheDocument()
  })

  it('leads to the shopping list', () => {
    render(<Plan plan={plan} />)
    expect(screen.getByRole('link', { name: 'Make shopping list' })).toHaveClass('button--primary')
    expect(screen.getByRole('link', { name: 'Start a new plan' })).toHaveAttribute('href', '/new-plan')
    expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
  })

  it('asks you to make a plan when there is none', () => {
    render(<Plan plan={null} />)
    expect(screen.getByRole('link', { name: 'Make a plan' })).toHaveAttribute('href', '/new-plan')
  })
})
