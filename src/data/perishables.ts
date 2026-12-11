// Fresh food that goes off (PRD 3.8). Forkcast doesn't track real use-by dates: it uses a rough
// "keeps about this many days" for each kind of fresh food, counted from the first day of the plan
// (the shop is done by then). Everything else (tins, rice, frozen, cheese) is treated as keeping.
//
// The numbers are a first guess, to be agreed with Aisling (PRD open question 4).
import { foodKey } from './foods'
import { addDays, fromDayKey, recipeById, type DayKey, type MealType, type Plan, dayKey } from './planner'

/** How many days each fresh food keeps, counting the plan's first day as day 1. */
export const keepsForDays: Record<string, number> = {
  // Fresh meat and fish
  'chicken breast': 3,
  'chicken thigh': 3,
  'beef mince': 3,
  'beef stir-fry strips': 3,
  'salmon fillet': 3,
  'turkey mince': 3,
  'white fish fillet': 3,
  // Salad leaves and herbs
  'baby spinach': 4,
  'little gem lettuce': 4,
  'spring onion': 5,
  coriander: 4,
  parsley: 4,
  basil: 4,
  // Soft veg
  mushrooms: 5,
  broccoli: 5,
  'green beans': 5,
  'cherry tomatoes': 6,
  tomato: 6,
  cucumber: 6,
  avocado: 4,
  blueberries: 5,
}

/** The short name people use: "chicken breast" → "chicken", "salmon fillet" → "salmon". */
const shortNames: Record<string, string> = {
  'chicken breast': 'chicken',
  'chicken thigh': 'chicken',
  'beef stir-fry strips': 'beef',
  'salmon fillet': 'salmon',
  'turkey mince': 'turkey',
  'white fish fillet': 'fish',
  'baby spinach': 'spinach',
  'little gem lettuce': 'lettuce',
}

export type UseBy = { food: string; day: DayKey }

/** The fresh food in a recipe that goes off first, and the last day it's good, or null if nothing goes off. */
export function lastGoodDay(recipeId: string, plan: Plan): UseBy | null {
  const ingredients = recipeById(recipeId)?.ingredients ?? []
  let first: { food: string; days: number } | null = null
  for (const ingredient of ingredients) {
    const key = foodKey(ingredient.name)
    const days = keepsForDays[key]
    if (days !== undefined && (!first || days < first.days)) first = { food: shortNames[key] ?? key, days }
  }
  if (!first) return null
  return { food: first.food, day: dayKey(addDays(fromDayKey(plan.start), first.days - 1)) }
}

/**
 * True when skipping or moving pushed this meal past its fresh food's last good day: it was
 * first planned in time, and now it isn't. Meals that were planned late to begin with are left
 * alone: that's for the planner to get right, not for skipping.
 */
export function pushedTooLate(recipeId: string, plannedFor: DayKey | undefined, day: DayKey, plan: Plan): UseBy | null {
  if (!plannedFor) return null
  const by = lastGoodDay(recipeId, plan)
  return by && plannedFor <= by.day && day > by.day ? by : null
}

/** A planned meal that skipping pushed past its fresh food's last good day. */
export type LateMeal = { day: DayKey; meal: MealType; recipeId: string; useBy: UseBy }

/** Every meal from `from` onwards that skipping or moving pushed too late. */
export function lateMeals(plan: Plan, from: DayKey): LateMeal[] {
  const late: LateMeal[] = []
  for (const d of plan.days) {
    if (d.off || d.day < from) continue
    for (const m of d.meals) {
      const by = pushedTooLate(m.recipeId, m.plannedFor, d.day, plan)
      if (by) late.push({ day: d.day, meal: m.meal, recipeId: m.recipeId, useBy: by })
    }
  }
  return late
}

const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' })

/**
 * The pinky-red nudges for Tonight: fresh food that can't be cooked in time. Only food that's still
 * good today is mentioned; it suggests cooking it sooner, freezing it, or letting it go (PRD section 4).
 */
export function goingOffNudges(plan: Plan, today: DayKey): { text: string }[] {
  const seen = new Set<string>()
  const nudges: { text: string }[] = []
  for (const late of lateMeals(plan, today)) {
    if (late.useBy.day < today || seen.has(late.useBy.food)) continue
    seen.add(late.useBy.food)
    const by = late.useBy.day === today ? 'today' : `by ${weekday.format(fromDayKey(late.useBy.day))}`
    const dish = recipeById(late.recipeId)?.name.toLowerCase() ?? 'that meal'
    nudges.push({
      text: `Your ${late.useBy.food} needs using ${by}. Move the ${dish} earlier, freeze it, or let it go.`,
    })
  }
  return nudges
}
