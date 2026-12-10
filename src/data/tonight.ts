// What the Tonight screen shows: tonight's meal from your plan, prep to do now for tomorrow, and
// fresh food that needs using soon. With no saved plan it uses the sample week (see loadPlan).
import { wasCooked } from './cook'
import { goingOffNudges } from './perishables'
import {
  addDays,
  dayKey,
  loadPlan,
  recipeById,
  type DayKey,
  type MealType,
  type Plan,
} from './planner'
import { loadPreferences } from './preferences'
import { whereItWent } from './skip'
import { isOnline, onlineStatus, type OnlineStatus } from './onlineRecipes'

export type TonightMeal = {
  /** The recipe in the planner, so Start cooking knows what to cook. */
  recipeId: string
  name: string
  /** When it's planned, as people say it: "7:30 pm". */
  time: string
  minutes: number
  serves: number
  /** Short diet labels, like "Vegan". */
  diet: string[]
  /** Which meal it is in the plan, so Skip tonight knows what to skip. Missing in the made-up sample. */
  meal?: MealType
  day?: DayKey
  /** A recipe from our library that isn't here: still coming ('loading'), or why it couldn't come. */
  missing?: OnlineStatus
  /** Web address of the dish photo, when there is one. */
  image?: string | null
}

/** Something to do now for a meal that's coming up (shown as a yellow sticky note). */
export type PrepReminder = { when: string; text: string }

/** Food that needs using soon (shown as a pinky-red warning). */
export type UseSoonNudge = { text: string }

/** Why there's nothing on the menu tonight. */
export type NightOff =
  | { kind: 'skipped'; name: string; movedTo?: DayKey }
  | { kind: 'day-off' }
  | { kind: 'not-started'; starts: DayKey }

export type TonightPlan = {
  /** null when nothing's planned tonight (see `off` for why). */
  meal: TonightMeal | null
  off?: NightOff
  prep: PrepReminder[]
  useSoon: UseSoonNudge[]
}

const times: Record<MealType, string> = { breakfast: '8 am', lunch: '1 pm', dinner: '7:30 pm', snacks: '4 pm' }

/** "Tonight" is the evening meal: dinner if it's planned, otherwise the latest meal of the day. */
const tonightOrder: MealType[] = ['dinner', 'lunch', 'breakfast', 'snacks']

function lower(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

/** Tonight's screen, worked out from the plan. null when the plan is over (time for a new one). */
export function tonightFrom(plan: Plan, today: Date): TonightPlan | null {
  const key = dayKey(today)
  const lastDay = plan.days[plan.days.length - 1]?.day
  if (!lastDay || key > lastDay) return null

  const tomorrow = plan.days.find((d) => d.day === dayKey(addDays(today, 1)))
  const prep: PrepReminder[] = (tomorrow?.meals ?? []).flatMap((m) => {
    const recipe = recipeById(m.recipeId)
    return recipe?.prep ? [{ when: 'Before bed', text: `For tomorrow's ${lower(recipe.name)}: ${lower(recipe.prep)}.` }] : []
  })
  const useSoon = goingOffNudges(plan, key)

  if (key < plan.start) return { meal: null, off: { kind: 'not-started', starts: plan.start }, prep, useSoon }

  const day = plan.days.find((d) => d.day === key)
  if (!day || day.off) return { meal: null, off: { kind: 'day-off' }, prep, useSoon }

  const planned = tonightOrder.map((t) => day.meals.find((m) => m.meal === t)).find(Boolean)
  const recipe = planned && recipeById(planned.recipeId)
  // A Spoonacular recipe that hasn't arrived yet: show the meal while it loads.
  const loading = planned && !recipe && isOnline(planned.recipeId)
  if (planned && (recipe || loading)) {
    const missing = recipe ? undefined : onlineStatus([planned.recipeId])
    return {
      meal: {
        recipeId: planned.recipeId,
        name: recipe ? recipe.name : missing === 'loading' ? "Getting tonight's recipe…" : "Tonight's recipe didn't load",
        time: times[planned.meal],
        minutes: recipe ? recipe.minutes : 0,
        serves: plan.people ?? loadPreferences().people,
        diet: [],
        meal: planned.meal,
        day: key,
        image: recipe?.image ?? null,
        ...(missing ? { missing } : {}),
      },
      prep,
      useSoon,
    }
  }

  // Nothing left tonight: was it skipped?
  const skipped = tonightOrder.map((t) => day.skipped?.find((x) => x.meal === t)).find(Boolean)
  if (skipped) {
    return {
      meal: null,
      off: {
        kind: 'skipped',
        name: recipeById(skipped.recipeId)?.name ?? '',
        movedTo: whereItWent(plan, skipped.recipeId, key),
      },
      prep,
      useSoon,
    }
  }
  return { meal: null, off: { kind: 'day-off' }, prep, useSoon }
}

/**
 * True when the plan is over: its last day has gone by, or every meal from today on has been cooked
 * (days off and skipped meals don't count). Home then asks you to make a new plan.
 */
export function planFinished(plan: Plan, today: Date): boolean {
  if (!tonightFrom(plan, today)) return true
  const key = dayKey(today)
  return plan.days
    .filter((d) => d.day >= key && !d.off)
    .every((d) => d.meals.every((m) => wasCooked(m.recipeId, d.day)))
}

/**
 * The next meal after today, for home when nothing's on the menu tonight: the evening meal of the
 * next day that has one. null when the plan has nothing left after today.
 */
export function nextUpFrom(plan: Plan, today: Date): TonightMeal | null {
  const key = dayKey(today)
  for (const day of plan.days) {
    if (day.day <= key || day.off) continue
    const planned = tonightOrder.map((t) => day.meals.find((m) => m.meal === t)).find(Boolean)
    if (!planned) continue
    const recipe = recipeById(planned.recipeId)
    if (!recipe && !isOnline(planned.recipeId)) continue
    return {
      recipeId: planned.recipeId,
      name: recipe ? recipe.name : 'Getting the recipe…',
      time: times[planned.meal],
      minutes: recipe ? recipe.minutes : 0,
      serves: plan.people ?? loadPreferences().people,
      diet: [],
      meal: planned.meal,
      day: day.day,
      image: recipe?.image ?? null,
    }
  }
  return null
}

/**
 * What to show tonight. Add ?sample=empty to the web address to see the screen with no plan.
 * Returns null when there's no plan, or it's finished.
 */
export function loadTonight(search: string = window.location.search, today: Date = new Date()): TonightPlan | null {
  const plan = loadPlan(today, search)
  return plan ? tonightFrom(plan, today) : null
}

