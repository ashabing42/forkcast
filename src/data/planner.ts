// The week planner: the choices you make on "New plan" and the plan Forkcast builds from them.
// Recipes come from recipeBook.ts (yours and Forkcast's own) and, for new recipes, from Spoonacular
// (onlineRecipes.ts). Which recipes may be picked follows your settings (recipeRules.ts).
import { myRecipes, recipeById, suggestedRecipes, type PlanRecipe } from './recipeBook'
import { breaksRules, isHighProtein, rulesFrom, wantsHighProtein, type Rules } from './recipeRules'
import { loadPreferences } from './preferences'

export { recipeById } from './recipeBook'
export type { PlanRecipe as Recipe } from './recipeBook'

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks'
export type RecipeMix = 'mine' | 'new' | 'mix'

export const mealTypes: MealType[] = ['breakfast', 'lunch', 'dinner', 'snacks']
export const mealNames: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snacks: 'Snacks',
}

/** How many days you can plan for: the dropdown on the New plan screen. */
export const minDays = 3
export const maxDays = 14
export const lengthOptions = Array.from({ length: maxDays - minDays + 1 }, (_, i) => minDays + i)

/** The choices we remember for next time. The start date is never remembered: it's always fresh. */
export type PlanChoices = {
  days: number
  meals: MealType[]
  mix: RecipeMix
}

export const defaultChoices: PlanChoices = { days: 7, meals: ['dinner'], mix: 'mix' }

const CHOICES_KEY = 'forkcast:plan-choices'
const PLAN_KEY = 'forkcast:plan'

// --- Dates -------------------------------------------------------------------

/** A calendar day as "2026-12-03", so days compare easily and survive being saved. */
export type DayKey = string

export function dayKey(date: Date): DayKey {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

export function fromDayKey(key: DayKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(date: Date, n: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n)
}

/** The days a plan covers, from the start day, one after another. */
export function planDays(start: Date, length: number): DayKey[] {
  return Array.from({ length }, (_, i) => dayKey(addDays(start, i)))
}

const shortDay = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })
const longDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long' })
const shortMonth = new Intl.DateTimeFormat('en-GB', { month: 'short' })

/** "Thu 3", or "Thu 3 Dec" when you ask for the month. */
export function shortDate(date: Date, withMonth = false) {
  const base = `${shortDay.format(date)} ${date.getDate()}`
  return withMonth ? `${base} ${shortMonth.format(date)}` : base
}

/** "Thursday 3" */
export function longDate(date: Date) {
  return `${longDay.format(date)} ${date.getDate()}`
}

/** "Thu 3 → Wed 9 (7 days)". Months are added when the plan runs into the next month. */
export function rangeInWords(start: Date, length: number) {
  const end = addDays(start, length - 1)
  const withMonth = start.getMonth() !== end.getMonth()
  return `${shortDate(start, withMonth)} → ${shortDate(end, withMonth)} (${length} days)`
}

// --- Remembering choices -------------------------------------------------------

function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function loadChoices(): PlanChoices {
  try {
    const raw = storage()?.getItem(CHOICES_KEY)
    if (!raw) return defaultChoices
    const saved = JSON.parse(raw) as Partial<PlanChoices>
    const days = lengthOptions.includes(saved.days as number) ? (saved.days as number) : defaultChoices.days
    const meals = Array.isArray(saved.meals) ? mealTypes.filter((m) => saved.meals?.includes(m)) : []
    const mix = saved.mix === 'mine' || saved.mix === 'new' || saved.mix === 'mix' ? saved.mix : defaultChoices.mix
    return { days, meals: meals.length ? meals : defaultChoices.meals, mix }
  } catch {
    return defaultChoices
  }
}

export function saveChoices(choices: PlanChoices) {
  try {
    storage()?.setItem(CHOICES_KEY, JSON.stringify(choices))
  } catch {
    // Private browsing or storage switched off: the screen still works, it just won't remember.
  }
}

// --- The plan --------------------------------------------------------------------

export type PlannedMeal = {
  meal: MealType
  recipeId: string
  swapped?: boolean
  /** The day it was first planned for, once skipping or moving has shifted it. */
  plannedFor?: DayKey
}
export type PlanDay = {
  day: DayKey
  off: boolean
  meals: PlannedMeal[]
  /** Meals skipped on this day, and which recipe it was. The recipes moved on to later days (PRD 3.8). */
  skipped?: { meal: MealType; recipeId: string }[]
}

/**
 * Something to tell you about how the plan was filled, for one meal:
 * - none: no recipe fits, so that meal isn't in the plan.
 * - repeats: not enough recipes fit for a different one every day, so some repeat.
 * - few-high-protein: not enough high-protein recipes, so some others are in too.
 * - offline: Spoonacular couldn't be reached, so new recipes came from Forkcast's own.
 */
export type PlanNote = { meal: MealType; kind: 'none' | 'repeats' | 'few-high-protein' | 'offline' }

export type Plan = {
  start: DayKey
  /** How many days the plan covers now, including any added by skipping. */
  length: number
  /** Days added on the end because meals were skipped. */
  stretchedBy?: number
  mix: RecipeMix
  mealTypes: MealType[]
  days: PlanDay[]
  /** How many people to cook for. Plans made before we asked use the number in Settings. */
  people?: number
  /** Your diet, foods to avoid and equipment when the plan was made. Swaps follow these. */
  rules?: Rules
  /** Every recipe that fitted, for each meal, in the order they're offered. Swaps pick from these. */
  pools?: Partial<Record<MealType, string[]>>
  notes?: PlanNote[]
  /**
   * Made from the sample recipes at the end of getting started. On a phone you sign in on, a plan
   * already in your account always wins over a sample one.
   */
  sample?: boolean
}

/** The least a planner needs to know about a recipe to pick it. Spoonacular results have no ingredients yet. */
export type Pickable = Pick<PlanRecipe, 'id' | 'name' | 'source' | 'protein' | 'diet' | 'needs' | 'ingredients'>

/** One of yours, one new, in turn, so a mixed plan really is mixed. */
function takeTurns<T>(a: T[], b: T[]): T[] {
  const out: T[] = []
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i]) out.push(a[i])
    if (b[i]) out.push(b[i])
  }
  return out
}

export type PlanOptions = {
  /** Defaults to what's in Settings now. */
  rules?: Rules
  /** New recipes for each meal from Spoonacular. Without them, new recipes are Forkcast's own. */
  online?: Partial<Record<MealType, Pickable[]>>
  /** Meals Spoonacular was asked about but didn't answer. */
  onlineFailed?: MealType[]
  /**
   * My recipes only, but you chose "New ideas" when there weren't enough: yours first, then just
   * enough new ones to fill the other days.
   */
  topUp?: boolean
}

/**
 * The recipes a meal can be filled from, best first, with what to tell you about them.
 * Recipes that break your rules are never in it. High-protein ones come first when you asked for
 * that, and the rest only join if there aren't enough for every day.
 */
export function recipesFor(meal: MealType, mix: RecipeMix, needed: number, options: PlanOptions = {}) {
  const rules = options.rules ?? rulesFrom(loadPreferences())
  const fits = (r: Pickable) => breaksRules(r as PlanRecipe, rules) === null
  const mine: Pickable[] = mix === 'new' ? [] : myRecipes().filter((r) => r.meals.includes(meal) && fits(r))
  const fromOnline = options.online?.[meal]
  // A new suggestion with the same name as one of yours isn't new.
  const yours = new Set(myRecipes().map((r) => r.name.toLowerCase()))
  const topUp = mix === 'mine' && options.topUp === true
  const fresh: Pickable[] =
    mix === 'mine' && !topUp
      ? []
      : (fromOnline ?? suggestedRecipes.filter((r) => r.meals.includes(meal))).filter((r) => fits(r) && !yours.has(r.name.toLowerCase()))
  let pool = mix === 'mix' ? takeTurns(mine, fresh) : topUp ? [...mine, ...fresh.slice(0, Math.max(0, needed - mine.length))] : [...mine, ...fresh]
  const notes: PlanNote['kind'][] = []
  if ((mix !== 'mine' || topUp) && options.onlineFailed?.includes(meal)) notes.push('offline')
  if (wantsHighProtein(rules)) {
    const high = pool.filter((r) => isHighProtein(r, meal))
    const rest = pool.filter((r) => !isHighProtein(r, meal))
    if (high.length >= needed) pool = high
    else {
      pool = [...high, ...rest]
      if (rest.length && needed > 0) notes.push('few-high-protein')
    }
  }
  if (!pool.length) notes.push('none')
  else if (pool.length < needed) notes.push('repeats')
  return { pool: pool.map((r) => r.id), notes }
}

/**
 * Builds a plan: one recipe per chosen meal on every day that's switched on, following your
 * settings. No repeats until we run out; if we do, recipes repeat and the plan says so.
 */
export function buildPlan(
  start: Date,
  choices: PlanChoices,
  daysOff: DayKey[] = [],
  people?: number,
  options: PlanOptions = {},
): Plan {
  const rules = options.rules ?? rulesFrom(loadPreferences())
  const dayKeys = planDays(start, choices.days)
  const daysOn = dayKeys.filter((d) => !daysOff.includes(d)).length
  const pools: Partial<Record<MealType, string[]>> = {}
  const notes: PlanNote[] = []
  for (const meal of mealTypes.filter((m) => choices.meals.includes(m))) {
    const found = recipesFor(meal, choices.mix, daysOn, { ...options, rules })
    found.notes.forEach((kind) => notes.push({ meal, kind }))
    if (found.pool.length) pools[meal] = found.pool
  }
  const meals = mealTypes.filter((m) => pools[m])
  let onDay = 0
  const days = dayKeys.map((day): PlanDay => {
    if (daysOff.includes(day)) return { day, off: true, meals: [] }
    const planned = meals.map((meal) => {
      const pool = pools[meal]!
      return { meal, recipeId: pool[onDay % pool.length] }
    })
    onDay++
    return { day, off: false, meals: planned }
  })
  const plan: Plan = { start: dayKey(start), length: choices.days, mix: choices.mix, mealTypes: meals, days, rules, pools }
  if (notes.length) plan.notes = notes
  return people === undefined ? plan : { ...plan, people }
}

/** Swaps one meal for the next suggestion that isn't already in the plan (or the next one at all, if every recipe is used). */
export function swapMeal(plan: Plan, day: DayKey, meal: MealType): Plan {
  // Plans made before we kept the recipes that fitted: work them out again from the plan's rules.
  const pool = plan.pools?.[meal] ?? recipesFor(meal, plan.mix, 0, { rules: plan.rules }).pool
  if (!pool.length) return plan
  const inPlan = new Set(plan.days.flatMap((d) => d.meals.map((m) => m.recipeId)))
  return {
    ...plan,
    days: plan.days.map((d) => {
      if (d.day !== day) return d
      return {
        ...d,
        meals: d.meals.map((m) => {
          if (m.meal !== meal) return m
          const at = pool.indexOf(m.recipeId)
          const after = [...pool.slice(at + 1), ...pool.slice(0, at + 1)]
          // Never "swap" for the same dish under another name (a starter recipe and its older copy).
          const name = recipeById(m.recipeId)?.name
          const other = after.filter((id) => id !== m.recipeId && (!name || recipeById(id)?.name !== name))
          const next = other.find((id) => !inPlan.has(id)) ?? other[0]
          if (!next) return m
          return { meal, recipeId: next, swapped: true }
        }),
      }
    }),
  }
}

/** Can this meal be swapped for something else at all? */
export function canSwap(plan: Plan, meal: MealType) {
  const pool = plan.pools?.[meal] ?? recipesFor(meal, plan.mix, 0, { rules: plan.rules }).pool
  return pool.length > 1
}

/** Every recipe the plan uses, by id. */
export function recipeIdsIn(plan: Plan): string[] {
  return [...new Set(plan.days.flatMap((d) => [...d.meals.map((m) => m.recipeId), ...(d.skipped ?? []).map((s) => s.recipeId)]))]
}

/** Announced whenever the plan changes, so a signed-in account can keep a copy. */
export const PLAN_SAVED = 'forkcast:plan-saved'

const PLAN_CHANGED_KEY = 'forkcast:changed:plan'

/**
 * Saves the plan on the phone, and when it changed (so the newest plan wins between your phones).
 * quiet: it came from your account, so it isn't sent back up; changedAt is when it changed there.
 */
export function savePlan(plan: Plan, { quiet = false, changedAt }: { quiet?: boolean; changedAt?: number } = {}) {
  try {
    storage()?.setItem(PLAN_KEY, JSON.stringify(plan))
    storage()?.setItem(PLAN_CHANGED_KEY, String(changedAt ?? Date.now()))
  } catch {
    // Not saved, but the plan still shows on screen.
  }
  if (!quiet) window.dispatchEvent(new Event(PLAN_SAVED))
}

/** When the plan on this phone last changed (milliseconds), or 0 if we don't know (saved before we kept this). */
export function planChangedAt(): number {
  try {
    return Number(storage()?.getItem(PLAN_CHANGED_KEY)) || 0
  } catch {
    return 0
  }
}

/** The plan made on this phone, or null if there isn't one. */
export function readSavedPlan(): Plan | null {
  try {
    const raw = storage()?.getItem(PLAN_KEY)
    if (!raw) return null
    const plan = JSON.parse(raw) as Plan
    return Array.isArray(plan.days) && plan.days.length ? plan : null
  } catch {
    return null
  }
}

/**
 * The plan to show. Add ?sample=empty to the web address to see the app with no plan.
 * Otherwise it's the plan you last made on this phone, or a sample week that started today
 * (so Tonight has a dinner on it, with a day off the day after tomorrow).
 */
export function loadPlan(today: Date = new Date(), search: string = window.location.search): Plan | null {
  if (new URLSearchParams(search).get('sample') === 'empty') return null
  return readSavedPlan() ?? buildPlan(today, defaultChoices, [dayKey(addDays(today, 2))])
}
