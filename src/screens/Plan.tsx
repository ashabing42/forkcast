import { useState } from 'react'
import { ButtonLink } from '../components/Button'
import { MealRow } from '../components/MealRow'
import { SignInCard } from '../components/SignIn'
import { StickyNote } from '../components/StickyNote'
import { Tag } from '../components/Tag'
import {
  fromDayKey,
  longDate,
  mealNames,
  rangeInWords,
  recipeById,
  readSavedPlan,
  savePlan,
  swapMeal,
  type MealType,
  type Plan as PlanData,
} from '../data/planner'
import { useAccount } from '../data/account'
import { peopleInWords, usePreferences } from '../data/preferences'
import { wasCooked } from '../data/cook'
import { cookPath } from '../navigation/routes'
import './Plan.css'

const mixWords = { mine: 'your recipes', new: 'new recipes', mix: 'a mix of yours and new ones' }

/** Your plan: every day until the next shop, with a swap button on each meal. */
export function Plan({ plan: initial }: { plan: PlanData | null }) {
  const [plan, setPlan] = useState(initial)
  const account = useAccount()
  const prefs = usePreferences()

  if (!plan) return <NoPlan />

  const swap = (day: string, meal: MealType) => {
    const next = swapMeal(plan, day, meal)
    setPlan(next)
    savePlan(next)
  }
  const daysOn = plan.days.filter((d) => !d.off).length
  const meals = plan.mealTypes.map((m) => mealNames[m].toLowerCase())
  const mealWords = meals.length > 1 ? `${meals.slice(0, -1).join(', ')} and ${meals.at(-1)}` : meals[0]

  return (
    <main className="screen plan has-tab-bar">
      <header className="plan__header">
        <h1 className="screen-title">Your plan</h1>
        <p className="plan__range">{rangeInWords(fromDayKey(plan.start), plan.length)}</p>
        <p className="plan__summary">
          {daysOn === plan.length ? '' : `${daysOn} of ${plan.length} days planned. `}
          {mealWords.charAt(0).toUpperCase() + mealWords.slice(1)} from {mixWords[plan.mix]}, for{' '}
          {peopleInWords(plan.people ?? prefs.people)}.
        </p>
      </header>

      {plan.days
        .filter((d) => !d.off)
        .map((d) => (
          <section key={d.day} className="plan__day" aria-label={longDate(fromDayKey(d.day))}>
            <h2 className="label">{longDate(fromDayKey(d.day))}</h2>
            <ul className="plan__meals">
              {d.meals.map((m) => {
                const recipe = recipeById(m.recipeId)
                if (!recipe) return null
                return (
                  <MealRow
                    key={m.meal}
                    kicker={`${mealNames[m.meal]} · ${recipe.minutes} min${recipe.source === 'new' ? ' · New' : ''}`}
                    name={recipe.name}
                    prep={recipe.prep}
                    onSwap={() => swap(d.day, m.meal)}
                    cookPath={cookPath(m.recipeId)}
                  >
                    {m.swapped && <Tag tone="coral">Just swapped</Tag>}
                    {wasCooked(m.recipeId, d.day) && <Tag tone="coral">Cooked</Tag>}
                  </MealRow>
                )
              })}
            </ul>
          </section>
        ))}

      {account.available && account.ready && !account.user && readSavedPlan() ? (
        // The last step of making a plan when signed out: sign in to keep it. The plan carries over.
        <div className="plan__actions">
          <SignInCard
            title="Keep this plan"
            text="Sign in with Google to save your plan, then make your shopping list and cook from it."
            action="Sign in to save your plan"
          />
          <ButtonLink to="new-plan">Start a new plan</ButtonLink>
        </div>
      ) : (
        <div className="plan__actions">
          <ButtonLink to="list" variant="primary">
            Make shopping list
          </ButtonLink>
          <ButtonLink to="new-plan">Start a new plan</ButtonLink>
        </div>
      )}
    </main>
  )
}

function NoPlan() {
  return (
    <main className="screen plan has-tab-bar">
      <header className="plan__header">
        <h1 className="screen-title">Your plan</h1>
      </header>
      <StickyNote title="Nothing planned yet">
        Pick how many days until your next shop and we'll fill them with meals.
      </StickyNote>
      <ButtonLink to="new-plan" variant="primary">
        Make a plan
      </ButtonLink>
    </main>
  )
}
