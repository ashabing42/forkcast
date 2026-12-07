import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { EquipmentChips } from '../components/AboutYou'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { BackIcon, ChatIcon, CrossIcon, LinesIcon, LinkIcon, MicIcon, PlusIcon } from '../components/icons'
import { PeopleStepper } from '../components/PeopleStepper'
import { StickyNote } from '../components/StickyNote'
import { Warning } from '../components/Warning'
import { useAccount } from '../data/account'
import { addingFromGettingStarted, markJustSaved, ownRecipe, saveOwnRecipe, type OwnRecipe } from '../data/ownRecipes'
import { mealNames, mealTypes, type MealType } from '../data/planner'
import type { Equipment } from '../data/preferences'
import { fullDiet, type DietLabel } from '../data/recipeRules'
import { importFromLink, type ImportProblem } from '../data/recipes'
import {
  amountShown,
  guessDiet,
  guessMeals,
  guessNeeds,
  readIngredient,
  readMinutes,
  readRecipeText,
  type RecipeDraft,
} from '../data/recipeText'
import { navigate, openRecipe } from '../navigation/routes'
import './AddRecipe.css'

// Adding your own recipe (PRD 3.2.2), from "Add a recipe" on My recipes, or "Add my own recipes" at the
// end of getting started. Three ways in, and all of them end on the same "Check your recipe" screen:
//   /recipes/add         the ways to add one
//   /recipes/add-link    paste a link: our server reads the recipe from the page
//   /recipes/add-text    paste or type the whole recipe: we sort it into ingredients and steps
//   /recipes/add-steps   step by step: one question at a time
//   /recipes/check       check everything, then save
//   /recipes/edit-<id>   change a recipe you added (the same check screen)

/** Everything on the check screen, while you're changing it. */
type Form = {
  id?: string
  title: string
  serves: number | null
  minutes: string
  meals: MealType[]
  diet: DietLabel[]
  needs: Equipment[]
  ingredients: string[]
  steps: string[]
  prep: string
  image: string | null
  source: { name: string; url: string } | null
}

const DRAFT = 'forkcast:recipe-draft'

/** Kept for this visit, so the phone's back button or a reload doesn't lose what was read. */
function keepDraft(form: Form) {
  try {
    window.sessionStorage.setItem(DRAFT, JSON.stringify(form))
  } catch {
    // Nothing kept: the check screen shows a fresh form.
  }
}

function readDraft(): Form | null {
  try {
    const raw = window.sessionStorage.getItem(DRAFT)
    return raw ? (JSON.parse(raw) as Form) : null
  } catch {
    return null
  }
}

function forgetDraft() {
  try {
    window.sessionStorage.removeItem(DRAFT)
  } catch {
    // Nothing to forget.
  }
}

/** A recipe we read (from a link, pasted text or the questions), with our guesses filled in. */
function formFromDraft(d: RecipeDraft, needs?: Equipment[]): Form {
  const ingredients = d.ingredients.map(readIngredient)
  return {
    title: d.title,
    serves: d.serves,
    minutes: d.minutes ? String(d.minutes) : '',
    meals: guessMeals(d.mealHint || d.title),
    diet: guessDiet(ingredients),
    needs: needs ?? guessNeeds(d.steps),
    ingredients: d.ingredients,
    steps: d.steps,
    prep: d.prep,
    image: d.image,
    source: d.source,
  }
}

function formFromRecipe(r: OwnRecipe): Form {
  return {
    id: r.id,
    title: r.title,
    serves: r.serves,
    minutes: r.minutes ? String(r.minutes) : '',
    meals: r.meals,
    diet: r.diet,
    needs: r.needs,
    ingredients: r.ingredients.map((i) => i.text),
    steps: r.steps,
    prep: r.prep,
    image: r.image,
    source: r.source,
  }
}

function toCheck(form: Form) {
  keepDraft(form)
  openRecipe('check')
}

// --- The screens ------------------------------------------------------------------------------

/** Which add screen the address asks for. */
export function AddRecipeScreen({ which }: { which: string }) {
  if (which === 'add-link') return <FromLink />
  if (which === 'add-text') return <FromText />
  if (which === 'add-steps') return <StepByStep />
  if (which === 'check') return <Check start={readDraft()} />
  if (which.startsWith('edit-')) {
    const recipe = ownRecipe(which.slice('edit-'.length))
    return <Check start={recipe ? formFromRecipe(recipe) : null} />
  }
  return <Ways />
}

function Back({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="recipe__back add-recipe__back" onClick={onClick}>
      <BackIcon size={20} />
      {label}
    </button>
  )
}

/** Back to where adding started: My recipes, or the last getting-started question. */
function BackToStart() {
  const fromStart = addingFromGettingStarted() !== null
  return fromStart ? (
    <Back label="Getting started" onClick={() => navigate('first-plan')} />
  ) : (
    <Back label="My recipes" onClick={() => navigate('recipes')} />
  )
}

function BackToWays() {
  return <Back label="Add a recipe" onClick={() => openRecipe('add')} />
}

/** The ways to add a recipe, as in the mock-up. */
function Ways() {
  const account = useAccount()
  return (
    <main className="screen recipe add-recipe has-tab-bar">
      <BackToStart />
      <header className="recipes__header">
        <h1 className="screen-title">Add a recipe</h1>
        <p className="body muted">Pick whichever is easiest. You'll check everything before it saves.</p>
      </header>
      <WayLink
        icon={<LinkIcon />}
        title="Paste a link"
        text="From a recipe website. We fill in the rest."
        onClick={() => openRecipe('add-link')}
      />
      <h2 className="label">Or</h2>
      <WayLink
        icon={<LinesIcon />}
        title="Paste or type it"
        text="Copy the whole recipe in and we sort it out"
        onClick={() => openRecipe('add-text')}
      />
      <WayLink
        icon={<ChatIcon />}
        title="Step by step"
        text="We ask one question at a time"
        onClick={() => openRecipe('add-steps')}
      />
      <div className="add-option add-option--soon">
        <span className="add-option__icon">
          <MicIcon />
        </span>
        <span className="add-option__text">
          <span className="add-option__title">Say it out loud</span>
          <span className="small muted">Read the recipe and we write it down</span>
        </span>
        <span className="add-option__soon">Coming soon</span>
      </div>
      {account.available && !account.user && (
        <p className="small muted">Your recipes are kept on this phone. Sign in later to keep them in your account too.</p>
      )}
    </main>
  )
}

function WayLink({ icon, title, text, onClick }: { icon: ReactNode; title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" className="add-option add-option--button" onClick={onClick}>
      <span className="add-option__icon">{icon}</span>
      <span className="add-option__text">
        <span className="add-option__title">{title}</span>
        <span className="small muted">{text}</span>
      </span>
    </button>
  )
}

const importText: Record<ImportProblem, string> = {
  'bad-link': "That doesn't look like a web address. Copy it from the top of the recipe page and try again.",
  unreachable: "We couldn't open that page. The site may be blocking us, or there's no signal.",
  'not-a-recipe': "We couldn't find a recipe on that page.",
}

/** Paste a link: our server reads the recipe from the page. */
function FromLink() {
  const id = useId()
  const [link, setLink] = useState('')
  const [state, setState] = useState<'idle' | 'loading' | ImportProblem>('idle')

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    if (!link.trim() || state === 'loading') return
    // People often copy "www.site.com/…" without the https:// at the front.
    const full = /^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`
    setState('loading')
    const result = await importFromLink(full)
    if (!result.ok) {
      setState(result.problem)
      return
    }
    const r = result.data
    const draft: RecipeDraft = {
      title: r.title,
      serves: r.serves,
      minutes: r.minutes,
      ingredients: r.ingredients,
      steps: r.steps,
      prep: readRecipeText(['Method', ...r.steps].join('\n')).prep,
      mealHint: r.mealHint,
      image: r.image,
      source: r.source,
    }
    toCheck(formFromDraft(draft))
  }

  const problem = state !== 'idle' && state !== 'loading' ? state : null

  return (
    <main className="screen recipe add-recipe has-tab-bar">
      <BackToWays />
      <header className="recipes__header">
        <h1 className="screen-title">Paste a link</h1>
        <p className="body muted">Copy the address of a recipe page, like one from BBC Good Food, and paste it here.</p>
      </header>
      <form className="add-recipe__form" onSubmit={(e) => void submit(e)}>
        <div className="add-recipe__field">
          <label htmlFor={id} className="add-recipe__label">
            Recipe link
          </label>
          <input
            id={id}
            // Not type="url": that refuses "www.site.com/…" without https:// in front, which we fix ourselves.
            type="text"
            inputMode="url"
            autoCapitalize="none"
            autoComplete="off"
            placeholder="https://"
            value={link}
            onChange={(e) => {
              setLink(e.target.value)
              if (state !== 'loading') setState('idle')
            }}
          />
        </div>
        {problem && (
          <div className="add-recipe__problem">
            <Warning>{importText[problem]}</Warning>
            {problem !== 'bad-link' && (
              <>
                <p className="small muted">You can still add it another way. We'll keep the link with the recipe.</p>
                <Button
                  onClick={() => {
                    keepDraft({ ...emptyForm(), source: { name: siteOf(link), url: link.trim() } })
                    openRecipe('add-text')
                  }}
                >
                  Paste the recipe instead
                </Button>
                <Button
                  onClick={() => {
                    keepDraft({ ...emptyForm(), source: { name: siteOf(link), url: link.trim() } })
                    openRecipe('add-steps')
                  }}
                >
                  Add it step by step
                </Button>
              </>
            )}
          </div>
        )}
        <div className="add-recipe__bottom">
          <Button variant="primary" type="submit" disabled={!link.trim() || state === 'loading'}>
            {state === 'loading' ? 'Reading the recipe…' : 'Get the recipe'}
          </Button>
        </div>
      </form>
    </main>
  )
}

function siteOf(link: string) {
  try {
    return new URL(/^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`).hostname.replace(/^www\./, '')
  } catch {
    return 'the web'
  }
}

function emptyForm(): Form {
  return { title: '', serves: null, minutes: '', meals: ['dinner'], diet: [], needs: [], ingredients: [], steps: [], prep: '', image: null, source: null }
}

/** The link that didn't work, carried over to typing or step by step. */
function carriedSource(): Form['source'] {
  return readDraft()?.source ?? null
}

/** Paste or type the whole recipe: we sort it into ingredients and steps, then you check. */
function FromText() {
  const id = useId()
  const [text, setText] = useState('')
  const [problem, setProblem] = useState(false)
  const [source] = useState(carriedSource)

  const submit = () => {
    const draft = readRecipeText(text)
    if (!draft.ingredients.length && !draft.steps.length) {
      setProblem(true)
      return
    }
    toCheck({ ...formFromDraft({ ...draft, source }), source })
  }

  return (
    <main className="screen recipe add-recipe has-tab-bar">
      <BackToWays />
      <header className="recipes__header">
        <h1 className="screen-title">Paste or type it</h1>
        <p className="body muted">
          Put the name on the first line, then the ingredients, one per line, then the steps. Headings like
          “Ingredients” and “Method” help.
        </p>
      </header>
      <div className="add-recipe__field">
        <label htmlFor={id} className="add-recipe__label">
          The recipe
        </label>
        <textarea
          id={id}
          rows={14}
          value={text}
          placeholder={'Chickpea curry\nServes 2\n\nIngredients\n1 onion\n400 g chickpeas\n\nMethod\nFry the onion for 5 minutes.'}
          onChange={(e) => {
            setText(e.target.value)
            setProblem(false)
          }}
        />
      </div>
      {problem && <Warning>We couldn't find any ingredients or steps. Try putting each one on its own line.</Warning>}
      <div className="add-recipe__bottom">
        <Button variant="primary" onClick={submit} disabled={!text.trim()}>
          Sort it out
        </Button>
      </div>
    </main>
  )
}

/** Step by step: one question at a time (PRD 3.2.2 c, "Guided add"). */
function StepByStep() {
  const [question, setQuestion] = useState(0)
  const [title, setTitle] = useState('')
  const [serves, setServes] = useState(2)
  const [ingredients, setIngredients] = useState<string[]>([])
  const [steps, setSteps] = useState<string[]>([])
  const [needs, setNeeds] = useState<Equipment[] | null>(null)
  const [minutes, setMinutes] = useState('')
  const [prep, setPrep] = useState('')
  const [typing, setTyping] = useState('')
  const [source] = useState(carriedSource)
  const fieldId = useId()

  const last = 6
  const next = () => {
    // Anything typed but not added yet is added on the way past.
    if (question === 2 && typing.trim()) setIngredients((l) => [...l, typing.trim()])
    if (question === 3 && typing.trim()) setSteps((l) => [...l, typing.trim()])
    setTyping('')
    if (question === 3 && needs === null) setNeeds(guessNeeds(typing.trim() ? [...steps, typing.trim()] : steps))
    if (question < last) {
      setQuestion(question + 1)
      document.scrollingElement?.scrollTo?.(0, 0)
      return
    }
    const draft: RecipeDraft = {
      title: title.trim(),
      serves,
      minutes: readMinutes(`${minutes} min`),
      ingredients,
      steps,
      prep: prep.trim(),
      mealHint: title,
      image: null,
      source,
    }
    toCheck(formFromDraft(draft, needs ?? []))
  }
  const back = () => {
    setTyping('')
    if (question === 0) openRecipe('add')
    else setQuestion(question - 1)
  }
  const addTyped = () => {
    const t = typing.trim()
    if (!t) return
    if (question === 2) setIngredients((l) => [...l, t])
    else setSteps((l) => [...l, t])
    setTyping('')
  }

  const blocked =
    (question === 0 && !title.trim()) ||
    (question === 2 && !ingredients.length && !typing.trim()) ||
    (question === 3 && !steps.length && !typing.trim())

  let heading: string
  let body: ReactNode
  if (question === 0) {
    heading = "What's it called?"
    body = <TextField id={fieldId} label="Recipe name" value={title} onChange={setTitle} placeholder="Like Mum's shepherd's pie" />
  } else if (question === 1) {
    heading = 'How many people does it serve?'
    body = (
      <>
        <PeopleStepper value={serves} onChange={setServes} label="Number of people it serves" />
        <p className="small muted">We'll resize the amounts to fit each plan.</p>
      </>
    )
  } else if (question === 2 || question === 3) {
    const isIngredients = question === 2
    const list = isIngredients ? ingredients : steps
    const setList = isIngredients ? setIngredients : setSteps
    heading = isIngredients
      ? ingredients.length
        ? "What's the next ingredient?"
        : "What's the first ingredient, and how much?"
      : steps.length
        ? "What's the next step?"
        : "What's the first step?"
    body = (
      <>
        {list.length > 0 && (
          <ol className={isIngredients ? 'add-recipe__list add-recipe__list--plain' : 'add-recipe__list'}>
            {list.map((item, n) => (
              <li key={n} className="add-recipe__list-item">
                <span className="body">{item}</span>
                <button
                  type="button"
                  className="add-recipe__remove"
                  aria-label={`Remove ${item}`}
                  onClick={() => setList(list.filter((_, i) => i !== n))}
                >
                  <CrossIcon size={18} />
                </button>
              </li>
            ))}
          </ol>
        )}
        <form
          className="add-recipe__form"
          onSubmit={(e) => {
            e.preventDefault()
            addTyped()
          }}
        >
          {isIngredients ? (
            <TextField
              id={fieldId}
              label={list.length ? 'Next ingredient' : 'First ingredient'}
              value={typing}
              onChange={setTyping}
              placeholder="Like 200 g rice, or 2 onions"
            />
          ) : (
            <div className="add-recipe__field">
              <label htmlFor={fieldId} className="add-recipe__label">
                {list.length ? `Step ${list.length + 1}` : 'Step 1'}
              </label>
              <textarea id={fieldId} rows={3} value={typing} onChange={(e) => setTyping(e.target.value)} />
            </div>
          )}
          {isIngredients && typing.trim() && <p className="small muted">We'll count it as {readable(typing)}.</p>}
          <Button type="submit" variant="small" disabled={!typing.trim()}>
            <PlusIcon size={18} />
            {isIngredients ? 'Add this ingredient' : 'Add this step'}
          </Button>
        </form>
        <p className="small muted">When that's all of them, press Next.</p>
      </>
    )
  } else if (question === 4) {
    heading = 'Any equipment needed?'
    body = (
      <>
        <p className="small muted">Pick what it can't be made without. We've ticked what the steps mention.</p>
        <EquipmentChips value={needs ?? []} onChange={setNeeds} label="Equipment it needs" />
      </>
    )
  } else if (question === 5) {
    heading = 'Roughly how long does it take?'
    body = (
      <TextField
        id={fieldId}
        label="Minutes, start to finish"
        value={minutes}
        onChange={(v) => setMinutes(v.replace(/[^\d]/g, '').slice(0, 4))}
        placeholder="Like 30"
        inputMode="numeric"
      />
    )
  } else {
    heading = 'Does anything need doing ahead?'
    body = (
      <>
        <TextField
          id={fieldId}
          label="Something to do ahead (optional)"
          value={prep}
          onChange={setPrep}
          placeholder="Like soak the beans the night before"
        />
        <p className="small muted">Leave it empty if not.</p>
      </>
    )
  }

  return (
    <main className="screen recipe add-recipe has-tab-bar">
      <Back label={question === 0 ? 'Add a recipe' : 'Back'} onClick={back} />
      <p className="new-plan__step">
        Step by step · Question {question + 1} of {last + 1}
      </p>
      <h1 className="page-title">{heading}</h1>
      {body}
      <div className="add-recipe__bottom">
        <Button variant="primary" onClick={next} disabled={blocked}>
          {question < last ? 'Next' : 'Check the recipe'}
        </Button>
      </div>
    </main>
  )
}

/** "200 g rice" → "200 g of rice", so you can see we read it right. */
function readable(line: string) {
  const i = readIngredient(line)
  return i.amount === null ? `${i.name}, to taste` : `${amountShown(i)} of ${i.name}`
}

function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  inputMode,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  inputMode?: 'numeric' | 'text'
}) {
  return (
    <div className="add-recipe__field">
      <label htmlFor={id} className="add-recipe__label">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

const dietLabels: DietLabel[] = ['Vegetarian', 'Vegan', 'Gluten free', 'Dairy free']

/** Check everything we read, change anything, then save it to My recipes. */
function Check({ start }: { start: Form | null }) {
  const [form, setForm] = useState<Form>(() => start ?? emptyForm())
  const [servesMissing] = useState(() => start !== null && start.serves === null)
  const [tried, setTried] = useState(false)
  const ids = { title: useId(), minutes: useId(), prep: useId() }
  const editing = !!form.id

  if (!start) {
    return (
      <main className="screen recipe add-recipe has-tab-bar">
        <Back label="My recipes" onClick={() => navigate('recipes')} />
        <StickyNote title="Nothing to check">We couldn't find that recipe. Go back and add it again.</StickyNote>
      </main>
    )
  }

  const change = (next: Partial<Form>) => {
    setForm((f) => {
      const updated = { ...f, ...next }
      keepDraft(updated)
      return updated
    })
  }
  const ingredients = form.ingredients.map((l) => l.trim()).filter(Boolean)
  const steps = form.steps.map((s) => s.trim()).filter(Boolean)
  const problems = [
    !form.title.trim() && 'Give it a name.',
    !ingredients.length && 'Add at least one ingredient.',
    !steps.length && 'Add at least one step.',
    !form.meals.length && 'Pick at least one meal.',
  ].filter((p): p is string => !!p)

  const save = () => {
    setTried(true)
    if (problems.length) return
    const id = saveOwnRecipe({
      id: form.id,
      title: form.title.trim(),
      serves: form.serves ?? 2,
      minutes: readMinutes(`${form.minutes} min`),
      meals: form.meals,
      diet: fullDiet(form.diet),
      needs: form.needs,
      ingredients: ingredients.map(readIngredient),
      steps,
      prep: form.prep.trim(),
      image: form.image,
      source: form.source,
    })
    forgetDraft()
    markJustSaved(id, editing)
    openRecipe(id)
  }

  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])
  const setDiet = (d: DietLabel) => {
    let next = toggle(form.diet, d)
    // Vegan is always vegetarian and dairy free too.
    if (d === 'Vegan' && next.includes('Vegan')) next = fullDiet(next)
    if ((d === 'Vegetarian' || d === 'Dairy free') && !next.includes(d)) next = next.filter((x) => x !== 'Vegan')
    change({ diet: next })
  }

  return (
    <main className="screen recipe add-recipe has-tab-bar">
      {editing ? (
        <Back label="Back to the recipe" onClick={() => openRecipe(form.id!)} />
      ) : (
        <Back label="Add a recipe" onClick={() => openRecipe('add')} />
      )}
      <header className="recipes__header">
        <h1 className="screen-title">{editing ? 'Change your recipe' : 'Check your recipe'}</h1>
        <p className="body muted">
          {editing ? 'Change anything, then save.' : "Here's what we found. Fix anything that's wrong, then save it."}
        </p>
      </header>

      <section className="recipe__section">
        <TextField id={ids.title} label="Name" value={form.title} onChange={(title) => change({ title })} />
      </section>

      <section className="recipe__section" aria-labelledby="serves-label">
        <h2 className="label" id="serves-label">
          How many people does it serve?
        </h2>
        {servesMissing && <p className="small add-recipe__ask">We couldn't find this on the recipe. Please check it.</p>}
        <PeopleStepper value={form.serves ?? 2} onChange={(serves) => change({ serves })} label="Number of people it serves" />
      </section>

      <section className="recipe__section">
        <TextField
          id={ids.minutes}
          label="Roughly how many minutes, start to finish"
          value={form.minutes}
          onChange={(v) => change({ minutes: v.replace(/[^\d]/g, '').slice(0, 4) })}
          inputMode="numeric"
          placeholder="Like 30"
        />
      </section>

      <section className="recipe__section" aria-labelledby="ingredients-label">
        <h2 className="label" id="ingredients-label">
          Ingredients
        </h2>
        <p className="small muted">One per line, with how much. Under each, how we'll count it on your shopping list.</p>
        <ul className="add-recipe__lines">
          {form.ingredients.map((line, n) => (
            <li key={n} className="add-recipe__line">
              <div className="add-recipe__line-row">
                <input
                  type="text"
                  aria-label={`Ingredient ${n + 1}`}
                  value={line}
                  onChange={(e) => change({ ingredients: form.ingredients.map((l, i) => (i === n ? e.target.value : l)) })}
                />
                <button
                  type="button"
                  className="add-recipe__remove"
                  aria-label={`Remove ingredient ${n + 1}`}
                  onClick={() => change({ ingredients: form.ingredients.filter((_, i) => i !== n) })}
                >
                  <CrossIcon size={18} />
                </button>
              </div>
              {line.trim() && <p className="small muted add-recipe__counted">{counted(line)}</p>}
            </li>
          ))}
        </ul>
        <Button variant="small" onClick={() => change({ ingredients: [...form.ingredients, ''] })}>
          <PlusIcon size={18} />
          Add an ingredient
        </Button>
      </section>

      <section className="recipe__section" aria-labelledby="steps-label">
        <h2 className="label" id="steps-label">
          Steps
        </h2>
        <ol className="add-recipe__lines add-recipe__lines--numbered">
          {form.steps.map((step, n) => (
            <li key={n} className="add-recipe__line">
              <div className="add-recipe__line-row">
                <textarea
                  rows={3}
                  aria-label={`Step ${n + 1}`}
                  value={step}
                  onChange={(e) => change({ steps: form.steps.map((s, i) => (i === n ? e.target.value : s)) })}
                />
                <button
                  type="button"
                  className="add-recipe__remove"
                  aria-label={`Remove step ${n + 1}`}
                  onClick={() => change({ steps: form.steps.filter((_, i) => i !== n) })}
                >
                  <CrossIcon size={18} />
                </button>
              </div>
            </li>
          ))}
        </ol>
        <Button variant="small" onClick={() => change({ steps: [...form.steps, ''] })}>
          <PlusIcon size={18} />
          Add a step
        </Button>
      </section>

      <section className="recipe__section" aria-labelledby="meals-label">
        <h2 className="label" id="meals-label">
          Which meals is it for?
        </h2>
        <div className="about-you__chips" role="group" aria-labelledby="meals-label">
          {mealTypes.map((m) => (
            <Chip key={m} picked={form.meals.includes(m)} onClick={() => change({ meals: toggle(form.meals, m) })}>
              {mealNames[m]}
            </Chip>
          ))}
        </div>
      </section>

      <section className="recipe__section" aria-labelledby="diet-label">
        <h2 className="label" id="diet-label">
          Which diets does it fit?
        </h2>
        <p className="small muted">
          We guessed from the ingredients. Please check: plans only offer it to people whose diet is ticked here.
        </p>
        <div className="about-you__chips" role="group" aria-labelledby="diet-label">
          {dietLabels.map((d) => (
            <Chip key={d} picked={form.diet.includes(d)} onClick={() => setDiet(d)}>
              {d}
            </Chip>
          ))}
        </div>
      </section>

      <section className="recipe__section" aria-labelledby="needs-label">
        <h2 className="label" id="needs-label">
          What does it need in the kitchen?
        </h2>
        <p className="small muted">We guessed from the steps. Plans leave it out if you don't have these.</p>
        <EquipmentChips value={form.needs} onChange={(needs) => change({ needs })} label="Equipment it needs" />
      </section>

      <section className="recipe__section">
        <TextField
          id={ids.prep}
          label="Anything to do ahead? (optional)"
          value={form.prep}
          onChange={(prep) => change({ prep })}
          placeholder="Like soak the beans the night before"
        />
      </section>

      {form.source && <p className="small muted">From {form.source.name}. We keep the link with the recipe.</p>}

      <div className="add-recipe__bottom">
        {tried && problems.length > 0 && <Warning>{problems.join(' ')}</Warning>}
        <Button variant="primary" onClick={save}>
          {editing ? 'Save changes' : 'Save to My recipes'}
        </Button>
      </div>
    </main>
  )
}

/** "We'll count it as 200 g of basmati rice" under each ingredient line. */
function counted(line: string) {
  const i = readIngredient(line)
  if (!i.name) return 'We couldn’t read this one. Try “200 g rice”.'
  return i.amount === null ? `${capital(i.name)}, to taste (not added up)` : `${amountShown(i)} · ${i.name}`
}

function capital(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
