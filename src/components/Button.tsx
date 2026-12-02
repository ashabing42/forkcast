import type { ButtonHTMLAttributes } from 'react'
import './Button.css'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** primary: the one main action on a screen. secondary: any other action. small: a secondary button inside a card. */
  variant?: 'primary' | 'secondary' | 'small'
}

export function Button({ variant = 'secondary', className = '', type = 'button', ...rest }: ButtonProps) {
  const variantClass = variant === 'small' ? 'button--secondary button--small' : `button--${variant}`
  return <button type={type} className={`button ${variantClass} ${className}`.trim()} {...rest} />
}
