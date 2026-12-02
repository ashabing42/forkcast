import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('uses the coral fill only for the primary button', () => {
    render(
      <>
        <Button variant="primary">Make shopping list</Button>
        <Button>Skip tonight</Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Make shopping list' })).toHaveClass('button--primary')
    expect(screen.getByRole('button', { name: 'Skip tonight' })).toHaveClass('button--secondary')
  })
})
