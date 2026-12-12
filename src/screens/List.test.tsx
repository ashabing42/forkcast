import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { setAccountForTests } from '../data/account'
import { addToPantry, haveIt, readPantry, runOut, setKeepStocked } from '../data/pantry'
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
    // On the list: just the item and how much. The recipes are only named in shopping mode.
    expect(within(veg).getByText('2')).toBeInTheDocument()
    expect(veg).not.toHaveTextContent('Chickpea & spinach curry')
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
    // Red lentils go in the pantry, so they move up to "Double-check your pantry goods", with how much the plan needs.
    expect(readPantry()['red lentils']).toMatchObject({ status: 'have' })
    const pantryCheck = screen.getByRole('region', { name: 'Double-check your pantry goods' })
    expect(pantryCheck).toHaveTextContent('Red lentils')
    expect(pantryCheck).toHaveTextContent('In your pantry: some · This plan needs 150 g')
    fireEvent.click(within(pantryCheck).getByRole('button', { name: 'Enough Red lentils' }))
    // Enough: it's in the pantry, so it leaves the pantry check and isn't on the list either.
    expect(screen.queryByText('Red lentils')).not.toBeInTheDocument()
    expect(screen.getAllByRole('status').at(-1)).toHaveTextContent("You said there's enough.")
    fireEvent.click(screen.getAllByRole('button', { name: 'Undo' }).at(-1)!)
    expect(screen.getByRole('region', { name: 'Double-check your pantry goods' })).toHaveTextContent('Red lentils')
  })

  it('says yes to a whole group at once', () => {
    render(<List plan={plan} />)
    const spices = screen.getByRole('group', { name: 'Herbs and spices' })
    fireEvent.click(within(spices).getByRole('button', { name: 'Have all of these' }))
    expect(screen.queryByRole('group', { name: 'Herbs and spices' })).not.toBeInTheDocument()
    // In the pantry now: shown at the top, with how much the plan needs.
    expect(screen.getByRole('region', { name: 'Double-check your pantry goods' })).toHaveTextContent('Ground cumin')
    expect(screen.getByRole('region', { name: 'Double-check your pantry goods' })).toHaveTextContent('This plan needs 1 tsp')
  })

  it('follows the pantry: run out goes on the list, have it goes at the top to check', () => {
    haveIt('ground cumin')
    runOut('basmati rice')
    render(<List plan={plan} />)
    expect(screen.queryByRole('group', { name: 'Herbs and spices' })).not.toHaveTextContent('Ground cumin')
    expect(screen.getByRole('region', { name: 'Double-check your pantry goods' })).toHaveTextContent('Ground cumin')
    const rice = screen.getByRole('region', { name: 'Rice, pasta and dry food' })
    expect(rice).toHaveTextContent('Basmati rice')
    expect(rice).toHaveTextContent('You marked this as ran out')
  })

  it('moves something from the pantry check onto the list with Add to list', () => {
    haveIt('ground cumin')
    render(<List plan={plan} />)
    fireEvent.click(within(screen.getByRole('region', { name: 'Double-check your pantry goods' })).getByRole('button', { name: 'Add Ground cumin to list' }))
    expect(screen.getByRole('region', { name: 'Herbs, spices and stock' })).toHaveTextContent('Ground cumin')
  })

  it('has Have it instead of tick boxes: it goes in the pantry and off the list, with Undo', () => {
    runOut('basmati rice')
    render(<List plan={plan} />)
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Have Onions' }))
    expect(readPantry().onion.status).toBe('have')
    expect(screen.getByRole('status')).toHaveTextContent('Onions is in your pantry.')
    expect(screen.getByRole('region', { name: 'Fruit and veg' })).not.toHaveTextContent('Onions')
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(readPantry().onion).toBeUndefined()
    expect(screen.getByRole('region', { name: 'Fruit and veg' })).toHaveTextContent('Onions')

    fireEvent.click(screen.getByRole('button', { name: 'Have Basmati rice' }))
    expect(readPantry()['basmati rice'].status).toBe('have')
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(readPantry()['basmati rice'].status).toBe('out')
  })

  it('adds Keep stocked things that have run out, even when no recipe needs them', () => {
    haveIt('milk')
    setKeepStocked('milk', true)
    runOut('milk')
    render(<List plan={plan} />)
    const dairy = screen.getByRole('region', { name: 'Dairy, eggs and chilled' })
    expect(dairy).toHaveTextContent('Milk')
    expect(dairy).toHaveTextContent('Keep stocked · ran out')
    fireEvent.click(within(dairy).getByRole('button', { name: 'Have Milk' }))
    expect(readPantry().milk.status).toBe('have')
  })

  it('uses the amount you have: enough is shown at the top with both amounts, too little goes on the list', () => {
    addToPantry('red lentils', { value: 500, unit: 'g' })
    addToPantry('basmati rice', { value: 100, unit: 'g' })
    render(<List plan={plan} />)
    expect(screen.getByRole('region', { name: 'Double-check your pantry goods' })).toHaveTextContent(
      'In your pantry: about 500 g · This plan needs 150 g',
    )
    const dry = screen.getByRole('region', { name: 'Rice, pasta and dry food' })
    expect(dry).toHaveTextContent('Basmati rice')
    expect(dry).toHaveTextContent('You have about 100 g')
  })

  it('puts the pantry check above everything else', () => {
    haveIt('ground cumin')
    render(<List plan={plan} />)
    const regions = screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'))
    expect(regions[0]).toBe('Double-check your pantry goods')
  })

  it('leaves ran out things off unless a plan needs them', () => {
    haveIt('peanut butter')
    runOut('peanut butter')
    render(<List plan={plan} />)
    expect(screen.queryByText('Peanut butter')).not.toBeInTheDocument()
  })

  it('asks you to sign in before Have it when you are signed out', () => {
    act(() => setAccountForTests({ available: true, ready: true, user: null }))
    render(<List plan={plan} />)
    expect(screen.getByRole('complementary', { name: 'Log in to save this list for later' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Have Onions' }))
    expect(screen.getByRole('dialog', { name: 'Sign in to use your pantry' })).toBeInTheDocument()
    expect(readPantry().onion).toBeUndefined()
    act(() => setAccountForTests({ available: false, ready: true, user: null }))
  })

  it('adds your own extras', () => {
    render(<List plan={plan} />)
    fireEvent.change(screen.getByLabelText('Add something else'), { target: { value: 'Milk' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('region', { name: 'Your extras' })).toHaveTextContent('Milk')
    fireEvent.click(screen.getByRole('button', { name: 'Remove Milk' }))
    expect(screen.getByRole('region', { name: 'Your extras' })).not.toHaveTextContent('Milk')
  })

  it('always has Go shopping as the main button', () => {
    render(<List plan={plan} />)
    expect(screen.getByRole('link', { name: 'Go shopping' })).toHaveAttribute('href', '/shopping')
    expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
  })

  it('asks you to make a plan when there is none', () => {
    render(<List plan={null} />)
    expect(screen.getByRole('link', { name: 'Make a plan' })).toHaveAttribute('href', '/new-plan')
  })
})
