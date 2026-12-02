import type { ButtonHTMLAttributes } from 'react'
import { Link } from '../navigation/Link'
import type { Route } from '../navigation/routes'
import './Button.css'

type Variant = 'primary' | 'secondary' | 'small'

function buttonClass(variant: Variant, className: string) {
  const variantClass = variant === 'small' ? 'button--secondary button--small' : `button--${variant}`
  return `button ${variantClass} ${className}`.trim()
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** primary: the one main action on a screen. secondary: any other action. small: a secondary button inside a card. */
  variant?: Variant
}

export function Button({ variant = 'secondary', className = '', type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, className)} {...rest} />
}

type ButtonLinkProps = Omit<Parameters<typeof Link>[0], 'to'> & {
  to: Route
  variant?: Variant
}

/** Looks exactly like a Button, but takes you to another screen. */
export function ButtonLink({ variant = 'secondary', className = '', ...rest }: ButtonLinkProps) {
  return <Link className={buttonClass(variant, className)} {...rest} />
}
