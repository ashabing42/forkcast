import type { ReactNode } from 'react'
import './Tag.css'

/** A small label of information, like the cooking time. Never tappable. */
export function Tag({ children, tone = 'blue' }: { children: ReactNode; tone?: 'blue' | 'coral' }) {
  return <span className={`tag tag--${tone}`}>{children}</span>
}
