import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Plan } from '../data/planner'
import { List } from './List'

const plan: Plan = {
  start: '2026-12-03',
  length: 2,
  mix: 'mine',
  mealTypes: ['dinner'],
  days: [
    { day: '2026-12-03', off: false, meals: [{ meal: 'dinner', recipeId: 'curry' }] },
    { day: '2026-12-04', off: false, meals: [{ meal: 'dinner', recipeId: 'dal' }] },
  ],
}

afterEach(() => window.localStorage.clear())

describe('List', () => {
  it('shows one combined list, grouped by part of the shop', () => {
    render(<List plan={plan} />)
    expect(screen.getByText('For Thu 3 → Fri 4 (2 days)')).toBeInTheDocument()
    const veg = screen.getByRole('region', { name: 'Fruit and veg' })
    expect(within(veg).getByText('Onions')).toBeInTheDocument()
    expect(within(veg).getByText('2 · Chickpea & spinach curry and Spinach dal with rice')).toBeInTheDocument()
    expect(within(veg).getByText('Baby spinach')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Tins and jars' })).toHaveTextContent('Chopped tomatoes')
  })

  it('asks about cupboard food before adding it', () => {
    render(<List plan={plan} />)
    const check = screen.getByRole('region', { name: 'Check if you have these at home' })
    expect(within(check).getByRole('group', { name: 'Rice, pasta and dry food' })).toHaveTextContent('Basmati rice')

    fireEvent.click(screen.getByRole('button', { name: 'Add Basmati rice to list' }))
    expect(screen.getByRole('region', { name: 'Rice, pasta and dry food' })).toHaveTextContent('Basmati rice')

    fireEvent.click(screen.getByRole('button', { name: 'Have Red lentils' }))
    expect(screen.getByRole('region', { name: 'You have these at home' })).toHaveTextContent('Red lentils')
  })

  it('says yes to a whole group at once', () => {
    render(<List plan={plan} />)
    const spices = screen.getByRole('group', { name: 'Herbs and spices' })
    fireEvent.click(within(spices).getByRole('button', { name: 'Have all of these' }))
    expect(screen.queryByRole('group', { name: 'Herbs and spices' })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'You have these at home' })).toHaveTextContent('Ground cumin')
  })

  it('ticks things off into the trolley, and remembers them', () => {
    const { unmount } = render(<List plan={plan} />)
    fireEvent.click(screen.getByRole('checkbox', { name: /^Onions/ }))
    expect(screen.getByRole('region', { name: 'In the trolley' })).toHaveTextContent('Onions')
    expect(screen.getByRole('region', { name: 'Fruit and veg' })).not.toHaveTextContent('Onions')
    unmount()

    render(<List plan={plan} />)
    expect(screen.getByRole('checkbox', { name: /^Onions/ })).toBeChecked()
  })

  it('adds your own extras', () => {
    render(<List plan={plan} />)
    fireEvent.change(screen.getByLabelText('Add something else'), { target: { value: 'Milk' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('region', { name: 'Your extras' })).toHaveTextContent('Milk')
    fireEvent.click(screen.getByRole('button', { name: 'Remove Milk' }))
    expect(screen.getByRole('region', { name: 'Your extras' })).not.toHaveTextContent('Milk')
  })

  it('asks you to make a plan when there is none', () => {
    render(<List plan={null} />)
    expect(screen.getByRole('link', { name: 'Make a plan' })).toHaveAttribute('href', '/new-plan')
  })
})
