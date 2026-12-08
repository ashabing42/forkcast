import { useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { BackIcon, BookIcon, SearchIcon, SwapIcon, TickIcon } from '../components/icons'
import { WhenCookingQuestion, WhoIsEatingQuestion } from '../components/PlanQuestions'
import { useWhenCooking } from '../components/useWhenCooking'
import { isEmptyPlan, makePlan } from '../data/makePlan'
import { loadChoices, saveChoices, savePlan, type MealType, type RecipeMix } from '../data/planner'
import { loadPreferences } from '../data/preferences'
import { navigate } from '../navigation/routes'
import './NewPlan.css'

const sources: { value: RecipeMix; title: string; text: string; icon: ReactNode }[] = [
  { value: 'mine', title: 'My recipes', text: 'Only recipes you’ve saved.', icon: <BookIcon size={22} /> },
  {
    value: 'new',
    title: 'Search new recipes',
    text: 'New ideas from our recipe library (Premium).',
    icon: <SearchIcon size={22} />,
  },
  { value: 'mix', title: 'A mix of the two', text: 'One of yours, then a new one, in turn.', icon: <SwapIcon size={22} /> },
]

const STEPS = 3

/**
 * Every plan after your first one (PRD 3.3), in 3 steps with a back button on each:
 * 1. When are we cooking? (start, how many days, days off: the same screen as getting started)
 * 2. Who's eating, and when? (people and meals: the same screen as getting started)
 * 3. Where should recipes come from? (My recipes, Search new recipes, or a mix)
 * It starts from your last answers. The last step makes the plan and goes home.
 * Your first plan, at the end of getting started, is FirstPlan.
 */
export function NewPlan({ today }: { today?: Date }) {
  const [now] = useState(() => today ?? new Date())
  const [remembered] = useState(loadChoices)

  const [step, setStep] = useState(1)
  const when = useWhenCooking(now, remembered.days)
  const [meals, setMeals] = useState<MealType[]>(remembered.meals)
  const [mix, setMix] = useState<RecipeMix>(remembered.mix)
  // Starts from the number in Settings (your getting-started answer), just for this plan.
  const [people, setPeople] = useState(() => loadPreferences().people)
  const [making, setMaking] = useState(false)
  // Nothing in your recipes fits your settings: say so, rather than make an empty plan.
  const [nothingFits, setNothingFits] = useState(false)

  const toggleMeal = (meal: MealType) =>
    setMeals((picked) => (picked.includes(meal) ? picked.filter((m) => m !== meal) : [...picked, meal]))

  const problem =
    step === 1
      ? when.problem
      : step === 2 && meals.length === 0
        ? 'Pick at least one meal.'
        : step === 3 && nothingFits
          ? mix === 'mine'
            ? 'None of your recipes fit these meals with your diet, foods to avoid and kitchen. Try Search new recipes or A mix, or change your answers in Settings.'
            : 'No recipes fit these meals with your diet, foods to avoid and kitchen. Try changing your answers in Settings.'
          : null

  const goBack = () => {
    setNothingFits(false)
    if (step > 1) {
      setStep(step - 1)
      return
    }
    if (window.history.length > 1) window.history.back()
    else navigate('tonight')
  }

  const goNext = async () => {
    if (problem || making) return
    if (step < STEPS) {
      setStep(step + 1)
      document.scrollingElement?.scrollTo?.(0, 0)
      return
    }
    const choices = { days: when.length, meals, mix }
    saveChoices(choices)
    setMaking(true)
    const plan = await makePlan(when.start, choices, when.offInRange, people)
    setMaking(false)
    if (isEmptyPlan(plan)) {
      setNothingFits(true)
      return
    }
    savePlan(plan)
    navigate('tonight')
  }

  let question: string
  let body: ReactNode
  if (step === 1) {
    question = 'When are we cooking?'
    body = <WhenCookingQuestion when={when} />
  } else if (step === 2) {
    question = 'Who’s eating, and when?'
    body = (
      <WhoIsEatingQuestion
        people={people}
        onPeople={setPeople}
        meals={meals}
        onToggleMeal={(meal) => {
          setNothingFits(false)
          toggleMeal(meal)
        }}
      />
    )
  } else {
    question = 'Where should recipes come from?'
    body = (
      <>
        <div className="recipe-source" role="radiogroup" aria-label="Where recipes come from">
          {sources.map((s) => {
            const picked = mix === s.value
            return (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={picked}
                className={`recipe-source__option ${picked ? 'recipe-source__option--picked' : ''}`.trim()}
                onClick={() => {
                  setNothingFits(false)
                  setMix(s.value)
                }}
              >
                <span className="recipe-source__icon" aria-hidden="true">
                  {s.icon}
                </span>
                <span className="recipe-source__text">
                  <span className="recipe-source__title">{s.title}</span>
                  <span className="recipe-source__help">{s.text}</span>
                </span>
                <span className="recipe-source__tick" aria-hidden="true">
                  {picked && <TickIcon size={16} strokeWidth={3} />}
                </span>
              </button>
            )
          })}
        </div>
        <p className="new-plan__help">Recipes follow your diet, foods to avoid and kitchen from Settings.</p>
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
          New plan · Step {step} of {STEPS}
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
        {body}
      </section>

      <div className="new-plan__bottom">
        {problem && (
          <p className="new-plan__problem" role="status">
            {problem}
          </p>
        )}
        <Button variant="primary" onClick={() => void goNext()} disabled={problem !== null || making}>
          {step < STEPS ? 'Next' : making ? 'Finding recipes…' : 'Make my plan'}
        </Button>
      </div>
    </main>
  )
}
