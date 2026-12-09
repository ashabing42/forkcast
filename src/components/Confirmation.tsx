import type { ReactNode } from 'react'
import { TickIcon } from './icons'
import './Confirmation.css'

type ConfirmationProps = {
  /** What happened: "Saved to My recipes." */
  title: string
  /** One more line, if it helps: "It's in My recipes now." */
  children?: ReactNode
}

/**
 * Shows that something worked and needs nothing more: coral border on coral tint, a round tick
 * ("Saved to My recipes.", "Marked as cooked."). A change you might want back gets the red Undo
 * message instead (useUndoMessages).
 */
export function Confirmation({ title, children }: ConfirmationProps) {
  return (
    <div className="confirmation" role="status">
      <span className="confirmation__tick" aria-hidden="true">
        <TickIcon size={18} strokeWidth={2.8} />
      </span>
      <div className="confirmation__text">
        <p className="item">{title}</p>
        {children && <p className="small">{children}</p>}
      </div>
    </div>
  )
}
