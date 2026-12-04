import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../App'
import { projectAddress, setAccountForTests } from './account'
import { buildPlan, defaultChoices, savePlan } from './planner'

const signedOut = { available: true, ready: true, user: null }
const signedIn = { available: true, ready: true, user: { name: 'Aisling', email: 'a@example.com' } }

function open(path: string) {
  window.history.replaceState(null, '', path)
  return render(<App />)
}

afterEach(() => {
  act(() => setAccountForTests({ available: false, ready: true, user: null }))
  window.localStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('Signing in', () => {
  it('lets signed-out people see Tonight and make a plan', () => {
    act(() => setAccountForTests(signedOut))
    open('/')
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
    open('/new-plan')
    expect(screen.queryByText(/Sign in to see/)).not.toBeInTheDocument()
  })

  it.each([
    ['/recipes', 'Sign in to see your recipes'],
    ['/list', 'Sign in to see your shopping list'],
    ['/pantry', 'Sign in to see your pantry'],
  ])('asks signed-out people to sign in on %s', (path, heading) => {
    act(() => setAccountForTests(signedOut))
    open(path)
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeInTheDocument()
  })

  it('asks you to sign in to save your plan, at the end of making one', () => {
    act(() => setAccountForTests(signedOut))
    savePlan(buildPlan(new Date(2026, 11, 3), defaultChoices))
    open('/plan')
    expect(screen.getByRole('button', { name: 'Sign in to save your plan' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Make shopping list' })).not.toBeInTheDocument()
  })

  it('shows everything once you are signed in', () => {
    act(() => setAccountForTests(signedIn))
    // Already answered the getting-started questions.
    window.localStorage.setItem('forkcast:preferences', JSON.stringify({ done: true }))
    savePlan(buildPlan(new Date(2026, 11, 3), defaultChoices))
    open('/plan')
    expect(screen.getByRole('link', { name: 'Make shopping list' })).toBeInTheDocument()
    open('/recipes')
    expect(screen.getAllByRole('heading', { level: 1, name: 'My recipes' }).length).toBeGreaterThan(0)
    open('/settings')
    expect(screen.getByText('Aisling')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
  })

  it("doesn't ask anyone to sign in until sign-in is set up", () => {
    act(() => setAccountForTests({ available: false, ready: true, user: null }))
    open('/recipes')
    expect(screen.queryByText(/Sign in/)).not.toBeInTheDocument()
  })
})

describe('Supabase address', () => {
  it('keeps only the project address, even if a longer one was pasted in', () => {
    expect(projectAddress('https://abc.supabase.co')).toBe('https://abc.supabase.co')
    expect(projectAddress(' https://abc.supabase.co/rest/v1/ ')).toBe('https://abc.supabase.co')
    expect(projectAddress('https://abc.supabase.co/auth/v1/callback')).toBe('https://abc.supabase.co')
  })

  it('ignores something that is not an address', () => {
    expect(projectAddress(undefined)).toBeUndefined()
    expect(projectAddress('')).toBeUndefined()
    expect(projectAddress('sb_publishable_example')).toBeUndefined()
  })
})
