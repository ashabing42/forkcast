import { useState } from 'react'
import { Button, ButtonLink } from '../components/Button'
import { BackIcon, TickIcon } from '../components/icons'
import { ShoppingRow } from '../components/ShoppingRow'
import { StickyNote } from '../components/StickyNote'
import { shopSections, type ShopSection } from '../data/foods'
import type { Plan } from '../data/planner'
import { lineDetail } from '../data/shoppingList'
import { extraSection, useShoppingList } from '../data/useShoppingList'
import { Link } from '../navigation/Link'
import { navigate } from '../navigation/routes'
import './Shop.css'

type Item = { key: string; name: string; detail?: string }
type Section = { id: ShopSection; name: string; items: Item[] }

/** Shopping mode: one part of the shop at a time, big rows to tick, and Next to move on. No tab bar. */
export function Shop({ plan }: { plan: Plan | null }) {
  if (!plan) {
    return (
      <main className="screen shop">
        <StickyNote title="Nothing to buy yet">Make a plan and your shopping list fills itself in.</StickyNote>
        <ButtonLink to="new-plan" variant="primary">
          Make a plan
        </ButtonLink>
      </main>
    )
  }
  return <Shopping key={`${plan.start}/${plan.length}`} plan={plan} />
}

function Shopping({ plan }: { plan: Plan }) {
  const { state, toAsk, toBuy, isTicked, toggle } = useShoppingList(plan)

  // Your extras go in the part of the shop they belong to: "milk" with the dairy.
  const sections: Section[] = shopSections
    .map(({ id, name }) => ({
      id,
      name,
      items: [
        ...toBuy.filter((l) => l.section === id).map((l) => ({ key: l.key, name: l.name, detail: lineDetail(l) })),
        ...state.extras.filter((x) => extraSection(x) === id),
      ],
    }))
    .filter((s) => s.items.length > 0)

  const done = (s: Section) => s.items.every((i) => isTicked(i.key))
  const [at, setAt] = useState(() => Math.max(0, sections.findIndex((s) => !done(s))))
  const total = sections.reduce((n, s) => n + s.items.length, 0)
  const tickedOff = sections.reduce((n, s) => n + s.items.filter((i) => isTicked(i.key)).length, 0)

  const header = (
    <header className="shop__header">
      <Link to="list" className="shop__back">
        <BackIcon />
        Back to list
      </Link>
      <span className="small muted">
        {tickedOff} of {total} ticked off
      </span>
    </header>
  )

  if (!sections.length) {
    return (
      <main className="screen shop">
        {header}
        <StickyNote title="Nothing to buy">Your list is empty. Add something on the list first.</StickyNote>
      </main>
    )
  }

  const section = sections[Math.min(at, sections.length - 1)]
  const last = at >= sections.length - 1
  const sectionDone = done(section)
  const go = (n: number) => {
    setAt(n)
    document.scrollingElement?.scrollTo?.(0, 0)
  }

  return (
    <main className="screen shop">
      {header}

      <nav className="section-tabs" aria-label="Parts of the shop">
        {sections.map((s, n) => {
          const count = s.items.filter((i) => isTicked(i.key)).length
          const finished = done(s)
          const current = n === at
          return (
            <button
              key={s.id}
              type="button"
              className={['section-tabs__tab', current && 'section-tabs__tab--current', finished && 'section-tabs__tab--done']
                .filter(Boolean)
                .join(' ')}
              aria-current={current ? 'step' : undefined}
              onClick={() => go(n)}
            >
              {finished && <TickIcon size={16} strokeWidth={2.6} />}
              {s.name}
              {!finished && <span className="section-tabs__count">{`${count}/${s.items.length}`}</span>}
            </button>
          )
        })}
      </nav>

      <h1 className="page-title">{section.name}</h1>

      {toAsk.length > 0 && (
        <p className="small shop__unchecked">
          {toAsk.length} cupboard {toAsk.length === 1 ? 'thing' : 'things'} not checked yet, so not on here.{' '}
          <Link to="list">Check them</Link>
        </p>
      )}

      {/* Ticking leaves things where they are: the tab turns coral when the whole section is done. */}
      <ul className="shop__rows" aria-label={section.name}>
        {section.items.map((i) => (
          <ShoppingRow key={i.key} name={i.name} detail={i.detail} big ticked={isTicked(i.key)} onTick={() => toggle(i.key)} />
        ))}
      </ul>
      {sectionDone && <p className="body muted">All done here.</p>}

      <div className="shop__next">
        <Button variant={sectionDone ? 'primary' : 'secondary'} onClick={() => (last ? navigate('list') : go(at + 1))}>
          {last ? 'Finish shopping' : `Next: ${sections[at + 1].name}`}
        </Button>
      </div>
    </main>
  )
}
