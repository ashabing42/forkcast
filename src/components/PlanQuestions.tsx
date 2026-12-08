import { Chip } from './Chip'
import { PeopleStepper } from './PeopleStepper'
import type { WhenCooking } from './useWhenCooking'
import {
  dayKey,
  fromDayKey,
  lengthOptions,
  mealNames,
  mealTypes,
  rangeInWords,
  shortDate,
  type MealType,
} from '../data/planner'

// The plan questions shared by getting started (FirstPlan) and every plan after it (NewPlan),
// so a change to one shows in both.

const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })
const fullDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })


export function WhenCookingQuestion({ when }: { when: WhenCooking }) {
  const { now, startChoice, setStartChoice, pickedDate, setPickedDate, length, setLength, start, days, offInRange, daysOn } =
    when
  return (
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
              const on = !offInRange.includes(day)
              return (
                <li key={day}>
                  <button
                    type="button"
                    className={`day-strip__day ${on ? 'day-strip__day--on' : ''}`.trim()}
                    aria-pressed={on}
                    aria-label={`${fullDate.format(date)}, ${on ? 'planned' : 'day off'}`}
                    onClick={() => when.toggleDay(day)}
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
}

/** "Who's eating, and when?": how many people and which meals. */
export function WhoIsEatingQuestion({
  people,
  onPeople,
  meals,
  onToggleMeal,
}: {
  people: number
  onPeople: (n: number) => void
  meals: MealType[]
  onToggleMeal: (meal: MealType) => void
}) {
  return (
    <>
      <h2 className="label new-plan__sublabel">How many people</h2>
      <PeopleStepper value={people} onChange={onPeople} />
      <h2 className="label new-plan__sublabel" id="meals-label">
        Which meals
      </h2>
      <div className="new-plan__chips" role="group" aria-labelledby="meals-label">
        {mealTypes.map((meal) => (
          <Chip key={meal} picked={meals.includes(meal)} onClick={() => onToggleMeal(meal)}>
            {mealNames[meal]}
          </Chip>
        ))}
      </div>
      <p className="new-plan__help">Recipes and your shopping list are sized to fit. We'll remember these for next time.</p>
    </>
  )
}
