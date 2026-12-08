import { useEffect, useState, type FormEvent } from 'react'
import { BottomSheet } from '../components/BottomSheet'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { Confirmation } from '../components/Confirmation'
import {
  BackIcon,
  DishIcon,
  PlusIcon,
  SampleIcon,
  SearchIcon,
  StarIcon,
} from '../components/icons'
import { RecipeCard } from '../components/RecipeCard'
import { SignInCard } from '../components/SignIn'
import { StickyNote } from '../components/StickyNote'
import { Tag } from '../components/Tag'
import { Warning } from '../components/Warning'
import {
  getRecipe,
  RESULTS_PER_PAGE,
  searchRecipes,
  type ApiResult,
  type SearchOptions,
  type Recipe,
  type RecipeProblem,
  type RecipeSummary,
} from '../data/recipes'
import { signIn, useAccount } from '../data/account'
import { loadPreferences } from '../data/preferences'
import { filtersFor, rulesFrom } from '../data/recipeRules'
import { deleteSample, restoreAllSamples, restoreSample, useDeletedSamples } from '../data/myRecipes'
import {
  deleteOwnRecipe,
  ownRecipe,
  restoreOwnRecipe,
  useOwnRecipes,
  wasJustSaved,
  type OwnRecipe,
} from '../data/ownRecipes'
import { AddRecipeScreen } from './AddRecipe'
import { starterRecipe, starterRecipes, type StarterRecipe } from '../data/starterRecipes'
import { CHANGE, navigate, openRecipe, recipeKeyFromPath } from '../navigation/routes'
import './Recipes.css'

// The Recipes tab, as in the mock-up ("My recipes"):
//   /recipes        My recipes (our sample recipes, marked as such, until you add your own), with "Add a recipe"
//   /recipes/find   Find new: search Spoonacular, a Premium feature (no paywall yet)
//   /recipes/add…   Add a recipe: from a link, pasted or typed, or step by step (AddRecipe.tsx)
//   /recipes/<id>   one recipe: a Spoonacular number, a starter recipe's name, or one of yours (own-…)

type Card = {
  key: number | string
  title: string
  image: string | null
  minutes: number | null
  diet: string[]
  /** One of our made-up sample recipes, not one of yours. Gets a small Sample tag. */
  sample?: boolean
}

/** The addresses that belong to adding a recipe. */
function isAdding(key: string) {
  return key === 'add' || key.startsWith('add-') || key === 'check' || key.startsWith('edit-')
}

export function Recipes() {
  const key = useRecipeKey()
  const account = useAccount()
  const deleted = useDeletedSamples()
  const own = useOwnRecipes()
  // Just deleted from its recipe page: shown at the top of My recipes, with Undo.
  const [justDeleted, setJustDeleted] = useState<{ id: string; title: string; own: boolean } | null>(null)
  const samples: Card[] = starterRecipes
    .filter((r) => !deleted.includes(r.slug))
    .map((r) => ({ key: r.slug, title: r.title, image: r.image, minutes: r.minutes, diet: r.diet, sample: true }))
  // Yours first, newest at the top, then our samples.
  const myRecipes: Card[] = [
    ...own.map((r) => ({ key: r.id, title: r.title, image: r.image, minutes: r.minutes, diet: r.diet })),
    ...samples,
  ]
  const stillThere = justDeleted && (justDeleted.own ? ownRecipe(justDeleted.id)?.deleted : deleted.includes(justDeleted.id))
  // Search results and filters stay here while a recipe is open, so going back shows the same list.
  const [query, setQuery] = useState('')
  const [searched, setSearched] = useState('')
  const [results, setResults] = useState<Loadable<RecipeSummary[]> | null>(null)
  const [find, setFind] = useState<FindFilters>(() => ({ meal: '', quick: false, diet: yourDiet() }))
  const [more, setMore] = useState<'idle' | 'loading' | 'problem'>('idle')
  const [lastPage, setLastPage] = useState(false)

  // Spoonacular costs points, so Find new asks once when you open it (popular recipes that fit you),
  // then again only when you search or change a filter. Our server keeps answers for an hour.
  const runSearch = (words: string, filters: FindFilters = find) => {
    setSearched(words)
    setFind(filters)
    setMore('idle')
    setLastPage(false)
    setResults({ state: 'loading' })
    searchRecipes(words, searchFilters(filters), searchOptions(filters)).then((r) => setResults(fromResult(r)))
  }

  const showMore = () => {
    if (results?.state !== 'ready') return
    setMore('loading')
    const have = results.data
    searchRecipes(searched, searchFilters(find), { ...searchOptions(find), offset: have.length }).then((r) => {
      if (!r.ok) return setMore('problem')
      const seen = new Set(have.map((x) => x.id))
      setResults({ state: 'ready', data: [...have, ...r.data.filter((x) => !seen.has(x.id))] })
      setMore('idle')
      setLastPage(r.data.length < RESULTS_PER_PAGE)
    })
  }

  // Opening Find new shows popular recipes that fit you straight away.
  const opening = key === 'find' && results === null
  useEffect(() => {
    if (!opening) return
    let live = true
    searchRecipes('', searchFilters(find), searchOptions(find)).then((r) => live && setResults(fromResult(r)))
    return () => {
      live = false
    }
  }, [opening, find])

  if (key !== null && isAdding(key)) {
    // Adding a recipe needs you signed in (PRD 3.1). Recipes already on this phone stay.
    if (account.available && !account.user) return account.ready ? <SignInToAdd /> : <main className="screen recipe has-tab-bar" />
    return <AddRecipeScreen key={key} which={key} />
  }
  if (key !== null && key !== 'find') {
    const mine = key.startsWith('own-') ? ownRecipe(key) : undefined
    if (mine) {
      const remove = () => {
        deleteOwnRecipe(mine.id)
        setJustDeleted({ id: mine.id, title: mine.title, own: true })
        navigate('recipes')
      }
      return <OwnDetail key={key} recipe={mine} onDelete={mine.deleted ? undefined : remove} />
    }
    const starter = starterRecipe(key)
    if (starter) {
      const remove = () => {
        deleteSample(starter.slug)
        setJustDeleted({ id: starter.slug, title: starter.title, own: false })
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
    if (finding) runSearch(query.trim())
  }

  return (
    <main className="screen recipes has-tab-bar">
      <header className="recipes__header">
        <h1 className="screen-title">My recipes</h1>
        <p className="body muted">
          {finding
            ? 'New ideas from a big recipe library'
            : own.length
              ? `${own.length} of yours${samples.length ? `, and ${samples.length} ${samples.length === 1 ? 'sample' : 'samples'}` : ''}`
              : samples.length
                ? `${samples.length} sample ${samples.length === 1 ? 'recipe' : 'recipes'} to get you started`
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
          <FindFilterChips filters={find} onChange={(f) => runSearch(searched, f)} />
          <h2 className="label">{searched ? `Recipes for “${searched}”` : 'Popular recipes for you'}</h2>
          <Results
            results={results ?? { state: 'loading' }}
            filtered={hasFilters(find)}
            onRetry={() => runSearch(searched)}
            onClear={() => runSearch(searched, { meal: '', quick: false, diet: [] })}
          />
          {results?.state === 'ready' && results.data.length >= RESULTS_PER_PAGE && !lastPage && (
            <div className="recipes__more">
              {more === 'problem' && <p className="small muted">Couldn't load more. Check your signal.</p>}
              <Button onClick={showMore} disabled={more === 'loading'}>
                {more === 'loading' ? 'Finding more…' : 'Show more'}
              </Button>
            </div>
          )}
          <Credit />
        </section>
      ) : (
        <>
          {justDeleted && stillThere && (
            <Confirmation
              title={`Deleted ${justDeleted.title}.`}
              onUndo={() => {
                if (justDeleted.own) restoreOwnRecipe(justDeleted.id)
                else restoreSample(justDeleted.id)
                setJustDeleted(null)
              }}
            >
              It won't show here any more.
            </Confirmation>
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

      {!finding && account.available && !account.user && (
        <section className="recipes__keep" aria-label="Keep your recipes">
          <p className="small">
            Sign in to add your own recipes. They're kept in your account, so they're safe on a new phone.
          </p>
          <Button variant="small" onClick={() => void signIn()}>
            Sign in with Google
          </Button>
        </section>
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

function Results({
  results,
  filtered,
  onRetry,
  onClear,
}: {
  results: Loadable<RecipeSummary[]>
  filtered: boolean
  onRetry: () => void
  onClear: () => void
}) {
  if (results.state === 'loading') return <p className="body muted">Finding recipes…</p>
  if (results.state === 'problem') return <Problem problem={results.problem} onRetry={onRetry} />
  if (results.data.length === 0 && filtered) {
    return (
      <>
        <StickyNote title="Nothing matches all of that">Try fewer filters, or different words.</StickyNote>
        <button type="button" className="text-link" onClick={onClear}>
          Clear filters
        </button>
      </>
    )
  }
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
      <RecipeBody recipe={recipe} credit="starter" />
      {onDelete && (
        <section className="recipe__section recipe__sample" aria-label="Sample recipe">
          <p className="small muted">
            <Tag>
              <SampleIcon className="recipes__sample-icon" /> Sample
            </Tag>{' '}
            We made this one up to get you started. Don't want it? Delete it from My recipes.
          </p>
          <DeleteButton title={recipe.title} onDelete={onDelete} />
        </section>
      )}
    </main>
  )
}

/** "Delete this recipe", which asks "Are you sure?" first: it's easy to tap by mistake. */
function DeleteButton({ title, onDelete }: { title: string; onDelete: () => void }) {
  const [asking, setAsking] = useState(false)
  return (
    <>
      <Button onClick={() => setAsking(true)}>Delete this recipe</Button>
      {asking && (
        <BottomSheet
          title={`Delete ${title}?`}
          onClose={() => setAsking(false)}
          actions={
            <>
              <Button onClick={onDelete}>Yes, delete it</Button>
              <button type="button" className="text-link" onClick={() => setAsking(false)}>
                No, keep it
              </button>
            </>
          }
        >
          <p className="body">It won't show in My recipes or new plans. A plan that already has it keeps it.</p>
        </BottomSheet>
      )}
    </>
  )
}

/** One of your own recipes: Change it or delete it. Right after saving, it says so. */
function OwnDetail({ recipe, onDelete }: { recipe: OwnRecipe; onDelete?: () => void }) {
  const [saved] = useState(() => wasJustSaved(recipe.id))
  return (
    <main className="screen recipe has-tab-bar">
      <BackLink />
      {saved && (
        <Confirmation title={saved.edited ? 'Changes saved.' : 'Saved to My recipes.'}>
          {saved.edited ? 'Plans use the new version from now on.' : 'Your plans can use it now.'}
        </Confirmation>
      )}
      <RecipeBody
        recipe={{ ...recipe, equipment: recipe.needs, source: recipe.source }}
        credit={recipe.source ? 'link' : 'yours'}
        prep={recipe.prep}
      />
      {onDelete && (
        <section className="recipe__section own-recipe__actions" aria-label="Change or delete">
          <Button onClick={() => openRecipe(`edit-${recipe.id}`)}>Change this recipe</Button>
          <DeleteButton title={recipe.title} onDelete={onDelete} />
        </section>
      )}
    </main>
  )
}

/** Add a recipe, signed out: sign in first. Google brings you back here, to the ways to add one. */
function SignInToAdd() {
  return (
    <main className="screen recipe has-tab-bar">
      <BackLink />
      <h1 className="screen-title">Add a recipe</h1>
      <SignInCard
        title="Sign in to add your recipes"
        text="Your recipes are kept in your account, so your plans can use them on any phone."
      />
    </main>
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

function RecipeBody({
  recipe,
  credit = 'spoonacular',
  prep,
}: {
  recipe: Omit<Recipe, 'id'>
  /** Where the recipe came from, for the line at the bottom. */
  credit?: 'spoonacular' | 'starter' | 'link' | 'yours'
  prep?: string
}) {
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

      {prep && (
        <section className="recipe__section">
          <h2 className="label">Do ahead</h2>
          <p className="body">{prep}</p>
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

      {credit === 'spoonacular' && (
        <StickyNote title="Coming soon">
          Saving recipes from Find new is nearly here. For now, open the original recipe below and add it to My recipes
          with Paste a link.
        </StickyNote>
      )}

      {credit === 'yours' ? (
        <p className="small muted">One of your recipes.</p>
      ) : credit === 'link' && recipe.source ? (
        <p className="small muted">
          Your recipe, from{' '}
          <a href={recipe.source.url} target="_blank" rel="noreferrer">
            {recipe.source.name}
          </a>
          .
        </p>
      ) : recipe.source ? (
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

// --- Find new's filters ---------------------------------------------------------------------

type FindFilters = {
  /** '' for any meal, or breakfast, lunch, dinner. */
  meal: string
  /** Ready in 30 minutes or less. */
  quick: boolean
  /** Starts as the diet from your answers. Foods you avoid are always left out. */
  diet: string[]
}

const findMeals = [
  ['', 'Any meal'],
  ['breakfast', 'Breakfast'],
  ['lunch', 'Lunch'],
  ['dinner', 'Dinner'],
] as const
const findDiets = ['Vegetarian', 'Vegan', 'Gluten free', 'Dairy free']
const QUICK_MINUTES = 30

function yourDiet() {
  return filtersFor(rulesFrom(loadPreferences())).diet.filter((d) => findDiets.includes(d))
}

function searchFilters(f: FindFilters) {
  return { diet: f.diet, avoid: filtersFor(rulesFrom(loadPreferences())).avoid }
}

function searchOptions(f: FindFilters): SearchOptions {
  return { meal: f.meal || undefined, maxMinutes: f.quick ? QUICK_MINUTES : undefined }
}

function hasFilters(f: FindFilters) {
  return f.meal !== '' || f.quick || f.diet.length > 0
}

/** Quick choices under the search box: which meal, how quick, and diet (yours picked to start). */
function FindFilterChips({ filters, onChange }: { filters: FindFilters; onChange: (f: FindFilters) => void }) {
  const toggleDiet = (d: string) =>
    onChange({ ...filters, diet: filters.diet.includes(d) ? filters.diet.filter((x) => x !== d) : [...filters.diet, d] })
  return (
    <div className="recipes__filters">
      <div className="recipes__filter-row" role="group" aria-label="Meal">
        {findMeals.map(([meal, label]) => (
          <Chip key={label} picked={filters.meal === meal} onClick={() => onChange({ ...filters, meal })}>
            {label}
          </Chip>
        ))}
      </div>
      <div className="recipes__filter-row" role="group" aria-label="Time and diet">
        <Chip picked={filters.quick} onClick={() => onChange({ ...filters, quick: !filters.quick })}>
          Under {QUICK_MINUTES} min
        </Chip>
        {findDiets.map((d) => (
          <Chip key={d} picked={filters.diet.includes(d)} onClick={() => toggleDiet(d)}>
            {d}
          </Chip>
        ))}
      </div>
    </div>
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
