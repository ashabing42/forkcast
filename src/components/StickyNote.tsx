import type { ReactNode } from 'react'
import './StickyNote.css'

/** A yellow post-it for reminders and tips. Never use it for warnings. */
export function StickyNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="sticky-note">
      <h2 className="dish">{title}</h2>
      <div className="body">{children}</div>
    </aside>
  )
}
