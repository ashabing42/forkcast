import type { ReactNode } from 'react'
import { ClockIcon } from './icons'
import './Warning.css'

/** Pinky red, for real problems only, like food about to go off. One short sentence. */
export function Warning({ children }: { children: ReactNode }) {
  return (
    <p className="warning" role="note">
      <ClockIcon />
      <span>{children}</span>
    </p>
  )
}
