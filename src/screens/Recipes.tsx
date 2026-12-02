import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '../components/Button'
import { DishIcon } from '../components/icons'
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
import { starterRecipe, starterRecipes, type StarterRecipe } from '../data/starterRecipes'
import { CHANGE, navigate, openRecipe, recipeKeyFromPath } from '../navigation/routes'
import './Recipes.css'

/** The Recipes tab: our starter recipes, plus search (Premium) for more. */
export function Recipes() {
  const recipeKey = useRecipeKey()
  // Results stay here while a recipe is open, so going back shows the same list.
  const [query, setQuery] = useState('')
  const [searched, setSearched] = useState('')
  const [results, setResults] = useState<Loadable<RecipeSummary[]> | null>(null)

  // Spoonacular is only asked when someone searches: opening the tab costs no points.
  const runSearch = (words: string) => {
    setSearched(words)
    setResults({ state: 'loading' })
    searchRecipes(words).then((r) => setResults(fromResult(r)))
  }

  if (recipeKey === 'add') return <AddRecipe />
  if (recipeKey !== null) {
    const starter = starterRecipe(recipeKey)
    if (starter) return <StarterDetail key={recipeKey} recipe={starter} />
    if (/^\d+$/.test(recipeKey)) return <RecipeDetail key={recipeKey} id={Number(recipeKey)} />
    return <NotFound />
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const words = query.trim()
    if (words) runSearch(words)
  }

  return (
    <main className="screen recipes has-tab-bar">
      <h1 className="screen-title">Recipes</h1>

      <section className="recipes__results" aria-labelledby="mine-heading">
        <h2 className="label" id="mine-heading">
          My recipes
        </h2>
        <p className="recipes__empty body muted">
          Recipes you add from a link or type in yourself live here. They're yours to keep.
        </p>
        <Button
          variant="primary"
          onClick={() => {
            openRecipe('add')
          }}
        >
          Add a recipe
        </Button>
      </section>

      <section className="recipes__results" aria-labelledby="starter-heading">
        <h2 className="label" id="starter-heading">
          Starter recipes
        </h2>
        <RecipeList
          recipes={starterRecipes.map((r) => ({ key: r.slug, title: r.title, image: r.image, minutes: r.minutes, diet: r.diet }))}
        />
      </section>

      <form className="recipes__search" role="search" onSubmit={onSubmit}>
        <div className="recipes__search-heading">
          <label className="label" htmlFor="recipe-search">
            Search more recipes
          </label>
          <Tag>Premium</Tag>
        </div>
        <div className="recipes__search-row">
          <input
            id="recipe-search"
            className="recipes__field"
            type="search"
            placeholder="Try curry, soup or pasta"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            enterKeyHint="search"
          />
          <Button type="submit" className="recipes__search-button">
            Search
          </Button>
        </div>
      </form>

      {results && (
        <section className="recipes__results" aria-live="polite">
          <h2 className="label">Recipes for “{searched}”</h2>
          <Results results={results} onRetry={() => runSearch(searched)} />
          <Credit />
        </section>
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
  return <RecipeList recipes={results.data.map((r) => ({ ...r, key: r.id }))} />
}

type Row = { key: number | string; title: string; image: string | null; minutes: number | null; diet: string[] }

/** A straight card of recipes to pick from. Shows time and diet, not servings (amounts get resized to the plan). */
function RecipeList({ recipes }: { recipes: Row[] }) {
  return (
    <ul className="recipes__list">
      {recipes.map((r) => (
        <li key={r.key}>
          <a
            className="recipe-row"
            href={`/recipes/${r.key}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
              e.preventDefault()
              openRecipe(r.key)
            }}
          >
            <Thumb image={r.image} />
            <span className="recipe-row__text">
              <span className="dish">{r.title}</span>
              <span className="recipe-row__facts">
                {r.minutes !== null && <Tag>{r.minutes} min</Tag>}
                {r.diet.length > 0 && <span>{r.diet.slice(0, 2).join(' · ')}</span>}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

function Thumb({ image }: { image: string | null }) {
  if (image) return <img className="recipe-row__thumb" src={image} alt="" loading="lazy" />
  return (
    <span className="recipe-row__thumb recipe-row__thumb--empty">
      <DishIcon size={22} />
    </span>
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
      <BackLink />
      {recipe.state === 'loading' && <p className="body muted">Getting the recipe…</p>}
      {recipe.state === 'problem' && <Problem problem={recipe.problem} onRetry={load} />}
      {recipe.state === 'ready' && <RecipeBody recipe={recipe.data} />}
    </main>
  )
}

function StarterDetail({ recipe }: { recipe: StarterRecipe }) {
  return (
    <main className="screen recipe has-tab-bar">
      <BackLink />
      <RecipeBody recipe={recipe} />
    </main>
  )
}

/** Where adding a recipe will start. Not built yet: saving needs sign-in first (PRD 3.2.2). */
function AddRecipe() {
  return (
    <main className="screen recipe has-tab-bar">
      <BackLink />
      <h1 className="page-title">Add a recipe</h1>
      <p className="body">Soon you'll be able to add your own recipes in three ways:</p>
      <ul className="recipe__ingredients">
        <li className="item">Paste a link from a recipe website</li>
        <li className="item">Paste or type the recipe in</li>
        <li className="item">Answer a few quick questions, one at a time</li>
      </ul>
      <StickyNote title="Coming soon">This arrives with sign-in, so your recipes are saved to your account.</StickyNote>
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

function BackLink() {
  return (
    <a
      className="recipe__back"
      href="/recipes"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        navigate('recipes')
      }}
    >
      ‹ All recipes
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
        Search switches on once the Spoonacular key is added to Cloudflare. The starter recipes work already.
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

/** Which recipe is open, from the address. Changes when the user opens one or presses back. */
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
