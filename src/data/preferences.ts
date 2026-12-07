// What you told us when you started (PRD 3.1): what you eat, what's in your kitchen and how many
// people you usually cook for. All of it can be changed later in Settings.
//
// Kept on the phone, and in your account once you sign in (saved.ts). New plans, the shopping list and
// cook mode use the number of people.
import { useSyncExternalStore } from 'react'
import { CAME_FROM_ACCOUNT, changedOnPhone, savedThings } from './saved'

export const dietOptions = ['Vegetarian', 'Vegan', 'High protein', 'Gluten free', 'Dairy free'] as const
export type Diet = (typeof dietOptions)[number]

export const equipmentOptions = ['Oven', 'Hob', 'Microwave', 'Air fryer', 'Slow cooker', 'Thermomix'] as const
export type Equipment = (typeof equipmentOptions)[number]

/** If you skip the kitchen question we assume an oven and a hob (PRD 3.1). */
export const defaultEquipment: Equipment[] = ['Oven', 'Hob']

export const minPeople = 1
export const maxPeople = 12

export type Preferences = {
  /** How many people you usually cook for. New plans start from this. */
  people: number
  diet: Diet[]
  /** Allergies or foods to leave out, in your own words: "peanuts, mushrooms". */
  avoid: string
  equipment: Equipment[]
  /** True once you've been through the getting-started questions (or skipped them). */
  done: boolean
}

export const defaultPreferences: Preferences = {
  people: 2,
  diet: [],
  avoid: '',
  equipment: defaultEquipment,
  done: false,
}

const KEY = savedThings.preferences
/** Announced whenever your answers change, so screens (and later your account) can follow. */
export const PREFERENCES_SAVED = 'forkcast:preferences-saved'

function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function clampPeople(n: number) {
  if (!Number.isFinite(n)) return defaultPreferences.people
  return Math.min(maxPeople, Math.max(minPeople, Math.round(n)))
}

// Used only when the phone won't let us store anything, so the answers last until the page closes.
let unsaved: string | null = null

function readRaw(): string | null {
  try {
    return storage()?.getItem(KEY) ?? unsaved
  } catch {
    return unsaved
  }
}

/** Turns what's in storage into answers. Anything odd is ignored rather than trusted. */
function parse(raw: string | null): Preferences {
  if (!raw) return defaultPreferences
  try {
    const saved = JSON.parse(raw) as Partial<Preferences>
    const list = <T extends string>(value: unknown, options: readonly T[]) =>
      Array.isArray(value) ? options.filter((o) => value.includes(o)) : null
    return {
      people: typeof saved.people === 'number' ? clampPeople(saved.people) : defaultPreferences.people,
      diet: list(saved.diet, dietOptions) ?? [],
      avoid: typeof saved.avoid === 'string' ? saved.avoid : '',
      equipment: list(saved.equipment, equipmentOptions) ?? defaultEquipment,
      done: saved.done === true,
    }
  } catch {
    return defaultPreferences
  }
}

// The last answers read, so screens get the same answers back until something changes.
let last: { raw: string | null; prefs: Preferences } = { raw: null, prefs: defaultPreferences }

/** Your saved answers, or the defaults if you haven't answered yet. */
export function loadPreferences(): Preferences {
  const raw = readRaw()
  if (raw !== last.raw) last = { raw, prefs: parse(raw) }
  return last.prefs
}

export function savePreferences(next: Preferences) {
  const raw = JSON.stringify({ ...next, people: clampPeople(next.people) })
  try {
    const s = storage()
    if (s) s.setItem(KEY, raw)
    else unsaved = raw
  } catch {
    // Private browsing or storage switched off: the answers last until the page is closed.
    unsaved = raw
  }
  changedOnPhone('preferences')
  window.dispatchEvent(new Event(PREFERENCES_SAVED))
}

/** Changes a few answers and keeps the rest. */
export function updatePreferences(change: Partial<Preferences>) {
  savePreferences({ ...loadPreferences(), ...change })
}

function subscribe(listener: () => void) {
  // This tab changed them, or another one did.
  window.addEventListener(PREFERENCES_SAVED, listener)
  window.addEventListener('storage', listener)
  // A newer copy came down from your account.
  window.addEventListener(CAME_FROM_ACCOUNT, listener)
  return () => {
    window.removeEventListener(PREFERENCES_SAVED, listener)
    window.removeEventListener('storage', listener)
    window.removeEventListener(CAME_FROM_ACCOUNT, listener)
  }
}

/** Your answers. Screens re-draw when they change. */
export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, loadPreferences)
}

/** "1 person", "3 people" */
export function peopleInWords(n: number) {
  return `${n} ${n === 1 ? 'person' : 'people'}`
}
