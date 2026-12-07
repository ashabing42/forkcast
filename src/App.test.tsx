import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'

// Someone who has been here before: the main address goes to Tonight, not the landing page.
beforeEach(() => window.localStorage.setItem('forkcast:preferences', JSON.stringify({ done: true })))
afterEach(() => {
  window.localStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('App', () => {
  it('opens on Tonight with the Tonight tab selected', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tonight' })).toHaveAttribute('aria-current', 'page')
  })

  it('moves to another tab without reloading', () => {
    render(<App />)
    act(() => {
      fireEvent.click(screen.getByRole('link', { name: 'Pantry' }))
    })
    expect(window.location.pathname).toBe('/pantry')
    expect(screen.getByRole('heading', { level: 1, name: 'Pantry' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pantry' })).toHaveAttribute('aria-current', 'page')
  })

  it('hides the tab bar while cooking', () => {
    window.history.replaceState(null, '', '/cook')
    render(<App />)
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Chickpea & spinach curry' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Stop cooking' })).toHaveAttribute('href', '/')
  })

  it('cooks the recipe in the address', () => {
    window.history.replaceState(null, '', '/cook/dal')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Spinach dal with rice' })).toBeInTheDocument()
  })

  it('shows the empty Tonight screen with ?sample=empty', () => {
    window.history.replaceState(null, '', '/?sample=empty')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Nothing planned yet' })).toBeInTheDocument()
  })

  it('goes from See the plan to Your plan, then to New plan without the tab bar', () => {
    render(<App />)
    act(() => {
      fireEvent.click(screen.getByRole('link', { name: 'See the plan' }))
    })
    expect(window.location.pathname).toBe('/plan')
    expect(screen.getByRole('heading', { level: 1, name: 'Your plan' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Plan' })).toHaveAttribute('aria-current', 'page')
    act(() => {
      fireEvent.click(screen.getByRole('link', { name: 'Start a new plan' }))
    })
    expect(screen.getByRole('heading', { level: 1, name: 'When do you want to start?' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  })
})
