// The pantry: what's at home that lasts across several meals and plans (rice, oil, spices...).
// It only records what's at home. Only a plan decides what to buy (PRD 3.4, "Pantry rules"),
// except Keep stocked items and anything you tap "Add to list" on (PRD 3.5).
//
// Kept on the phone, like the shopping list, so it works without signal. When you're signed in,
// your account keeps a copy too (saved.ts).
import { useSyncExternalStore } from 'react'
import { food, foodKey, type ShopSection } from './foods'
import { CAME_FROM_ACCOUNT, changedOnPhone, savedThings } from './saved'

export type PantryStatus = 'have' | 'out'

export type PantryItem = {
  /** The food's name in lower case ("basmati rice"), so the list and the pantry match up. */
  key: string
  /** As you'd say it: "Basmati rice". */
  name: string
  status: PantryStatus
  /** Something you always want at home (milk, coffee). Goes on the list as soon as it runs out. */
  keepStocked: boolean
  /** Ran out, and you tapped "Add to list now" to buy it anyway. */
  onList: boolean
  /** Roughly how much is left, if you said ("about 500 g"). Spices and oils don't need one. */
  amount?: PantryAmount
}

/** Grams, millilitres, or a number of things (eggs, tins). Kilos and litres are saved as g and ml. */
export type PantryAmount = { value: number; unit: 'g' | 'ml' | 'count' }

/** The units you can pick when you say how much you have. */
export const amountUnits = [
  { id: 'g', name: 'g', unit: 'g', times: 1 },
  { id: 'kg', name: 'kg', unit: 'g', times: 1000 },
  { id: 'ml', name: 'ml', unit: 'ml', times: 1 },
  { id: 'l', name: 'litres', unit: 'ml', times: 1000 },
  { id: 'count', name: 'items', unit: 'count', times: 1 },
] as const

export type AmountUnitId = (typeof amountUnits)[number]['id']

export function toAmount(value: number, unit: AmountUnitId): PantryAmount | undefined {
  if (!(value > 0)) return undefined
  const u = amountUnits.find((x) => x.id === unit)!
  return { value: value * u.times, unit: u.unit }
}

/** "500 g", "1.5 kg", "750 ml", "2 litres", "6" */
export function amountInWords(a: PantryAmount) {
  const n = (v: number) => String(Math.round(v * 10) / 10)
  if (a.unit === 'g') return a.value >= 1000 ? `${n(a.value / 1000)} kg` : `${n(a.value)} g`
  if (a.unit === 'ml') return a.value >= 1000 ? `${n(a.value / 1000)} litres` : `${n(a.value)} ml`
  return n(a.value)
}

/** The unit you'd most likely use for a food: ml for oils, items for tins and eggs, g for the rest. */
export function likelyUnit(name: string): AmountUnitId {
  const f = food(name)
  if (f.section === 'oils-sauces' || /milk|stock|juice/.test(foodKey(name))) return 'ml'
  if (f.section === 'tins' || f.gramsEach) return 'count'
  return 'g'
}

export type Pantry = Record<string, PantryItem>

const PANTRY_KEY = savedThings.pantry

function capital(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function pantryKey(name: string) {
  return foodKey(name)
}

/**
 * Files each item under the food's name as the list knows it now. Pantries saved before names were
 * tidied ("garlic cloves", "chickpeas (1 tin)") still match the list.
 */
function byFoodKey(saved: Pantry): Pantry {
  const out: Pantry = {}
  for (const [key, item] of Object.entries(saved)) {
    const k = foodKey(key)
    if (!out[k] || k === key) out[k] = k === key ? item : { ...item, key: k }
  }
  return out
}

function load(): Pantry {
  try {
    const raw = window.localStorage.getItem(PANTRY_KEY)
    if (!raw) return {}
    const saved = JSON.parse(raw) as Pantry
    return saved && typeof saved === 'object' ? byFoodKey(saved) : {}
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
  changedOnPhone('pantry')
  listeners.forEach((l) => l())
}

// A newer pantry came down from your account (another phone changed it): show that one.
if (typeof window !== 'undefined') {
  window.addEventListener(CAME_FROM_ACCOUNT, (e) => {
    if ((e as CustomEvent).detail !== 'pantry') return
    pantry = null
    listeners.forEach((l) => l())
  })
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

/** "Have it": it's at home. Adds it if it's new. We don't know how much, so any old amount goes. */
export function haveIt(...names: string[]) {
  change(names, (item) => ({ ...item, status: 'have', onList: false, amount: undefined }))
}

/** Added by hand, with roughly how much you have (or no amount). */
export function addToPantry(name: string, amount: PantryAmount | undefined) {
  change([name], (item) => ({ ...item, status: 'have', onList: false, amount }))
}

export function setAmount(name: string, amount: PantryAmount | undefined) {
  change([name], (item) => ({ ...item, amount }))
}

/**
 * "Ran out" (or "I'm actually out"). With onList, it goes on the list now; without, only when a
 * plan needs it. Keep stocked items always go on the list.
 */
export function runOut(names: string | string[], onList = false) {
  change(Array.isArray(names) ? names : [names], (item) => ({ ...item, status: 'out', onList, amount: undefined }))
}

/** On a Ran out item: buy it anyway, even though no plan needs it. Tap again to take it off. */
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

/** Ran out items that should be on the next list anyway: Keep stocked, or "Add to list now". */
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

/** Things most kitchens have, for "Note what's in your cupboards". */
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
