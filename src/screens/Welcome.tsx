import { useState, type CSSProperties, type ReactNode } from 'react'
import { AvoidField, DietChips, EquipmentChips } from '../components/AboutYou'
import { Button } from '../components/Button'
import { StickyNote } from '../components/StickyNote'
import { BackIcon } from '../components/icons'
import { PeopleStepper } from '../components/PeopleStepper'
import { addDays, buildPlan, defaultChoices, savePlan } from '../data/planner'
import { defaultEquipment, loadPreferences, savePreferences, type Diet, type Equipment } from '../data/preferences'
import { navigate } from '../navigation/routes'
import './NewPlan.css'
import './Welcome.css'

const STEPS = 4

/**
 * Getting started (PRD 3.1), from "Get started" on the landing page. No sign-in needed.
 * Three basic questions (what you eat, what's in your kitchen, how many people), one per step;
 * the first two can be skipped and all of them can be changed later in Settings. Then: your own
 * recipes, or a plan from our starter recipes for now? Either way you get a first plan straight
 * away (adding your own recipes isn't built yet), then the shopping list, and only then sign-in.
 */
export function Welcome({ today }: { today?: Date }) {
  const [start] = useState(loadPreferences)
  const [step, setStep] = useState(1)
  const [diet, setDiet] = useState<Diet[]>(start.diet)
  const [avoid, setAvoid] = useState(start.avoid)
  const [equipment, setEquipment] = useState<Equipment[]>(start.equipment)
  const [people, setPeople] = useState(start.people)
  // On the last step: tapped "Add my own recipes", which isn't built yet.
  const [ownRecipes, setOwnRecipes] = useState(false)

  // Saves the answers and makes a first plan from the starter recipes: a week of dinners from tomorrow.
  const makeFirstPlan = () => {
    savePreferences({
      people,
      diet,
      avoid: avoid.trim(),
      // Nothing picked counts as skipping: we assume an oven and a hob.
      equipment: equipment.length ? equipment : defaultEquipment,
      done: true,
    })
    savePlan(buildPlan(addDays(today ?? new Date(), 1), { ...defaultChoices, mix: 'mine' }, [], people))
    navigate('plan')
  }

  const goNext = () => {
    if (step < STEPS) {
      setStep(step + 1)
      document.scrollingElement?.scrollTo?.(0, 0)
    }
  }

  const goBack = () => {
    if (ownRecipes) setOwnRecipes(false)
    else setStep(step - 1)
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
  } else if (step === 3) {
    question = 'How many people do you cook for?'
    help = 'Your plans, shopping list and recipes are sized for this. You can change it for any plan.'
    body = <PeopleStepper value={people} onChange={setPeople} />
  } else if (!ownRecipes) {
    question = 'Want to add your own recipes?'
    help = "Or we'll make your first plan from our starter recipes for now. You can swap in your own later."
    body = null
  } else {
    question = 'Adding your own recipes is nearly here'
    help = ''
    body = (
      <StickyNote title="Coming soon">
        Soon you'll paste a link, type a recipe in, or add one step by step. For now, start with our starter recipes
        and swap any meal you don't fancy.
      </StickyNote>
    )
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
        {help && <p className="new-plan__help">{help}</p>}
        {body}
      </section>

      <div className="new-plan__bottom">
        {step < STEPS ? (
          <>
            <p className="new-plan__problem">You can change these any time in Settings.</p>
            <Button variant="primary" onClick={goNext}>
              Next
            </Button>
            {step < 3 && (
              <button type="button" className="text-link welcome__skip" onClick={skip}>
                Skip this question
              </button>
            )}
          </>
        ) : (
          <>
            <Button variant="primary" onClick={makeFirstPlan}>
              {ownRecipes ? 'Use starter recipes for now' : 'Show me a plan from starter recipes'}
            </Button>
            {!ownRecipes && <Button onClick={() => setOwnRecipes(true)}>Add my own recipes</Button>}
          </>
        )}
      </div>
    </main>
  )
}
