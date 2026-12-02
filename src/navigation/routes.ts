// A very small page switcher. Each screen has its own web address (/plan, /recipes...),
// so the phone's back button works. Cloudflare already sends every address to the app.

export type Route = 'tonight' | 'plan' | 'recipes' | 'list' | 'pantry' | 'settings' | 'cook' | 'skip' | 'new-plan'

const paths: Record<Route, string> = {
  tonight: '/',
  plan: '/plan',
  recipes: '/recipes',
  list: '/list',
  pantry: '/pantry',
  settings: '/settings',
  cook: '/cook',
  skip: '/skip',
  'new-plan': '/new-plan',
}

export function pathFor(route: Route) {
  return paths[route]
}

export function routeFromPath(pathname: string): Route {
  const clean = pathname.replace(/\/+$/, '') || '/'
  const match = (Object.keys(paths) as Route[]).find((r) => paths[r] === clean)
  return match ?? 'tonight'
}

export const CHANGE = 'forkcast:navigate'

export function navigate(route: Route) {
  // Keep ?sample=... so the sample data choice survives moving between screens.
  window.history.pushState(null, '', pathFor(route) + window.location.search)
  window.dispatchEvent(new Event(CHANGE))
  document.scrollingElement?.scrollTo?.(0, 0)
}
