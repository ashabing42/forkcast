import { useId, type ReactNode } from 'react'
import { useModal } from './useModal'

type BottomSheetProps = {
  /** Shown in the handwritten face at the top of the sheet. */
  title: ReactNode
  /** What screen readers call the sheet, if it should differ from the title. */
  label?: string
  /** Tapping the dimmed screen behind, or pressing Esc, calls this. */
  onClose: () => void
  /** One line of context, then the choices. */
  children: ReactNode
  /** The buttons at the bottom. Always include a way out (Cancel, Done…). */
  actions?: ReactNode
}

/**
 * A panel that slides up over the screen for a quick choice.
 * Closes on Esc or a tap outside, keeps the keyboard inside while open,
 * and puts focus back where it was when it closes.
 */
export function BottomSheet({ title, label, onClose, children, actions }: BottomSheetProps) {
  const titleId = useId()
  const sheet = useModal(onClose)

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        ref={sheet}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-labelledby={label ? undefined : titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="sheet__handle" aria-hidden="true" />
        <h2 className="sheet__title" id={titleId}>
          {title}
        </h2>
        {children}
        {actions && <div className="sheet__actions">{actions}</div>}
      </div>
    </div>
  )
}
