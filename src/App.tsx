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
import { cookKeyFromPath, recipeKeyFromPath } from './navigation/routes'
import { usePathname, useRoute } from './navigation/useRoute'
import { Landing } from './screens/Landing'
import { Cook } from './screens/Cook'
import { List } from './screens/List'
import { NewPlan } from './screens/NewPlan'
import { Pantry } from './screens/Pantry'
import { Plan } from './screens/Plan'
import { Recipes } from './screens/Recipes'
import { Settings } from './screens/Settings'
import { Shop } from './screens/Shop'
import { Tonight } from './screens/Tonight'
import { Welcome } from './screens/Welcome'


// Signed out, you can get started, make a plan and see its shopping list (that's where we ask you to
// sign in, to save it). Recipes, Pantry and Settings ask you to sign in first.
const needsSignIn: Route[] = ['recipes', 'pantry', 'settings']

/**
 * Adding your own recipe works signed out too, so "Add my own recipes" at the end of getting started
 * works before you have an account. They're kept on the phone and go up to your account once you sign in.
 */
function addingOwnRecipe(pathname: string) {
  const key = recipeKeyFromPath(pathname.replace(/\/+$/, ''))
  return key !== null && /^(add|add-.+|check|edit-own-.+|own-.+)$/.test(key)
}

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
  // no plan on this phone. Everyone else goes straight to Tonight. /about always shows it.
  const isNew = !account.user && !prefs.done && !saved
  const route: Route = routeInAddress === 'tonight' && isNew ? 'about' : routeInAddress
  // Making a plan, shopping, cooking, getting started and Settings hide the tab bar, so the whole screen is for the task.
  const showTabBar = !['new-plan', 'first-plan', 'shop', 'cook', 'welcome', 'settings'].includes(route)
  const locked = account.available && !account.user && needsSignIn.includes(route) && !addingOwnRecipe(pathname)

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
      ) : route === 'settings' ? (
        <Settings user={account.user} />
      ) : route === 'plan' ? (
        <Plan plan={loadPlan()} />
      ) : route === 'new-plan' ? (
        <NewPlan />
      ) : route === 'first-plan' ? (
        // The end of getting started: when, how many days and which meals, for your first plan.
        <NewPlan first />
      ) : route === 'recipes' ? (
        <Recipes />
      ) : route === 'list' ? (
        <List plan={loadPlan()} />
      ) : route === 'pantry' ? (
        <Pantry />
      ) : route === 'cook' ? (
        // /cook on its own cooks tonight's dinner.
        <Cook recipeId={cookKeyFromPath(pathname) ?? loadTonight()?.meal?.recipeId ?? ''} plan={loadPlan()} />
      ) : route === 'shop' ? (
        <Shop plan={loadPlan()} />
      ) : (
        <Tonight plan={loadTonight()} />
      )}
      {showTabBar && <TabBar current={route} />}
    </>
  )
}

export default App
