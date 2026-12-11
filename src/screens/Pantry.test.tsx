import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { cookRecipe, leftToCheck, skipLeftovers } from '../data/cook'
import { addToPantry, haveIt, readPantry } from '../data/pantry'
import { Pantry } from './Pantry'

afterEach(() => window.localStorage.clear())

describe('Pantry', () => {
  it("asks how much is left of things you skipped after cooking", () => {
    addToPantry('basmati rice', { value: 500, unit: 'g' })
    haveIt('coconut milk')
    skipLeftovers(cookRecipe('curry')!)
    render(<Pantry />)
    const card = screen.getByRole('region', { name: "Check what's left" })
    expect(card).toHaveTextContent('After cooking chickpea & spinach curry')
    // It already took off what the recipe used, as a first guess.
    expect(card).toHaveTextContent('About 350 g?')

    fireEvent.click(within(card).getByRole('button', { name: 'Dried chickpeas: finished' }))
    fireEvent.click(within(card).getByRole('button', { name: 'Coconut milk: finished' }))
    expect(readPantry()['coconut milk'].status).toBe('out')

    fireEvent.click(within(card).getByRole('button', { name: 'Basmati rice: some left' }))
    const sheet = screen.getByRole('dialog', { name: 'How much Basmati rice?' })
    fireEvent.change(within(sheet).getByLabelText('How much is left?'), { target: { value: '200' } })
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save' }))
    expect(readPantry()['basmati rice'].amount).toEqual({ value: 200, unit: 'g' })

    // Spinach was never in the pantry: "some left" puts it there.
    fireEvent.click(screen.getByRole('button', { name: 'Baby spinach: some left' }))
    // Left empty, it's saved as "some".
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(readPantry()['baby spinach'].amount).toBeUndefined()
    expect(readPantry()['baby spinach'].status).toBe('have')

    expect(screen.queryByRole('region', { name: "Check what's left" })).not.toBeInTheDocument()
    expect(leftToCheck()).toEqual([])
  })

  it('starts empty, explains why to fill it in, and adds one thing at a time', () => {
    render(<Pantry />)
    expect(screen.getByRole('heading', { name: 'Your pantry is empty' })).toBeInTheDocument()
    expect(screen.getByText('Why fill it in?')).toBeInTheDocument()
    expect(screen.queryByPlaceholderText('Add something, like rice')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Add one thing' }))
    fireEvent.change(screen.getByPlaceholderText('Add something, like rice'), { target: { value: 'Rice' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('dialog', { name: 'How much Rice?' })).toBeInTheDocument()
  })

  it('starts empty, with a way to fill in lots at once', () => {
    render(<Pantry />)
    fireEvent.click(screen.getByRole('button', { name: 'Fill in lots at once' }))
    expect(screen.getByRole('heading', { name: "What's in your kitchen right now?" })).toBeInTheDocument()

    // Each tap asks roughly how much.
    fireEvent.click(screen.getByRole('button', { name: 'Olive oil' }))
    const oil = screen.getByRole('dialog', { name: 'How much Olive oil?' })
    fireEvent.change(within(oil).getByLabelText('How much do you have?'), { target: { value: '500' } })
    fireEvent.click(within(oil).getByRole('button', { name: 'Add to pantry' }))
    expect(readPantry()['olive oil'].amount).toEqual({ value: 500, unit: 'ml' })

    // No amount: it's just "some".
    fireEvent.click(screen.getByRole('button', { name: 'Salt' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add to pantry' }))
    expect(screen.getByRole('button', { name: 'Salt' })).toHaveAttribute('aria-pressed', 'true')

    // Cancel adds nothing.
    fireEvent.click(screen.getByRole('button', { name: 'Penne' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('button', { name: 'Penne' })).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByRole('region', { name: 'Oils, sauces and spreads' })).toHaveTextContent('Olive oilAbout 500 ml')
    expect(screen.getByRole('region', { name: 'Herbs, spices and stock' })).toHaveTextContent('SaltSome')
  })

  it('asks when to buy something that ran out, with Undo', () => {
    haveIt('basmati rice', 'salt')
    render(<Pantry />)
    fireEvent.click(screen.getByRole('button', { name: 'Basmati rice ran out' }))
    const sheet = screen.getByRole('dialog', { name: 'Ran out of Basmati rice' })
    fireEvent.click(within(sheet).getByRole('button', { name: 'When a plan needs it' }))
    expect(screen.getByRole('status')).toHaveTextContent('Basmati rice: ran out')
    expect(screen.getByRole('status')).toHaveTextContent('when a plan needs it')
    // It leaves the pantry. No "Ran out" section: if it ran out, it's just not there.
    expect(screen.queryByRole('region', { name: 'Ran out' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'More about Basmati rice' })).not.toBeInTheDocument()
    expect(readPantry()['basmati rice'].status).toBe('out')

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByRole('region', { name: 'Rice, pasta and dry food' })).toHaveTextContent('Basmati rice')
    expect(readPantry()['basmati rice'].status).toBe('have')
  })

  it('can put something that ran out on the list now', () => {
    haveIt('salt')
    render(<Pantry />)
    fireEvent.click(screen.getByRole('button', { name: 'Salt ran out' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add to list now' }))
    expect(readPantry().salt).toMatchObject({ status: 'out', onList: true })
    expect(screen.getByRole('status')).toHaveTextContent("It's off your pantry and on your shopping list now.")
  })

  it('adds by hand, keeps things stocked and removes them', () => {
    haveIt('salt')
    render(<Pantry />)
    fireEvent.change(screen.getByLabelText('Add to your pantry'), { target: { value: 'Milk' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    // It asks how much. Milk is most likely in millilitres or litres.
    const ask = screen.getByRole('dialog', { name: 'How much Milk?' })
    fireEvent.click(within(ask).getByRole('button', { name: 'litres' }))
    fireEvent.change(within(ask).getByLabelText('How much do you have?'), { target: { value: '2' } })
    fireEvent.click(within(ask).getByRole('button', { name: 'Add to pantry' }))
    expect(readPantry().milk.amount).toEqual({ value: 2000, unit: 'ml' })
    expect(screen.getByRole('region', { name: 'Fridge, freezer and fresh' })).toHaveTextContent('MilkAbout 2 litres')

    fireEvent.click(screen.getByRole('button', { name: 'More about Milk' }))
    const sheet = screen.getByRole('dialog', { name: 'Milk' })
    fireEvent.click(within(sheet).getByRole('switch', { name: /Keep this stocked/ }))
    expect(readPantry().milk.keepStocked).toBe(true)
    fireEvent.click(within(sheet).getByRole('button', { name: 'Remove from pantry' }))
    expect(readPantry().milk).toBeUndefined()
  })
})

describe('pantries saved before food names were tidied', () => {
  it('still match the list: "garlic cloves" is filed as garlic clove', () => {
    window.localStorage.setItem(
      'forkcast:pantry',
      JSON.stringify({ 'garlic cloves': { key: 'garlic cloves', name: 'Garlic cloves', status: 'have', keepStocked: false, onList: false } }),
    )
    window.dispatchEvent(new CustomEvent('forkcast:came-from-account', { detail: 'pantry' }))
    expect(readPantry()['garlic clove']).toMatchObject({ key: 'garlic clove', name: 'Garlic cloves', status: 'have' })
    expect(readPantry()['garlic cloves']).toBeUndefined()
  })
})
