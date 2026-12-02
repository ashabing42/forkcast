import { useState } from 'react'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { BackIcon } from '../components/icons'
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
import { navigate } from '../navigation/routes'
import './NewPlan.css'

const mixOptions: { value: RecipeMix; label: string }[] = [
  { value: 'mine', label: 'My recipes' },
  { value: 'new', label: 'New ones' },
  { value: 'mix', label: 'A mix' },
]

const dayLetter = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })
const fullDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

type StartChoice = 'tomorrow' | 'after' | 'date'

/** New plan: when it starts, how long until the next shop, which days, which meals, which recipes. */
export function NewPlan({ today }: { today?: Date }) {
  const [now] = useState(() => today ?? new Date())
  const tomorrow = addDays(now, 1)
  const [remembered] = useState(loadChoices)

  const [startChoice, setStartChoice] = useState<StartChoice>('tomorrow')
  const [pickedDate, setPickedDate] = useState<DayKey>('')
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [length, setLength] = useState(remembered.days)
  const [daysOff, setDaysOff] = useState<DayKey[]>([])
  const [meals, setMeals] = useState<MealType[]>(remembered.meals)
  const [mix, setMix] = useState<RecipeMix>(remembered.mix)

  const start =
    startChoice === 'after' ? addDays(now, 2) : startChoice === 'date' && pickedDate ? fromDayKey(pickedDate) : tomorrow
  const days = planDays(start, length)
  const offInRange = days.filter((d) => daysOff.includes(d))
  const daysOn = days.length - offInRange.length

  const toggleDay = (day: DayKey) =>
    setDaysOff((off) => (off.includes(day) ? off.filter((d) => d !== day) : [...off, day]))
  const toggleMeal = (meal: MealType) =>
    setMeals((picked) => (picked.includes(meal) ? picked.filter((m) => m !== meal) : [...picked, meal]))

  const problem = meals.length === 0 ? 'Pick at least one meal.' : daysOn === 0 ? 'Switch on at least one day.' : null

  const makePlan = () => {
    if (problem) return
    const choices = { days: length, meals, mix }
    saveChoices(choices)
    savePlan(buildPlan(start, choices, offInRange))
    navigate('plan')
  }

  const goBack = () => {
    if (window.history.length > 1) window.history.back()
    else navigate('tonight')
  }

  return (
    <main className="screen new-plan">
      <header className="new-plan__header">
        <button type="button" className="new-plan__back" aria-label="Back" onClick={goBack}>
          <BackIcon />
        </button>
        <h1 className="screen-title">New plan</h1>
        <p className="new-plan__intro">Plan the meals until your next shop. We'll write one list for all of it.</p>
      </header>

      <section className="new-plan__section" aria-labelledby="start-label">
        <h2 className="label" id="start-label">
          Start
        </h2>
        <div className="new-plan__chips">
          <Chip picked={startChoice === 'tomorrow'} onClick={() => setStartChoice('tomorrow')}>
            Tomorrow
          </Chip>
          <Chip picked={startChoice === 'after'} onClick={() => setStartChoice('after')}>
            Day after
          </Chip>
          {!showDatePicker && (
            <button type="button" className="new-plan__link" onClick={() => setShowDatePicker(true)}>
              Pick a date
            </button>
          )}
        </div>
        {showDatePicker && (
          <label className="new-plan__date">
            <span className="small muted">Start on</span>
            <input
              type="date"
              min={dayKey(tomorrow)}
              value={startChoice === 'date' ? pickedDate : ''}
              onChange={(e) => {
                const value = e.target.value
                if (value && value >= dayKey(tomorrow)) {
                  setPickedDate(value)
                  setStartChoice('date')
                } else {
                  setPickedDate('')
                  setStartChoice('tomorrow')
                }
              }}
            />
          </label>
        )}
      </section>

      <section className="new-plan__section" aria-labelledby="until-label">
        <h2 className="label" id="until-label">
          Until my next shop
        </h2>
        <div className="new-plan__chips new-plan__chips--days">
          {lengthOptions.map((n) => (
            <Chip key={n} picked={length === n} onClick={() => setLength(n)} aria-label={`${n} days`}>
              {n}
            </Chip>
          ))}
          <span className="new-plan__unit" aria-hidden="true">
            days
          </span>
        </div>
        <p className="new-plan__range" aria-live="polite">
          {rangeInWords(start, length)}
        </p>
      </section>

      <section className="new-plan__section" aria-labelledby="days-label">
        <h2 className="label" id="days-label">
          Days to plan
        </h2>
        <p className="new-plan__help">Out or eating somewhere else? Tap the day. We won't plan or buy for it.</p>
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
                  <span className="day-strip__weekday">{dayLetter.format(date).slice(0, 2)}</span>
                  <span className="day-strip__circle">{date.getDate()}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="new-plan__help">
          {offInRange.length === 0
            ? `Planning all ${days.length} days.`
            : `Planning ${daysOn} of ${days.length} days. Off: ${offInRange.map((d) => shortDate(fromDayKey(d))).join(', ')}.`}
        </p>
      </section>

      <section className="new-plan__section" aria-labelledby="meals-label">
        <h2 className="label" id="meals-label">
          Meals
        </h2>
        <div className="new-plan__chips">
          {mealTypes.map((meal) => (
            <Chip key={meal} picked={meals.includes(meal)} onClick={() => toggleMeal(meal)}>
              {mealNames[meal]}
            </Chip>
          ))}
        </div>
      </section>

      <section className="new-plan__section" aria-labelledby="mix-label">
        <h2 className="label" id="mix-label">
          Recipes
        </h2>
        <div className="new-plan__chips">
          {mixOptions.map((o) => (
            <Chip key={o.value} picked={mix === o.value} onClick={() => setMix(o.value)}>
              {o.label}
            </Chip>
          ))}
        </div>
        <p className="new-plan__help">We'll remember these for next time.</p>
      </section>

      <div className="new-plan__bottom">
        {problem && (
          <p className="new-plan__problem" role="status">
            {problem}
          </p>
        )}
        <Button variant="primary" onClick={makePlan} disabled={problem !== null}>
          Make my plan
        </Button>
      </div>
    </main>
  )
}
