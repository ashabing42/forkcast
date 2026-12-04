import './App.css'
import { GinghamStrip } from './components/Gingham'
import { SignInScreen } from './components/SignIn'
import { TabBar } from './components/TabBar'
import { useAccount } from './data/account'
import { loadPlan } from './data/planner'
import { loadTonight } from './data/tonight'
import type { Route } from './navigation/routes'
import { cookKeyFromPath } from './navigation/routes'
import { usePathname, useRoute } from './navigation/useRoute'
import { ComingSoon } from './screens/ComingSoon'
import { Cook } from './screens/Cook'
import { List } from './screens/List'
import { NewPlan } from './screens/NewPlan'
import { Pantry } from './screens/Pantry'
import { Plan } from './screens/Plan'
import { Recipes } from './screens/Recipes'
import { Settings } from './screens/Settings'
import { Shop } from './screens/Shop'
import { Tonight } from './screens/Tonight'

type Built = 'tonight' | 'plan' | 'new-plan' | 'recipes' | 'list' | 'shop' | 'pantry' | 'cook'
const built: Route[] = ['tonight', 'plan', 'new-plan', 'recipes', 'list', 'shop', 'pantry', 'cook']

// Screens that aren't built yet. Tabs keep the tab bar; the others are full-screen tasks.
const comingSoon: Record<Exclude<Route, Built>, { title: string; withTabBar: boolean }> = {
  settings: { title: 'Settings', withTabBar: false },
  skip: { title: 'Skip tonight', withTabBar: false },
}

// Signed out, you can make a plan (and see Tonight). Everything else asks you to sign in first.
const needsSignIn: Route[] = ['recipes', 'list', 'shop', 'pantry', 'settings']

function App() {
  const route = useRoute()
  const pathname = usePathname()
  const account = useAccount()
  const page = built.includes(route) ? null : comingSoon[route as Exclude<Route, Built>]
  // Making a plan, shopping mode and cook mode hide the tab bar, so the whole screen is for the task.
  const showTabBar = page ? page.withTabBar : !['new-plan', 'shop', 'cook'].includes(route)
  const locked = account.available && !account.user && needsSignIn.includes(route)

  return (
    <>
      <GinghamStrip />
      {locked ? (
        account.ready ? (
          <SignInScreen tab={route} withTabBar={showTabBar} />
        ) : (
          <main className={`screen ${showTabBar ? 'has-tab-bar' : ''}`.trim()} />
        )
      ) : route === 'settings' && account.user ? (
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
