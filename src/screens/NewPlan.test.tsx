import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { NewPlan } from './NewPlan'

const wednesday = new Date(2026, 11, 2)

afterEach(() => {
  window.localStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('NewPlan', () => {
  it('starts tomorrow and never offers today', () => {
    render(<NewPlan today={wednesday} />)
    expect(screen.getByRole('button', { name: 'Tomorrow' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: 'Today' })).not.toBeInTheDocument()
    expect(screen.getByText('Thu 3 → Wed 9 (7 days)')).toBeInTheDocument()
  })

  it('updates the dates when you change the start or the length', () => {
    render(<NewPlan today={wednesday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Day after' }))
    fireEvent.click(screen.getByRole('button', { name: '5 days' }))
    expect(screen.getByText('Fri 4 → Tue 8 (5 days)')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /planned$/ })).toHaveLength(5)
  })

  it('lets you switch a day off', () => {
    render(<NewPlan today={wednesday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Saturday 5 December, planned' }))
    expect(screen.getByRole('button', { name: 'Saturday 5 December, day off' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('Planning 6 of 7 days. Off: Sat 5.')).toBeInTheDocument()
  })

  it('needs at least one meal', () => {
    render(<NewPlan today={wednesday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Dinner' }))
    expect(screen.getByText('Pick at least one meal.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Make my plan' })).toBeDisabled()
  })

  it('remembers your choices for next time and opens your plan', () => {
    render(<NewPlan today={wednesday} />)
    fireEvent.click(screen.getByRole('button', { name: '4 days' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lunch' }))
    fireEvent.click(screen.getByRole('button', { name: 'New ones' }))
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }))
    })
    expect(window.location.pathname).toBe('/plan')
    expect(JSON.parse(window.localStorage.getItem('forkcast:plan-choices')!)).toEqual({
      days: 4,
      meals: ['dinner', 'lunch'],
      mix: 'new',
    })
  })

  it('has exactly one coral main action', () => {
    render(<NewPlan today={wednesday} />)
    expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
  })
})
