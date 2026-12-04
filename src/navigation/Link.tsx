import type { AnchorHTMLAttributes, MouseEvent } from 'react'
import { goTo, pathFor, type Route } from './routes'

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  to: Route
  /** A more exact address on that screen, like /cook/curry. */
  path?: string
}

/** A normal link that switches screens without reloading the page. */
export function Link({ to, path, onClick, ...rest }: LinkProps) {
  const href = path ?? pathFor(to)
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    goTo(href)
  }
  return <a href={href} onClick={handleClick} {...rest} />
}
