import { useState } from 'react'
import { ButtonLink } from '../components/Button'
import { GearIcon, CalendarIcon, PlayIcon } from '../components/icons'
import { RecipeCard } from '../components/RecipeCard'
import { StickyNote } from '../components/StickyNote'
import { Tag } from '../components/Tag'
import { Warning } from '../components/Warning'
import { savedProgress, wasCooked } from '../data/cook'
import { dayKey } from '../data/planner'
import type { TonightPlan } from '../data/tonight'
import { Link } from '../navigation/Link'
import { cookPath } from '../navigation/routes'
import './Tonight.css'

const dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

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

function PlannedTonight({ plan, today }: { plan: TonightPlan; today: Date }) {
  const { meal } = plan
  // Left cook mode part-way? Pick up where you were.
  const progress = savedProgress()
  const midway = progress?.recipeId === meal.recipeId && progress.stage !== 'start'
  const cooked = wasCooked(meal.recipeId, dayKey(today))
  return (
    <>
      <RecipeCard kicker={`On the menu tonight · ${meal.time}`} title={meal.name}>
        <div className="tonight__facts">
          {cooked && <Tag tone="coral">Cooked</Tag>}
          <Tag>{meal.minutes} min</Tag>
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
          <ButtonLink to="skip">Skip tonight</ButtonLink>
          <ButtonLink to="plan">See the plan</ButtonLink>
        </div>
      </div>

      {plan.prep.map((p) => (
        <StickyNote key={p.text} title={p.when}>
          {p.text}
        </StickyNote>
      ))}
      {plan.useSoon.map((n) => (
        <Warning key={n.text}>{n.text}</Warning>
      ))}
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
