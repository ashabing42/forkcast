import './App.css'
import { GinghamStrip } from './components/Gingham'
import { SignInScreen } from './components/SignIn'
import { TabBar } from './components/TabBar'
import { useAccount } from './data/account'
import { useOnlineRecipes } from './data/onlineRecipes'
import { loadPlan, readSavedPlan, recipeIdsIn } from './data/planner'
import { usePreferences } from './data/preferences'
import { loadTonight } from './data/tonight'
import type { Route } from './navigation/routes'
import { cookKeyFromPath, mealKeyFromPath } from './navigation/routes'
import { usePathname, useRoute } from './navigation/useRoute'
import { AccountScreen } from './screens/Account'
import { FirstPlan } from './screens/FirstPlan'
import { Landing } from './screens/Landing'
import { MealRecipe } from './screens/MealRecipe'
import { Cook } from './screens/Cook'
import { List } from './screens/List'
import { NewPlan } from './screens/NewPlan'
import { Pantry } from './screens/Pantry'
import { Recipes } from './screens/Recipes'
import { Shop } from './screens/Shop'
import { Home } from './screens/Home'
import { Welcome } from './screens/Welcome'


// Signed out, you can get started, make a plan, see its shopping list (that's where we ask you to
// sign in, to save it) and use My recipes: recipes you add are kept on the phone, and signing in keeps
// them in your account too. Pantry and Account (where Settings live) ask you to sign in first.
const needsSignIn: Route[] = ['pantry', 'account']

function App() {
  const routeInAddress = useRoute()
  const pathname = usePathname()
  const account = useAccount()
  const prefs = usePreferences()
  // Spoonacular recipes in your plan are fetched again when the app opens (they're kept for an hour),
  // and every screen draws again when they arrive.
  const saved = readSavedPlan()
  useOnlineRecipes(saved ? recipeIdsIn(saved) : [])
  // The main address shows the landing page to someone new: not signed in, no questions answered,
  // no plan on this phone. Everyone else goes straight to home (What's cooking?). /about always shows it.
  const isNew = !account.user && !prefs.done && !saved
  const route: Route = routeInAddress === 'tonight' && isNew ? 'about' : routeInAddress
  // Making a plan, shopping, a meal's recipe page, cooking and getting started hide the tab bar, so the
  // whole screen is for the task (the recipe page keeps Start cooking at the bottom instead).
  const showTabBar = !['new-plan', 'first-plan', 'shop', 'meal', 'cook', 'welcome'].includes(route)
  const locked = account.available && !account.user && needsSignIn.includes(route)

  if (route === 'about') return <Landing />

  return (
    <>
      <GinghamStrip />
      {locked ? (
        account.ready ? (
          <SignInScreen tab={route} withTabBar={showTabBar} />
        ) : (
          <main className={`screen ${showTabBar ? 'has-tab-bar' : ''}`.trim()} />
        )
      ) : route === 'welcome' ? (
        <Welcome />
      ) : route === 'account' ? (
        <AccountScreen user={account.user} />
      ) : route === 'new-plan' ? (
        <NewPlan />
      ) : route === 'first-plan' ? (
        // The end of getting started: when, which days, people and meals, then the sample plan.
        <FirstPlan />
      ) : route === 'recipes' ? (
        <Recipes />
      ) : route === 'list' ? (
        <List plan={loadPlan()} />
      ) : route === 'pantry' ? (
        <Pantry />
      ) : route === 'meal' ? (
        <MealRecipe recipeId={mealKeyFromPath(pathname) ?? ''} plan={loadPlan()} />
      ) : route === 'cook' ? (
        // /cook on its own cooks tonight's dinner.
        <Cook recipeId={cookKeyFromPath(pathname) ?? loadTonight()?.meal?.recipeId ?? ''} plan={loadPlan()} />
      ) : route === 'shop' ? (
        <Shop plan={loadPlan()} />
      ) : (
        <Home plan={loadPlan()} />
      )}
      {showTabBar && <TabBar current={route} />}
    </>
  )
}

export default App
