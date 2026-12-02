import './App.css'
import { GinghamStrip } from './components/Gingham'
import { TabBar } from './components/TabBar'
import { loadPlan } from './data/planner'
import { loadTonight } from './data/tonight'
import type { Route } from './navigation/routes'
import { useRoute } from './navigation/useRoute'
import { ComingSoon } from './screens/ComingSoon'
import { NewPlan } from './screens/NewPlan'
import { Plan } from './screens/Plan'
import { Recipes } from './screens/Recipes'
import { Tonight } from './screens/Tonight'

type Built = 'tonight' | 'plan' | 'new-plan' | 'recipes'
const built: Route[] = ['tonight', 'plan', 'new-plan', 'recipes']

// Screens that aren't built yet. Tabs keep the tab bar; the others are full-screen tasks.
const comingSoon: Record<Exclude<Route, Built>, { title: string; withTabBar: boolean }> = {
  list: { title: 'Shopping list', withTabBar: true },
  pantry: { title: 'Pantry', withTabBar: true },
  settings: { title: 'Settings', withTabBar: false },
  cook: { title: "Let's cook", withTabBar: false },
  skip: { title: 'Skip tonight', withTabBar: false },
}

function App() {
  const route = useRoute()
  const page = built.includes(route) ? null : comingSoon[route as Exclude<Route, Built>]
  const showTabBar = page ? page.withTabBar : route !== 'new-plan'

  return (
    <>
      <GinghamStrip />
      {page ? (
        <ComingSoon key={route} {...page} />
      ) : route === 'plan' ? (
        <Plan plan={loadPlan()} />
      ) : route === 'new-plan' ? (
        <NewPlan />
      ) : route === 'recipes' ? (
        <Recipes />
      ) : (
        <Tonight plan={loadTonight()} />
      )}
      {showTabBar && <TabBar current={route} />}
    </>
  )
}

export default App
