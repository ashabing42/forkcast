import { useState, type CSSProperties, type ReactNode } from 'react'
import { AvoidField, DietChips, EquipmentChips } from '../components/AboutYou'
import { Button } from '../components/Button'
import { BackIcon } from '../components/icons'
import { PopupNotice } from '../components/PopupNotice'
import { WhenCookingQuestion, WhoIsEatingQuestion } from '../components/PlanQuestions'
import { useWhenCooking } from '../components/useWhenCooking'
import { signIn, useAccount } from '../data/account'
import { isEmptyPlan, makePlan } from '../data/makePlan'
import { loadChoices, saveChoices, savePlan, type MealType } from '../data/planner'
import { defaultEquipment, loadPreferences, updatePreferences, type Diet, type Equipment } from '../data/preferences'
import { navigate, openRecipe } from '../navigation/routes'
import './NewPlan.css'
import './Welcome.css'

/** Getting started is one flow of 5 steps, all on this screen. */
export const GETTING_STARTED_STEPS = 5

/**
 * Getting started (PRD 3.1), from "Get started" on the landing page. No sign-in needed. It ends with
 * your first plan, made from our sample recipes. Everything can be changed later in Account.
 * Step 1: when to start, how many days and which days, on one screen (today is allowed).
 * Step 2: how many people and which meals. Step 3: what you like to eat (nothing picked means
 * no restrictions). Step 4: what's in your kitchen (oven and hob picked to start; nothing picked
 * means an oven and a hob). Step 5: the sample plan note pops up in front, with two ways on:
 * "Log in to add recipes" (makes the plan, signs you in, then opens Add a recipe) or
 * "See sample plan" (makes the plan and goes home). Either way the plan is waiting on home.
 */
export function FirstPlan({ today }: { today?: Date }) {
  const [now] = useState(() => today ?? new Date())
  const [remembered] = useState(loadChoices)
  const account = useAccount()

  const [step, setStep] = useState(1)
  const when = useWhenCooking(now, remembered.days)
  const { start, length, offInRange } = when
  const [saved] = useState(loadPreferences)
  const [people, setPeople] = useState(saved.people)
  const [diet, setDiet] = useState<Diet[]>(saved.diet)
  const [avoid, setAvoid] = useState(saved.avoid)
  const [equipment, setEquipment] = useState<Equipment[]>(saved.equipment)
  const [meals, setMeals] = useState<MealType[]>(remembered.meals)
  const [making, setMaking] = useState(false)
  // None of the sample recipes fit your answers: say so, rather than make an empty plan.
  const [nothingFits, setNothingFits] = useState(false)

  const toggleMeal = (meal: MealType) =>
    setMeals((picked) => (picked.includes(meal) ? picked.filter((m) => m !== meal) : [...picked, meal]))

  const problem =
    step === 1
      ? when.problem
      : step === 2 && meals.length === 0
        ? 'Pick at least one meal.'
        : step === 5 && nothingFits
          ? 'None of our sample recipes fit your diet, foods to avoid and kitchen. Go back and change your answers.'
          : null

  const goBack = () => {
    setNothingFits(false)
    if (step > 1) setStep(step - 1)
  }

  const goNext = () => {
    if (problem) return
    if (step === 2) updatePreferences({ people })
    if (step === 3) updatePreferences({ diet, avoid: avoid.trim() })
    // Saved before the sample plan is made, so the plan fits your kitchen.
    if (step === 4) updatePreferences({ equipment: equipment.length ? equipment : defaultEquipment, done: true })
    setStep(step + 1)
    document.scrollingElement?.scrollTo?.(0, 0)
  }

  /** Makes the plan from the sample recipes and saves it. False if nothing fits. */
  const makeSamplePlan = async () => {
    if (making) return false
    const choices = { days: length, meals, mix: remembered.mix }
    saveChoices(choices)
    setMaking(true)
    const plan = await makePlan(start, { ...choices, mix: 'mine' }, offInRange, people)
    setMaking(false)
    if (isEmptyPlan(plan)) {
      setNothingFits(true)
      return false
    }
    // A sample plan: if you then sign in to an account that already has a plan, that one wins.
    savePlan({ ...plan, sample: true })
    return true
  }

  const seeSamplePlan = async () => {
    if (await makeSamplePlan()) navigate('tonight')
  }

  // Google brings you back to the address you left from, so go to Add a recipe first, then sign in.
  const logInToAddRecipes = async () => {
    if (!(await makeSamplePlan())) return
    openRecipe('add')
    if (account.available && !account.user) void signIn()
  }

  // Step 5 isn't a page of its own: the sample plan note pops up in front of step 4, because
  // it's the end of getting started, not one more question.
  const showing = step === 5 ? 4 : step
  let question: string
  let help: string | null = null
  let body: ReactNode
  if (showing === 1) {
    question = 'When are we cooking?'
    body = <WhenCookingQuestion when={when} />
  } else if (showing === 4) {
    question = "What's in your kitchen?"
    help = "We've picked an oven and a hob. Add anything else you have, so recipes fit your kitchen."
    body = <EquipmentChips value={equipment} onChange={setEquipment} label="Kitchen equipment" />
  } else if (showing === 3) {
    question = 'What do you like to eat?'
    help = "Pick any that apply. If none do, just tap Next: we'll suggest everything."
    body = (
      <>
        <DietChips value={diet} onChange={setDiet} label="Dietary needs" />
        <AvoidField value={avoid} onChange={setAvoid} />
      </>
    )
  } else {
    question = 'Who’s eating, and when?'
    body = <WhoIsEatingQuestion people={people} onPeople={setPeople} meals={meals} onToggleMeal={toggleMeal} />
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
        {help && <p className="new-plan__help">{help}</p>}
        {body}
      </section>

      {/* Behind the pop-up there's no Next: the pop-up's buttons are the way on. */}
      {step < 5 && (
        <div className="new-plan__bottom">
          {problem ? (
            <p className="new-plan__problem" role="status">
              {problem}
            </p>
          ) : (
            step >= 3 && <p className="new-plan__problem">You can change these any time in Account.</p>
          )}
          <Button variant="primary" onClick={goNext} disabled={problem !== null}>
            Next
          </Button>
        </div>
      )}

      {step === 5 && (
        <PopupNotice
          title="Your sample plan"
          onClose={goBack}
          actions={
            <>
              {problem && (
                <p className="new-plan__problem" role="status">
                  {problem}
                </p>
              )}
              <Button variant="primary" onClick={() => void logInToAddRecipes()} disabled={making || nothingFits}>
                {making ? 'Finding recipes…' : 'Log in to add recipes'}
              </Button>
              <Button onClick={() => void seeSamplePlan()} disabled={making || nothingFits}>
                See sample plan
              </Button>
              <button type="button" className="text-link" onClick={goBack}>
                Back
              </button>
            </>
          }
        >
          <p>
            Forkcast comes with some sample recipes built in, but to get the most out of the app you should add your own.
            We'll show you an example meal plan for your week.
          </p>
        </PopupNotice>
      )}
    </main>
  )
}
