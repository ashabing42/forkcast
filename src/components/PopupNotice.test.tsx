import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PopupNotice } from './PopupNotice'

describe('PopupNotice', () => {
  it('sits in front of the app with the Forkcast plate, and Esc closes it', () => {
    const onClose = vi.fn()
    render(
      <PopupNotice title="Your sample plan" onClose={onClose} actions={<button type="button">See sample plan</button>}>
        <p>We'll show you an example meal plan for your week.</p>
      </PopupNotice>,
    )
    const popup = screen.getByRole('dialog', { name: 'Your sample plan' })
    expect(popup).toHaveAttribute('aria-modal', 'true')
    expect(popup).toHaveFocus()
    expect(popup.querySelector('.popup__plate svg')).not.toBeNull()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })
})
