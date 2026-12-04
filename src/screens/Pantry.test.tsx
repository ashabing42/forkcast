import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { haveIt, readPantry } from '../data/pantry'
import { Pantry } from './Pantry'

describe('Pantry', () => {
  it('starts empty, with a way to fill in lots at once', () => {
    render(<Pantry />)
    expect(screen.getByText('Your pantry fills itself in')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Fill in lots at once' }))
    fireEvent.click(screen.getByRole('button', { name: 'Olive oil' }))
    fireEvent.click(screen.getByRole('button', { name: 'Salt' }))
    expect(screen.getByRole('button', { name: 'Salt' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByRole('region', { name: 'Oils, sauces and spreads' })).toHaveTextContent('Olive oil')
    expect(screen.getByRole('region', { name: 'Herbs, spices and stock' })).toHaveTextContent('Salt')
  })

  it('asks when to buy something that ran out, with Undo', () => {
    haveIt('basmati rice', 'salt')
    render(<Pantry />)
    fireEvent.click(screen.getByRole('button', { name: 'Basmati rice ran out' }))
    const sheet = screen.getByRole('dialog', { name: 'Ran out of Basmati rice' })
    fireEvent.click(within(sheet).getByRole('button', { name: 'When a plan needs it' }))
    expect(screen.getByRole('status')).toHaveTextContent('Basmati rice: ran out')
    expect(screen.getByRole('status')).toHaveTextContent('when a plan needs it')
    const out = screen.getByRole('region', { name: 'Ran out' })
    expect(out).toHaveTextContent('Basmati rice')
    expect(readPantry()['basmati rice'].status).toBe('out')

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.queryByRole('region', { name: 'Ran out' })).not.toBeInTheDocument()
    expect(readPantry()['basmati rice'].status).toBe('have')
  })

  it('can put something that ran out on the list now', () => {
    haveIt('salt')
    render(<Pantry />)
    fireEvent.click(screen.getByRole('button', { name: 'Salt ran out' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add to list now' }))
    expect(readPantry().salt).toMatchObject({ status: 'out', onList: true })
    expect(screen.getByRole('status')).toHaveTextContent("It's on your shopping list now.")
  })

  it('can add a run out item to the list anyway, or say you got more', () => {
    haveIt('salt')
    render(<Pantry />)
    fireEvent.click(screen.getByRole('button', { name: 'Salt ran out' }))
    fireEvent.click(screen.getByRole('button', { name: 'When a plan needs it' }))
    const out = screen.getByRole('region', { name: 'Ran out' })
    fireEvent.click(within(out).getByRole('button', { name: 'Add Salt to list' }))
    expect(out).toHaveTextContent('On your list')
    expect(readPantry().salt.onList).toBe(true)
    fireEvent.click(within(out).getByRole('button', { name: 'Got more Salt' }))
    expect(readPantry().salt).toMatchObject({ status: 'have', onList: false })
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
