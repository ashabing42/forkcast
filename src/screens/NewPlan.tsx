import { useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { BackIcon } from '../components/icons'
import { PeopleStepper } from '../components/PeopleStepper'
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
  type RecipeMix,
} from '../data/planner'
import { isEmptyPlan, makePlan } from '../data/makePlan'
import { loadPreferences } from '../data/preferences'
import { navigate } from '../navigation/routes'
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
 * Your first plan, at the end of getting started, is FirstPlan.
 */
export function NewPlan({ today }: { today?: Date }) {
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
  const [making, setMaking] = useState(false)
  // Nothing in your recipes fits your settings: say so, rather than make an empty plan.
  const [nothingFits, setNothingFits] = useState(false)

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
          : step === 5 && nothingFits
            ? mix === 'mine'
              ? 'None of your recipes fit these meals with your diet, foods to avoid and kitchen. Try New ones or A mix, or change your answers in Settings.'
              : 'No recipes fit these meals with your diet, foods to avoid and kitchen. Try changing your answers in Settings.'
            : null


  const goBack = () => {
    setNothingFits(false)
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
    const choices = { days: length, meals, mix }
    saveChoices(choices)
    setMaking(true)
    const plan = await makePlan(start, choices, offInRange, people)
    setMaking(false)
    if (isEmptyPlan(plan)) {
      setNothingFits(true)
      return
    }
    savePlan(plan)
    navigate('tonight')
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
  } else {
    question = 'Which meals?'
    body = (
      <>
        <div className="new-plan__chips">
          {mealTypes.map((meal) => (
            <Chip
              key={meal}
              picked={meals.includes(meal)}
              onClick={() => {
                setNothingFits(false)
                toggleMeal(meal)
              }}
            >
              {mealNames[meal]}
            </Chip>
          ))}
        </div>
        <h3 className="label new-plan__sublabel" id="mix-label">
          Recipes
        </h3>
        <div className="new-plan__chips" role="group" aria-labelledby="mix-label">
          {mixOptions.map((o) => (
            <Chip
              key={o.value}
              picked={mix === o.value}
              onClick={() => {
                setNothingFits(false)
                setMix(o.value)
              }}
            >
              {o.label}
            </Chip>
          ))}
        </div>
        <p className="new-plan__help">
          We'll remember these for next time. Recipes follow your diet, foods to avoid and kitchen from Settings. New
          ones come from our recipe library (Premium).
        </p>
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
        {problem && (
          <p className="new-plan__problem" role="status">
            {problem}
          </p>
        )}
        <Button variant="primary" onClick={() => void goNext()} disabled={problem !== null || making}>
          {step < STEPS ? 'Next' : making ? 'Finding recipes…' : 'Make my plan'}
        </Button>
      </div>
    </main>
  )
}
