// Skipping and moving meals (PRD 3.8). Skipping is normal: the plan stretches instead of losing
// the meal. Once shopping has started the plan is locked (PRD 3.3): meals can still move or be
// skipped, but not swapped, because the food for them is already bought.
import { pushedTooLate } from './perishables'
import { addDays, dayKey, fromDayKey, type DayKey, type MealType, type Plan, type PlanDay, type PlannedMeal } from './planner'
import { loadListState } from './shoppingList'

/** The plan is locked once you've ticked anything on its shopping list. */
export function shoppingStarted(plan: Plan): boolean {
  return loadListState(plan).ticked.length > 0
}

/** The meal of this kind on this day, if there is one. */
export function mealOn(plan: Plan, day: DayKey, meal: MealType): PlannedMeal | undefined {
  return plan.days.find((d) => d.day === day)?.meals.find((m) => m.meal === meal)
}

/** Days that can take a meal of this kind: switched on, and not skipped for that meal. */
function openFor(d: PlanDay, meal: MealType) {
  return !d.off && !d.skipped?.some((s) => s.meal === meal)
}

function lastDay(plan: Plan): Date {
  return fromDayKey(plan.days[plan.days.length - 1].day)
}

/**
 * Skips one meal. That meal and every later one of the same kind (dinners, say) move on one
 * slot, so nothing you bought is wasted; the plan gets a day longer if the last one runs off
 * the end. Days off and meals you skipped before stay as they are.
 *
 * Then, if that pushed fresh food past its last good day, the meal that needs it moves
 * earlier, as long as that doesn't push another meal's fresh food too late in turn.
 */
export function skipMeal(plan: Plan, day: DayKey, meal: MealType): Plan {
  const days = plan.days.map((d) => ({ ...d, meals: [...d.meals] }))
  const at = days.findIndex((d) => d.day === day)
  const skipping = at < 0 ? undefined : days[at].meals.find((m) => m.meal === meal)
  if (!skipping) return plan

  // Everything from the skipped day on, in order.
  const queue: { m: PlannedMeal; was: DayKey }[] = []
  for (const d of days.slice(at)) {
    if (!openFor(d, meal)) continue
    const m = d.meals.find((x) => x.meal === meal)
    if (m) queue.push({ m, was: d.day })
    d.meals = d.meals.filter((x) => x.meal !== meal)
  }
  days[at].skipped = [...(days[at].skipped ?? []), { meal, recipeId: skipping.recipeId }]

  // The slots they can go in: every later open day, plus new days on the end if needed.
  const slots = days.slice(at + 1).filter((d) => openFor(d, meal))
  let added = 0
  while (slots.length < queue.length) {
    const next: PlanDay = { day: dayKey(addDays(fromDayKey(days[days.length - 1].day), 1)), off: false, meals: [] }
    days.push(next)
    slots.push(next)
    added++
  }

  const order = keepFreshFoodInTime(
    queue,
    slots.map((s) => s.day),
    plan,
  )
  order.forEach(({ m, was }, i) => {
    const slot = slots[i]
    const moved = slot.day === was ? m : { ...m, plannedFor: m.plannedFor ?? was }
    slot.meals = sortMeals([...slot.meals, moved], plan.mealTypes)
  })

  return { ...plan, days, length: days.length, stretchedBy: (plan.stretchedBy ?? 0) + added }
}

/**
 * Moves meals that skipping pushed past their fresh food's last good day to the latest slot that's
 * still in time, nudging the meals in between on by one. Only when none of them end up too late.
 */
function keepFreshFoodInTime<T extends { m: PlannedMeal; was: DayKey }>(queue: T[], slots: DayKey[], plan: Plan): T[] {
  const order = [...queue]
  const late = (item: T, slot: number) =>
    pushedTooLate(item.m.recipeId, item.m.plannedFor ?? item.was, slots[slot], plan) !== null
  for (let i = 0; i < order.length; i++) {
    if (!late(order[i], i)) continue
    for (let j = i - 1; j >= 0; j--) {
      if (late(order[i], j)) continue
      // Would the meals between j and i still be in time one slot later?
      const ok = order.slice(j, i).every((item, k) => !late(item, j + k + 1))
      if (!ok) continue
      const [item] = order.splice(i, 1)
      order.splice(j, 0, item)
      break
    }
  }
  return order
}

function sortMeals(meals: PlannedMeal[], types: MealType[]) {
  return meals.sort((a, b) => types.indexOf(a.meal) - types.indexOf(b.meal))
}

/**
 * Moves a meal to another day. If that day already has a meal of the same kind, the two swap
 * places; if that meal was skipped there, it isn't any more.
 */
export function moveMeal(plan: Plan, from: DayKey, meal: MealType, to: DayKey): Plan {
  const moving = mealOn(plan, from, meal)
  if (!moving || from === to) return plan
  const there = mealOn(plan, to, meal)
  const shift = (m: PlannedMeal, was: DayKey): PlannedMeal => ({ ...m, plannedFor: m.plannedFor ?? was })
  return {
    ...plan,
    days: plan.days.map((d) => {
      if (d.day === from) {
        const rest = d.meals.filter((m) => m.meal !== meal)
        return { ...d, meals: sortMeals(there ? [...rest, shift(there, to)] : rest, plan.mealTypes) }
      }
      if (d.day === to) {
        const rest = d.meals.filter((m) => m.meal !== meal)
        return {
          ...d,
          meals: sortMeals([...rest, shift(moving, from)], plan.mealTypes),
          skipped: d.skipped?.filter((s) => s.meal !== meal),
        }
      }
      return d
    }),
  }
}

/** The days a meal can move to: from today on, switched on, and not the day it's on now. */
export function daysToMoveTo(plan: Plan, from: DayKey, today: DayKey): PlanDay[] {
  return plan.days.filter((d) => !d.off && d.day >= today && d.day !== from)
}

/** Where a meal ended up after a skip: the first later day it's on. */
export function whereItWent(plan: Plan, recipeId: string, after: DayKey): DayKey | undefined {
  return plan.days.find((d) => d.day > after && d.meals.some((m) => m.recipeId === recipeId))?.day
}

/** The last day of the plan, as a date. */
export function planEnd(plan: Plan): Date {
  return lastDay(plan)
}
