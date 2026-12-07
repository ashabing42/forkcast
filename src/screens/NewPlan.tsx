import { useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { BackIcon } from '../components/icons'
import { PeopleStepper } from '../components/PeopleStepper'
import { StickyNote } from '../components/StickyNote'
import {
  addDays,
  buildPlan,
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
  type RecipeMix,
} from '../data/planner'
import { loadPreferences } from '../data/preferences'
import { navigate } from '../navigation/routes'
import { BACK_TO_PEOPLE, GETTING_STARTED_STEPS } from './Welcome'
import './NewPlan.css'

const mixOptions: { value: RecipeMix; label: string }[] = [
  { value: 'mine', label: 'My recipes' },
  { value: 'new', label: 'New ones' },
  { value: 'mix', label: 'A mix' },
]

const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })
const fullDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

type StartChoice = 'tomorrow' | 'after' | 'date'
const STEPS = 5

/**
 * New plan, one question per step: when it starts, how many days, which days, how many people, which meals.
 * Every step has a back button. The last step makes the plan.
 *
 * `first`: your first plan, steps 4 to 8 of getting started. It skips "How many people?" (step 3 just
 * asked it), puts the recipe choice in a step of its own at the end ("your own recipes, or our starter
 * recipes?"), and counts on from getting started: Step 4 of 8 to Step 8 of 8.
 */
export function NewPlan({ today, first = false }: { today?: Date; first?: boolean }) {
  const [now] = useState(() => today ?? new Date())
  const tomorrow = addDays(now, 1)
  const [remembered] = useState(loadChoices)

  const [step, setStep] = useState(1)
  const [startChoice, setStartChoice] = useState<StartChoice>('tomorrow')
  const [pickedDate, setPickedDate] = useState<DayKey>('')
  const [length, setLength] = useState(remembered.days)
  const [someDays, setSomeDays] = useState(false)
  const [daysOff, setDaysOff] = useState<DayKey[]>([])
  const [meals, setMeals] = useState<MealType[]>(remembered.meals)
  const [mix, setMix] = useState<RecipeMix>(remembered.mix)
  // Starts from the number in Settings (your getting-started answer), just for this plan.
  const [people, setPeople] = useState(() => loadPreferences().people)
  // First plan, last step: tapped "Add my own recipes", which isn't built yet.
  const [ownRecipes, setOwnRecipes] = useState(false)

  const start =
    startChoice === 'after' ? addDays(now, 2) : startChoice === 'date' && pickedDate ? fromDayKey(pickedDate) : tomorrow
  const days = planDays(start, length)
  const offInRange = someDays ? days.filter((d) => daysOff.includes(d)) : []
  const daysOn = days.length - offInRange.length

  const toggleDay = (day: DayKey) =>
    setDaysOff((off) => (off.includes(day) ? off.filter((d) => d !== day) : [...off, day]))
  const toggleMeal = (meal: MealType) =>
    setMeals((picked) => (picked.includes(meal) ? picked.filter((m) => m !== meal) : [...picked, meal]))

  const problem =
    step === 1 && startChoice === 'date' && !pickedDate
      ? 'Pick a date, or choose Tomorrow.'
      : step === 3 && daysOn === 0
        ? 'Switch on at least one day.'
        : step === 5 && meals.length === 0
          ? 'Pick at least one meal.'
          : null

  // The first plan has no people step (step 4 is skipped both ways) and one more at the end: step 6,
  // where recipes come from. It's numbered on from getting started's 3 questions.
  const skipped = first ? 4 : 0
  const lastStep = first ? STEPS + 1 : STEPS
  const shownStep = first ? (step > 4 ? step - 1 : step) + 3 : step
  const shownSteps = first ? GETTING_STARTED_STEPS : STEPS

  const goBack = () => {
    if (ownRecipes) {
      setOwnRecipes(false)
      return
    }
    if (step > 1) {
      setStep(step - 1 === skipped ? step - 2 : step - 1)
      return
    }
    if (first) {
      // Back to "How many people do you cook for?", the step before.
      try {
        window.sessionStorage.setItem(BACK_TO_PEOPLE, '1')
      } catch {
        // Getting started opens at its first question instead.
      }
      navigate('welcome')
      return
    }
    if (window.history.length > 1) window.history.back()
    else navigate('tonight')
  }

  const goNext = () => {
    if (problem) return
    if (step < lastStep) {
      setStep(step + 1 === skipped ? step + 2 : step + 1)
      document.scrollingElement?.scrollTo?.(0, 0)
      return
    }
    const choices = { days: length, meals, mix }
    saveChoices(choices)
    // The first plan uses our starter recipes (they're "your recipes" until you add your own).
    savePlan(buildPlan(start, first ? { ...choices, mix: 'mine' } : choices, offInRange, people))
    navigate('plan')
  }

  let question: string
  let body: ReactNode
  if (step === 1) {
    question = 'When do you want to start?'
    body = (
      <>
        <div className="new-plan__chips">
          <Chip picked={startChoice === 'tomorrow'} onClick={() => setStartChoice('tomorrow')}>
            Tomorrow
          </Chip>
          <Chip picked={startChoice === 'after'} onClick={() => setStartChoice('after')}>
            Day after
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
              min={dayKey(tomorrow)}
              value={pickedDate}
              onChange={(e) => {
                const value = e.target.value
                setPickedDate(value && value >= dayKey(tomorrow) ? value : '')
              }}
            />
          </label>
        )}
        {(startChoice !== 'date' || pickedDate) && (
          <p className="new-plan__answer">Starting {fullDate.format(start)}</p>
        )}
      </>
    )
  } else if (step === 2) {
    question = 'How many days are you planning for?'
    body = (
      <>
        <label className="new-plan__field">
          <span className="new-plan__help">Number of days</span>
          <select value={length} onChange={(e) => setLength(Number(e.target.value))}>
            {lengthOptions.map((n) => (
              <option key={n} value={n}>
                {n} days
              </option>
            ))}
          </select>
        </label>
        <p className="new-plan__answer" aria-live="polite">
          {rangeInWords(start, length)}
        </p>
      </>
    )
  } else if (step === 3) {
    question = 'Which days?'
    body = (
      <>
        <div className="new-plan__chips">
          <Chip picked={!someDays} onClick={() => setSomeDays(false)}>
            Every day
          </Chip>
          <Chip picked={someDays} onClick={() => setSomeDays(true)}>
            Just some days
          </Chip>
        </div>
        {someDays ? (
          <>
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
            <p className="new-plan__answer">
              {offInRange.length === 0
                ? `Planning all ${days.length} days.`
                : `Planning ${daysOn} of ${days.length} days. Off: ${offInRange.map((d) => shortDate(fromDayKey(d))).join(', ')}.`}
            </p>
          </>
        ) : (
          <p className="new-plan__answer">{rangeInWords(start, length)}</p>
        )}
      </>
    )
  } else if (step === 4) {
    question = 'How many people?'
    body = (
      <>
        <PeopleStepper value={people} onChange={setPeople} />
        <p className="new-plan__help">Just for this plan. Recipes and your shopping list are sized to fit.</p>
      </>
    )
  } else if (step === 6 && !ownRecipes) {
    question = 'Want to add your own recipes?'
    body = (
      <p className="new-plan__help">
        Or we'll make your first plan from our starter recipes for now. You can swap in your own later.
      </p>
    )
  } else if (step === 6) {
    question = 'Adding your own recipes is nearly here'
    body = (
      <StickyNote title="Coming soon">
        Soon you'll paste a link, type a recipe in, or add one step by step. For now, start with our starter recipes
        and swap any meal you don't fancy.
      </StickyNote>
    )
  } else {
    question = 'Which meals?'
    body = (
      <>
        <div className="new-plan__chips">
          {mealTypes.map((meal) => (
            <Chip key={meal} picked={meals.includes(meal)} onClick={() => toggleMeal(meal)}>
              {mealNames[meal]}
            </Chip>
          ))}
        </div>
        {!first && (
          <>
        <h3 className="label new-plan__sublabel" id="mix-label">
          Recipes
        </h3>
        <div className="new-plan__chips" role="group" aria-labelledby="mix-label">
          {mixOptions.map((o) => (
            <Chip key={o.value} picked={mix === o.value} onClick={() => setMix(o.value)}>
              {o.label}
            </Chip>
          ))}
        </div>
          </>
        )}
        <p className="new-plan__help">We'll remember these for next time.</p>
      </>
    )
  }

  return (
    <main className="screen new-plan">
      <header className="new-plan__header">
        <button type="button" className="new-plan__back" aria-label="Back" onClick={goBack}>
          <BackIcon />
        </button>
        <p className="new-plan__step">
          {first ? 'Getting started' : 'New plan'} · Step {shownStep} of {shownSteps}
        </p>
        <div className="new-plan__progress" style={{ '--steps': shownSteps } as CSSProperties} aria-hidden="true">
          {Array.from({ length: shownSteps }, (_, i) => (
            <span key={i} className={i < shownStep ? 'new-plan__progress--done' : ''} />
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
        {step === 6 ? (
          <>
            <Button variant="primary" onClick={goNext}>
              {ownRecipes ? 'Use starter recipes for now' : 'Show me a plan from starter recipes'}
            </Button>
            {!ownRecipes && <Button onClick={() => setOwnRecipes(true)}>Add my own recipes</Button>}
          </>
        ) : (
          <Button variant="primary" onClick={goNext} disabled={problem !== null}>
            {step < lastStep ? 'Next' : 'Make my plan'}
          </Button>
        )}
      </div>
    </main>
  )
}
