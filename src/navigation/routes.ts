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
  // One recipe, like /recipes/716429, belongs to the Recipes tab.
  if (recipeIdFromPath(clean) !== null) return 'recipes'
  const match = (Object.keys(paths) as Route[]).find((r) => paths[r] === clean)
  return match ?? 'tonight'
}

export const CHANGE = 'forkcast:navigate'

/** The recipe open on screen, from an address like /recipes/716429, or null. */
export function recipeIdFromPath(pathname: string): number | null {
  const match = pathname.match(/^\/recipes\/(\d+)\/?$/)
  return match ? Number(match[1]) : null
}

/** Opens one recipe on its own address, so the phone's back button returns to the list. */
export function openRecipe(id: number) {
  goTo(`/recipes/${id}`)
}

export function navigate(route: Route) {
  goTo(pathFor(route))
}

function goTo(path: string) {
  // Keep ?sample=... so the sample data choice survives moving between screens.
  window.history.pushState(null, '', path + window.location.search)
  window.dispatchEvent(new Event(CHANGE))
  document.scrollingElement?.scrollTo?.(0, 0)
}
