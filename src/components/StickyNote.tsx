import type { ReactNode } from 'react'
import './StickyNote.css'

type StickyNoteProps = {
  title: string
  children: ReactNode
  /** Which way the paper leans. Notes tilt very slightly, like a real post-it. */
  tilt?: 'left' | 'right'
}

/** A yellow post-it for reminders and tips. Never use it for warnings. */
export function StickyNote({ title, children, tilt = 'right' }: StickyNoteProps) {
  return (
    <aside className={`sticky-note sticky-note--${tilt}`}>
      <h2 className="sticky-note__title">{title}</h2>
      <p className="sticky-note__body">{children}</p>
    </aside>
  )
}
