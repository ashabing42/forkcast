import type { ButtonHTMLAttributes } from 'react'
import './Chip.css'

type ChipProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  /** Picked chips have a coral border on coral tint. */
  picked: boolean
}

/** A choice you can switch on and off: days, meals, diet, filters. */
export function Chip({ picked, className = '', ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={picked}
      className={`chip ${picked ? 'chip--picked' : ''} ${className}`.trim()}
      {...rest}
    />
  )
}
