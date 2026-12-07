import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { AmountField } from '../components/AmountField'
import { Button, ButtonLink } from '../components/Button'
import { BackIcon, TickIcon } from '../components/icons'
import { StickyNote } from '../components/StickyNote'
import { Tag } from '../components/Tag'
import { Warning } from '../components/Warning'
import {
  applyLeftovers,
  clearProgress,
  cookRecipe,
  loadProgress,
  markCooked,
  saveProgress,
  skipLeftovers,
  toCheck,
  type CookIngredient,
  type CookProgress,
  type CookRecipe,
  type Leftover,
} from '../data/cook'
import { amountInWords, type PantryAmount } from '../data/pantry'
import type { Plan } from '../data/planner'
import { loadPreferences } from '../data/preferences'
import { useShoppingList } from '../data/useShoppingList'
import { Link } from '../navigation/Link'
import { navigate } from '../navigation/routes'
import { isOnline, useOnlineRecipes } from '../data/onlineRecipes'
import './Cook.css'

type CookProps = {
  /** The planner recipe to cook, from the address (/cook/curry). */
  recipeId: string
  /** The plan, for how many people to cook for and what's still to buy. */
  plan: Plan | null
}

/** Cook mode: what you need, then one step per screen, then what's left. No tab bar. */
export function Cook({ recipeId, plan }: CookProps) {
  // The plan's number of people, or the number in Settings if the plan doesn't say.
  // A Spoonacular recipe is fetched again when you cook it: we may only keep it for an hour.
  const online = useOnlineRecipes([recipeId])
  const recipe = cookRecipe(recipeId, plan?.people ?? loadPreferences().people)
  if (!recipe && isOnline(recipeId)) {
    return (
      <main className="screen cook">
        {online === 'loading' ? (
          <StickyNote title="Getting your recipe…">Just a moment.</StickyNote>
        ) : (
          <StickyNote title="We couldn't get this recipe">
            It comes from our recipe library, which needs a signal. Check your connection and try again.
          </StickyNote>
        )}
        <ButtonLink to="tonight">Back to tonight</ButtonLink>
      </main>
    )
  }
  if (!recipe) {
    return (
      <main className="screen cook">
        <StickyNote title="We can't find that recipe">It may have been swapped out of your plan.</StickyNote>
        <ButtonLink to="tonight">Back to tonight</ButtonLink>
      </main>
    )
  }
  return <Cooking key={recipe.id} recipe={recipe} plan={plan} />
}

function Cooking({ recipe, plan }: { recipe: CookRecipe; plan: Plan | null }) {
  const [progress, setProgress] = useState(() => loadProgress(recipe.id))
  const update = (change: Partial<CookProgress>) => {
    const next = { ...progress, ...change }
    setProgress(next)
    saveProgress(next)
    document.scrollingElement?.scrollTo?.(0, 0)
  }
  useWakeLock(progress.stage === 'start' || progress.stage === 'step')

  const checks = toCheck(recipe)

  /** Cooked it: the meal is marked as cooked, then the leftovers check (if there's anything to ask). */
  const cooked = () => {
    markCooked(recipe.id)
    if (checks.length) update({ stage: 'check', checking: 0 })
    else finish({})
  }

  const finish = (answers: Record<string, Leftover>) => {
    const results = applyLeftovers(recipe, answers)
    const next: CookProgress = { ...progress, stage: 'done', answers, results }
    setProgress(next)
    clearProgress()
    document.scrollingElement?.scrollTo?.(0, 0)
  }

  const skipCheck = () => {
    skipLeftovers(recipe)
    setProgress({ ...progress, stage: 'done', results: [] })
    clearProgress()
  }

  const answer = (food: string, a: Leftover) => {
    const answers = { ...progress.answers, [food]: a }
    if (progress.checking + 1 >= checks.length) finish(answers)
    else update({ answers, checking: progress.checking + 1 })
  }

  if (progress.stage === 'done') return <Done recipe={recipe} progress={progress} />
  if (progress.stage === 'check') {
    const at = Math.min(progress.checking, checks.length - 1)
    return (
      <LeftoversCheck
        key={checks[at].food}
        ingredient={checks[at]}
        at={at}
        count={checks.length}
        onAnswer={(a) => answer(checks[at].food, a)}
        onBack={at > 0 ? () => update({ checking: at - 1 }) : undefined}
        onSkip={skipCheck}
      />
    )
  }
  if (progress.stage === 'step') {
    return (
      <Steps
        recipe={recipe}
        step={Math.min(progress.step, recipe.steps.length - 1)}
        onGo={(step) => (step < 0 ? update({ stage: 'start', step: 0 }) : update({ step }))}
        onCooked={cooked}
      />
    )
  }
  return (
    <BeforeYouStart
      recipe={recipe}
      plan={plan}
      resumeAt={progress.step}
      onStart={() => update({ stage: 'step', step: progress.step })}
    />
  )
}

/** Stop cooking keeps your place: come back and you're on the same step. */
function CookHeader({ saved = true }: { saved?: boolean }) {
  return (
    <header className="cook__header">
      <Link to="tonight" className="cook__stop">
        <BackIcon />
        Stop cooking
      </Link>
      {saved && <span className="small muted">Saved, carry on later</span>}
    </header>
  )
}

// --- First screen: what you need -------------------------------------------------------------

function BeforeYouStart({
  recipe,
  plan,
  resumeAt,
  onStart,
}: {
  recipe: CookRecipe
  plan: Plan | null
  resumeAt: number
  onStart: () => void
}) {
  return (
    <main className="screen cook cook--start">
      <CookHeader saved={false} />
      <header className="cook__title">
        <span className="label">Let's cook</span>
        <h1 className="page-title">{recipe.name}</h1>
        <div className="cook__facts">
          <Tag>{recipe.minutes} min</Tag>
          <span>
            For {recipe.people} {recipe.people === 1 ? 'person' : 'people'}
          </span>
          <span>· {recipe.steps.length} steps</span>
        </div>
      </header>

      {plan && <NotBoughtYet plan={plan} recipe={recipe} />}

      <section className="cook__section" aria-label="Ingredients">
        <h2 className="label">Ingredients</h2>
        <IngredientList recipe={recipe} />
      </section>

      <section className="cook__section" aria-label="Get out">
        <h2 className="label">Get out</h2>
        <ul className="cook__card cook__equipment">
          {recipe.equipment.map((e) => (
            <li key={e} className="item">
              {e.charAt(0).toUpperCase() + e.slice(1)}
            </li>
          ))}
        </ul>
      </section>

      <div className="cook__bar">
        <Button variant="primary" onClick={onStart}>
          {resumeAt > 0 ? `Carry on from step ${resumeAt + 1}` : 'Start step 1'}
        </Button>
      </div>
    </main>
  )
}

function IngredientList({ recipe }: { recipe: CookRecipe }) {
  return (
    <ul className="cook__card cook__ingredients">
      {recipe.ingredients.map((i) => (
        <li key={i.food} className="cook__ingredient">
          <span className="item">{i.name}</span>
          <span className="small muted">{i.amount}</span>
        </li>
      ))}
    </ul>
  )
}

/** An ingredient still unticked on the list after shopping started: say so, so it's no surprise (PRD 4). */
function NotBoughtYet({ plan, recipe }: { plan: Plan; recipe: CookRecipe }) {
  const { state, toBuy, isTicked } = useShoppingList(plan)
  if (!state.ticked.length) return null
  const foods = new Set(recipe.ingredients.map((i) => i.food))
  const missing = toBuy.filter((l) => foods.has(l.food) && l.recipes.includes(recipe.name) && !isTicked(l.key))
  if (!missing.length) return null
  const names = missing.map((l) => l.name.toLowerCase())
  const words = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
  return <Warning>Not bought yet: {words}. It's still on your list.</Warning>
}

// --- One step per screen ---------------------------------------------------------------------

function Steps({
  recipe,
  step,
  onGo,
  onCooked,
}: {
  recipe: CookRecipe
  step: number
  onGo: (step: number) => void
  onCooked: () => void
}) {
  const [showIngredients, setShowIngredients] = useState(false)
  const count = recipe.steps.length
  const last = step >= count - 1
  const next = () => (last ? undefined : onGo(step + 1))

  // On a computer, the arrow keys move between steps too.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && step < count - 1) onGo(step + 1)
      if (e.key === 'ArrowLeft') onGo(step - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, count, onGo])

  // On a phone, swipe left for the next step, right for the one before.
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0]
    swipe.current = { x: t.clientX, y: t.clientY }
  }
  const onTouchEnd = (e: TouchEvent) => {
    const start = swipe.current
    swipe.current = null
    const t = e.changedTouches[0]
    if (!start || !t) return
    const dx = t.clientX - start.x
    const dy = t.clientY - start.y
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    if (dx < 0) next()
    else onGo(step - 1)
  }

  return (
    <main className="screen cook cook--step" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <CookHeader />
      <div className="cook__progress">
        <span className="small muted">
          {recipe.name} · Step {step + 1} of {count}
        </span>
        <div
          className="cook__track"
          role="progressbar"
          aria-label="Steps done"
          aria-valuemin={1}
          aria-valuemax={count}
          aria-valuenow={step + 1}
        >
          <span className="cook__fill" style={{ width: `${((step + 1) / count) * 100}%` }} />
        </div>
      </div>

      <h1 className="page-title">Step {step + 1}</h1>
      <p className="cook__step-text">{recipe.steps[step]}</p>

      <button type="button" className="text-link cook__peek" onClick={() => setShowIngredients(true)}>
        See ingredients
      </button>

      <div className="cook__bar cook__bar--two">
        <Button onClick={() => onGo(step - 1)}>Back</Button>
        {last ? (
          <Button variant="primary" onClick={onCooked}>
            <TickIcon size={20} strokeWidth={2.4} />
            Cooked it
          </Button>
        ) : (
          <Button variant="primary" onClick={next}>
            Next
          </Button>
        )}
      </div>

      {showIngredients && (
        <div className="sheet-backdrop" onClick={() => setShowIngredients(false)}>
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Ingredients"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="sheet__handle" aria-hidden="true" />
            <h2 className="sheet__title">Ingredients</h2>
            <p className="small muted">
              For {recipe.people} {recipe.people === 1 ? 'person' : 'people'}
            </p>
            <IngredientList recipe={recipe} />
            <Button onClick={() => setShowIngredients(false)}>Back to step {step + 1}</Button>
          </div>
        </div>
      )}
    </main>
  )
}

// --- After cooking: what's left? ------------------------------------------------------------

function LeftoversCheck({
  ingredient,
  at,
  count,
  onAnswer,
  onBack,
  onSkip,
}: {
  ingredient: CookIngredient
  at: number
  count: number
  onAnswer: (a: Leftover) => void
  onBack?: () => void
  onSkip: () => void
}) {
  const [typing, setTyping] = useState(false)
  const [amount, setAmount] = useState<PantryAmount | undefined>()

  return (
    <main className="screen cook cook--check">
      <header className="cook__header">
        {onBack ? (
          <button type="button" className="cook__stop text-link" onClick={onBack}>
            <BackIcon />
            Back
          </button>
        ) : (
          <span />
        )}
        <span className="small muted">
          {at + 1} of {count}
        </span>
      </header>

      <header className="cook__title">
        <span className="label">What's left?</span>
        <h1 className="page-title">{ingredient.name}</h1>
        <p className="body muted">
          {ingredient.used ? `You used ${amountInWords(ingredient.used)}. ` : ''}Finished, or how much is left?
        </p>
      </header>

      {typing ? (
        <div className="cook__answers">
          <AmountField name={ingredient.food} label="How much is left?" onChange={setAmount} />
          <Button variant="primary" disabled={!amount} onClick={() => amount && onAnswer({ kind: 'amount', amount })}>
            Save
          </Button>
          <button type="button" className="text-link" onClick={() => setTyping(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <div className="cook__answers">
          <Button onClick={() => onAnswer({ kind: 'finished' })}>Finished</Button>
          <Button onClick={() => onAnswer({ kind: 'half' })}>About half left</Button>
          <Button onClick={() => setTyping(true)}>Enter amount</Button>
        </div>
      )}

      <p className="small muted cook__where">Anything left goes in your pantry, so your next list knows.</p>

      <button type="button" className="text-link cook__skip" onClick={onSkip}>
        Skip these questions
      </button>
    </main>
  )
}

function Done({ recipe, progress }: { recipe: CookRecipe; progress: CookProgress }) {
  return (
    <main className="screen cook cook--done">
      <header className="cook__title">
        <span className="label">Cooked</span>
        <h1 className="page-title">Enjoy your {recipe.name.charAt(0).toLowerCase() + recipe.name.slice(1)}</h1>
      </header>

      <div className="confirmation" role="status">
        <span className="confirmation__tick" aria-hidden="true">
          <TickIcon size={18} strokeWidth={2.8} />
        </span>
        <div>
          <p className="item">Marked as cooked.</p>
          <p className="small">
            {progress.results.length || !toCheck(recipe).length
              ? 'Your pantry is up to date.'
              : "Next time you open Pantry, it'll ask how much is left."}
          </p>
        </div>
      </div>

      {progress.results.length > 0 && (
        <ul className="cook__card cook__ingredients" aria-label="What's left">
          {progress.results.map((r) => (
            <li key={r.name} className="cook__ingredient">
              <span className="item">{r.name}</span>
              <span className="small muted">{r.text}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="cook__bar">
        <Button variant="primary" onClick={() => navigate('tonight')}>
          Back to tonight
        </Button>
      </div>
    </main>
  )
}

// --- Keep the screen on -----------------------------------------------------------------------

/**
 * Asks the phone to keep the screen on while you cook, so it doesn't go dark with floury hands.
 * Every current browser supports this; if one doesn't, cooking still works, the screen just sleeps.
 * The phone lets go when you switch apps, so we ask again when you come back.
 */
function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let stopped = false
    const ask = async () => {
      try {
        const got = await navigator.wakeLock.request('screen')
        if (stopped) await got.release()
        else lock = got
      } catch {
        // Low battery mode, or the browser said no. Not worth bothering the cook about.
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') void ask()
    }
    void ask()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', onVisible)
      lock?.release().catch(() => {})
    }
  }, [on])
}
