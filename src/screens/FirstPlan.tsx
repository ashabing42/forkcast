import { useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { BackIcon } from '../components/icons'
import { PeopleStepper } from '../components/PeopleStepper'
import { signIn, useAccount } from '../data/account'
import { isEmptyPlan, makePlan } from '../data/makePlan'
import {
  addDays,
  dayKey,
  fromDayKey,
  lengthOptions,
  loadChoices,
  mealNames,
  mealTypes,
  planDays,
  rangeInWords,
  saveChoices,
  savePlan,
  shortDate,
  type DayKey,
  type MealType,
} from '../data/planner'
import { loadPreferences, updatePreferences } from '../data/preferences'
import { navigate, openRecipe } from '../navigation/routes'
import { BACK_TO_KITCHEN, GETTING_STARTED_STEPS } from './Welcome'
import './NewPlan.css'

const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })
const fullDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

type StartChoice = 'today' | 'tomorrow' | 'date'

/** Getting started numbers on from Welcome's 2 questions: these are steps 3, 4 and 5. */
const FIRST_STEP = 3

/**
 * The end of getting started (PRD 3.1): your first plan, made from our sample recipes.
 * Step 3: when to start, how many days and which days, on one screen (today is allowed).
 * Step 4: how many people and which meals. Step 5: the sample plan note, with two ways on:
 * "Log in to add recipes" (makes the plan, signs you in, then opens Add a recipe) or
 * "See sample plan" (makes the plan and goes home). Either way the plan is waiting on home.
 */
export function FirstPlan({ today }: { today?: Date }) {
  const [now] = useState(() => today ?? new Date())
  const [remembered] = useState(loadChoices)
  const account = useAccount()

  const [step, setStep] = useState(FIRST_STEP)
  const [startChoice, setStartChoice] = useState<StartChoice>('tomorrow')
  const [pickedDate, setPickedDate] = useState<DayKey>('')
  const [length, setLength] = useState(remembered.days)
  const [daysOff, setDaysOff] = useState<DayKey[]>([])
  const [people, setPeople] = useState(() => loadPreferences().people)
  const [meals, setMeals] = useState<MealType[]>(remembered.meals)
  const [making, setMaking] = useState(false)
  // None of the sample recipes fit your answers: say so, rather than make an empty plan.
  const [nothingFits, setNothingFits] = useState(false)

  const start =
    startChoice === 'today'
      ? now
      : startChoice === 'date' && pickedDate
        ? fromDayKey(pickedDate)
        : addDays(now, 1)
  const days = planDays(start, length)
  const offInRange = days.filter((d) => daysOff.includes(d))
  const daysOn = days.length - offInRange.length

  const toggleDay = (day: DayKey) =>
    setDaysOff((off) => (off.includes(day) ? off.filter((d) => d !== day) : [...off, day]))
  const toggleMeal = (meal: MealType) =>
    setMeals((picked) => (picked.includes(meal) ? picked.filter((m) => m !== meal) : [...picked, meal]))

  const problem =
    step === 3 && startChoice === 'date' && !pickedDate
      ? 'Pick a date, or choose Today or Tomorrow.'
      : step === 3 && daysOn === 0
        ? 'Switch on at least one day.'
        : step === 4 && meals.length === 0
          ? 'Pick at least one meal.'
          : step === 5 && nothingFits
            ? 'None of our sample recipes fit your diet, foods to avoid and kitchen. Go back and change your answers.'
            : null

  const goBack = () => {
    setNothingFits(false)
    if (step > FIRST_STEP) {
      setStep(step - 1)
      return
    }
    // Back to "What's in your kitchen?", the step before.
    try {
      window.sessionStorage.setItem(BACK_TO_KITCHEN, '1')
    } catch {
      // Getting started opens at its first question instead.
    }
    navigate('welcome')
  }

  const goNext = () => {
    if (problem) return
    if (step === 4) updatePreferences({ people })
    setStep(step + 1)
    document.scrollingElement?.scrollTo?.(0, 0)
  }

  /** Makes the plan from the sample recipes and saves it. False if nothing fits. */
  const makeSamplePlan = async () => {
    if (making) return false
    const choices = { days: length, meals, mix: remembered.mix }
    saveChoices(choices)
    setMaking(true)
    const plan = await makePlan(start, { ...choices, mix: 'mine' }, offInRange, people)
    setMaking(false)
    if (isEmptyPlan(plan)) {
      setNothingFits(true)
      return false
    }
    savePlan(plan)
    return true
  }

  const seeSamplePlan = async () => {
    if (await makeSamplePlan()) navigate('tonight')
  }

  // Google brings you back to the address you left from, so go to Add a recipe first, then sign in.
  const logInToAddRecipes = async () => {
    if (!(await makeSamplePlan())) return
    openRecipe('add')
    if (account.available && !account.user) void signIn()
  }

  let question: string
  let body: ReactNode
  if (step === 3) {
    question = 'When are we cooking?'
    body = (
      <>
        <h2 className="label new-plan__sublabel" id="start-label">
          Start
        </h2>
        <div className="new-plan__chips" role="group" aria-labelledby="start-label">
          <Chip picked={startChoice === 'today'} onClick={() => setStartChoice('today')}>
            Today
          </Chip>
          <Chip picked={startChoice === 'tomorrow'} onClick={() => setStartChoice('tomorrow')}>
            Tomorrow
          </Chip>
          <Chip picked={startChoice === 'date'} onClick={() => setStartChoice('date')}>
            Pick a date
          </Chip>
        </div>
        {startChoice === 'date' && (
          <label className="new-plan__field">
            <span className="new-plan__help">Start on</span>
            <input
              type="date"
              min={dayKey(now)}
              value={pickedDate}
              onChange={(e) => {
                const value = e.target.value
                setPickedDate(value && value >= dayKey(now) ? value : '')
              }}
            />
          </label>
        )}
        <label className="new-plan__field">
          <span className="label new-plan__sublabel">How many days</span>
          <select aria-label="Number of days" value={length} onChange={(e) => setLength(Number(e.target.value))}>
            {lengthOptions.map((n) => (
              <option key={n} value={n}>
                {n} days
              </option>
            ))}
          </select>
        </label>
        {(startChoice !== 'date' || pickedDate) && (
          <>
            <h2 className="label new-plan__sublabel">Which days</h2>
            <p className="new-plan__help">Tap a day to switch it off. We won't plan or buy for it.</p>
            <ul className="day-strip">
              {days.map((day) => {
                const date = fromDayKey(day)
                const on = !daysOff.includes(day)
                return (
                  <li key={day}>
                    <button
                      type="button"
                      className={`day-strip__day ${on ? 'day-strip__day--on' : ''}`.trim()}
                      aria-pressed={on}
                      aria-label={`${fullDate.format(date)}, ${on ? 'planned' : 'day off'}`}
                      onClick={() => toggleDay(day)}
                    >
                      <span className="day-strip__weekday">{weekday.format(date).slice(0, 2)}</span>
                      <span className="day-strip__circle">{date.getDate()}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="new-plan__answer" aria-live="polite">
              {offInRange.length === 0
                ? rangeInWords(start, length)
                : `Planning ${daysOn} of ${days.length} days. Off: ${offInRange.map((d) => shortDate(fromDayKey(d))).join(', ')}.`}
            </p>
          </>
        )}
      </>
    )
  } else if (step === 4) {
    question = 'Who’s eating, and when?'
    body = (
      <>
        <h2 className="label new-plan__sublabel">How many people</h2>
        <PeopleStepper value={people} onChange={setPeople} />
        <h2 className="label new-plan__sublabel" id="meals-label">
          Which meals
        </h2>
        <div className="new-plan__chips" role="group" aria-labelledby="meals-label">
          {mealTypes.map((meal) => (
            <Chip key={meal} picked={meals.includes(meal)} onClick={() => toggleMeal(meal)}>
              {mealNames[meal]}
            </Chip>
          ))}
        </div>
        <p className="new-plan__help">Recipes and your shopping list are sized to fit. We'll remember these for next time.</p>
      </>
    )
  } else {
    question = 'Your sample plan'
    body = (
      <aside className="sticky-note sticky-note--left">
        <h2 className="sticky-note__title">Sample plan</h2>
        <p className="sticky-note__body">
          Forkcast comes with some sample recipes built in, but to get the most out of the app you should add your
          own. We'll show you an example meal plan for your week.
        </p>
      </aside>
    )
  }

  return (
    <main className="screen new-plan">
      <header className="new-plan__header">
        <button type="button" className="new-plan__back" aria-label="Back" onClick={goBack}>
          <BackIcon />
        </button>
        <p className="new-plan__step">
          Getting started · Step {step} of {GETTING_STARTED_STEPS}
        </p>
        <div
          className="new-plan__progress"
          style={{ '--steps': GETTING_STARTED_STEPS } as CSSProperties}
          aria-hidden="true"
        >
          {Array.from({ length: GETTING_STARTED_STEPS }, (_, i) => (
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
        {problem && (
          <p className="new-plan__problem" role="status">
            {problem}
          </p>
        )}
        {step < GETTING_STARTED_STEPS ? (
          <Button variant="primary" onClick={goNext} disabled={problem !== null}>
            Next
          </Button>
        ) : (
          <>
            <Button variant="primary" onClick={() => void logInToAddRecipes()} disabled={making || nothingFits}>
              {making ? 'Finding recipes…' : 'Log in to add recipes'}
            </Button>
            <Button onClick={() => void seeSamplePlan()} disabled={making || nothingFits}>
              See sample plan
            </Button>
          </>
        )}
      </div>
    </main>
  )
}
