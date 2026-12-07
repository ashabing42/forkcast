import { dayKey, addDays, type Plan } from '../data/planner'

/**
 * A plan with exactly these dinners, one a day, for tests that need to know what's on which day.
 * An empty string is a day off.
 */
export function dinnersFrom(start: Date, dinners: string[], extra: Partial<Plan> = {}): Plan {
  return {
    start: dayKey(start),
    length: dinners.length,
    mix: 'mix',
    mealTypes: ['dinner'],
    days: dinners.map((id, n) => ({
      day: dayKey(addDays(start, n)),
      off: !id,
      meals: id ? [{ meal: 'dinner', recipeId: id }] : [],
    })),
    ...extra,
  }
}
