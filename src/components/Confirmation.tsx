import type { ReactNode } from 'react'
import { Button } from './Button'
import { TickIcon } from './icons'
import './Confirmation.css'

type ConfirmationProps = {
  /** What happened: "Tonight's skipped." */
  title: string
  /** What it changed: "The curry moves to Saturday." */
  children?: ReactNode
  /** Always offer Undo when the change can be undone. */
  onUndo?: () => void
}

/** Shows that a change worked: coral border on coral tint, a round tick, and Undo. */
export function Confirmation({ title, children, onUndo }: ConfirmationProps) {
  return (
    <div className="confirmation confirmation--undo" role="status">
      <span className="confirmation__tick" aria-hidden="true">
        <TickIcon size={18} strokeWidth={2.8} />
      </span>
      <div className="confirmation__text">
        <p className="item">{title}</p>
        {children && <p className="small">{children}</p>}
      </div>
      {onUndo && (
        <Button variant="small" onClick={onUndo}>
          Undo
        </Button>
      )}
    </div>
  )
}
