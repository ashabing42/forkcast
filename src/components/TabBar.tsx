import type { ComponentType } from 'react'
import { Link } from '../navigation/Link'
import type { Route } from '../navigation/routes'
import { BookIcon, BowlIcon, CalendarIcon, JarIcon, TrolleyIcon } from './icons'
import './TabBar.css'

type Tab = { route: Route; label: string; Icon: ComponentType }

const tabs: Tab[] = [
  { route: 'tonight', label: 'Tonight', Icon: BowlIcon },
  { route: 'plan', label: 'Plan', Icon: CalendarIcon },
  { route: 'recipes', label: 'Recipes', Icon: BookIcon },
  { route: 'list', label: 'List', Icon: TrolleyIcon },
  { route: 'pantry', label: 'Pantry', Icon: JarIcon },
]

/** The five main places, always at the bottom. The selected tab is blue. */
export function TabBar({ current }: { current: Route }) {
  return (
    <nav className="tab-bar" aria-label="Main">
      {tabs.map(({ route, label, Icon }) => {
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
      })}
    </nav>
  )
}
