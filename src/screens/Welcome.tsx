import { useState, type CSSProperties, type ReactNode } from 'react'
import { AvoidField, DietChips, EquipmentChips } from '../components/AboutYou'
import { Button } from '../components/Button'
import { BackIcon } from '../components/icons'
import { PeopleStepper } from '../components/PeopleStepper'
import { defaultEquipment, loadPreferences, savePreferences, type Diet, type Equipment } from '../data/preferences'
import { navigate } from '../navigation/routes'
import './NewPlan.css'
import './Welcome.css'

const STEPS = 3

/**
 * Getting started (PRD 3.1), right after you first sign in: what you eat, what's in your kitchen,
 * and how many people you cook for. One question per step, the first two can be skipped,
 * and everything can be changed later in Settings. Then you land on Tonight.
 */
export function Welcome({ name }: { name?: string }) {
  const [start] = useState(loadPreferences)
  const [step, setStep] = useState(1)
  const [diet, setDiet] = useState<Diet[]>(start.diet)
  const [avoid, setAvoid] = useState(start.avoid)
  const [equipment, setEquipment] = useState<Equipment[]>(start.equipment)
  const [people, setPeople] = useState(start.people)

  // Google gives a full name; if all we have is an email address, just say Welcome.
  const firstName = name?.includes('@') ? undefined : name?.trim().split(/\s+/)[0]

  const finish = (answers: { equipment: Equipment[] }) => {
    savePreferences({
      people,
      diet,
      avoid: avoid.trim(),
      // Nothing picked counts as skipping: we assume an oven and a hob.
      equipment: answers.equipment.length ? answers.equipment : defaultEquipment,
      done: true,
    })
    navigate('tonight')
  }

  const goNext = () => {
    if (step < STEPS) {
      setStep(step + 1)
      document.scrollingElement?.scrollTo?.(0, 0)
    } else finish({ equipment })
  }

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
    help = 'New plans, your shopping list and cooking start from this. You can change it for any plan.'
    body = <PeopleStepper value={people} onChange={setPeople} />
  }

  return (
    <main className="screen new-plan welcome">
      <header className="new-plan__header">
        {step > 1 ? (
          <button type="button" className="new-plan__back" aria-label="Back" onClick={() => setStep(step - 1)}>
            <BackIcon />
          </button>
        ) : (
          <p className="welcome__hello">
            {firstName ? `Welcome, ${firstName}!` : 'Welcome!'} Three quick questions so your plans fit you.
          </p>
        )}
        <p className="new-plan__step">
          Getting started · Step {step} of {STEPS}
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
        <p className="new-plan__help">{help}</p>
        {body}
      </section>

      <div className="new-plan__bottom">
        <p className="new-plan__problem">You can change these any time in Settings.</p>
        <Button variant="primary" onClick={goNext}>
          {step < STEPS ? 'Next' : 'Finish'}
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
