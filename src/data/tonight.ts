// Sample data for the Tonight screen, until real plans are saved (Supabase comes later).
// Everything here is made up so we can see the screen working.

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
}

/** Something to do now for a meal that's coming up (shown as a yellow sticky note). */
export type PrepReminder = { when: string; text: string }

/** Food that needs using soon (shown as a pinky-red warning). */
export type UseSoonNudge = { text: string }

export type TonightPlan = {
  meal: TonightMeal
  prep: PrepReminder[]
  useSoon: UseSoonNudge[]
}

export const sampleTonight: TonightPlan = {
  meal: {
    recipeId: 'curry',
    name: 'Chickpea & spinach curry',
    time: '7:30 pm',
    minutes: 35,
    serves: 2,
    diet: ['Vegan'],
  },
  prep: [{ when: 'Before bed', text: "Move the beef to the fridge for tomorrow's stir-fry." }],
  useSoon: [{ text: 'Use your spinach by Sunday' }],
}

/**
 * Which sample to show. Add ?sample=empty to the web address to see the screen with no plan.
 * Returns null when there's no plan.
 */
export function loadTonight(search: string = window.location.search): TonightPlan | null {
  const sample = new URLSearchParams(search).get('sample')
  return sample === 'empty' ? null : sampleTonight
}
