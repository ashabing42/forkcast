import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'

// Someone who has been here before: the main address goes to home, not the landing page.
beforeEach(() => window.localStorage.setItem('forkcast:preferences', JSON.stringify({ done: true })))
afterEach(() => {
  window.localStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('App', () => {
  it('opens on home, the bowl in the middle of the tab bar', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('heading', { name: 'The rest of your plan' })).toBeInTheDocument()
  })

  it('has Recipes, List, home, Pantry and Account in the tab bar, in that order', () => {
    render(<App />)
    const tabs = within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('link')
    expect(tabs.map((t) => t.getAttribute('aria-label') ?? t.textContent)).toEqual(['Recipes', 'List', 'Home', 'Pantry', 'Account'])
  })

  it('sends the old Plan and Settings addresses to their new homes', () => {
    window.history.replaceState(null, '', '/plan')
    const { unmount } = render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
    unmount()
    window.history.replaceState(null, '', '/settings')
    render(<App />)
    expect(screen.getByRole('link', { name: 'Account' })).toHaveAttribute('aria-current', 'page')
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

  it('goes from New plan on home to making a plan, without the tab bar', () => {
    render(<App />)
    act(() => {
      fireEvent.click(screen.getByRole('link', { name: 'New plan' }))
    })
    expect(screen.getByRole('heading', { level: 1, name: 'When do you want to start?' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  })
})
