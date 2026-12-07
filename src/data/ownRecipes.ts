// The recipes you add yourself: from a link, pasted or typed, or step by step (PRD 3.2.2).
// Kept on the phone, and in your account once you sign in (saved.ts, account.ts), like the pantry.
// Until the account's table knows about recipes (supabase/migrations/0004_my_recipes.sql), they're
// kept on the phone only, and go up the first time they can.
//
// Deleting a recipe only hides it, so a plan that already uses it keeps working, and Undo can bring it back.
import { useSyncExternalStore } from 'react'
import type { Equipment } from './preferences'
import type { MealType } from './planner'
import type { DietLabel } from './recipeRules'
import type { Ingredient } from './recipes'
import { CAME_FROM_ACCOUNT, changedOnPhone, savedThings } from './saved'

export type OwnRecipe = {
  /** "own-k3j9x2", used in the web address: /recipes/own-k3j9x2 */
  id: string
  title: string
  /** How many people the amounts are for. Amounts are scaled from this to any plan. */
  serves: number
  minutes: number | null
  meals: MealType[]
  /** The diets it fits. You confirm these: plans treat them as hard rules. */
  diet: DietLabel[]
  /** What it can't be made without: an oven, a hob… */
  needs: Equipment[]
  ingredients: Ingredient[]
  steps: string[]
  /** Something to do ahead, like "Soak the chickpeas the night before". */
  prep: string
  image: string | null
  /** The page it came from, when it was imported from a link. */
  source: { name: string; url: string } | null
  added: number
  deleted?: boolean
}

const KEY = savedThings.recipes
const CHANGED = 'forkcast:own-recipes-changed'

function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function isRecipe(r: unknown): r is OwnRecipe {
  const x = r as OwnRecipe
  return !!x && typeof x.id === 'string' && typeof x.title === 'string' && Array.isArray(x.ingredients) && Array.isArray(x.steps)
}

let last: { raw: string | null; all: OwnRecipe[] } = { raw: null, all: [] }

/** Every recipe you've added, deleted ones included (plans may still use them). */
export function allOwnRecipes(): OwnRecipe[] {
  let raw: string | null = null
  try {
    raw = storage()?.getItem(KEY) ?? null
  } catch {
    raw = null
  }
  if (raw !== last.raw) {
    let all: OwnRecipe[] = []
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : []
      all = Array.isArray(parsed)
        ? parsed.filter(isRecipe).map((r) => ({
            ...r,
            serves: r.serves > 0 ? r.serves : 2,
            meals: Array.isArray(r.meals) && r.meals.length ? r.meals : ['dinner'],
            diet: Array.isArray(r.diet) ? r.diet : [],
            needs: Array.isArray(r.needs) ? r.needs : [],
            prep: r.prep ?? '',
            image: r.image ?? null,
            source: r.source ?? null,
          }))
        : []
    } catch {
      all = []
    }
    last = { raw, all }
  }
  return last.all
}

/** The recipes you've added and not deleted, newest first. */
export function ownRecipes(): OwnRecipe[] {
  return allOwnRecipes()
    .filter((r) => !r.deleted)
    .sort((a, b) => b.added - a.added)
}

export function ownRecipe(id: string): OwnRecipe | undefined {
  return allOwnRecipes().find((r) => r.id === id)
}

function save(all: OwnRecipe[]) {
  try {
    storage()?.setItem(KEY, JSON.stringify(all))
  } catch {
    // Storage switched off: nothing was saved.
  }
  changedOnPhone('recipes')
  window.dispatchEvent(new Event(CHANGED))
}

function newId() {
  return `own-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

/** Saves a new recipe, or changes one you already have (same id). Returns its id. */
export function saveOwnRecipe(recipe: Omit<OwnRecipe, 'id' | 'added'> & { id?: string; added?: number }): string {
  const all = allOwnRecipes()
  const id = recipe.id && all.some((r) => r.id === recipe.id) ? recipe.id : newId()
  const before = all.find((r) => r.id === id)
  const next: OwnRecipe = { ...recipe, id, added: before?.added ?? recipe.added ?? Date.now(), deleted: undefined }
  save(before ? all.map((r) => (r.id === id ? next : r)) : [...all, next])
  return id
}

export function deleteOwnRecipe(id: string) {
  save(allOwnRecipes().map((r) => (r.id === id ? { ...r, deleted: true } : r)))
}

export function restoreOwnRecipe(id: string) {
  save(allOwnRecipes().map((r) => (r.id === id ? { ...r, deleted: undefined } : r)))
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGED, listener)
  window.addEventListener('storage', listener)
  window.addEventListener(CAME_FROM_ACCOUNT, listener)
  return () => {
    window.removeEventListener(CHANGED, listener)
    window.removeEventListener('storage', listener)
    window.removeEventListener(CAME_FROM_ACCOUNT, listener)
  }
}

/** Your recipes. Screens re-draw when one is added, changed or deleted. */
export function useOwnRecipes(): OwnRecipe[] {
  const all = useSyncExternalStore(subscribe, allOwnRecipes)
  return all.filter((r) => !r.deleted).sort((a, b) => b.added - a.added)
}

// --- Adding a recipe from getting started ------------------------------------------------------

/**
 * Set when "Add my own recipes" is pressed on the last getting-started question, so adding a recipe
 * offers "Make my plan" and goes back to it. Kept for this visit only.
 */
const FROM_START = 'forkcast:adding-from-start'

export function startAddingFromGettingStarted(answers: unknown) {
  try {
    window.sessionStorage.setItem(FROM_START, JSON.stringify(answers))
  } catch {
    // No session storage: adding a recipe works, it just won't offer to go back.
  }
}

/** The getting-started answers kept while you add recipes, or null when you didn't come from there. */
export function addingFromGettingStarted(): unknown {
  try {
    const raw = window.sessionStorage.getItem(FROM_START)
    return raw ? (JSON.parse(raw) as unknown) : null
  } catch {
    return null
  }
}

export function doneAddingFromGettingStarted() {
  try {
    window.sessionStorage.removeItem(FROM_START)
  } catch {
    // Nothing to forget.
  }
}

// --- "Saved to My recipes" ------------------------------------------------------------------------

/** The recipe just saved, so its page can say so for a minute afterwards. */
let justSaved: { id: string; edited: boolean; at: number } | null = null

export function markJustSaved(id: string, edited: boolean) {
  justSaved = { id, edited, at: Date.now() }
}

export function wasJustSaved(id: string): { edited: boolean } | null {
  return justSaved?.id === id && Date.now() - justSaved.at < 60_000 ? { edited: justSaved.edited } : null
}
