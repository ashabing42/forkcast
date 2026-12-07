import { useEffect, useId, useRef, type ReactNode } from 'react'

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

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * A panel that slides up over the screen for a quick choice.
 * Closes on Esc or a tap outside, keeps the keyboard inside while open,
 * and puts focus back where it was when it closes.
 */
export function BottomSheet({ title, label, onClose, children, actions }: BottomSheetProps) {
  const titleId = useId()
  const sheet = useRef<HTMLDivElement>(null)
  // The latest onClose, so the effect below runs only when the sheet opens.
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    sheet.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close.current()
        return
      }
      if (e.key !== 'Tab' || !sheet.current) return
      const items = [...sheet.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      const at = document.activeElement
      if (e.shiftKey && (at === first || at === sheet.current)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && at === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (before?.isConnected) before.focus()
    }
  }, [])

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
