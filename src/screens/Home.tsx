import { useState } from 'react'
import { Button, ButtonLink } from '../components/Button'
import { CalendarIcon, PlayIcon, TrolleyIcon } from '../components/icons'
import { RecipeCard } from '../components/RecipeCard'
import { StickyNote } from '../components/StickyNote'
import { Tag } from '../components/Tag'
import { useUndoMessages } from '../components/useUndoMessages'
import { Warning } from '../components/Warning'
import { savedProgress, wasCooked } from '../data/cook'
import { addDays, dayKey, fromDayKey, savePlan, type DayKey, type Plan } from '../data/planner'
import { missingRecipeWords } from '../data/onlineRecipes'
import { skipMeal } from '../data/skip'
import { nextUpFrom, planFinished, tonightFrom, type NightOff, type TonightMeal } from '../data/tonight'
import { cookPath } from '../navigation/routes'
import { RestOfPlan } from './RestOfPlan'
import './Home.css'

const dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' })

/** "tomorrow", or "Saturday" */
function dayInWords(day: DayKey, today: Date) {
  return day === dayKey(addDays(today, 1)) ? 'tomorrow' : weekday.format(fromDayKey(day))
}

function lower(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

type HomeProps = {
  /** Your plan, or null when nothing is planned yet. */
  plan: Plan | null
  today?: Date
}

/**
 * Home, the bowl in the middle of the tab bar. Answers "what am I cooking tonight?" with no decisions
 * needed, then shows the rest of the plan below, where each meal can be swapped, moved or skipped.
 */
export function Home({ plan: initial, today }: HomeProps) {
  const [now] = useState(() => today ?? new Date())
  const [plan, setPlan] = useState(initial)
  const undo = useUndoMessages()
  // Over by date, or everything on it is cooked: time for a new one.
  const finished = plan ? planFinished(plan, now) : false
  // Null when there's no plan, or it's finished.
  const tonight = plan && !finished ? tonightFrom(plan, now) : null

  /** Every change to the plan says what it did, with Undo. Undo puts back the plan from before the latest change only. */
  const change = (next: Plan, said?: { title: string; text: string }) => {
    const before = plan
    setPlan(next)
    savePlan(next)
    if (said && before) {
      undo.show(
        {
          ...said,
          onUndo: () => {
            setPlan(before)
            savePlan(before)
          },
        },
        { only: true },
      )
    } else {
      // An older Undo would put back a plan from before this change too.
      undo.clear()
    }
  }

  const skipTonight = (meal: TonightMeal) => {
    if (!plan || !meal.meal || !meal.day) return
    const next = skipMeal(plan, meal.day, meal.meal)
    const after = tonightFrom(next, now)
    const movedTo = after?.off?.kind === 'skipped' ? after.off.movedTo : undefined
    change(next, {
      title: "Tonight's skipped.",
      text: movedTo
        ? `Your ${lower(meal.name)} moves to ${dayInWords(movedTo, now)}, and the rest of the plan moves on a day. Your list didn't change.`
        : "The rest of the plan moves on a day. Your list didn't change.",
    })
  }

  const nextUp = plan && tonight && !tonight.meal ? nextUpFrom(plan, now) : null
  // The meal in the big card: tonight's, or the next one. The rest of the plan starts after it.
  const featured = tonight?.meal ?? nextUp

  return (
    <main className={`screen home has-tab-bar ${tonight ? '' : 'home--empty'}`.trim()}>
      <header className="home__heading">
        <p className="home__date">{dateFormat.format(now)}</p>
        <h1 className="screen-title">What's cooking?</h1>
      </header>

      {undo.messages}

      {!plan ? (
        <NothingPlanned />
      ) : !tonight ? (
        <PlanDone allCooked={!!tonightFrom(plan, now)} />
      ) : (
        <>

          {tonight.meal ? (
            <MenuCard meal={tonight.meal} today={now} onSkip={tonight.meal.meal ? () => skipTonight(tonight.meal!) : undefined} />
          ) : nextUp ? (
            <NextUpCard meal={nextUp} off={tonight.off} today={now} />
          ) : (
            <NightOffCard off={tonight.off} today={now} />
          )}

          {/* Reminders to do something ahead (take it out of the freezer, soak the beans) are important: red. */}
          {tonight.prep.map((p) => (
            <Warning key={p.text}>
              {p.when}: {lowerFirst(p.text)}
            </Warning>
          ))}
          {tonight.useSoon.map((n) => (
            <Warning key={n.text}>{n.text}</Warning>
          ))}

          <RestOfPlan
            plan={plan}
            today={now}
            after={featured?.day && featured.meal ? { day: featured.day, meal: featured.meal } : null}
            onChange={change}
          />

          {/* With nothing to cook tonight, shopping is the main thing to do. */}
          <ButtonLink to="list" variant={tonight.meal ? 'secondary' : 'primary'}>
            <TrolleyIcon size={20} strokeWidth={2} />
            Shopping list
          </ButtonLink>
        </>
      )}
    </main>
  )
}

function MenuCard({ meal, today, onSkip }: { meal: TonightMeal; today: Date; onSkip?: () => void }) {
  // Left cook mode part-way? Pick up where you were.
  const progress = savedProgress()
  const midway = progress?.recipeId === meal.recipeId && progress.stage !== 'start'
  const cooked = wasCooked(meal.recipeId, dayKey(today))
  const broken = meal.missing && meal.missing !== 'loading' ? missingRecipeWords(meal.missing) : null
  return (
    <>
      <RecipeCard kicker={`On the menu tonight · ${meal.time}`} title={meal.name} photo={meal.image}>
        <MealFacts meal={meal} cooked={cooked} />
      </RecipeCard>

      {/* Tonight's recipe comes from our library and couldn't be fetched: say why, instead of waiting forever. */}
      {broken && <StickyNote title={broken.title}>{broken.text}</StickyNote>}

      <div className="home__actions">
        {!broken && (
          <ButtonLink to="cook" path={cookPath(meal.recipeId)} variant="primary">
            <PlayIcon />
            {midway ? 'Carry on cooking' : 'Start cooking'}
          </ButtonLink>
        )}
        {/* Once it's cooked there's nothing to skip. */}
        {onSkip && !cooked && !midway && <Button onClick={onSkip}>Skip tonight</Button>}
      </div>
    </>
  )
}

function MealFacts({ meal, cooked }: { meal: TonightMeal; cooked?: boolean }) {
  return (
    <div className="home__facts">
      {cooked && <Tag tone="coral">Cooked</Tag>}
      {meal.minutes > 0 && <Tag>{meal.minutes} min</Tag>}
      <span>Serves {meal.serves}</span>
      {meal.diet.map((d) => (
        <span key={d}>· {d}</span>
      ))}
    </div>
  )
}

/** Why there's nothing on the menu tonight, in a few words. */
function whyNothingTonight(off: NightOff | undefined, today: Date) {
  if (off?.kind === 'skipped')
    return off.movedTo ? `You skipped tonight: the ${lower(off.name)} moved to ${dayInWords(off.movedTo, today)}.` : 'You skipped tonight. Enjoy the night off.'
  if (off?.kind === 'not-started') return `Nothing planned tonight. Your plan starts ${dayInWords(off.starts, today)}.`
  return 'Nothing planned tonight. Enjoy the night off.'
}

/** Nothing on the menu tonight: the next meal instead, clearly marked as not tonight. */
function NextUpCard({ meal, off, today }: { meal: TonightMeal; off?: NightOff; today: Date }) {
  const when = meal.day ? fromDayKey(meal.day) : today
  const tomorrow = meal.day === dayKey(addDays(today, 1))
  return (
    <>
      <p className="home__why">{whyNothingTonight(off, today)}</p>
      <section className="home__next-up" aria-label="Next up on the menu">
        <p className="home__next-up-label">
          <CalendarIcon size={18} strokeWidth={2} />
          {tomorrow ? `Tomorrow, ${dateFormat.format(when)}` : dateFormat.format(when)}
        </p>
        <RecipeCard kicker={`Next up on the menu · ${meal.time}`} title={meal.name} tilt="left" photo={meal.image}>
          <MealFacts meal={meal} />
        </RecipeCard>
      </section>
    </>
  )
}

/** Nothing tonight, and nothing after it either: the plan's last meals are skipped or days off. */
function NightOffCard({ off, today }: { off?: NightOff; today: Date }) {
  return (
    <RecipeCard kicker="On the menu tonight" title="Night off" withPhoto={false} tilt="left">
      <p className="home__empty-text">{whyNothingTonight(off, today)}</p>
    </RecipeCard>
  )
}

/** The plan is over, or everything on it is cooked: on to the next one. */
function PlanDone({ allCooked }: { allCooked: boolean }) {
  return (
    <>
      <RecipeCard kicker="On the menu tonight" title="That's the plan done" withPhoto={false} tilt="left">
        <p className="home__empty-text">
          {allCooked ? "You've cooked everything on your plan. Nice work! " : 'Your last plan has finished. '}
          Tell us when you're cooking and who's eating, and we'll pick the meals and write your shopping list.
        </p>
      </RecipeCard>

      <div className="home__actions">
        <ButtonLink to="new-plan" variant="primary">
          <CalendarIcon size={20} strokeWidth={2} />
          Make a new plan
        </ButtonLink>
      </div>
    </>
  )
}

function NothingPlanned() {
  return (
    <>
      <RecipeCard kicker="On the menu tonight" title="Nothing planned yet" withPhoto={false} tilt="left">
        <p className="home__empty-text">
          Tell us how many days you want to plan and we'll pick the meals and write your shopping list. It takes about a
          minute.
        </p>
      </RecipeCard>

      <div className="home__actions">
        <ButtonLink to="new-plan" variant="primary">
          <CalendarIcon size={20} strokeWidth={2} />
          Make my first plan
        </ButtonLink>
        <ButtonLink to="recipes">Add recipes I already like</ButtonLink>
      </div>

      <StickyNote title="Tip">Adding a few recipes you love first makes your plans feel more like you.</StickyNote>
    </>
  )
}

/** "For tomorrow's curry…" reads on from "Before bed: ". */
function lowerFirst(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1)
}
