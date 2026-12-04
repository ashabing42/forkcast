import { maxPeople, minPeople, peopleInWords } from '../data/preferences'
import { MinusIcon, PlusIcon } from './icons'
import './PeopleStepper.css'

type PeopleStepperProps = {
  value: number
  onChange: (people: number) => void
  /** What the number is, for screen readers: "Number of people". */
  label?: string
}

/** How many people: a big number with a minus and a plus either side. One tap per person. */
export function PeopleStepper({ value, onChange, label = 'Number of people' }: PeopleStepperProps) {
  return (
    <div className="people-stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="people-stepper__button"
        aria-label="One fewer person"
        disabled={value <= minPeople}
        onClick={() => onChange(Math.max(minPeople, value - 1))}
      >
        <MinusIcon />
      </button>
      <p className="people-stepper__value" aria-live="polite">
        <span className="people-stepper__number" aria-hidden="true">{value}</span>
        <span className="people-stepper__unit" aria-hidden="true">{value === 1 ? 'person' : 'people'}</span>
        <span className="visually-hidden">{peopleInWords(value)}</span>
      </p>
      <button
        type="button"
        className="people-stepper__button"
        aria-label="One more person"
        disabled={value >= maxPeople}
        onClick={() => onChange(Math.min(maxPeople, value + 1))}
      >
        <PlusIcon />
      </button>
    </div>
  )
}
