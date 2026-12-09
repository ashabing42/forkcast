import { ButtonLink } from '../components/Button'
import { BackIcon, PlayIcon } from '../components/icons'
import { DishImage } from '../components/DishImage'
import { PhotoPlaceholder } from '../components/PhotoPlaceholder'
import { StickyNote } from '../components/StickyNote'
import { Warning } from '../components/Warning'
import { cookRecipe, savedProgress, type CookRecipe } from '../data/cook'
import { isOnline, missingRecipeWords, useOnlineRecipes } from '../data/onlineRecipes'
import { recipeById, type Plan } from '../data/planner'
import { loadPreferences } from '../data/preferences'
import { useShoppingList } from '../data/useShoppingList'
import { Link } from '../navigation/Link'
import { cookPath } from '../navigation/routes'
import './MealRecipe.css'

type MealRecipeProps = {
  /** The planner recipe, from the address (/meal/curry). */
  recipeId: string
  /** The plan, for how many people and what's still to buy. */
  plan: Plan | null
}

/**
 * A meal from your plan, opened from home: the recipe card on lined paper (what you'll need and the
 * ingredients, sized for the plan), the method, and Start cooking at the bottom.
 */
export function MealRecipe({ recipeId, plan }: MealRecipeProps) {
  // A Spoonacular recipe is fetched again when you open it: we may only keep it for an hour.
  const online = useOnlineRecipes([recipeId])
  const recipe = cookRecipe(recipeId, plan?.people ?? loadPreferences().people)

  if (!recipe) {
    const loading = isOnline(recipeId) && online === 'loading'
    return (
      <main className="screen meal-recipe">
        <BackHome />
        {loading ? (
          <StickyNote title="Getting your recipe…">Just a moment.</StickyNote>
        ) : isOnline(recipeId) ? (
          <Warning title={missingRecipeWords(online).title}>{missingRecipeWords(online).text}</Warning>
        ) : (
          <Warning title="We can't find that recipe">It may have been swapped out of your plan.</Warning>
        )}
      </main>
    )
  }

  const progress = savedProgress()
  const midway = progress?.recipeId === recipe.id && progress.stage !== 'start'
  const planned = recipeById(recipeId)
  const prep = planned?.prep
  return (
    <main className="screen meal-recipe">
      <BackHome />

      <article className="recipe-card recipe-card--left meal-recipe__card">
        <DishImage className="recipe-card__photo meal-recipe__photo" src={planned?.image} eager fallback={<PhotoPlaceholder />} />
        <div className="recipe-card__paper meal-recipe__paper">
          <h1 className="meal-recipe__line meal-recipe__title">{recipe.name}</h1>
          <p className="meal-recipe__line meal-recipe__facts">
            {recipe.minutes} min · {recipe.steps.length} steps · for {recipe.people} {recipe.people === 1 ? 'person' : 'people'}
          </p>
          {recipe.equipment.length > 0 && (
            <>
              <h2 className="meal-recipe__line meal-recipe__heading">You will need</h2>
              <ul className="meal-recipe__list">
                {recipe.equipment.map((e) => (
                  <li key={e} className="meal-recipe__line meal-recipe__item">
                    <span className="meal-recipe__name">{e.charAt(0).toUpperCase() + e.slice(1)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <h2 className="meal-recipe__line meal-recipe__heading">Ingredients</h2>
          <Ingredients recipe={recipe} plan={plan} />
        </div>
      </article>

      {prep && <StickyNote title="Do ahead">{prep}</StickyNote>}

      <section className="meal-recipe__method" aria-labelledby="meal-method">
        <h2 className="label" id="meal-method">
          Method
        </h2>
        <ol className="meal-recipe__steps">
          {recipe.steps.map((s, n) => (
            <li key={n} className="body">
              {s}
            </li>
          ))}
        </ol>
      </section>

      <div className="meal-recipe__bar">
        <ButtonLink to="cook" path={cookPath(recipe.id)} variant="primary">
          <PlayIcon />
          {midway ? 'Carry on cooking' : 'Start cooking'}
        </ButtonLink>
      </div>
    </main>
  )
}

function BackHome() {
  return (
    <Link to="tonight" className="meal-recipe__back">
      <BackIcon size={20} />
      Home
    </Link>
  )
}

function Ingredients({ recipe, plan }: { recipe: CookRecipe; plan: Plan | null }) {
  return plan ? <NotBought recipe={recipe} plan={plan} /> : <IngredientLines recipe={recipe} notBought={new Set()} />
}

/** Once shopping has started, anything for this meal still unticked on the list says "Not bought yet". */
function NotBought({ recipe, plan }: { recipe: CookRecipe; plan: Plan }) {
  const { state, toBuy, isTicked } = useShoppingList(plan)
  const notBought = new Set(
    state.ticked.length
      ? toBuy.filter((l) => l.recipes.includes(recipe.name) && !isTicked(l.key)).map((l) => l.food)
      : [],
  )
  return <IngredientLines recipe={recipe} notBought={notBought} />
}

function IngredientLines({ recipe, notBought }: { recipe: CookRecipe; notBought: Set<string> }) {
  return (
    <ul className="meal-recipe__list">
      {recipe.ingredients.map((i) => (
        <li key={i.food} className="meal-recipe__line meal-recipe__item">
          <span className="meal-recipe__name">
            {i.name}
            {notBought.has(i.food) && <span className="meal-recipe__not-bought">Not bought yet</span>}
          </span>
          <span className="meal-recipe__amount">{i.amount}</span>
        </li>
      ))}
    </ul>
  )
}
