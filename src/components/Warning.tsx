import type { ReactNode } from 'react'
import { ClockIcon } from './icons'
import './Warning.css'

type WarningProps = {
  /** A short bold first line, when the message needs one: "We couldn't get this recipe". */
  title?: string
  /** One short sentence that says what to do. */
  children: ReactNode
}

/** Pinky red, for important things: a reminder to do something, something that changed, a problem. */
export function Warning({ title, children }: WarningProps) {
  return (
    <div className="warning" role="note">
      <ClockIcon />
      <p className="warning__text">
        {title && <strong className="warning__title">{title}</strong>}
        <span>{children}</span>
      </p>
    </div>
  )
}
