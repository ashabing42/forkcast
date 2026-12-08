import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UNDO_TIME, useUndoMessages } from './useUndoMessages'

function RanOut({ onUndo = () => {} }: { onUndo?: (name: string) => void }) {
  const undo = useUndoMessages()
  return (
    <>
      {['Milk', 'Eggs'].map((name) => (
        <button key={name} type="button" onClick={() => undo.show({ title: `${name}: ran out`, onUndo: () => onUndo(name) })}>
          {name} ran out
        </button>
      ))}
      {undo.messages}
    </>
  )
}

const toasts = () => [...document.querySelectorAll('.undo-toast')].map((t) => t.querySelector('.undo-toast__title')?.textContent)

describe('Undo messages', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('shows one for each tap, and each leaves by itself after 5 seconds', () => {
    render(<RanOut />)
    fireEvent.click(screen.getByRole('button', { name: 'Milk ran out' }))
    act(() => vi.advanceTimersByTime(2000))
    fireEvent.click(screen.getByRole('button', { name: 'Eggs ran out' }))
    // Newest in front, the older one tucked behind it.
    expect(toasts()).toEqual(['Milk: ran out', 'Eggs: ran out'])
    expect(document.querySelector('.undo-toast')).toHaveAttribute('inert')

    act(() => vi.advanceTimersByTime(UNDO_TIME - 2000))
    expect(toasts()).toEqual(['Eggs: ran out'])

    act(() => vi.advanceTimersByTime(2000))
    expect(toasts()).toEqual([])
  })

  it('Undo puts back the one in front and closes it; the one behind comes forward', () => {
    const onUndo = vi.fn()
    render(<RanOut onUndo={onUndo} />)
    fireEvent.click(screen.getByRole('button', { name: 'Milk ran out' }))
    fireEvent.click(screen.getByRole('button', { name: 'Eggs ran out' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Undo' }).at(-1)!)
    expect(onUndo).toHaveBeenCalledWith('Eggs')
    expect(toasts()).toEqual(['Milk: ran out'])
    expect(document.querySelector('.undo-toast')).not.toHaveAttribute('inert')
  })

  it("stays while you're on it with the keyboard", () => {
    render(<RanOut />)
    fireEvent.click(screen.getByRole('button', { name: 'Milk ran out' }))
    fireEvent.focus(screen.getByRole('button', { name: 'Undo' }))
    act(() => vi.advanceTimersByTime(UNDO_TIME * 2))
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})
