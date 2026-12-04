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

  it('marks something run out in one tap, with Undo', () => {
    haveIt('basmati rice', 'salt')
    render(<Pantry />)
    fireEvent.click(screen.getByRole('button', { name: 'Basmati rice has run out' }))
    expect(screen.getByRole('status')).toHaveTextContent('Basmati rice marked as run out')
    const out = screen.getByRole('region', { name: 'Run out' })
    expect(out).toHaveTextContent('Basmati rice')
    expect(readPantry()['basmati rice'].status).toBe('out')

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.queryByRole('region', { name: 'Run out' })).not.toBeInTheDocument()
    expect(readPantry()['basmati rice'].status).toBe('have')
  })

  it('can add a run out item to the list anyway, or say you got more', () => {
    haveIt('salt')
    render(<Pantry />)
    fireEvent.click(screen.getByRole('button', { name: 'Salt has run out' }))
    const out = screen.getByRole('region', { name: 'Run out' })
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
    expect(screen.getByRole('region', { name: 'Fridge, freezer and fresh' })).toHaveTextContent('Milk')

    fireEvent.click(screen.getByRole('button', { name: 'More about Milk' }))
    const sheet = screen.getByRole('dialog', { name: 'Milk' })
    fireEvent.click(within(sheet).getByRole('switch', { name: /Keep this stocked/ }))
    expect(readPantry().milk.keepStocked).toBe(true)
    fireEvent.click(within(sheet).getByRole('button', { name: 'Remove from pantry' }))
    expect(readPantry().milk).toBeUndefined()
  })
})
