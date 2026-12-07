import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import {
  BackIcon,
  ChatIcon,
  DishIcon,
  LinesIcon,
  LinkIcon,
  MicIcon,
  PlusIcon,
  SampleIcon,
  SearchIcon,
  StarIcon,
  TickIcon,
} from '../components/icons'
import { RecipeCard } from '../components/RecipeCard'
import { StickyNote } from '../components/StickyNote'
import { Tag } from '../components/Tag'
import { Warning } from '../components/Warning'
import {
  getRecipe,
  searchRecipes,
  type ApiResult,
  type Recipe,
  type RecipeProblem,
  type RecipeSummary,
} from '../data/recipes'
import { loadPreferences } from '../data/preferences'
import { filtersFor, rulesFrom } from '../data/recipeRules'
import { deleteSample, restoreAllSamples, restoreSample, useDeletedSamples } from '../data/myRecipes'
import { starterRecipe, starterRecipes, type StarterRecipe } from '../data/starterRecipes'
import { CHANGE, navigate, openRecipe, recipeKeyFromPath } from '../navigation/routes'
import './Recipes.css'

// The Recipes tab, as in the mock-up ("My recipes"):
//   /recipes        My recipes (our sample recipes, marked as such, until you add your own), with "Add a recipe"
//   /recipes/find   Find new: search Spoonacular, a Premium feature (no paywall yet)
//   /recipes/add    Add a recipe (the three ways; not built yet)
//   /recipes/<id>   one recipe

type Card = {
  key: number | string
  title: string
  image: string | null
  minutes: number | null
  diet: string[]
  /** One of our made-up sample recipes, not one of yours. Gets a small Sample tag. */
  sample?: boolean
}

export function Recipes() {
  const key = useRecipeKey()
  const deleted = useDeletedSamples()
  // Just deleted from its recipe page: shown at the top of My recipes, with Undo.
  const [justDeleted, setJustDeleted] = useState<StarterRecipe | null>(null)
  const myRecipes: Card[] = starterRecipes
    .filter((r) => !deleted.includes(r.slug))
    .map((r) => ({ key: r.slug, title: r.title, image: r.image, minutes: r.minutes, diet: r.diet, sample: true }))
  // Search results stay here while a recipe is open, so going back shows the same list.
  const [query, setQuery] = useState('')
  const [searched, setSearched] = useState('')
  const [results, setResults] = useState<Loadable<RecipeSummary[]> | null>(null)

  // Spoonacular is only asked when someone searches in Find new: it costs points.
  const runSearch = (words: string) => {
    setSearched(words)
    setResults({ state: 'loading' })
    // Only recipes that fit your diet and leave out the foods you avoid (Settings).
    searchRecipes(words, filtersFor(rulesFrom(loadPreferences()))).then((r) => setResults(fromResult(r)))
  }

  if (key === 'add') return <AddRecipe />
  if (key !== null && key !== 'find') {
    const starter = starterRecipe(key)
    if (starter) {
      const remove = () => {
        deleteSample(starter.slug)
        setJustDeleted(starter)
        navigate('recipes')
      }
      return <StarterDetail key={key} recipe={starter} onDelete={deleted.includes(starter.slug) ? undefined : remove} />
    }
    if (/^\d+$/.test(key)) return <RecipeDetail key={key} id={Number(key)} />
    return <NotFound />
  }

  const finding = key === 'find'
  const shown = finding
    ? null
    : myRecipes.filter((r) => r.title.toLowerCase().includes(query.trim().toLowerCase()))

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const words = query.trim()
    if (finding && words) runSearch(words)
  }

  return (
    <main className="screen recipes has-tab-bar">
      <header className="recipes__header">
        <h1 className="screen-title">My recipes</h1>
        <p className="body muted">
          {finding
            ? 'New ideas from a big recipe library'
            : myRecipes.length
              ? `${myRecipes.length} sample ${myRecipes.length === 1 ? 'recipe' : 'recipes'} to get you started`
              : 'Your recipes will live here'}
        </p>
      </header>

      <form className="recipes__search" role="search" onSubmit={onSubmit}>
        <label className="visually-hidden" htmlFor="recipe-search">
          {finding ? 'Find new recipes' : 'Search my recipes'}
        </label>
        <span className="recipes__search-icon">
          <SearchIcon />
        </span>
        <input
          id="recipe-search"
          className="recipes__field"
          type="search"
          placeholder={finding ? 'Try curry, soup or pasta' : 'Search my recipes'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          enterKeyHint="search"
        />
      </form>

      <div className="recipes__chips">
        <Chip picked={!finding} onClick={() => navigate('recipes')}>
          Mine
        </Chip>
        <Chip picked={finding} onClick={() => openRecipe('find')}>
          Find new
          <StarIcon className="recipes__star" />
          <span className="visually-hidden">(Premium)</span>
        </Chip>
      </div>

      {finding ? (
        <section className="recipes__find" aria-live="polite">
          <p className="recipes__premium small">
            <StarIcon className="recipes__star" />
            Premium. Free while Forkcast is in testing.
          </p>
          {results ? (
            <>
              <h2 className="label">Recipes for “{searched}”</h2>
              <Results results={results} onRetry={() => runSearch(searched)} />
              <Credit />
            </>
          ) : (
            <p className="body muted">Type what you fancy and press search on your keyboard.</p>
          )}
        </section>
      ) : (
        <>
          {justDeleted && deleted.includes(justDeleted.slug) && (
            <div className="recipes__confirm" role="status">
              <span className="recipes__confirm-tick" aria-hidden="true">
                <TickIcon size={18} strokeWidth={2.8} />
              </span>
              <div className="recipes__confirm-text">
                <p className="item">Deleted {justDeleted.title}.</p>
                <p className="small">It won't show here any more.</p>
              </div>
              <Button
                variant="small"
                onClick={() => {
                  restoreSample(justDeleted.slug)
                  setJustDeleted(null)
                }}
              >
                Undo
              </Button>
            </div>
          )}
          {myRecipes.some((r) => r.sample) && (
            <p className="small muted recipes__sample-note">
              <Tag>
                <SampleIcon className="recipes__sample-icon" /> Sample
              </Tag>{' '}
              marks recipes we made up to get you started. Open one to delete it.
            </p>
          )}
          {shown && shown.length > 0 ? (
            <RecipeGrid cards={shown} />
          ) : myRecipes.length === 0 ? (
            <>
              <StickyNote title="No recipes yet">Add the dishes you know, and your plans will use them.</StickyNote>
              <button type="button" className="text-link" onClick={restoreAllSamples}>
                Bring back the sample recipes
              </button>
            </>
          ) : (
            <p className="body muted">No recipes called “{query.trim()}”. Try Find new.</p>
          )}
        </>
      )}

      {!finding && (
        <div className="recipes__add-bar">
          <Button variant="primary" onClick={() => openRecipe('add')}>
            <PlusIcon />
            Add a recipe
          </Button>
        </div>
      )}
    </main>
  )
}

function Results({ results, onRetry }: { results: Loadable<RecipeSummary[]>; onRetry: () => void }) {
  if (results.state === 'loading') return <p className="body muted">Finding recipes…</p>
  if (results.state === 'problem') return <Problem problem={results.problem} onRetry={onRetry} />
  if (results.data.length === 0) {
    return (
      <StickyNote title="Nothing found">Try fewer words, or the name of one main ingredient, like “chicken”.</StickyNote>
    )
  }
  return <RecipeGrid cards={results.data.map((r) => ({ ...r, key: r.id }))} />
}

/** Recipe cards two to a row, as in the mock-up. Time and diet, not servings (amounts get resized to the plan). */
function RecipeGrid({ cards }: { cards: Card[] }) {
  return (
    <ul className="recipes__grid">
      {cards.map((r) => (
        <li key={r.key}>
          <a
            className="recipe-tile"
            href={`/recipes/${r.key}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
              e.preventDefault()
              openRecipe(r.key)
            }}
          >
            {r.image ? (
              <img className="recipe-tile__photo" src={r.image} alt="" loading="lazy" />
            ) : (
              <span className="recipe-tile__photo recipe-tile__photo--empty">
                <DishIcon size={32} />
              </span>
            )}
            <span className="recipe-tile__text">
              <span className="recipe-tile__name">{r.title}</span>
              <span className="recipe-tile__facts">
                {r.minutes !== null && <Tag>{r.minutes} min</Tag>}
                {r.diet.length > 0 && <span>{r.diet[0]}</span>}
                {r.sample && (
                  <Tag>
                    <SampleIcon className="recipes__sample-icon" /> Sample
                  </Tag>
                )}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

function RecipeDetail({ id }: { id: number }) {
  const [recipe, setRecipe] = useState<Loadable<Recipe>>({ state: 'loading' })

  const load = () => {
    setRecipe({ state: 'loading' })
    return getRecipe(id).then((r) => setRecipe(fromResult(r)))
  }

  useEffect(() => {
    let current = true
    getRecipe(id).then((r) => current && setRecipe(fromResult(r)))
    return () => {
      current = false
    }
  }, [id])

  return (
    <main className="screen recipe has-tab-bar">
      <BackLink to="find" />
      {recipe.state === 'loading' && <p className="body muted">Getting the recipe…</p>}
      {recipe.state === 'problem' && <Problem problem={recipe.problem} onRetry={load} />}
      {recipe.state === 'ready' && <RecipeBody recipe={recipe.data} />}
    </main>
  )
}

function StarterDetail({ recipe, onDelete }: { recipe: StarterRecipe; onDelete?: () => void }) {
  return (
    <main className="screen recipe has-tab-bar">
      <BackLink />
      <RecipeBody recipe={recipe} />
      {onDelete && (
        <section className="recipe__section recipe__sample" aria-label="Sample recipe">
          <p className="small muted">
            <Tag>
              <SampleIcon className="recipes__sample-icon" /> Sample
            </Tag>{' '}
            We made this one up to get you started. Don't want it? Delete it from My recipes.
          </p>
          <Button onClick={onDelete}>Delete this recipe</Button>
        </section>
      )}
    </main>
  )
}

/** Where adding a recipe starts, laid out as in the mock-up. Not built yet: saving needs sign-in first. */
function AddRecipe() {
  return (
    <main className="screen recipe has-tab-bar">
      <BackLink />
      <header className="recipes__header">
        <h1 className="screen-title">Add a recipe</h1>
        <p className="body muted">Pick whichever is easiest. You'll check everything before it saves.</p>
      </header>
      <StickyNote title="Coming soon">Adding your own recipes arrives with sign-in, so they're saved to your account.</StickyNote>
      <AddOption icon={<LinkIcon />} title="Paste a link" text="From a recipe website. We fill in the rest." />
      <h2 className="label">Or</h2>
      <AddOption icon={<LinesIcon />} title="Paste or type it" text="Copy the whole recipe in and we sort it out" />
      <AddOption icon={<ChatIcon />} title="Step by step" text="We ask one question at a time" />
      <AddOption icon={<MicIcon />} title="Say it out loud" text="Read the recipe and we write it down" />
    </main>
  )
}

function AddOption({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="add-option">
      <span className="add-option__icon">{icon}</span>
      <span className="add-option__text">
        <span className="add-option__title">{title}</span>
        <span className="small muted">{text}</span>
      </span>
      <span className="add-option__soon">Coming soon</span>
    </div>
  )
}

function NotFound() {
  return (
    <main className="screen recipe has-tab-bar">
      <BackLink />
      <Problem problem="not-found" onRetry={() => undefined} />
    </main>
  )
}

function RecipeBody({ recipe }: { recipe: Omit<Recipe, 'id'> }) {
  return (
    <>
      <RecipeCard
        kicker={recipe.serves ? `Recipe · Serves ${recipe.serves}` : 'Recipe'}
        title={recipe.title}
        photo={recipe.image}
      >
        <div className="recipe__facts">
          {recipe.minutes !== null && <Tag>{recipe.minutes} min</Tag>}
          {recipe.diet.length > 0 && <span>{recipe.diet.join(' · ')}</span>}
        </div>
      </RecipeCard>

      <section className="recipe__section">
        <h2 className="label">Ingredients</h2>
        <ul className="recipe__ingredients">
          {recipe.ingredients.map((i, n) => (
            <li key={n} className="item">
              {i.text}
            </li>
          ))}
        </ul>
      </section>

      {recipe.equipment.length > 0 && (
        <section className="recipe__section">
          <h2 className="label">You'll need</h2>
          <p className="body">{recipe.equipment.join(', ')}</p>
        </section>
      )}

      <section className="recipe__section">
        <h2 className="label">Method</h2>
        <ol className="recipe__steps">
          {recipe.steps.map((s, n) => (
            <li key={n} className="body">
              {s}
            </li>
          ))}
        </ol>
      </section>

      <StickyNote title="Coming soon">Saving recipes and adding them to your plan arrive with sign-in.</StickyNote>

      {recipe.source ? (
        <p className="small muted">
          Recipe from{' '}
          <a href={recipe.source.url} target="_blank" rel="noreferrer">
            {recipe.source.name}
          </a>
          , via{' '}
          <a href="https://spoonacular.com/food-api" target="_blank" rel="noreferrer">
            spoonacular
          </a>
          .
        </p>
      ) : (
        <p className="small muted">A Forkcast starter recipe.</p>
      )}
    </>
  )
}

function BackLink({ to = 'mine' }: { to?: 'mine' | 'find' }) {
  const label = to === 'find' ? 'Find new' : 'My recipes'
  return (
    <a
      className="recipe__back"
      href={to === 'find' ? '/recipes/find' : '/recipes'}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        if (to === 'find') openRecipe('find')
        else navigate('recipes')
      }}
    >
      <BackIcon size={20} />
      {label}
    </a>
  )
}

const problemText: Record<RecipeProblem, string> = {
  'not-set-up': '',
  limit: "We've looked up lots of recipes today. Try again tomorrow.",
  'not-found': "We couldn't find that recipe. Go back and pick another.",
  unavailable: "We couldn't reach the recipe library. Check your signal and try again.",
}

function Problem({ problem, onRetry }: { problem: RecipeProblem; onRetry: () => void }) {
  if (problem === 'not-set-up') {
    return (
      <StickyNote title="Recipes are nearly here">
        Find new switches on once the Spoonacular key is added to Cloudflare. Your recipes work already.
      </StickyNote>
    )
  }
  return (
    <div className="recipes__problem">
      <Warning>{problemText[problem]}</Warning>
      {problem === 'unavailable' && <Button onClick={onRetry}>Try again</Button>}
    </div>
  )
}

function Credit() {
  return (
    <p className="small muted">
      Recipes from{' '}
      <a href="https://spoonacular.com/food-api" target="_blank" rel="noreferrer">
        spoonacular
      </a>
      .
    </p>
  )
}

type Loadable<T> = { state: 'loading' } | { state: 'ready'; data: T } | { state: 'problem'; problem: RecipeProblem }

function fromResult<T>(r: ApiResult<T>): Loadable<T> {
  return r.ok ? { state: 'ready', data: r.data } : { state: 'problem', problem: r.problem }
}

/** Which recipe (or view) is open, from the address. Changes when the user opens one or presses back. */
function useRecipeKey(): string | null {
  const [key, setKey] = useState(() => recipeKeyFromPath(window.location.pathname))
  useEffect(() => {
    const update = () => setKey(recipeKeyFromPath(window.location.pathname))
    window.addEventListener('popstate', update)
    window.addEventListener(CHANGE, update)
    return () => {
      window.removeEventListener('popstate', update)
      window.removeEventListener(CHANGE, update)
    }
  }, [])
  return key
}
