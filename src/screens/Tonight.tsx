import { useState } from 'react'
import { Button, ButtonLink } from '../components/Button'
import { Confirmation } from '../components/Confirmation'
import { GearIcon, CalendarIcon, PlayIcon } from '../components/icons'
import { RecipeCard } from '../components/RecipeCard'
import { StickyNote } from '../components/StickyNote'
import { Tag } from '../components/Tag'
import { Warning } from '../components/Warning'
import { savedProgress, wasCooked } from '../data/cook'
import { addDays, dayKey, fromDayKey, loadPlan, savePlan, type DayKey, type Plan } from '../data/planner'
import { skipMeal } from '../data/skip'
import { tonightFrom, type NightOff, type TonightMeal, type TonightPlan } from '../data/tonight'
import { Link } from '../navigation/Link'
import { cookPath } from '../navigation/routes'
import './Tonight.css'

const dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' })

/** "tomorrow", or "Saturday" */
function dayInWords(day: DayKey, today: Date) {
  return day === dayKey(addDays(today, 1)) ? 'tomorrow' : weekday.format(fromDayKey(day))
}

function lower(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

type TonightProps = {
  /** Tonight's plan, or null when nothing is planned yet. */
  plan: TonightPlan | null
  today?: Date
}

/** The home screen: answers "what am I cooking tonight?" with no decisions needed. */
export function Tonight({ plan, today }: TonightProps) {
  const [now] = useState(() => today ?? new Date())
  return (
    <main className={`screen tonight has-tab-bar ${plan ? '' : 'tonight--empty'}`.trim()}>
      <header className="tonight__header">
        <div className="tonight__heading">
          <p className="tonight__date">{dateFormat.format(now)}</p>
          <h1 className="screen-title">What's cooking?</h1>
        </div>
        <Link to="settings" className="tonight__settings" aria-label="Settings">
          <GearIcon />
        </Link>
      </header>

      {plan ? <PlannedTonight plan={plan} today={now} /> : <NothingPlanned />}
    </main>
  )
}

function PlannedTonight({ plan: initial, today }: { plan: TonightPlan; today: Date }) {
  const [tonight, setTonight] = useState(initial)
  // The plan as it was before you skipped, so Undo can put it back.
  const [undo, setUndo] = useState<Plan | null>(null)

  const show = (plan: Plan) => setTonight(tonightFrom(plan, today) ?? initial)

  const skip = (meal: TonightMeal) => {
    const plan = loadPlan(today)
    if (!plan || !meal.meal || !meal.day) return
    const next = skipMeal(plan, meal.day, meal.meal)
    savePlan(next)
    show(next)
    setUndo(plan)
  }
  const undoSkip = () => {
    if (!undo) return
    savePlan(undo)
    show(undo)
    setUndo(null)
  }

  return (
    <>
      {undo && tonight.off?.kind === 'skipped' && (
        <Confirmation title="Tonight's skipped." onUndo={undoSkip}>
          {tonight.off.movedTo
            ? `Your ${lower(tonight.off.name)} moves to ${dayInWords(tonight.off.movedTo, today)}, and the rest of the plan moves on a day. Your list didn't change.`
            : "The rest of the plan moves on a day. Your list didn't change."}
        </Confirmation>
      )}

      {tonight.meal ? (
        <MenuCard meal={tonight.meal} today={today} onSkip={tonight.meal.meal ? () => skip(tonight.meal!) : undefined} />
      ) : (
        <NightOffCard off={tonight.off} today={today} />
      )}

      {tonight.prep.map((p) => (
        <StickyNote key={p.text} title={p.when}>
          {p.text}
        </StickyNote>
      ))}
      {tonight.useSoon.map((n) => (
        <Warning key={n.text}>{n.text}</Warning>
      ))}
    </>
  )
}

function MenuCard({ meal, today, onSkip }: { meal: TonightMeal; today: Date; onSkip?: () => void }) {
  // Left cook mode part-way? Pick up where you were.
  const progress = savedProgress()
  const midway = progress?.recipeId === meal.recipeId && progress.stage !== 'start'
  const cooked = wasCooked(meal.recipeId, dayKey(today))
  return (
    <>
      <RecipeCard kicker={`On the menu tonight · ${meal.time}`} title={meal.name}>
        <div className="tonight__facts">
          {cooked && <Tag tone="coral">Cooked</Tag>}
          {meal.minutes > 0 && <Tag>{meal.minutes} min</Tag>}
          <span>Serves {meal.serves}</span>
          {meal.diet.map((d) => (
            <span key={d}>· {d}</span>
          ))}
        </div>
      </RecipeCard>

      <div className="tonight__actions">
        <ButtonLink to="cook" path={cookPath(meal.recipeId)} variant="primary">
          <PlayIcon />
          {midway ? 'Carry on cooking' : 'Start cooking'}
        </ButtonLink>
        <div className="tonight__actions-row">
          {/* Once it's cooked there's nothing to skip. */}
          {onSkip && !cooked && !midway && <Button onClick={onSkip}>Skip tonight</Button>}
          <ButtonLink to="plan">See the plan</ButtonLink>
        </div>
      </div>
    </>
  )
}

/** Nothing on the menu tonight: skipped, a day off, or the plan hasn't started yet. */
function NightOffCard({ off, today }: { off?: NightOff; today: Date }) {
  const title = off?.kind === 'skipped' ? 'Night off' : 'Nothing planned tonight'
  const text =
    off?.kind === 'skipped'
      ? off.movedTo
        ? `You skipped the ${lower(off.name)}. It's on ${dayInWords(off.movedTo, today)} instead.`
        : 'You skipped tonight. Enjoy the night off.'
      : off?.kind === 'not-started'
        ? `Your plan starts ${dayInWords(off.starts, today)}.`
        : "It's a day off in your plan. Enjoy the night off."
  return (
    <>
      <RecipeCard kicker="On the menu tonight" title={title} withPhoto={false} tilt="left">
        <p className="tonight__empty-text">{text}</p>
      </RecipeCard>
      <div className="tonight__actions">
        <ButtonLink to="plan" variant="primary">
          <CalendarIcon size={20} strokeWidth={2} />
          See the plan
        </ButtonLink>
      </div>
    </>
  )
}

function NothingPlanned() {
  return (
    <>
      <RecipeCard kicker="On the menu tonight" title="Nothing planned yet" withPhoto={false} tilt="left">
        <p className="tonight__empty-text">
          Tell us how many days you want to plan and we'll pick the meals and write your shopping list. It takes about a
          minute.
        </p>
      </RecipeCard>

      <div className="tonight__actions">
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
