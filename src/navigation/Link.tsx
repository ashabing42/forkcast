import type { AnchorHTMLAttributes, MouseEvent } from 'react'
import { navigate, pathFor, type Route } from './routes'

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: Route }

/** A normal link that switches screens without reloading the page. */
export function Link({ to, onClick, ...rest }: LinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    navigate(to)
  }
  return <a href={pathFor(to)} onClick={handleClick} {...rest} />
}
