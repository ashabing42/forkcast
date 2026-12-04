import './App.css'
import { GinghamStrip } from './components/Gingham'
import { SignInScreen } from './components/SignIn'
import { TabBar } from './components/TabBar'
import { useAccount } from './data/account'
import { loadPlan, readSavedPlan } from './data/planner'
import { usePreferences } from './data/preferences'
import { loadTonight } from './data/tonight'
import type { Route } from './navigation/routes'
import { cookKeyFromPath } from './navigation/routes'
import { usePathname, useRoute } from './navigation/useRoute'
import { ComingSoon } from './screens/ComingSoon'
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

type Built = 'tonight' | 'plan' | 'new-plan' | 'recipes' | 'list' | 'shop' | 'pantry' | 'cook' | 'settings' | 'welcome' | 'about'
const built: Route[] = ['tonight', 'plan', 'new-plan', 'recipes', 'list', 'shop', 'pantry', 'cook', 'settings', 'welcome', 'about']

// Screens that aren't built yet. Tabs keep the tab bar; the others are full-screen tasks.
const comingSoon: Record<Exclude<Route, Built>, { title: string; withTabBar: boolean }> = {
  skip: { title: 'Skip tonight', withTabBar: false },
}

// Signed out, you can get started, make a plan and see its shopping list (that's where we ask you to
// sign in, to save it). Recipes, Pantry and Settings ask you to sign in first.
const needsSignIn: Route[] = ['recipes', 'pantry', 'settings']

function App() {
  const routeInAddress = useRoute()
  const pathname = usePathname()
  const account = useAccount()
  const prefs = usePreferences()
  // The main address shows the landing page to someone new: not signed in, no questions answered,
  // no plan on this phone. Everyone else goes straight to Tonight. /about always shows it.
  const isNew = !account.user && !prefs.done && !readSavedPlan()
  const route: Route = routeInAddress === 'tonight' && isNew ? 'about' : routeInAddress
  const page = built.includes(route) ? null : comingSoon[route as Exclude<Route, Built>]
  // Making a plan, shopping, cooking, getting started and Settings hide the tab bar, so the whole screen is for the task.
  const showTabBar = page ? page.withTabBar : !['new-plan', 'shop', 'cook', 'welcome', 'settings'].includes(route)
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
      ) : route === 'settings' ? (
        <Settings user={account.user} />
      ) : page ? (
        <ComingSoon key={route} {...page} />
      ) : route === 'plan' ? (
        <Plan plan={loadPlan()} />
      ) : route === 'new-plan' ? (
        <NewPlan />
      ) : route === 'recipes' ? (
        <Recipes />
      ) : route === 'list' ? (
        <List plan={loadPlan()} />
      ) : route === 'pantry' ? (
        <Pantry />
      ) : route === 'cook' ? (
        // /cook on its own cooks tonight's dinner.
        <Cook recipeId={cookKeyFromPath(pathname) ?? loadTonight()?.meal.recipeId ?? ''} plan={loadPlan()} />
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
