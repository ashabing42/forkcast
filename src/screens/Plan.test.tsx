import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { buildPlan } from '../data/planner'
import { Plan } from './Plan'

const thursday = new Date(2026, 11, 3)
const plan = buildPlan(thursday, { days: 4, meals: ['dinner'], mix: 'mix' }, ['2026-12-05'])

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
    render(<Plan plan={plan} />)
    fireEvent.click(screen.getByRole('button', { name: 'Swap Chickpea & spinach curry' }))
    expect(screen.queryByRole('heading', { name: 'Chickpea & spinach curry' })).not.toBeInTheDocument()
    expect(screen.getByText('Just swapped')).toBeInTheDocument()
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
