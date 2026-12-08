import { useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { InfoBox } from '../components/EmptyState'
import { BackIcon, BookIcon, SearchIcon, SwapIcon, TickIcon } from '../components/icons'
import { WhenCookingQuestion, WhoIsEatingQuestion } from '../components/PlanQuestions'
import { useWhenCooking } from '../components/useWhenCooking'
import { Tag } from '../components/Tag'
import { isEmptyPlan, makePlan, recipesFitting, searchFailed, shortMeals } from '../data/makePlan'
import {
  buildPlan,
  loadChoices,
  mealNames,
  saveChoices,
  savePlan,
  type MealType,
  type Plan,
  type RecipeMix,
} from '../data/planner'
import { myRecipes } from '../data/recipeBook'
import { loadPreferences } from '../data/preferences'
import { navigate } from '../navigation/routes'
import './NewPlan.css'

const sources: { value: RecipeMix; title: string; text: string; icon: ReactNode }[] = [
  { value: 'mine', title: 'My recipes', text: 'Only recipes you’ve saved.', icon: <BookIcon size={22} /> },
  {
    value: 'new',
    title: 'Search new recipes',
    text: 'New ideas from our recipe library (Premium).',
    icon: <SearchIcon size={22} />,
  },
  { value: 'mix', title: 'A mix of the two', text: 'One of yours, then a new one, in turn.', icon: <SwapIcon size={22} /> },
]

const STEPS = 3

/**
 * Asked after step 3, before the plan is made (PRD 4): our recipe search isn't answering, or My recipes
 * hasn't enough for a different recipe every day.
 */
type Ask = { kind: 'search-down'; mine: Plan | null } | { kind: 'few'; plan: Plan; short: MealType[] }
type FewChoice = 'new' | 'repeat' | 'shorter'

/**
 * Every plan after your first one (PRD 3.3), in 3 steps with a back button on each:
 * 1. When are we cooking? (start, how many days, days off: the same screen as getting started)
 * 2. Who's eating, and when? (people and meals: the same screen as getting started)
 * 3. Where should recipes come from? (My recipes, Search new recipes, or a mix)
 * It starts from your last answers. The last step makes the plan and goes home, first asking what to do
 * if our recipe search is down or there aren't enough of your recipes.
 * Your first plan, at the end of getting started, is FirstPlan.
 */
export function NewPlan({ today }: { today?: Date }) {
  const [now] = useState(() => today ?? new Date())
  const [remembered] = useState(loadChoices)

  const [step, setStep] = useState(1)
  const when = useWhenCooking(now, remembered.days)
  const [meals, setMeals] = useState<MealType[]>(remembered.meals)
  const [mix, setMix] = useState<RecipeMix>(remembered.mix)
  // Starts from the number in Settings (your getting-started answer), just for this plan.
  const [people, setPeople] = useState(() => loadPreferences().people)
  const [making, setMaking] = useState(false)
  // Nothing in your recipes fits your settings: say so, rather than make an empty plan.
  const [nothingFits, setNothingFits] = useState(false)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [fewChoice, setFewChoice] = useState<FewChoice>('new')

  const toggleMeal = (meal: MealType) =>
    setMeals((picked) => (picked.includes(meal) ? picked.filter((m) => m !== meal) : [...picked, meal]))

  const problem =
    step === 1
      ? when.problem
      : step === 2 && meals.length === 0
        ? 'Pick at least one meal.'
        : step === 3 && nothingFits
          ? mix === 'mine'
            ? 'None of your recipes fit these meals with your diet, foods to avoid and kitchen. Try Search new recipes or A mix, or change your answers in Settings.'
            : 'No recipes fit these meals with your diet, foods to avoid and kitchen. Try changing your answers in Settings.'
          : null

  const goBack = () => {
    setNothingFits(false)
    if (ask) {
      setAsk(null)
      return
    }
    if (step > 1) {
      setStep(step - 1)
      return
    }
    if (window.history.length > 1) window.history.back()
    else navigate('tonight')
  }

  const goNext = async () => {
    if (problem || making) return
    if (step < STEPS) {
      setStep(step + 1)
      document.scrollingElement?.scrollTo?.(0, 0)
      return
    }
    const choices = { days: when.length, meals, mix }
    saveChoices(choices)
    setMaking(true)
    const plan = await makePlan(when.start, choices, when.offInRange, people)
    setMaking(false)
    if (isEmptyPlan(plan)) {
      setNothingFits(true)
      return
    }
    if (choices.mix !== 'mine' && searchFailed(plan)) {
      const mine = buildPlan(when.start, { ...choices, mix: 'mine' }, when.offInRange, people)
      setAsk({ kind: 'search-down', mine: isEmptyPlan(mine) ? null : mine })
      return
    }
    const short = shortMeals(plan)
    if (choices.mix === 'mine' && short.length) {
      setFewChoice('new')
      setAsk({ kind: 'few', plan, short })
      return
    }
    finish(plan)
  }

  const finish = (plan: Plan) => {
    savePlan(plan)
    navigate('tonight')
  }

  /** Not enough of your recipes: fill the gaps with new ones, repeat yours, or plan fewer days. */
  const makeFewChoice = async (asked: Extract<Ask, { kind: 'few' }>) => {
    if (making) return
    const choices = { days: when.length, meals, mix }
    if (fewChoice === 'new') {
      setMaking(true)
      const topped = await makePlan(when.start, choices, when.offInRange, people, { topUp: true })
      setMaking(false)
      finish({ ...topped, mix: 'mix' })
    } else if (fewChoice === 'repeat') {
      // You chose to repeat them, so the plan doesn't need to say so.
      const notes = (asked.plan.notes ?? []).filter((n) => n.kind !== 'repeats')
      const plan: Plan = { ...asked.plan, notes }
      if (!notes.length) delete plan.notes
      finish(plan)
    } else {
      finish(buildPlan(when.start, { ...choices, days: shorterLength(asked) }, when.offInRange, people))
    }
  }

  /** The most days we can plan with what fits, so nothing repeats, counting only the days you cook. */
  const fewestFitting = (asked: Extract<Ask, { kind: 'few' }>) =>
    Math.min(...asked.short.map((m) => recipesFitting(asked.plan, m)))
  const shorterLength = (asked: Extract<Ask, { kind: 'few' }>) => {
    const wanted = fewestFitting(asked)
    let cooking = 0
    const at = when.days.findIndex((d) => !when.offInRange.includes(d) && ++cooking === wanted)
    return at < 0 ? when.days.length : at + 1
  }

  let question: string
  let body: ReactNode
  if (step === 1) {
    question = 'When are we cooking?'
    body = <WhenCookingQuestion when={when} />
  } else if (step === 2) {
    question = 'Who’s eating, and when?'
    body = (
      <WhoIsEatingQuestion
        people={people}
        onPeople={setPeople}
        meals={meals}
        onToggleMeal={(meal) => {
          setNothingFits(false)
          toggleMeal(meal)
        }}
      />
    )
  } else {
    question = 'Where should recipes come from?'
    body = (
      <>
        <div className="recipe-source" role="radiogroup" aria-label="Where recipes come from">
          {sources.map((s) => {
            const picked = mix === s.value
            return (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={picked}
                className={`recipe-source__option ${picked ? 'recipe-source__option--picked' : ''}`.trim()}
                onClick={() => {
                  setNothingFits(false)
                  setMix(s.value)
                }}
              >
                <span className="recipe-source__icon" aria-hidden="true">
                  {s.icon}
                </span>
                <span className="recipe-source__text">
                  <span className="recipe-source__title">{s.title}</span>
                  <span className="recipe-source__help">{s.text}</span>
                </span>
                <span className="recipe-source__tick" aria-hidden="true">
                  {picked && <TickIcon size={16} strokeWidth={3} />}
                </span>
              </button>
            )
          })}
        </div>
        <p className="new-plan__help">Recipes follow your diet, foods to avoid and kitchen from Settings.</p>
      </>
    )
  }

  let bottom: ReactNode = null
  if (ask?.kind === 'search-down') {
    question = "We can't find new recipes right now"
    const saved = myRecipes().length
    body = (
      <>
        <p className="new-plan__help">
          {navigator.onLine
            ? "Our recipe search isn't answering. It's on our side, not yours."
            : "Your phone has no signal, so we can't reach our recipe search."}
        </p>
        <InfoBox title="Plan with my recipes">
          {ask.mine
            ? `You have ${saved} saved. ${shortMeals(ask.mine).length ? 'Some will come round twice in this plan.' : "That's enough for this plan."}`
            : "None of your saved recipes fit this plan's meals yet."}
        </InfoBox>
        <p className="small muted">We'll add new ideas to future plans once it's working again.</p>
      </>
    )
    const tryAgain = () => {
      setAsk(null)
      void goNext()
    }
    bottom = ask.mine ? (
      <>
        <Button variant="primary" onClick={() => finish(ask.mine!)}>
          Make the plan with my recipes
        </Button>
        <Button onClick={tryAgain} disabled={making}>
          {making ? 'Trying again…' : 'Try again'}
        </Button>
      </>
    ) : (
      <Button variant="primary" onClick={tryAgain} disabled={making}>
        {making ? 'Trying again…' : 'Try again'}
      </Button>
    )
  } else if (ask?.kind === 'few') {
    question = 'Not quite enough recipes'
    const fitting = fewestFitting(ask)
    const one = ask.short.length === 1
    const other = when.daysOn - fitting
    const which = ask.short.map((m) => mealNames[m].toLowerCase()).join(' and ')
    const choices: { value: FewChoice; label: string; sub: string; flag?: string }[] = [
      {
        value: 'new',
        label: 'New ideas',
        sub: one
          ? `We pick ${other} new ${other === 1 ? 'recipe' : 'recipes'} that ${other === 1 ? 'matches' : 'match'} your diet and kitchen.`
          : 'Where yours run out, we pick new recipes that match your diet and kitchen.',
        flag: 'Recommended',
      },
      {
        value: 'repeat',
        label: 'Repeat my favourites',
        sub: one
          ? `Some of your ${fitting} ${fitting === 1 ? 'recipe comes' : 'recipes come'} round more than once.`
          : 'Some of your recipes come round more than once.',
      },
      {
        value: 'shorter',
        label: 'Make a shorter plan',
        sub: `Plan ${fitting} ${fitting === 1 ? 'day' : 'days'} now, so nothing repeats.`,
      },
    ]
    body = (
      <>
        <p className="new-plan__help">
          {one
            ? `You asked for ${when.daysOn} days of ${which} from your recipes, but only ${fitting} fit your diet, foods to avoid and kitchen.`
            : `You asked for ${when.daysOn} days of ${which} from your recipes, but there aren't enough that fit your diet, foods to avoid and kitchen for a different one every day.`}
        </p>
        <h2 className="label new-plan__sublabel" id="few-label">
          {one ? `Fill the other ${other} ${other === 1 ? 'day' : 'days'} with` : 'What would you like to do?'}
        </h2>
        <div className="recipe-source" role="radiogroup" aria-labelledby="few-label">
          {choices.map((c) => {
            const picked = fewChoice === c.value
            return (
              <button
                key={c.value}
                type="button"
                role="radio"
                aria-checked={picked}
                className={`recipe-source__option ${picked ? 'recipe-source__option--picked' : ''}`.trim()}
                onClick={() => setFewChoice(c.value)}
              >
                <span className="recipe-source__text">
                  <span className="recipe-source__title">{c.label}</span>
                  <span className="recipe-source__help">{c.sub}</span>
                  {c.flag && (
                    <span>
                      <Tag tone="coral">{c.flag}</Tag>
                    </span>
                  )}
                </span>
                <span className="recipe-source__tick" aria-hidden="true">
                  {picked && <TickIcon size={16} strokeWidth={3} />}
                </span>
              </button>
            )
          })}
        </div>
      </>
    )
    bottom = (
      <Button variant="primary" onClick={() => void makeFewChoice(ask)} disabled={making}>
        {making ? 'Finding recipes…' : 'Make my plan'}
      </Button>
    )
  }

  return (
    <main className="screen new-plan">
      <header className="new-plan__header">
        <button type="button" className="new-plan__back" aria-label="Back" onClick={goBack}>
          <BackIcon />
        </button>
        <p className="new-plan__step">
          New plan · Step {step} of {STEPS}
        </p>
        <div className="new-plan__progress" style={{ '--steps': STEPS } as CSSProperties} aria-hidden="true">
          {Array.from({ length: STEPS }, (_, i) => (
            <span key={i} className={i < step ? 'new-plan__progress--done' : ''} />
          ))}
        </div>
      </header>

      <section className="new-plan__section" aria-labelledby="question">
        <h1 className="page-title" id="question">
          {question}
        </h1>
        {body}
      </section>

      <div className="new-plan__bottom">
        {bottom ?? (
          <>
            {problem && (
              <p className="new-plan__problem" role="status">
                {problem}
              </p>
            )}
            <Button variant="primary" onClick={() => void goNext()} disabled={problem !== null || making}>
              {step < STEPS ? 'Next' : making ? 'Finding recipes…' : 'Make my plan'}
            </Button>
          </>
        )}
      </div>
    </main>
  )
}
