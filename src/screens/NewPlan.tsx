import { useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { EquipmentChips } from '../components/AboutYou'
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
import { defaultEquipment, loadPreferences, updatePreferences, type Equipment } from '../data/preferences'
import { navigate, openRecipe } from '../navigation/routes'
import { addingFromGettingStarted, doneAddingFromGettingStarted, startAddingFromGettingStarted, useOwnRecipes } from '../data/ownRecipes'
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

/** Your first-plan answers, kept while you go off to add your own recipes, so you come back to them. */
type KeptAnswers = {
  startChoice: StartChoice
  pickedDate: DayKey
  length: number
  someDays: boolean
  daysOff: DayKey[]
  meals: MealType[]
  equipment: Equipment[]
}

function keptAnswers(): KeptAnswers | null {
  const kept = addingFromGettingStarted() as Partial<KeptAnswers> | null
  return kept && typeof kept === 'object' && Array.isArray(kept.meals) ? (kept as KeptAnswers) : null
}
const STEPS = 5

/**
 * New plan, one question per step: when it starts, how many days, which days, how many people, which meals.
 * Every step has a back button. The last step makes the plan.
 *
 * `first`: your first plan, steps 3 to 8 of getting started (Welcome asks steps 1 and 2). It skips
 * "How many people?" (step 2 just asked it) and the recipe chips, then adds two steps at the end:
 * what's in your kitchen, and "Add your own recipes" (with Skip for now).
 */
export function NewPlan({ today, first = false }: { today?: Date; first?: boolean }) {
  const [now] = useState(() => today ?? new Date())
  const tomorrow = addDays(now, 1)
  const [remembered] = useState(loadChoices)
  // Back from adding your own recipes: pick up on the last question, with every answer as it was.
  const [kept] = useState(() => (first ? keptAnswers() : null))

  const [step, setStep] = useState(kept ? STEPS + 2 : 1)
  const [startChoice, setStartChoice] = useState<StartChoice>(kept?.startChoice ?? 'tomorrow')
  const [pickedDate, setPickedDate] = useState<DayKey>(kept?.pickedDate ?? '')
  const [length, setLength] = useState(kept?.length ?? remembered.days)
  const [someDays, setSomeDays] = useState(kept?.someDays ?? false)
  const [daysOff, setDaysOff] = useState<DayKey[]>(kept?.daysOff ?? [])
  const [meals, setMeals] = useState<MealType[]>(kept?.meals ?? remembered.meals)
  const [mix, setMix] = useState<RecipeMix>(remembered.mix)
  // Starts from the number in Settings (your getting-started answer), just for this plan.
  const [people, setPeople] = useState(() => loadPreferences().people)
  // First plan only: what's in your kitchen (step 6).
  const [equipment, setEquipment] = useState<Equipment[]>(() => kept?.equipment ?? loadPreferences().equipment)
  // First plan, last step: the recipes you've added so far (from "Add my own recipes").
  const own = useOwnRecipes()
  // First plan, last step: tapped "Skip for now", so the sticky-note pop-up shows.
  const [skipNote, setSkipNote] = useState(false)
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
          : first && step === 7 && nothingFits
            ? 'None of our starter recipes fit your diet, foods to avoid and kitchen. Go back and change your answers.'
          : step === 5 && nothingFits
            ? mix === 'mine'
              ? 'None of your recipes fit these meals with your diet, foods to avoid and kitchen. Try New ones or A mix, or change your answers in Settings.'
              : 'No recipes fit these meals with your diet, foods to avoid and kitchen. Try changing your answers in Settings.'
            : null

  // The first plan has no people step (step 4 is skipped both ways) and two more at the end: step 6,
  // your kitchen, and step 7, your own recipes. It's numbered on from getting started's 2 questions.
  const skipped = first ? 4 : 0
  const lastStep = first ? STEPS + 2 : STEPS
  const shownStep = first ? (step > 4 ? step - 1 : step) + 2 : step
  const shownSteps = first ? GETTING_STARTED_STEPS : STEPS

  const goBack = () => {
    setNothingFits(false)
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

  const goNext = async () => {
    if (problem || making) return
    // Leaving the kitchen step: keep the answer. Nothing picked means an oven and a hob.
    if (first && step === 6) updatePreferences({ equipment: equipment.length ? equipment : defaultEquipment })
    if (step < lastStep) {
      setStep(step + 1 === skipped ? step + 2 : step + 1)
      document.scrollingElement?.scrollTo?.(0, 0)
      return
    }
    const choices = { days: length, meals, mix }
    saveChoices(choices)
    setMaking(true)
    setSkipNote(false)
    // The first plan uses our starter recipes (they're "your recipes" until you add your own).
    const plan = await makePlan(start, first ? { ...choices, mix: 'mine' } : choices, offInRange, people)
    setMaking(false)
    if (isEmptyPlan(plan)) {
      setNothingFits(true)
      return
    }
    if (first) doneAddingFromGettingStarted()
    savePlan(plan)
    navigate('tonight')
  }

  // "Add my own recipes": keep these answers, add a recipe, then come back here to make the plan.
  const addOwnRecipe = () => {
    const answers: KeptAnswers = { startChoice, pickedDate, length, someDays, daysOff, meals, equipment }
    startAddingFromGettingStarted(answers)
    openRecipe('add')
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
  } else if (step === 6) {
    question = "What's in your kitchen?"
    body = (
      <>
        <p className="new-plan__help">Pick what you have. If you skip, we'll assume an oven and a hob.</p>
        <EquipmentChips value={equipment} onChange={setEquipment} label="Kitchen equipment" />
      </>
    )
  } else if (step === 7 && own.length === 0) {
    question = 'Add your own recipes'
    body = (
      <p className="new-plan__help">
        Forkcast works best with the dishes you already cook. Paste a link, type one in, or add it step by step.
      </p>
    )
  } else if (step === 7) {
    question = 'Add your own recipes'
    body = (
      <>
        <p className="new-plan__help">
          You've added {own.length === 1 ? 'one recipe' : `${own.length} recipes`}: {own.map((r) => r.title).join(', ')}.
          Your first plan uses yours first, and our simple recipes fill any gaps.
        </p>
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
        {!first && (
          <>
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
          </>
        )}
        <p className="new-plan__help">
          We'll remember these for next time. Recipes follow your diet, foods to avoid and kitchen
          {first ? '.' : ' from Settings. New ones come from our recipe library (Premium).'}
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
        {first && step === 7 ? (
          own.length > 0 ? (
            <>
              <Button variant="primary" onClick={() => void goNext()} disabled={making}>
                {making ? 'Finding recipes…' : 'Make my plan'}
              </Button>
              <Button onClick={addOwnRecipe}>Add another recipe</Button>
            </>
          ) : (
            <>
              <Button variant="primary" onClick={addOwnRecipe}>
                Add my own recipes
              </Button>
              <Button onClick={() => setSkipNote(true)}>Skip for now</Button>
            </>
          )
        ) : (
          <>
            <Button variant="primary" onClick={() => void goNext()} disabled={problem !== null || making}>
              {step < lastStep ? 'Next' : making ? 'Finding recipes…' : 'Make my plan'}
            </Button>
            {first && step === 6 && (
              <button
                type="button"
                className="text-link welcome__skip"
                onClick={() => {
                  setEquipment(defaultEquipment)
                  updatePreferences({ equipment: defaultEquipment })
                  setStep(7)
                }}
              >
                Skip this question
              </button>
            )}
          </>
        )}
      </div>

      {skipNote && (
        <div className="sheet-backdrop new-plan__popup" onClick={() => setSkipNote(false)}>
          <div
            className="new-plan__popup-body"
            role="dialog"
            aria-modal="true"
            aria-labelledby="skip-note-title"
            onClick={(e) => e.stopPropagation()}
          >
            <aside className="sticky-note sticky-note--left new-plan__popup-note">
              <h2 className="sticky-note__title" id="skip-note-title">
                Good to know
              </h2>
              <p className="sticky-note__body">
                Forkcast is designed to work with all of your recipes. You can add them easily from the My recipes tab:
                paste a link, type one in, or add one step by step. We have some preloaded simple recipes that we can
                use now, so you can see what your plan will look like.
              </p>
            </aside>
            <Button variant="primary" onClick={() => void goNext()} disabled={making}>
              {making ? 'Finding recipes…' : 'Make my plan'}
            </Button>
            <Button onClick={() => setSkipNote(false)}>Go back</Button>
          </div>
        </div>
      )}
    </main>
  )
}
