import { useState, type CSSProperties, type ReactNode } from 'react'
import { AvoidField, DietChips, EquipmentChips } from '../components/AboutYou'
import { Button } from '../components/Button'
import { BackIcon } from '../components/icons'
import { PeopleStepper } from '../components/PeopleStepper'
import { defaultEquipment, loadPreferences, savePreferences, type Diet, type Equipment } from '../data/preferences'
import { navigate } from '../navigation/routes'
import './NewPlan.css'
import './Welcome.css'

// Getting started is one flow of 8 steps: these 3 questions, then the plan questions on NewPlan (steps 4 to 8).
export const GETTING_STARTED_STEPS = 8
const STEPS = 3
/** Set when you press Back on the first plan question, so getting started opens on its last question. */
export const BACK_TO_PEOPLE = 'forkcast:back-to-people'

/**
 * Getting started (PRD 3.1), from "Get started" on the landing page. No sign-in needed.
 * Steps 1 to 3: what you eat, what's in your kitchen, how many people. The first two can be skipped and
 * all of them can be changed later in Settings. Steps 4 to 8 are the plan questions (NewPlan, `first`),
 * ending with "your own recipes or our starter recipes?". Then the plan, the list, and only then sign-in.
 */
export function Welcome() {
  const [start] = useState(loadPreferences)
  const [step, setStep] = useState(() => {
    try {
      if (window.sessionStorage.getItem(BACK_TO_PEOPLE)) {
        window.sessionStorage.removeItem(BACK_TO_PEOPLE)
        return STEPS
      }
    } catch {
      // No session storage: start at the beginning.
    }
    return 1
  })
  const [diet, setDiet] = useState<Diet[]>(start.diet)
  const [avoid, setAvoid] = useState(start.avoid)
  const [equipment, setEquipment] = useState<Equipment[]>(start.equipment)
  const [people, setPeople] = useState(start.people)
  // Saves the answers, then on to the plan questions (step 4).
  const toPlanQuestions = () => {
    savePreferences({
      people,
      diet,
      avoid: avoid.trim(),
      // Nothing picked counts as skipping: we assume an oven and a hob.
      equipment: equipment.length ? equipment : defaultEquipment,
      done: true,
    })
    navigate('first-plan')
  }

  const goNext = () => {
    if (step < STEPS) {
      setStep(step + 1)
      document.scrollingElement?.scrollTo?.(0, 0)
    } else toPlanQuestions()
  }

  const goBack = () => setStep(step - 1)

  // Skipping a question leaves its answer at the start: no diet needs, or an oven and a hob.
  const skip = () => {
    if (step === 1) {
      setDiet([])
      setAvoid('')
    } else if (step === 2) setEquipment(defaultEquipment)
    goNext()
  }

  let question: string
  let help: string
  let body: ReactNode
  if (step === 1) {
    question = "Anything you don't eat?"
    help = 'Pick any that apply, or skip if none do.'
    body = (
      <>
        <DietChips value={diet} onChange={setDiet} label="Dietary needs" />
        <AvoidField value={avoid} onChange={setAvoid} />
      </>
    )
  } else if (step === 2) {
    question = "What's in your kitchen?"
    help = "Pick what you have. If you skip, we'll assume an oven and a hob."
    body = <EquipmentChips value={equipment} onChange={setEquipment} label="Kitchen equipment" />
  } else {
    question = 'How many people do you cook for?'
    help = 'Your plans, shopping list and recipes are sized for this. You can change it for any plan.'
    body = <PeopleStepper value={people} onChange={setPeople} />
  }

  return (
    <main className="screen new-plan welcome">
      <header className="new-plan__header">
        {step > 1 ? (
          <button type="button" className="new-plan__back" aria-label="Back" onClick={goBack}>
            <BackIcon />
          </button>
        ) : (
          <p className="welcome__hello">A few quick questions, then your first plan. No account needed.</p>
        )}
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
        <p className="new-plan__help">{help}</p>
        {body}
      </section>

      <div className="new-plan__bottom">
        <p className="new-plan__problem">You can change these any time in Settings.</p>
        <Button variant="primary" onClick={goNext}>
          Next
        </Button>
        {step < STEPS && (
          <button type="button" className="text-link welcome__skip" onClick={skip}>
            Skip this question
          </button>
        )}
      </div>
    </main>
  )
}
