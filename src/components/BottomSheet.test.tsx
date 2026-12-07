import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { BottomSheet } from './BottomSheet'

function Opener() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {open && (
        <BottomSheet
          title="Ran out of milk?"
          onClose={() => setOpen(false)}
          actions={
            <>
              <button type="button">Add to list now</button>
              <button type="button" onClick={() => setOpen(false)}>
                Cancel
              </button>
            </>
          }
        >
          <p>When do you want to buy more?</p>
        </BottomSheet>
      )}
    </>
  )
}

describe('BottomSheet', () => {
  it('is named by its title, takes focus, and gives it back when it closes', () => {
    render(<Opener />)
    const open = screen.getByRole('button', { name: 'Open' })
    open.focus()
    fireEvent.click(open)
    const sheet = screen.getByRole('dialog', { name: 'Ran out of milk?' })
    expect(sheet).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(open).toHaveFocus()
  })

  it('closes on Esc and on a tap outside, but not on a tap inside', () => {
    const onClose = vi.fn()
    const { container } = render(
      <BottomSheet title="Milk" label="How much milk?" onClose={onClose}>
        <p>Roughly is fine.</p>
      </BottomSheet>,
    )
    fireEvent.click(screen.getByRole('dialog', { name: 'How much milk?' }))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(container.querySelector('.sheet-backdrop')!)
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('keeps Tab inside the sheet', () => {
    render(<Opener />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    const first = screen.getByRole('button', { name: 'Add to list now' })
    const last = screen.getByRole('button', { name: 'Cancel' })
    last.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(first).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(last).toHaveFocus()
  })
})
