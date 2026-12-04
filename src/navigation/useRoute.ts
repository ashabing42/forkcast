import { useEffect, useState } from 'react'
import { CHANGE, routeFromPath, type Route } from './routes'

export function useRoute(): Route {
  const [route, setRoute] = useState(() => routeFromPath(window.location.pathname))
  useEffect(() => {
    const update = () => setRoute(routeFromPath(window.location.pathname))
    window.addEventListener('popstate', update)
    window.addEventListener(CHANGE, update)
    return () => {
      window.removeEventListener('popstate', update)
      window.removeEventListener(CHANGE, update)
    }
  }, [])
  return route
}

/** The whole address, like /cook/curry, kept up to date as you move around. */
export function usePathname(): string {
  const [path, setPath] = useState(() => window.location.pathname)
  useEffect(() => {
    const update = () => setPath(window.location.pathname)
    window.addEventListener('popstate', update)
    window.addEventListener(CHANGE, update)
    return () => {
      window.removeEventListener('popstate', update)
      window.removeEventListener(CHANGE, update)
    }
  }, [])
  return path
}
