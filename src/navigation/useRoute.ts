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
