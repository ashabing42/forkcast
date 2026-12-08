import type { ReactNode } from 'react'
import './EmptyState.css'

type EmptyStateProps = {
  icon: ReactNode
  title: string
  children: ReactNode
  /** The buttons under the text. */
  actions?: ReactNode
}

/** A screen with nothing on it yet: a round icon, a Kalam heading, a line on what happens next, and what to do now. */
export function EmptyState({ icon, title, children, actions }: EmptyStateProps) {
  return (
    <section className="empty-state" aria-label={title}>
      <span className="empty-state__icon" aria-hidden="true">
        {icon}
      </span>
      <h2 className="empty-state__title">{title}</h2>
      <p className="body empty-state__text">{children}</p>
      {actions && <div className="empty-state__actions">{actions}</div>}
    </section>
  )
}

/** A small cream box that explains why something is worth doing. Not a warning, not a sticky note. */
export function InfoBox({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <aside className="info-box" aria-label={title}>
      {title && <strong className="info-box__title">{title}</strong>}
      <span className="small">{children}</span>
      {action && <div className="info-box__action">{action}</div>}
    </aside>
  )
}
