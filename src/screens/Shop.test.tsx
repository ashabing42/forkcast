import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Plan } from '../data/planner'
import { emptyListState, saveListState } from '../data/shoppingList'
import { Shop } from './Shop'

const plan: Plan = {
  start: '2026-12-03',
  length: 1,
  mix: 'mine',
  mealTypes: ['dinner'],
  days: [{ day: '2026-12-03', off: false, meals: [{ meal: 'dinner', recipeId: 'salmon' }] }],
}

afterEach(() => window.localStorage.clear())

const tab = (name: RegExp) => screen.getByRole('button', { name })

describe('Shop', () => {
  it('shows one part of the shop at a time, with a tab for each', () => {
    render(<Shop plan={plan} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Fruit and veg' })).toBeInTheDocument()
    expect(tab(/^Fruit and veg/)).toHaveAttribute('aria-current', 'step')
    expect(tab(/^Fruit and veg/)).toHaveTextContent('0/3')
    expect(screen.getByRole('checkbox', { name: /^Baby potatoes/ })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /^Salmon fillets/ })).not.toBeInTheDocument()
  })

  it('ticks things where they are, and colours the tab when the section is done', () => {
    render(<Shop plan={plan} />)
    const names = ['Baby potatoes', 'Green beans', 'Lemon']
    for (const name of names) fireEvent.click(screen.getByRole('checkbox', { name: new RegExp(`^${name}`) }))
    for (const name of names) expect(screen.getByRole('checkbox', { name: new RegExp(`^${name}`) })).toBeChecked()
    expect(tab(/^Fruit and veg/)).toHaveClass('section-tabs__tab--done')
    expect(screen.getByRole('button', { name: 'Next: Meat and fish' })).toHaveClass('button--primary')
  })

  it('moves on with Next', () => {
    render(<Shop plan={plan} />)
    fireEvent.click(screen.getByRole('button', { name: 'Next: Meat and fish' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Meat and fish' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /^Salmon fillets/ })).toBeInTheDocument()
  })

  it('puts your own extras in the right part of the shop', () => {
    saveListState({ ...emptyListState(plan), extras: [{ key: 'extra|1', name: 'Milk' }, { key: 'extra|2', name: 'Bin bags' }] })
    render(<Shop plan={plan} />)
    fireEvent.click(tab(/^Dairy, eggs and chilled/))
    expect(screen.getByRole('checkbox', { name: /^Milk/ })).toBeInTheDocument()
    fireEvent.click(tab(/^Other/))
    expect(screen.getByRole('checkbox', { name: /^Bin bags/ })).toBeInTheDocument()
  })
})
