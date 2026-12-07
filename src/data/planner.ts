// The week planner: the choices you make on "New plan" and the sample plan Forkcast builds from them.
// Recipes here are made up so we can see the screens working. Real recipes and saved plans come
// later with Supabase and Spoonacular.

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

// --- Sample recipes ------------------------------------------------------------

export type Recipe = {
  id: string
  name: string
  meal: MealType
  minutes: number
  /** mine = saved in My recipes. new = a suggestion you haven't cooked yet. */
  source: 'mine' | 'new'
  /** Something to do ahead, like "Soak the chickpeas the night before". */
  prep?: string
}

export const sampleRecipes: Recipe[] = [
  { id: 'porridge', name: 'Apple & cinnamon porridge', meal: 'breakfast', minutes: 10, source: 'mine' },
  { id: 'overnight-oats', name: 'Overnight oats with berries', meal: 'breakfast', minutes: 5, source: 'new', prep: 'Make it the night before' },
  { id: 'eggs-toast', name: 'Scrambled eggs on toast', meal: 'breakfast', minutes: 10, source: 'mine' },
  { id: 'yogurt-bowl', name: 'Yogurt, banana & granola', meal: 'breakfast', minutes: 5, source: 'new' },
  { id: 'shakshuka', name: 'Quick shakshuka', meal: 'breakfast', minutes: 20, source: 'new' },

  { id: 'lentil-soup', name: 'Red lentil soup', meal: 'lunch', minutes: 30, source: 'mine' },
  { id: 'chicken-wrap', name: 'Chicken & salad wraps', meal: 'lunch', minutes: 15, source: 'new' },
  { id: 'tuna-pasta', name: 'Tuna pasta salad', meal: 'lunch', minutes: 20, source: 'mine' },
  { id: 'halloumi-bowl', name: 'Halloumi & couscous bowl', meal: 'lunch', minutes: 20, source: 'new' },
  { id: 'cheese-toastie', name: 'Cheese & onion toastie', meal: 'lunch', minutes: 10, source: 'mine' },

  { id: 'hummus', name: 'Hummus & carrot sticks', meal: 'snacks', minutes: 5, source: 'mine' },
  { id: 'energy-balls', name: 'Oat & date energy balls', meal: 'snacks', minutes: 15, source: 'new' },
  { id: 'apple-pb', name: 'Apple & peanut butter', meal: 'snacks', minutes: 5, source: 'mine' },
  { id: 'banana-bread', name: 'Easy banana bread', meal: 'snacks', minutes: 60, source: 'new' },

  { id: 'curry', name: 'Chickpea & spinach curry', meal: 'dinner', minutes: 35, source: 'mine', prep: 'Soak the chickpeas the night before' },
  { id: 'stir-fry', name: 'Beef & broccoli stir-fry', meal: 'dinner', minutes: 25, source: 'new', prep: 'Move the beef to the fridge the night before' },
  { id: 'bolognese', name: 'Spaghetti bolognese', meal: 'dinner', minutes: 40, source: 'mine' },
  { id: 'salmon', name: 'Lemon salmon with potatoes', meal: 'dinner', minutes: 30, source: 'new' },
  { id: 'chicken-tray', name: 'Chicken & veg traybake', meal: 'dinner', minutes: 45, source: 'mine' },
  { id: 'risotto', name: 'Mushroom risotto', meal: 'dinner', minutes: 35, source: 'new' },
  { id: 'fajitas', name: 'Chicken fajitas', meal: 'dinner', minutes: 25, source: 'mine' },
  { id: 'dal', name: 'Spinach dal with rice', meal: 'dinner', minutes: 30, source: 'new' },
]

function recipesFor(meal: MealType, mix: RecipeMix) {
  const forMeal = sampleRecipes.filter((r) => r.meal === meal)
  if (mix === 'mix') {
    // Take turns: one of yours, one new, so a mixed plan really is mixed.
    const mine = forMeal.filter((r) => r.source === 'mine')
    const fresh = forMeal.filter((r) => r.source === 'new')
    const out: Recipe[] = []
    for (let i = 0; i < Math.max(mine.length, fresh.length); i++) {
      if (mine[i]) out.push(mine[i])
      if (fresh[i]) out.push(fresh[i])
    }
    return out
  }
  return forMeal.filter((r) => r.source === mix)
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
}

export function recipeById(id: string): Recipe | undefined {
  return sampleRecipes.find((r) => r.id === id)
}

/** Builds a sample plan: one recipe per chosen meal on every day that's switched on. No repeats until we run out. */
export function buildPlan(start: Date, choices: PlanChoices, daysOff: DayKey[] = [], people?: number): Plan {
  const pools = Object.fromEntries(mealTypes.map((m) => [m, recipesFor(m, choices.mix)])) as Record<MealType, Recipe[]>
  const meals = mealTypes.filter((m) => choices.meals.includes(m))
  let onDay = 0
  const days = planDays(start, choices.days).map((day): PlanDay => {
    if (daysOff.includes(day)) return { day, off: true, meals: [] }
    const planned = meals.map((meal) => {
      const pool = pools[meal]
      return { meal, recipeId: pool[onDay % pool.length].id }
    })
    onDay++
    return { day, off: false, meals: planned }
  })
  const plan: Plan = { start: dayKey(start), length: choices.days, mix: choices.mix, mealTypes: meals, days }
  return people === undefined ? plan : { ...plan, people }
}

/** Swaps one meal for the next suggestion that isn't already in the plan (or the next one at all, if every recipe is used). */
export function swapMeal(plan: Plan, day: DayKey, meal: MealType): Plan {
  const pool = recipesFor(meal, plan.mix)
  const inPlan = new Set(plan.days.flatMap((d) => d.meals.map((m) => m.recipeId)))
  return {
    ...plan,
    days: plan.days.map((d) => {
      if (d.day !== day) return d
      return {
        ...d,
        meals: d.meals.map((m) => {
          if (m.meal !== meal) return m
          const at = pool.findIndex((r) => r.id === m.recipeId)
          const after = [...pool.slice(at + 1), ...pool.slice(0, at + 1)]
          const next = after.find((r) => !inPlan.has(r.id)) ?? after[0]
          return { meal, recipeId: next.id, swapped: true }
        }),
      }
    }),
  }
}

/** Announced whenever the plan changes, so a signed-in account can keep a copy. */
export const PLAN_SAVED = 'forkcast:plan-saved'

export function savePlan(plan: Plan, { quiet = false }: { quiet?: boolean } = {}) {
  try {
    storage()?.setItem(PLAN_KEY, JSON.stringify(plan))
  } catch {
    // Not saved, but the plan still shows on screen.
  }
  if (!quiet) window.dispatchEvent(new Event(PLAN_SAVED))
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
