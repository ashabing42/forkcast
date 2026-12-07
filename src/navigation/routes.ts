// A very small page switcher. Each screen has its own web address (/recipes, /list...),
// so the phone's back button works. Cloudflare already sends every address to the app.

// 'tonight' is home: What's cooking? with tonight's meal and the rest of the plan below it.
export type Route = 'tonight' | 'recipes' | 'list' | 'pantry' | 'account' | 'meal' | 'cook' | 'new-plan' | 'shop' | 'welcome' | 'first-plan' | 'about'

const paths: Record<Route, string> = {
  tonight: '/',
  recipes: '/recipes',
  list: '/list',
  pantry: '/pantry',
  account: '/account',
  meal: '/meal',
  cook: '/cook',
  'new-plan': '/new-plan',
  shop: '/shopping',
  welcome: '/start',
  'first-plan': '/start/plan',
  about: '/about',
}

export function pathFor(route: Route) {
  return paths[route]
}

export function routeFromPath(pathname: string): Route {
  const clean = pathname.replace(/\/+$/, '') || '/'
  // One recipe, like /recipes/716429, belongs to the Recipes tab.
  if (recipeKeyFromPath(clean) !== null) return 'recipes'
  // A meal from your plan, like /meal/curry: its recipe, with Start cooking.
  if (mealKeyFromPath(clean) !== null) return 'meal'
  // Cooking one recipe, like /cook/curry.
  if (cookKeyFromPath(clean) !== null) return 'cook'
  // Older addresses: the plan is part of home now, and Settings lives in Account.
  if (clean === '/settings') return 'account'
  const match = (Object.keys(paths) as Route[]).find((r) => paths[r] === clean)
  return match ?? 'tonight'
}

export const CHANGE = 'forkcast:navigate'

/**
 * The recipe open on screen, from its address, or null.
 * /recipes/716429 is a Spoonacular recipe; /recipes/egg-fried-rice is one of our starter recipes.
 */
export function recipeKeyFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/recipes\/([a-z0-9-]+)\/?$/)
  return match ? match[1] : null
}

/** The recipe being cooked, from an address like /cook/curry, or null. */
export function cookKeyFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/cook\/([a-z0-9:-]+)\/?$/)
  return match ? match[1] : null
}

/** A meal from your plan, from an address like /meal/curry, or null. */
export function mealKeyFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/meal\/([a-z0-9:-]+)\/?$/)
  return match ? match[1] : null
}

/** The recipe page for a meal in your plan: the card with what you need, then Start cooking. */
export function mealPath(recipeId: string) {
  return `/meal/${recipeId}`
}

/** Cook mode for one recipe, on its own address so leaving and coming back returns to it. */
export function cookPath(recipeId: string) {
  return `/cook/${recipeId}`
}

export function openCook(recipeId: string) {
  goTo(cookPath(recipeId))
}

/** Opens one recipe on its own address, so the phone's back button returns to the list. */
export function openRecipe(key: number | string) {
  goTo(`/recipes/${key}`)
}

export function navigate(route: Route) {
  goTo(pathFor(route))
}

/** Goes to an address inside the app, like /cook/curry, without reloading the page. */
export function goTo(path: string) {
  // Keep ?sample=... so the sample data choice survives moving between screens.
  window.history.pushState(null, '', path + window.location.search)
  window.dispatchEvent(new Event(CHANGE))
  document.scrollingElement?.scrollTo?.(0, 0)
}
