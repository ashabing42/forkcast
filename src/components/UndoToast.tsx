import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { UNDO_TIME, type UndoMessage } from './useUndoMessages'
import './UndoToast.css'

export type Shown = UndoMessage & { id: number }

/** The Undo messages showing now, over the top of the screen. Made by useUndoMessages. */
export function UndoMessages({ shown, onHide }: { shown: Shown[]; onHide: (id: number) => void }) {
  if (!shown.length) return null
  return createPortal(
    <div className="undo-messages">
      {shown.map((m, i) => (
        <UndoToast key={m.id} message={m} behind={shown.length - 1 - i} onHide={() => onHide(m.id)} />
      ))}
    </div>,
    document.body,
  )
}

/**
 * Pinky red, at the top of the screen, right after a change you might want back: what happened,
 * what it changed, and Undo. Stays while you're on it with the keyboard. The newest is in front;
 * older ones peek out underneath, so a pile of them never covers more of the screen than one.
 */
function UndoToast({ message, behind, onHide }: { message: UndoMessage; behind: number; onHide: () => void }) {
  const [paused, setPaused] = useState(false)
  const hide = useRef(onHide)
  useEffect(() => {
    hide.current = onHide
  })
  useEffect(() => {
    if (paused) return
    const timer = setTimeout(() => hide.current(), UNDO_TIME)
    return () => clearTimeout(timer)
  }, [paused])

  return (
    <div
      className={`undo-toast ${paused ? 'undo-toast--paused' : ''}`.trim()}
      role="status"
      style={{ '--behind': behind } as CSSProperties}
      inert={behind > 0}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="undo-toast__row">
        <div className="undo-toast__text">
          <p className="undo-toast__title">{message.title}</p>
          {message.text && <p className="undo-toast__body">{message.text}</p>}
        </div>
        <button
          type="button"
          className="undo-toast__undo"
          onClick={() => {
            message.onUndo()
            onHide()
          }}
        >
          Undo
        </button>
      </div>
      <span className="undo-toast__time" aria-hidden="true" />
    </div>
  )
}
