// The pantry: what's at home that lasts across several meals and plans (rice, oil, spices...).
// It only records what's at home. Only a plan decides what to buy (PRD 3.4, "Pantry rules"),
// except Keep stocked items and anything you tap "Add to list" on (PRD 3.5).
//
// Kept on the phone for now, like the shopping list, so it works without signal.
import { useSyncExternalStore } from 'react'
import { food, foodKey, type ShopSection } from './foods'

export type PantryStatus = 'have' | 'out'

export type PantryItem = {
  /** The food's name in lower case ("basmati rice"), so the list and the pantry match up. */
  key: string
  /** As you'd say it: "Basmati rice". */
  name: string
  status: PantryStatus
  /** Something you always want at home (milk, coffee). Goes on the list as soon as it runs out. */
  keepStocked: boolean
  /** Run out, and you tapped "Add to list" to buy it anyway. */
  onList: boolean
}

export type Pantry = Record<string, PantryItem>

const PANTRY_KEY = 'forkcast:pantry'

function capital(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function pantryKey(name: string) {
  return foodKey(name)
}

function load(): Pantry {
  try {
    const raw = window.localStorage.getItem(PANTRY_KEY)
    if (!raw) return {}
    const saved = JSON.parse(raw) as Pantry
    return saved && typeof saved === 'object' ? saved : {}
  } catch {
    return {}
  }
}

let pantry: Pantry | null = null
const listeners = new Set<() => void>()

function current(): Pantry {
  pantry ??= load()
  return pantry
}

function set(next: Pantry) {
  pantry = next
  try {
    window.localStorage.setItem(PANTRY_KEY, JSON.stringify(next))
  } catch {
    // Private browsing or storage switched off: the pantry still works until the page closes.
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** What's in the pantry. Screens re-draw when it changes. */
export function usePantry(): Pantry {
  return useSyncExternalStore(subscribe, current)
}

export function readPantry(): Pantry {
  return current()
}

/** Only for tests: start again with an empty (or given) pantry. */
export function resetPantryForTests(next: Pantry = {}) {
  pantry = null
  window.localStorage.removeItem(PANTRY_KEY)
  if (Object.keys(next).length) set(next)
  else listeners.forEach((l) => l())
}

// --- Changes, each one tap ----------------------------------------------------------------

function change(names: string[], edit: (item: PantryItem) => PantryItem) {
  const next = { ...current() }
  for (const name of names) {
    const key = pantryKey(name)
    const item = next[key] ?? { key, name: capital(name.trim()), status: 'have', keepStocked: false, onList: false }
    next[key] = edit(item)
  }
  set(next)
}

/** "Have it": it's at home. Adds it if it's new. */
export function haveIt(...names: string[]) {
  change(names, (item) => ({ ...item, status: 'have', onList: false }))
}

/** "Run out" (or "I'm actually out"). Not added to the list by itself, unless it's Keep stocked. */
export function runOut(...names: string[]) {
  change(names, (item) => ({ ...item, status: 'out' }))
}

/** On a Run out item: buy it anyway, even though no plan needs it. Tap again to take it off. */
export function setOnList(name: string, onList: boolean) {
  change([name], (item) => ({ ...item, onList }))
}

export function setKeepStocked(name: string, keepStocked: boolean) {
  change([name], (item) => ({ ...item, keepStocked }))
}

export function removeFromPantry(name: string) {
  const next = { ...current() }
  delete next[pantryKey(name)]
  set(next)
}

/** Puts an item back exactly as it was (for Undo). null takes it out again. */
export function restore(key: string, item: PantryItem | null) {
  const next = { ...current() }
  if (item) next[key] = item
  else delete next[key]
  set(next)
}

// --- Reading it --------------------------------------------------------------------------

export function pantryItem(name: string): PantryItem | undefined {
  return current()[pantryKey(name)]
}

/** Run out items that should be on the next list anyway: Keep stocked, or "Add to list". */
export function wantedFromPantry(p: Pantry): PantryItem[] {
  return Object.values(p).filter((i) => i.status === 'out' && (i.keepStocked || i.onList))
}

/** The groups on the Pantry screen. Fresh things you keep stocked (milk) go under "Fridge and fresh". */
export type PantryGroup = { id: string; name: string; sections: ShopSection[] }

export const pantryGroups: PantryGroup[] = [
  { id: 'dry', name: 'Rice, pasta and dry food', sections: ['dry-food'] },
  { id: 'oils', name: 'Oils, sauces and spreads', sections: ['oils-sauces'] },
  { id: 'spices', name: 'Herbs, spices and stock', sections: ['herbs-spices'] },
  { id: 'tins', name: 'Tins and jars', sections: ['tins'] },
  { id: 'fresh', name: 'Fridge, freezer and fresh', sections: ['fruit-veg', 'meat-fish', 'dairy-chilled', 'bakery', 'frozen'] },
  { id: 'other', name: 'Other', sections: ['other'] },
]

export function pantryGroup(name: string): PantryGroup {
  const section = food(name).section
  return pantryGroups.find((g) => g.sections.includes(section)) ?? pantryGroups[pantryGroups.length - 1]
}

/** Things most kitchens have, for "Fill in lots at once". */
export const usualThings: { group: string; names: string[] }[] = [
  {
    group: 'Rice, pasta and dry food',
    names: ['Basmati rice', 'Spaghetti', 'Penne', 'Red lentils', 'Couscous', 'Rolled oats', 'Plain flour', 'Caster sugar'],
  },
  {
    group: 'Oils, sauces and spreads',
    names: ['Olive oil', 'Vegetable oil', 'Soy sauce', 'Tomato purée', 'Honey', 'Mayonnaise', 'Peanut butter'],
  },
  {
    group: 'Herbs, spices and stock',
    names: ['Salt', 'Black pepper', 'Ground cumin', 'Ground turmeric', 'Dried oregano', 'Dried mixed herbs', 'Vegetable stock cube'],
  },
  { group: 'Tins and jars', names: ['Chopped tomatoes', 'Chickpeas', 'Coconut milk', 'Tinned tuna'] },
  { group: 'Fridge and fresh', names: ['Milk', 'Butter', 'Eggs', 'Onions', 'Garlic'] },
]
