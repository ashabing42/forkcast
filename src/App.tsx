import './App.css'
import { GinghamStrip } from './components/Gingham'
import { StickyNote } from './components/StickyNote'
import logo from './logo.svg'

// A placeholder welcome screen until the real screens (Tonight, Plan, Recipes, List, Pantry) are built.
function App() {
  return (
    <>
      <GinghamStrip />
      <main className="screen welcome">
        <img src={logo} className="welcome__logo" alt="" />
        <div className="welcome__intro">
          <h1 className="screen-title">Forkcast</h1>
          <p className="body muted">
            Your meals planned, one shopping list, and a pantry that keeps track of itself.
          </p>
        </div>
        <StickyNote title="Still in the oven">
          We're building Forkcast right now. Check back soon.
        </StickyNote>
      </main>
    </>
  )
}

export default App
