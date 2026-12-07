import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { Button, ButtonLink } from '../components/Button'
import { BackIcon, ForwardIcon, TickIcon } from '../components/icons'
import { ShoppingRow } from '../components/ShoppingRow'
import { StickyNote } from '../components/StickyNote'
import { shopSections, type ShopSection } from '../data/foods'
import { fromDayKey, longDate, recipeById, type Plan } from '../data/planner'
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
  const { state, toAsk, toCheck, toBuy, isTicked, isChecked, toggle } = useShoppingList(plan)
  const unchecked = toAsk.length + toCheck.filter((l) => !isChecked(l)).length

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
  const [confirming, setConfirming] = useState(false)
  const total = sections.reduce((n, s) => n + s.items.length, 0)
  const tickedOff = sections.reduce((n, s) => n + s.items.filter((i) => isTicked(i.key)).length, 0)

  // Stop shopping keeps every tick: the list is saved on the phone as you go.
  const header = (
    <header className="shop__header">
      <Link to="tonight" className="shop__stop">
        <BackIcon />
        Stop shopping
      </Link>
      <span className="small muted">
        {tickedOff} of {total} ticked · saved for later
      </span>
    </header>
  )

  const count = sections.length
  const go = (n: number) => {
    if (n < 0 || n >= count) return
    setAt(n)
    document.scrollingElement?.scrollTo?.(0, 0)
  }

  // Keep the current tab in view as you move along.
  const tabs = useRef<HTMLElement>(null)
  useEffect(() => {
    tabs.current?.querySelector('[aria-current]')?.scrollIntoView?.({ inline: 'center', block: 'nearest' })
  }, [at])

  // On a computer, the left and right arrow keys move between sections too.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      const next = e.key === 'ArrowRight' ? at + 1 : e.key === 'ArrowLeft' ? at - 1 : -1
      if (next < 0 || next >= count) return
      setAt(next)
      document.scrollingElement?.scrollTo?.(0, 0)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [at, count])

  // On a phone, swipe sideways anywhere on the page: left for the next section, right for the one before.
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0]
    swipe.current = { x: t.clientX, y: t.clientY }
  }
  const onTouchEnd = (e: TouchEvent) => {
    const start = swipe.current
    swipe.current = null
    const t = e.changedTouches[0]
    if (!start || !t) return
    const dx = t.clientX - start.x
    const dy = t.clientY - start.y
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    go(dx < 0 ? at + 1 : at - 1)
  }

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
  const allDone = sections.every(done)
  const left = total - tickedOff
  // You don't have to shop in order: Next goes to the next section with something still to get.
  const after = [...sections.keys()].map((n) => (at + 1 + n) % sections.length).filter((n) => n !== at)
  const nextUp = after.find((n) => !done(sections[n])) ?? null

  return (
    <main className="screen shop" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {header}

      <nav className="section-tabs" aria-label="Parts of the shop" ref={tabs}>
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
              {finished && <TickIcon size={14} strokeWidth={2.8} />}
              {s.name}
              {!finished && <span className="section-tabs__count">{`${count}/${s.items.length}`}</span>}
            </button>
          )
        })}
      </nav>

      {allDone && <AllDone plan={plan} />}

      <div className="shop__title">
        <button type="button" className="shop__arrow" aria-label="Section before" disabled={at === 0} onClick={() => go(at - 1)}>
          <BackIcon />
        </button>
        <h1 className="page-title">{section.name}</h1>
        <button type="button" className="shop__arrow" aria-label="Next section" disabled={last} onClick={() => go(at + 1)}>
          <ForwardIcon />
        </button>
      </div>

      {unchecked > 0 && (
        <p className="small shop__unchecked">
          {unchecked} cupboard {unchecked === 1 ? 'thing' : 'things'} not checked yet, so not on here.{' '}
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
        {confirming ? (
          <>
            <p className="small shop__left">
              {left} {left === 1 ? 'thing isn\'t' : 'things aren\'t'} ticked yet. {left === 1 ? 'It stays' : 'They stay'} on your list for next time.
            </p>
            <div className="shop__buttons">
              <Button onClick={() => setConfirming(false)}>Keep shopping</Button>
              <Button variant="primary" onClick={() => navigate('tonight')}>
                Finish anyway
              </Button>
            </div>
          </>
        ) : (
          <div className="shop__buttons">
            <Button
              variant={allDone ? 'primary' : 'secondary'}
              onClick={() => (allDone ? navigate('tonight') : setConfirming(true))}
            >
              Finish shopping
            </Button>
            {nextUp !== null && (
              <Button variant={sectionDone ? 'primary' : 'secondary'} onClick={() => go(nextUp)}>
                {`Next: ${sections[nextUp].name}`}
              </Button>
            )}
          </div>
        )}
      </div>
    </main>
  )
}

/** The first meal in the plan, so the celebration can say what's next. */
function firstMeal(plan: Plan) {
  for (const day of plan.days) {
    if (day.off) continue
    for (const meal of day.meals) {
      const recipe = recipeById(meal.recipeId)
      if (recipe) return { name: recipe.name, day: longDate(fromDayKey(day.day)) }
    }
  }
  return null
}

/** A little celebration when everything is ticked: a post-it that pops onto the page. */
function AllDone({ plan }: { plan: Plan }) {
  const next = firstMeal(plan)
  return (
    <div className="shop__all-done" role="status">
      <StickyNote title="All done! 🎉" tilt="left">
        Everything's in the trolley. Nice one.
        {next && ` First up: ${next.name}, on ${next.day}. Tonight will show you what to cook each day.`}
      </StickyNote>
    </div>
  )
}
