import { useState, type CSSProperties } from 'react'
import { EquipmentChips } from '../components/AboutYou'
import { Button } from '../components/Button'
import { defaultEquipment, loadPreferences, savePreferences, type Equipment } from '../data/preferences'
import { navigate } from '../navigation/routes'
import './NewPlan.css'
import './Welcome.css'

// Getting started is one flow of 5 steps: this question, then the rest on FirstPlan (steps 2 to 5).
export const GETTING_STARTED_STEPS = 5

/**
 * Getting started (PRD 3.1), from "Get started" on the landing page. No sign-in needed.
 * Step 1: what's in your kitchen (oven and hob picked to start). Steps 2 to 5 are on FirstPlan:
 * when and which days, people and meals, what you like to eat, then the sample plan.
 * Everything can be changed later in Account.
 */
export function Welcome() {
  const [start] = useState(loadPreferences)
  const [equipment, setEquipment] = useState<Equipment[]>(start.equipment)

  // Saves the answer, then on to the plan questions (step 2).
  const goNext = () => {
    savePreferences({
      ...start,
      // Nothing picked means an oven and a hob.
      equipment: equipment.length ? equipment : defaultEquipment,
      done: true,
    })
    navigate('first-plan')
  }

  const step = 1
  return (
    <main className="screen new-plan welcome">
      <header className="new-plan__header">
        <p className="welcome__hello">A few quick questions, then a sample plan. No account needed.</p>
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
          What's in your kitchen?
        </h1>
        <p className="new-plan__help">
          We've picked an oven and a hob. Add anything else you have, so recipes fit your kitchen.
        </p>
        <EquipmentChips value={equipment} onChange={setEquipment} label="Kitchen equipment" />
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
