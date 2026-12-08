import { useState, type CSSProperties, type ReactNode } from 'react'
import { AvoidField, DietChips, EquipmentChips } from '../components/AboutYou'
import { Button } from '../components/Button'
import { BackIcon } from '../components/icons'
import { defaultEquipment, loadPreferences, savePreferences, type Diet, type Equipment } from '../data/preferences'
import { navigate } from '../navigation/routes'
import './NewPlan.css'
import './Welcome.css'

// Getting started is one flow of 5 steps: these 2 questions, then the rest on FirstPlan (steps 3 to 5).
export const GETTING_STARTED_STEPS = 5
const STEPS = 2
/** Set when you press Back on the first plan question, so getting started opens on its last question. */
export const BACK_TO_KITCHEN = 'forkcast:back-to-kitchen'

/**
 * Getting started (PRD 3.1), from "Get started" on the landing page. No sign-in needed.
 * Step 1: what you like to eat (nothing picked means no restrictions). Step 2: what's in your kitchen
 * (oven and hob picked to start). Steps 3 to 5 are on FirstPlan: when and which days, people and
 * meals, then the sample plan. Everything can be changed later in Account.
 */
export function Welcome() {
  const [start] = useState(loadPreferences)
  const [step, setStep] = useState(() => {
    try {
      if (window.sessionStorage.getItem(BACK_TO_KITCHEN)) {
        window.sessionStorage.removeItem(BACK_TO_KITCHEN)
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
  // Saves the answers, then on to the plan questions (step 3).
  const toPlanQuestions = () => {
    savePreferences({
      // Asked on step 4, with the meals.
      people: start.people,
      diet,
      avoid: avoid.trim(),
      // Nothing picked means an oven and a hob.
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

  let question: string
  let help: string
  let body: ReactNode
  if (step === 1) {
    question = 'What do you like to eat?'
    help = "Pick any that apply. If none do, just tap Next: we'll suggest everything."
    body = (
      <>
        <DietChips value={diet} onChange={setDiet} label="Dietary needs" />
        <AvoidField value={avoid} onChange={setAvoid} />
      </>
    )
  } else {
    question = "What's in your kitchen?"
    help = "We've picked an oven and a hob. Add anything else you have, so recipes fit your kitchen."
    body = <EquipmentChips value={equipment} onChange={setEquipment} label="Kitchen equipment" />
  }

  return (
    <main className="screen new-plan welcome">
      <header className="new-plan__header">
        {step > 1 ? (
          <button type="button" className="new-plan__back" aria-label="Back" onClick={goBack}>
            <BackIcon />
          </button>
        ) : (
          <p className="welcome__hello">A few quick questions, then a sample plan. No account needed.</p>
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
        <p className="new-plan__problem">You can change these any time in Account.</p>
        <Button variant="primary" onClick={goNext}>
          Next
        </Button>
      </div>
    </main>
  )
}
