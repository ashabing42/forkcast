import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { NewPlan } from './NewPlan'

const wednesday = new Date(2026, 11, 2)

afterEach(() => {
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
    expect(question()).toBe('Which meals?')
    expect(screen.getByRole('button', { name: 'Snacks' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Dinner' }))
    expect(screen.getByText('Pick at least one meal.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Make my plan' })).toBeDisabled()
  })

  it('remembers your choices for next time and opens your plan', () => {
    render(<NewPlan today={wednesday} />)
    next()
    fireEvent.change(screen.getByLabelText('Number of days'), { target: { value: '4' } })
    next()
    next()
    fireEvent.click(screen.getByRole('button', { name: 'Snacks' }))
    fireEvent.click(screen.getByRole('button', { name: 'New ones' }))
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    })
    expect(window.location.pathname).toBe('/plan')
    expect(JSON.parse(window.localStorage.getItem('forkcast:plan-choices')!)).toEqual({
      days: 4,
      meals: ['dinner', 'snacks'],
      mix: 'new',
    })
  })

  it('has exactly one coral main action', () => {
    render(<NewPlan today={wednesday} />)
    expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
  })
})
