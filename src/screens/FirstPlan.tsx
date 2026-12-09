import { useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { BackIcon } from '../components/icons'
import { PopupNotice } from '../components/PopupNotice'
import { WhenCookingQuestion, WhoIsEatingQuestion } from '../components/PlanQuestions'
import { useWhenCooking } from '../components/useWhenCooking'
import { signIn, useAccount } from '../data/account'
import { isEmptyPlan, makePlan } from '../data/makePlan'
import { loadChoices, saveChoices, savePlan, type MealType } from '../data/planner'
import { loadPreferences, updatePreferences } from '../data/preferences'
import { navigate, openRecipe } from '../navigation/routes'
import { BACK_TO_KITCHEN, GETTING_STARTED_STEPS } from './Welcome'
import './NewPlan.css'

/** Getting started numbers on from Welcome's 2 questions: these are steps 3, 4 and 5. */
const FIRST_STEP = 3

/**
 * The end of getting started (PRD 3.1): your first plan, made from our sample recipes.
 * Step 3: when to start, how many days and which days, on one screen (today is allowed).
 * Step 4: how many people and which meals. Step 5: the sample plan note pops up in front, with two ways on:
 * "Log in to add recipes" (makes the plan, signs you in, then opens Add a recipe) or
 * "See sample plan" (makes the plan and goes home). Either way the plan is waiting on home.
 */
export function FirstPlan({ today }: { today?: Date }) {
  const [now] = useState(() => today ?? new Date())
  const [remembered] = useState(loadChoices)
  const account = useAccount()

  const [step, setStep] = useState(FIRST_STEP)
  const when = useWhenCooking(now, remembered.days)
  const { start, length, offInRange } = when
  const [people, setPeople] = useState(() => loadPreferences().people)
  const [meals, setMeals] = useState<MealType[]>(remembered.meals)
  const [making, setMaking] = useState(false)
  // None of the sample recipes fit your answers: say so, rather than make an empty plan.
  const [nothingFits, setNothingFits] = useState(false)

  const toggleMeal = (meal: MealType) =>
    setMeals((picked) => (picked.includes(meal) ? picked.filter((m) => m !== meal) : [...picked, meal]))

  const problem =
    step === 3
      ? when.problem
      : step === 4 && meals.length === 0
        ? 'Pick at least one meal.'
        : step === 5 && nothingFits
          ? 'None of our sample recipes fit your diet, foods to avoid and kitchen. Go back and change your answers.'
          : null

  const goBack = () => {
    setNothingFits(false)
    if (step > FIRST_STEP) {
      setStep(step - 1)
      return
    }
    // Back to "What's in your kitchen?", the step before.
    try {
      window.sessionStorage.setItem(BACK_TO_KITCHEN, '1')
    } catch {
      // Getting started opens at its first question instead.
    }
    navigate('welcome')
  }

  const goNext = () => {
    if (problem) return
    if (step === 4) updatePreferences({ people })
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
  let body: ReactNode
  if (showing === 3) {
    question = 'When are we cooking?'
    body = <WhenCookingQuestion when={when} />
  } else {
    question = 'Who’s eating, and when?'
    body = <WhoIsEatingQuestion people={people} onPeople={setPeople} meals={meals} onToggleMeal={toggleMeal} />
  }

  return (
    <main className="screen new-plan">
      <header className="new-plan__header">
        <button type="button" className="new-plan__back" aria-label="Back" onClick={goBack}>
          <BackIcon />
        </button>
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
        {body}
      </section>

      {/* Behind the pop-up there's no Next: the pop-up's buttons are the way on. */}
      {step < 5 && (
        <div className="new-plan__bottom">
          {problem && (
            <p className="new-plan__problem" role="status">
              {problem}
            </p>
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
