// Spoonacular recipes in a plan. Spoonacular's free plan lets us keep its recipes for an hour, so a
// plan keeps only each recipe's number ("sp:12345") and the recipe itself is fetched again when it's
// needed (decided 7 December 2026). Fetched recipes are kept on the phone for up to an hour, then
// dropped, so opening the app again within the hour costs nothing. Our server (worker/) also keeps
// them for an hour, so a reload doesn't use the allowance.
import { useEffect, useSyncExternalStore } from 'react'
import type { PlanRecipe } from './recipeBook'
import { fullDiet, needsFrom } from './recipeRules'
import { getRecipes, type Recipe, type RecipeProblem } from './recipes'

/** Plans refer to a Spoonacular recipe as "sp:" and its number. */
export const ONLINE = 'sp:'

export const KEEP_FOR_MS = 60 * 60 * 1000
const KEY = 'forkcast:online-recipes'
const CHANGED = 'forkcast:online-recipes-changed'

export function isOnline(id: string) {
  return id.startsWith(ONLINE)
}

export function onlineNumber(id: string): number | null {
  const n = Number(id.slice(ONLINE.length))
  return isOnline(id) && Number.isInteger(n) && n > 0 ? n : null
}

type Kept = { recipe: PlanRecipe; at: number }

let kept = new Map<string, Kept>()
let loaded = false
/** Changes every time a recipe arrives or is dropped, so screens know to look again. */
let version = 0
const failed = new Map<string, RecipeProblem>()

function storage(): Storage | null {
  try {
    // The phone, not just this tab: a fresh open within the hour doesn't fetch (and pay for) them again.
    return window.localStorage
  } catch {
    return null
  }
}

function fresh(k: Kept, now = Date.now()) {
  return now - k.at < KEEP_FOR_MS
}

function load() {
  if (loaded) return
  loaded = true
  try {
    const raw = storage()?.getItem(KEY)
    const list: Kept[] = raw ? JSON.parse(raw) : []
    kept = new Map(list.filter((k) => k?.recipe?.id && fresh(k)).map((k) => [k.recipe.id, k]))
  } catch {
    kept = new Map()
  }
}

function save() {
  try {
    storage()?.setItem(KEY, JSON.stringify([...kept.values()].filter((k) => fresh(k))))
  } catch {
    // Not kept: it's fetched again next time.
  }
  version++
  window.dispatchEvent(new Event(CHANGED))
}

/** A Spoonacular recipe in Forkcast's own shape. */
export function fromSpoonacular(r: Recipe, protein: number | null = null): PlanRecipe {
  return {
    id: ONLINE + r.id,
    name: r.title,
    meals: [],
    minutes: r.minutes ?? 30,
    serves: r.serves && r.serves > 0 ? r.serves : 2,
    source: 'new',
    diet: fullDiet(r.diet),
    protein,
    needs: needsFrom(r.equipment),
    ingredients: r.ingredients.map(({ name, amount, unit }) => ({ name, amount, unit })),
    equipment: r.equipment,
    steps: r.steps,
    // Spoonacular's own photo address. Kept only with the recipe, for up to an hour.
    image: r.image,
  }
}

/** A fetched Spoonacular recipe, if we have it from the last hour. */
export function onlineRecipe(id: string): PlanRecipe | undefined {
  load()
  const k = kept.get(id)
  if (!k) return undefined
  if (!fresh(k)) {
    kept.delete(id)
    return undefined
  }
  return k.recipe
}

/** Keeps recipes that just arrived, so cook mode and the list can use them. */
export function keepOnline(recipes: PlanRecipe[]) {
  load()
  const at = Date.now()
  for (const r of recipes) {
    kept.set(r.id, { recipe: r, at })
    failed.delete(r.id)
  }
  save()
}

const fetching = new Set<string>()

/** Fetches any of these Spoonacular recipes we don't have, all in one go. */
export async function fetchOnline(ids: string[]): Promise<void> {
  const missing = [...new Set(ids)].filter((id) => isOnline(id) && !onlineRecipe(id) && !fetching.has(id))
  const numbers = missing.map(onlineNumber).filter((n): n is number => n !== null)
  if (!numbers.length) return
  missing.forEach((id) => fetching.add(id))
  const result = await getRecipes(numbers)
  missing.forEach((id) => fetching.delete(id))
  if (result.ok) {
    keepOnline(result.data.map((r) => fromSpoonacular(r)))
    // Anything Spoonacular didn't send back can't be found any more.
    for (const id of missing) if (!onlineRecipe(id)) failed.set(id, 'not-found')
  } else {
    for (const id of missing) failed.set(id, result.problem)
  }
  version++
  window.dispatchEvent(new Event(CHANGED))
}

export type OnlineStatus = 'ready' | 'loading' | RecipeProblem

/**
 * What to say when a recipe from our library isn't here, for each reason. Running out of the day's
 * look-ups isn't a signal problem, so it says so, and that the recipe is back tomorrow.
 */
export function missingRecipeWords(status: OnlineStatus): { title: string; text: string } {
  switch (status) {
    case 'ready':
    case 'loading':
      return { title: 'Getting your recipe…', text: 'Just a moment.' }
    case 'limit':
      return {
        title: 'Back tomorrow',
        text: "This recipe comes from our recipe library, and we've used up today's look-ups. It'll be back tomorrow. Cooking now? Swap it for one of your recipes.",
      }
    case 'not-found':
      return { title: 'This recipe has gone', text: "Our recipe library doesn't have it any more. Swap it for another meal." }
    case 'not-set-up':
      return { title: 'Recipe library not switched on', text: "Recipes from our library aren't switched on yet. Swap it for one of your recipes." }
    default:
      return {
        title: "We couldn't get this recipe",
        text: 'It comes from our recipe library, which needs a signal. Check your connection and try again.',
      }
  }
}

/** Whether every Spoonacular recipe in this list is here. */
export function onlineStatus(ids: string[]): OnlineStatus {
  const online = ids.filter(isOnline)
  if (online.every((id) => onlineRecipe(id))) return 'ready'
  const problem = online.map((id) => failed.get(id)).find(Boolean)
  return problem ?? 'loading'
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGED, listener)
  return () => window.removeEventListener(CHANGED, listener)
}

/** A number that changes whenever a Spoonacular recipe arrives. Screens use it to draw again. */
export function useOnlineVersion() {
  return useSyncExternalStore(subscribe, () => version)
}

/** Makes sure the Spoonacular recipes in a plan are here, fetching any that aren't. */
export function useOnlineRecipes(ids: string[]): OnlineStatus {
  useOnlineVersion()
  const wanted = ids.filter(isOnline).sort().join(',')
  useEffect(() => {
    if (wanted) void fetchOnline(wanted.split(','))
    // Recipes are only kept for an hour: check again after that while the app stays open.
    const again = window.setInterval(() => wanted && void fetchOnline(wanted.split(',')), 5 * 60 * 1000)
    return () => window.clearInterval(again)
  }, [wanted])
  return onlineStatus(ids)
}

/** For tests: forget everything. */
export function forgetOnline() {
  kept = new Map()
  failed.clear()
  fetching.clear()
  loaded = true
  try {
    storage()?.removeItem(KEY)
  } catch {
    // nothing kept
  }
  version++
}
