// Making a new plan (PRD 3.3). Your own recipes are on the phone, so a plan from My recipes is made
// straight away. New recipes come from Spoonacular through our server, already filtered by your diet
// and foods to avoid; the planner then checks equipment and protein. If Spoonacular can't answer
// (no signal, or today's allowance is used up), new recipes come from Forkcast's own and the plan says so;
// New plan asks you first (Make the plan with my recipes, or Try again). When My recipes hasn't enough for
// every day, New plan asks too: new ideas (topUp), repeat your favourites, or a shorter plan.
import { fetchOnline, ONLINE } from './onlineRecipes'
import { buildPlan, mealTypes, recipeIdsIn, type DayKey, type MealType, type Pickable, type Plan, type PlanChoices } from './planner'
import { loadPreferences } from './preferences'
import { filtersFor, fullDiet, needsFrom, rulesFrom, type Rules } from './recipeRules'
import { findPlanCandidates, type PlanCandidate } from './recipes'

function pickable(c: PlanCandidate): Pickable {
  return {
    id: ONLINE + c.id,
    name: c.title,
    source: 'new',
    protein: c.protein,
    diet: fullDiet(c.diet),
    needs: needsFrom(c.equipment),
    ingredients: [],
  }
}

export async function makePlan(
  start: Date,
  choices: PlanChoices,
  daysOff: DayKey[],
  people: number,
  { rules = rulesFrom(loadPreferences()), topUp = false }: { rules?: Rules; topUp?: boolean } = {},
): Promise<Plan> {
  if (choices.mix === 'mine' && !topUp) return buildPlan(start, choices, daysOff, people, { rules })
  const meals = mealTypes.filter((m) => choices.meals.includes(m))
  const online: Partial<Record<MealType, Pickable[]>> = {}
  const onlineFailed: MealType[] = []
  await Promise.all(
    meals.map(async (meal) => {
      const found = await findPlanCandidates(meal, filtersFor(rules, meal))
      if (found.ok) online[meal] = found.data.map(pickable)
      else onlineFailed.push(meal)
    }),
  )
  const plan = buildPlan(start, choices, daysOff, people, { rules, online, onlineFailed, topUp })
  // Start fetching the chosen recipes now, so the plan and the list have them straight away.
  void fetchOnline(recipeIdsIn(plan))
  return plan
}

/** Meals that couldn't have a different recipe every day, so some repeat. */
export function shortMeals(plan: Plan): MealType[] {
  return (plan.notes ?? []).filter((n) => n.kind === 'repeats').map((n) => n.meal)
}

/** True when our recipe library didn't answer, so new recipes would come from Forkcast's own. */
export function searchFailed(plan: Plan) {
  return (plan.notes ?? []).some((n) => n.kind === 'offline')
}

/** How many different recipes a meal has in the plan: what fitted, when there weren't enough. */
export function recipesFitting(plan: Plan, meal: MealType) {
  return plan.pools?.[meal]?.length ?? 0
}

/** True when nothing at all could be planned. */
export function isEmptyPlan(plan: Plan) {
  return plan.mealTypes.length === 0
}
