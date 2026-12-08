import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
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
  it('lets signed-out people get started, make a plan and see its list', () => {
    act(() => setAccountForTests(signedOut))
    const landing = open('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Healthy and homemade, without the homework.' })).toBeInTheDocument()
    landing.unmount()
    for (const path of ['/start', '/new-plan', '/list', '/recipes']) {
      const page = open(path)
      expect(screen.queryByText(/Sign in to see/)).not.toBeInTheDocument()
      page.unmount()
    }
  })

  it('lets signed-out people see My recipes, and asks them to sign in before adding one', () => {
    act(() => setAccountForTests(signedOut))
    const recipes = open('/recipes')
    expect(screen.getByRole('heading', { level: 1, name: 'My recipes' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add a recipe' })).toHaveClass('button--primary')
    expect(screen.getByText(/Sign in to add your own recipes/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toHaveClass('button--secondary')
    recipes.unmount()
    open('/recipes/add')
    expect(screen.getByRole('heading', { name: 'Sign in to add your recipes' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Paste a link/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toHaveClass('button--primary')
  })

  it.each([
    ['/pantry', 'Sign in to see your pantry'],
    ['/account', 'Sign in to see your account and settings'],
  ])('asks signed-out people to sign in on %s', (path, heading) => {
    act(() => setAccountForTests(signedOut))
    open(path)
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeInTheDocument()
  })

  it('asks you to sign in to save the list, once you have seen it', () => {
    act(() => setAccountForTests(signedOut))
    savePlan(buildPlan(new Date(2026, 11, 3), defaultChoices))
    const plan = open('/')
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Sign in/ })).not.toBeInTheDocument()
    plan.unmount()
    open('/list')
    expect(screen.getByRole('complementary', { name: 'Log in to save this list for later' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toHaveClass('button--small')
    expect(screen.getByRole('link', { name: 'Go shopping' })).toHaveClass('button--primary')
    expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
  })

  it('shows everything once you are signed in', () => {
    act(() => setAccountForTests(signedIn))
    savePlan(buildPlan(new Date(2026, 11, 3), defaultChoices))
    open('/')
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
    open('/list')
    expect(screen.queryByRole('button', { name: /Sign in/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go shopping' })).toHaveClass('button--primary')
    open('/recipes')
    expect(screen.getAllByRole('heading', { level: 1, name: 'My recipes' }).length).toBeGreaterThan(0)
    open('/account')
    expect(screen.getByText('Aisling')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
  })

  it('goes to the landing page after signing out', async () => {
    act(() => setAccountForTests(signedIn))
    open('/account')
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    })
    await waitFor(() => expect(window.location.pathname).toBe('/about'))
    expect(screen.getByRole('heading', { level: 1, name: 'Healthy and homemade, without the homework.' })).toBeInTheDocument()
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
