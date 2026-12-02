import './App.css'
import { GinghamStrip } from './components/Gingham'
import { TabBar } from './components/TabBar'
import { loadTonight } from './data/tonight'
import type { Route } from './navigation/routes'
import { useRoute } from './navigation/useRoute'
import { ComingSoon } from './screens/ComingSoon'
import { Tonight } from './screens/Tonight'

// Screens that aren't built yet. Tabs keep the tab bar; the others are full-screen tasks.
const comingSoon: Record<Exclude<Route, 'tonight'>, { title: string; withTabBar: boolean }> = {
  plan: { title: 'Your plan', withTabBar: true },
  recipes: { title: 'My recipes', withTabBar: true },
  list: { title: 'Shopping list', withTabBar: true },
  pantry: { title: 'Pantry', withTabBar: true },
  settings: { title: 'Settings', withTabBar: false },
  cook: { title: "Let's cook", withTabBar: false },
  skip: { title: 'Skip tonight', withTabBar: false },
  'new-plan': { title: 'New plan', withTabBar: false },
}

function App() {
  const route = useRoute()
  const page = route === 'tonight' ? null : comingSoon[route]
  const showTabBar = page ? page.withTabBar : true

  return (
    <>
      <GinghamStrip />
      {page ? <ComingSoon key={route} {...page} /> : <Tonight plan={loadTonight()} />}
      {showTabBar && <TabBar current={route} />}
    </>
  )
}

export default App
