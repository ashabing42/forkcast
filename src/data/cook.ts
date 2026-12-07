// Cook mode (PRD 3.6): the recipe scaled to the number of people, one step at a time, then
// "Finished, or how much is left?" for things that might have some left, which updates the pantry.
//
// Progress and cooked meals are kept on the phone, so you can leave and come back to the same step,
// and in your account too when you're signed in (saved.ts).
import { foodKey, plural } from './foods'
import { addToPantry, amountInWords, pantryItem, runOut, setAmount, type PantryAmount } from './pantry'
import { dayKey, recipeById } from './planner'
import { cleanUnit, inMetric, isCounted, tinyUnits } from './shoppingList'
import { loadPreferences } from './preferences'
import { changedOnPhone, savedThings } from './saved'
import type { ListIngredient } from './sampleIngredients'

export type CookIngredient = {
  /** The food it's filed under ("basmati rice"), which is how the pantry knows it. */
  food: string
  /** As you'd say it: "Garlic cloves", "Basmati rice". */
  name: string
  /** "150 g", "2", "1 tbsp", "to taste". */
  amount: string
  /** How much the recipe uses, in the pantry's units. null when we can't say (a tin, a pinch). */
  used: PantryAmount | null
  /** Might have some left after cooking (most of a bag of rice), so the check asks about it. */
  ask: boolean
}

export type CookRecipe = {
  id: string
  name: string
  minutes: number
  people: number
  ingredients: CookIngredient[]
  equipment: string[]
  steps: string[]
}

// --- Amounts, scaled to the number of people -----------------------------------------------

function halves(n: number) {
  const rounded = Math.round(n * 2) / 2
  const whole = Math.floor(rounded)
  if (rounded === whole) return String(Math.max(whole, 0))
  return whole ? `${whole}½` : '½'
}

/** Weighed amounts to the nearest 5 g (or ml). Never shown as more exact than that. */
function nearest5(n: number) {
  return Math.max(5, Math.round(n / 5) * 5)
}

function capital(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function scaleIngredient(i: ListIngredient, scale: number): CookIngredient {
  const key = foodKey(i.name)
  const base = { food: key, name: capital(i.name) }
  if (i.amount === null || !(i.amount > 0)) return { ...base, amount: 'to taste', used: null, ask: false }
  const value = i.amount * scale
  const unit = cleanUnit(i.unit)
  // Grams and millilitres, whatever the recipe used: ounces, pounds, litres and cups are converted
  // the same way as on the shopping list (PRD 3.10).
  const metric = inMetric({ ...i, amount: value })
  if (metric) {
    const v = nearest5(metric.value)
    const amount = v >= 1000 ? `${Math.round(v / 100) / 10} ${metric.unit === 'g' ? 'kg' : 'litres'}` : `${v} ${metric.unit}`
    // Weighed food comes in bags and cartons, so there may well be some left.
    return { ...base, amount, used: { value: v, unit: metric.unit }, ask: true }
  }
  if (isCounted(i.unit)) {
    // Counted things: you bought what the recipe needs, so they're used up.
    const n = halves(value)
    return { ...base, name: value > 1 ? capital(plural(i.name)) : base.name, amount: n, used: { value, unit: 'count' }, ask: false }
  }
  if (unit === 'tsp' || unit === 'teaspoon' || unit === 'tbsp' || unit === 'tablespoon') {
    // A spoonful from a jar or bottle: the pantry assumes there's still some (PRD 3.4).
    const short = unit === 'teaspoon' ? 'tsp' : unit === 'tablespoon' ? 'tbsp' : unit
    return { ...base, amount: `${halves(value)} ${short}`, used: null, ask: false }
  }
  if (tinyUnits.has(unit)) {
    // A pinch or a dash stays as it is, and nobody needs asking what's left of it.
    const n = halves(value)
    return { ...base, amount: `${n === '0' ? '½' : n} ${value > 1 ? plural(unit) : unit}`, used: null, ask: false }
  }
  const n = halves(value)
  const many = value > 1
  if (unit === 'tin') return { ...base, amount: `${n} ${many ? 'tins' : 'tin'}`, used: { value, unit: 'count' }, ask: false }
  // Slices of a loaf, and anything else you buy more of than you use.
  return { ...base, amount: `${n} ${many ? plural(unit) : unit}`, used: { value, unit: 'count' }, ask: true }
}

/** A planner recipe, ready to cook for this many people. undefined if we don't know how to cook it. */
export function cookRecipe(id: string, people: number = loadPreferences().people): CookRecipe | undefined {
  const recipe = recipeById(id)
  if (!recipe) return undefined
  const scale = people / recipe.serves
  return {
    id,
    name: recipe.name,
    minutes: recipe.minutes,
    people,
    ingredients: recipe.ingredients.map((i) => scaleIngredient(i, scale)),
    equipment: recipe.equipment,
    steps: recipe.steps,
  }
}

/** The ingredients the leftovers check asks about, in recipe order. */
export function toCheck(recipe: CookRecipe) {
  return recipe.ingredients.filter((i) => i.ask)
}

// --- After cooking: what's left -------------------------------------------------------------

/** "Finished", "About half", or a number you typed. */
export type Leftover = { kind: 'finished' } | { kind: 'half' } | { kind: 'amount'; amount: PantryAmount }

/** What the pantry says now, for the summary at the end: "About 350 g left" or "Finished". */
export type LeftoverResult = { name: string; text: string }

/**
 * Updates the pantry from your answers (PRD 3.5):
 * - Finished: it leaves the pantry (Ran out). It only goes on the list if it's Keep stocked or a plan needs it.
 * - About half: stays in the pantry with a rough amount.
 * - An amount: stays in the pantry with that amount. Fresh leftovers (spinach) join the pantry too.
 */
export function applyLeftovers(recipe: CookRecipe, answers: Record<string, Leftover>): LeftoverResult[] {
  const results: LeftoverResult[] = []
  for (const i of toCheck(recipe)) {
    const answer = answers[i.food]
    if (!answer) continue
    if (answer.kind === 'finished') {
      if (pantryItem(i.food)) runOut(i.food)
      results.push({ name: i.name, text: 'Finished' })
      continue
    }
    const amount = answer.kind === 'amount' ? answer.amount : aboutHalf(i)
    addToPantry(i.food, amount)
    results.push({ name: i.name, text: amount ? `About ${amountInWords(amount)} left` : 'Some left' })
  }
  return results
}

/**
 * "About half left": half of what the pantry thought you had, or, if it didn't know, about as much
 * as you just used (you used half, so half is left). Rough on purpose: never shown as exact.
 */
function aboutHalf(i: CookIngredient): PantryAmount | undefined {
  const had = pantryItem(i.food)?.amount
  if (had && i.used && had.unit === i.used.unit) return { value: nearest5(had.value / 2), unit: had.unit }
  return i.used ?? undefined
}

/**
 * Skipping the check: what you used is gone (PRD 3.6). Where the pantry knows roughly how much you
 * had, it takes off what the recipe used, and says Ran out if that's everything. Then the next time
 * you open Pantry, it asks you to check how much is left of each one.
 */
export function skipLeftovers(recipe: CookRecipe) {
  const checks = toCheck(recipe)
  for (const i of checks) {
    const had = pantryItem(i.food)
    if (!had || had.status !== 'have' || !had.amount || !i.used || had.amount.unit !== i.used.unit) continue
    const left = had.amount.value - i.used.value
    if (left > 0) setAmount(i.food, { value: left, unit: had.amount.unit })
    else runOut(i.food)
  }
  const later = checks.map((i) => ({ food: i.food, name: i.name, dish: recipe.name }))
  saveLeftToCheck([...leftToCheck().filter((c) => !later.some((l) => l.food === c.food)), ...later])
}

// --- Checking later, in Pantry -----------------------------------------------------------------

/** Something you skipped after cooking. Pantry asks how much is left the next time you open it. */
export type LeftToCheck = { food: string; name: string; dish: string }

const CHECK_LATER_KEY = 'forkcast:check-left'

export function leftToCheck(): LeftToCheck[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CHECK_LATER_KEY) ?? '[]') as unknown
    return Array.isArray(saved) ? saved.filter((c): c is LeftToCheck => typeof c?.food === 'string') : []
  } catch {
    return []
  }
}

function saveLeftToCheck(list: LeftToCheck[]) {
  try {
    if (list.length) window.localStorage.setItem(CHECK_LATER_KEY, JSON.stringify(list))
    else window.localStorage.removeItem(CHECK_LATER_KEY)
  } catch {
    // Not remembered: Pantry just won't ask.
  }
}

/**
 * Your answer in Pantry: Finished (it leaves the pantry, as Ran out), or how much is left
 * (undefined: "some, not sure how much"). Either way, it stops asking.
 */
export function answerLeftToCheck(foodName: string, left: 'finished' | PantryAmount | undefined) {
  if (left === 'finished') {
    if (pantryItem(foodName)) runOut(foodName)
  } else {
    addToPantry(foodName, left)
  }
  saveLeftToCheck(leftToCheck().filter((c) => c.food !== foodName))
}

// --- Saved on the phone ----------------------------------------------------------------------

/** Where you are: the "before you start" screen, a step, the leftovers check, or done. */
export type CookStage = 'start' | 'step' | 'check' | 'done'

export type CookProgress = {
  recipeId: string
  stage: CookStage
  /** The step you're on, from 0. */
  step: number
  /** The leftovers question you're on, from 0. */
  checking: number
  answers: Record<string, Leftover>
  results: LeftoverResult[]
}

const PROGRESS_KEY = savedThings.cooking
const COOKED_KEY = savedThings.cooked

export function freshProgress(recipeId: string): CookProgress {
  return { recipeId, stage: 'start', step: 0, checking: 0, answers: {}, results: [] }
}

/** Where you got to with this recipe, or a fresh start. */
export function loadProgress(recipeId: string): CookProgress {
  const saved = savedProgress()
  return saved && saved.recipeId === recipeId ? saved : freshProgress(recipeId)
}

/** The recipe you're part-way through cooking, if any, so Tonight can say "Carry on cooking". */
export function savedProgress(): CookProgress | null {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY)
    if (!raw) return null
    const saved = JSON.parse(raw) as CookProgress
    if (typeof saved?.recipeId !== 'string' || typeof saved.step !== 'number') return null
    return { ...freshProgress(saved.recipeId), ...saved }
  } catch {
    return null
  }
}

export function saveProgress(progress: CookProgress) {
  try {
    if (progress.stage === 'start' && progress.step === 0) window.localStorage.removeItem(PROGRESS_KEY)
    else window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress))
  } catch {
    // Private browsing or storage switched off: cooking still works, it just won't remember the step.
    return
  }
  changedOnPhone('cooking')
}

export function clearProgress() {
  try {
    window.localStorage.removeItem(PROGRESS_KEY)
  } catch {
    // Nothing saved anyway.
    return
  }
  changedOnPhone('cooking')
}

function cookedList(): string[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(COOKED_KEY) ?? '[]') as unknown
    return Array.isArray(saved) ? saved.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** Marks the meal as cooked today. */
export function markCooked(recipeId: string, today: Date = new Date()) {
  const key = `${dayKey(today)}|${recipeId}`
  const list = cookedList()
  if (list.includes(key)) return
  try {
    // Only the last few weeks matter.
    window.localStorage.setItem(COOKED_KEY, JSON.stringify([...list, key].slice(-60)))
  } catch {
    // Not remembered, but nothing breaks.
    return
  }
  changedOnPhone('cooked')
}

export function wasCooked(recipeId: string, day: string): boolean {
  return cookedList().includes(`${day}|${recipeId}`)
}
