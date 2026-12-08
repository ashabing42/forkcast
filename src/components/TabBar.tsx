import type { ComponentType } from 'react'
import { Link } from '../navigation/Link'
import type { Route } from '../navigation/routes'
import { BookIcon, BowlIcon, JarIcon, PersonIcon, TrolleyIcon } from './icons'
import './TabBar.css'

type Tab = { route: Route; label: string; Icon: ComponentType }

const left: Tab[] = [
  { route: 'list', label: 'List', Icon: TrolleyIcon },
  { route: 'pantry', label: 'Pantry', Icon: JarIcon },
]
const right: Tab[] = [
  { route: 'recipes', label: 'Recipes', Icon: BookIcon },
  { route: 'account', label: 'Account', Icon: PersonIcon },
]

/**
 * The main places, always at the bottom: List, Pantry, home in the middle, Recipes, Account.
 * Home is a round gingham plate in a bump in the middle, with no words under it: its bowl is coral
 * on home and brown elsewhere. The selected tab is blue.
 */
export function TabBar({ current }: { current: Route }) {
  const tab = ({ route, label, Icon }: Tab) => {
    const selected = route === current
    return (
      <Link
        key={route}
        to={route}
        className={`tab-bar__tab ${selected ? 'tab-bar__tab--selected' : ''}`.trim()}
        aria-current={selected ? 'page' : undefined}
      >
        <Icon />
        {label}
      </Link>
    )
  }
  const home = current === 'tonight'
  return (
    <nav className="tab-bar" aria-label="Main">
      <div className="tab-bar__bump" aria-hidden="true" />
      {left.map(tab)}
      <div className="tab-bar__home-slot">
        <Link
          to="tonight"
          className="tab-bar__home"
          aria-label="Home"
          aria-current={home ? 'page' : undefined}
        >
          <span className="tab-bar__plate">
            <BowlIcon size={36} strokeWidth={2.2} />
          </span>
        </Link>
      </div>
      {right.map(tab)}
    </nav>
  )
}
