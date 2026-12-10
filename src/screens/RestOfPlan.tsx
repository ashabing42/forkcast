import { useState } from 'react'
import { BottomSheet } from '../components/BottomSheet'
import { Button, ButtonLink } from '../components/Button'
import { MealRow } from '../components/MealRow'
import { StickyNote } from '../components/StickyNote'
import { Tag } from '../components/Tag'
import {
  dayKey,
  fromDayKey,
  longDate,
  mealNames,
  rangeInWords,
  recipeById,
  swapMeal,
  canSwap,
  type DayKey,
  type MealType,
  type Plan as PlanData,
  type PlanNote,
  type PlannedMeal,
  recipeIdsIn,
} from '../data/planner'
import { isOnline, missingRecipeWords, useOnlineRecipes } from '../data/onlineRecipes'
import { daysToMoveTo, mealOn, moveMeal, shoppingStarted, skipMeal } from '../data/skip'
import { peopleInWords, usePreferences } from '../data/preferences'
import { wasCooked } from '../data/cook'
import { mealPath } from '../navigation/routes'
import './RestOfPlan.css'

const mixWords = { mine: 'your recipes', new: 'new recipes', mix: 'a mix of yours and new ones' }

/** The meal whose sheet is open, and which part of the sheet. */
type Open = { day: DayKey; meal: MealType; step: 'choose' | 'move' }

type RestOfPlanProps = {
  plan: PlanData
  today: Date
  /** The meal in home's big card (tonight's, or the next one): the list starts after it. */
  after: { day: DayKey; meal: MealType } | null
  /** A change to the plan, and what to say about it (with Undo). */
  onChange: (next: PlanData, said?: { title: string; text: string }) => void
}

/**
 * Coming up: the rest of your plan, below tonight's meal on home: every day until the next shop. Each meal can be
 * swapped, moved to another day or skipped. Once shopping has started the plan is locked: meals can
 * move or be skipped, not swapped. Days gone by aren't shown.
 */
export function RestOfPlan({ plan, today, after, onChange }: RestOfPlanProps) {
  const [open, setOpen] = useState<Open | null>(null)
  const prefs = usePreferences()
  // Spoonacular recipes are fetched again when needed: they're only kept for an hour.
  const online = useOnlineRecipes(recipeIdsIn(plan))

  const todayKey = dayKey(today)
  const locked = shoppingStarted(plan)
  const change = (next: PlanData, said?: { title: string; text: string }) => {
    onChange(next, said)
    setOpen(null)
  }
  const swap = (day: string, meal: MealType) => change(swapMeal(plan, day, meal))
  const skip = (day: DayKey, meal: MealType) => {
    const next = skipMeal(plan, day, meal)
    const longer = next.length > plan.length
    change(next, {
      title: `Skipped ${mealNames[meal].toLowerCase()} on ${longDate(fromDayKey(day))}.`,
      text: longer
        ? `The meals after it move on a day, so the plan now ends ${longDate(fromDayKey(next.days[next.days.length - 1].day))}. Your list didn't change.`
        : "The meals after it move on a day. Your list didn't change.",
    })
  }
  const move = (from: DayKey, meal: MealType, to: DayKey) => {
    const other = mealOn(plan, to, meal)
    const otherName = other && recipeById(other.recipeId)?.name
    change(moveMeal(plan, from, meal, to), {
      title: `Moved to ${longDate(fromDayKey(to))}.`,
      text: otherName
        ? `The ${lower(otherName)} is on ${longDate(fromDayKey(from))} now. Your list didn't change.`
        : "Your list didn't change.",
    })
  }

  const daysOn = plan.days.filter((d) => !d.off).length
  const meals = plan.mealTypes.map((m) => mealNames[m].toLowerCase())
  const mealWords = meals.length > 1 ? `${meals.slice(0, -1).join(', ')} and ${meals.at(-1)}` : meals[0]
  const stretched = plan.stretchedBy ?? 0
  const openMeal = open && mealOn(plan, open.day, open.meal)
  // From the big card's day on (or today), leaving out the meal in the big card itself.
  const from = after?.day ?? todayKey
  const isFeatured = (day: DayKey, meal: MealType) => after?.day === day && after.meal === meal
  const days = plan.days
    .filter((d) => !d.off && d.day >= from)
    .map((d) => ({ ...d, types: plan.mealTypes.filter((t) => !isFeatured(d.day, t)) }))
    .filter((d) => d.types.length > 0)

  return (
    <section className="plan" aria-labelledby="rest-of-plan">
      <header className="plan__header">
        <div className="plan__heading">
          <p className="plan__range">{rangeInWords(fromDayKey(plan.start), plan.length)}</p>
          <h2 className="page-title" id="rest-of-plan">
            Coming up
          </h2>
        </div>
        <ButtonLink to="new-plan" variant="small" className="plan__new">
          New plan
        </ButtonLink>
      </header>
      <p className="plan__summary">
        {daysOn === plan.length ? '' : `${daysOn} of ${plan.length} days planned. `}
        {mealWords.charAt(0).toUpperCase() + mealWords.slice(1)} from {mixWords[plan.mix]}, for{' '}
        {peopleInWords(plan.people ?? prefs.people)}.
        {stretched > 0 && ` Skipping added ${stretched === 1 ? 'a day' : `${stretched} days`} on the end.`}
      </p>

      {plan.notes && plan.notes.length > 0 && <PlanNotes notes={plan.notes} mix={plan.mix} />}

      {days.length === 0 && <p className="body muted">That's the last meal in this plan.</p>}

      {days.map((d) => (
        <section key={d.day} className="plan__day" aria-label={longDate(fromDayKey(d.day))}>
          <h3 className="label">{longDate(fromDayKey(d.day))}</h3>
          <ul className="plan__meals">
            {d.types.map((type) => {
              const m = d.meals.find((x) => x.meal === type)
              const skipped = d.skipped?.find((x) => x.meal === type)
              if (!m) return <EmptySlot key={type} meal={type} skippedRecipe={skipped?.recipeId} />
              const recipe = recipeById(m.recipeId)
              if (!recipe) {
                if (!isOnline(m.recipeId)) return null
                return (
                  <li key={m.meal} className="plan__empty">
                    <span className="meal-row__kicker">{mealNames[m.meal]}</span>
                    <span>{online === 'loading' ? 'Getting this recipe…' : missingRecipeWords(online).text}</span>
                  </li>
                )
              }
              const cooked = wasCooked(m.recipeId, d.day)
              // Meals on days gone by, or already cooked, stay as they are.
              const canChange = d.day >= todayKey && !cooked
              return (
                <MealRow
                  key={m.meal}
                  kicker={`${mealNames[m.meal]} · ${recipe.minutes} min${recipe.source === 'new' ? ' · New' : ''}`}
                  name={recipe.name}
                  prep={recipe.prep}
                  onChange={canChange ? () => setOpen({ day: d.day, meal: m.meal, step: 'choose' }) : undefined}
                  recipePath={mealPath(m.recipeId)}
                  photo={recipe.image}
                >
                  {m.swapped && <Tag tone="coral">Just swapped</Tag>}
                  {cooked && <Tag tone="coral">Cooked</Tag>}
                </MealRow>
              )
            })}
          </ul>
        </section>
      ))}

      {open && openMeal && (
        <MealSheet
          plan={plan}
          open={open}
          meal={openMeal}
          locked={locked}
          today={todayKey}
          onSwap={() => swap(open.day, open.meal)}
          onSkip={() => skip(open.day, open.meal)}
          onMove={(to) => move(open.day, open.meal, to)}
          onStep={(step) => setOpen({ ...open, step })}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  )
}

const kindOrder: PlanNote['kind'][] = ['none', 'offline', 'repeats', 'few-high-protein']

function mealList(meals: MealType[]) {
  const words = meals.map((m) => mealNames[m].toLowerCase())
  return words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]
}

/** How the plan was filled, when it's worth knowing: nothing fitted, recipes repeat, and so on. */
function PlanNotes({ notes, mix }: { notes: PlanNote[]; mix: PlanData['mix'] }) {
  const lines = kindOrder.flatMap((kind) => {
    const meals = notes.filter((n) => n.kind === kind).map((n) => n.meal)
    if (!meals.length) return []
    const which = mealList(meals)
    if (kind === 'none')
      return mix === 'mine'
        ? [`None of your recipes fit ${which} with your settings, so it's not in this plan. Try New ones or A mix next time, or change your answers in Settings.`]
        : [`No recipes fit ${which} with your settings, so it's not in this plan.`]
    if (kind === 'offline')
      return [`We couldn't reach our recipe library, so new ${which} recipes come from Forkcast's own collection.`]
    if (kind === 'repeats')
      return mix === 'mine'
        ? [`Some ${which} recipes repeat because you don't have enough saved ones for a different recipe every day.`]
        : [`Some ${which} recipes repeat: not enough fit your settings for a different one every day.`]
    return [`There aren't enough high-protein ${which} recipes, so a few others are in too.`]
  })
  return (
    <div className="plan__notes">
      <StickyNote title="About this plan" tilt="right">
        {lines.join(' ')}
      </StickyNote>
    </div>
  )
}

function lower(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

/** A meal slot with nothing in it: skipped (its recipe moved on), or emptied by a move. */
function EmptySlot({ meal, skippedRecipe }: { meal: MealType; skippedRecipe?: string }) {
  const name = skippedRecipe && recipeById(skippedRecipe)?.name
  return (
    <li className="plan__empty">
      <span className="meal-row__kicker">{mealNames[meal]}</span>
      <span className="small muted">{skippedRecipe ? `Skipped${name ? `: the ${lower(name)} moved on` : ''}` : 'Nothing planned'}</span>
    </li>
  )
}

type MealSheetProps = {
  plan: PlanData
  open: Open
  meal: PlannedMeal
  locked: boolean
  today: DayKey
  onSwap: () => void
  onSkip: () => void
  onMove: (to: DayKey) => void
  onStep: (step: Open['step']) => void
  onClose: () => void
}

/** What you can do with one meal: swap it (until shopping starts), move it to another day, or skip it. */
function MealSheet({ plan, open, meal, locked, today, onSwap, onSkip, onMove, onStep, onClose }: MealSheetProps) {
  const name = recipeById(meal.recipeId)?.name ?? ''
  const when = `${mealNames[open.meal]} on ${longDate(fromDayKey(open.day))}`
  return (
    <BottomSheet
      title={name}
      onClose={onClose}
      actions={
        open.step === 'choose' ? (
          <>
            {!locked && canSwap(plan, open.meal) && <Button onClick={onSwap}>Swap for another meal</Button>}
            <Button onClick={() => onStep('move')}>Move to another day</Button>
            <Button onClick={onSkip}>Skip this meal</Button>
            <button type="button" className="text-link" onClick={onClose}>
              Cancel
            </button>
          </>
        ) : (
          <button type="button" className="text-link" onClick={() => onStep('choose')}>
            Back
          </button>
        )
      }
    >
      {open.step === 'choose' ? (
        <p className="small muted">
          {when}.{locked && " You've started shopping for this plan, so meals can move or be skipped, but not swapped."}
        </p>
      ) : (
        <>
          <p className="small muted">Now {lower(when)}. Which day instead?</p>
          <ul className="plan__move-days">
            {daysToMoveTo(plan, open.day, today).map((d) => {
              const there = d.meals.find((m) => m.meal === open.meal)
              const thereName = there && recipeById(there.recipeId)?.name
              return (
                <li key={d.day}>
                  <button type="button" className="plan__move-day" onClick={() => onMove(d.day)}>
                    <span className="item">{longDate(fromDayKey(d.day))}</span>
                    <span className="small muted">{thereName ? `Swaps places with the ${lower(thereName)}` : 'Nothing planned'}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </BottomSheet>
  )
}
