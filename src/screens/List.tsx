import { useState, type FormEvent } from 'react'
import { Button, ButtonLink } from '../components/Button'
import { CrossIcon } from '../components/icons'
import { ShoppingRow } from '../components/ShoppingRow'
import { StickyNote } from '../components/StickyNote'
import { shopSections } from '../data/foods'
import { fromDayKey, rangeInWords, type Plan } from '../data/planner'
import {
  buildShoppingList,
  checkGroup,
  loadListState,
  planRecipe,
  recipesInWords,
  saveListState,
  whereItGoes,
  type Answer,
  type ListLine,
  type ListState,
} from '../data/shoppingList'
import './List.css'

function detail(line: ListLine) {
  const recipes = recipesInWords(line.recipes)
  return line.amount ? `${line.amount} · ${recipes}` : `A little · ${recipes}`
}

/** The shopping list: everything the plan needs, added together and grouped by part of the shop. */
export function List({ plan }: { plan: Plan | null }) {
  if (!plan) return <NoPlan />
  return <ShoppingList key={`${plan.start}/${plan.length}`} plan={plan} />
}

function ShoppingList({ plan }: { plan: Plan }) {
  const [lines] = useState(() => buildShoppingList(plan, planRecipe))
  const [state, setState] = useState(() => loadListState(plan))
  const [extra, setExtra] = useState('')

  const update = (change: (s: ListState) => ListState) => {
    setState((s) => {
      const next = change(s)
      saveListState(next)
      return next
    })
  }
  const toggle = (key: string) =>
    update((s) => ({ ...s, ticked: s.ticked.includes(key) ? s.ticked.filter((k) => k !== key) : [...s.ticked, key] }))
  const answer = (keys: string[], a: Answer) =>
    update((s) => ({ ...s, answers: { ...s.answers, ...Object.fromEntries(keys.map((k) => [k, a])) } }))
  const addExtra = (e: FormEvent) => {
    e.preventDefault()
    const name = extra.trim()
    if (!name) return
    update((s) => ({ ...s, extras: [...s.extras, { key: `extra|${Date.now()}`, name }] }))
    setExtra('')
  }
  const removeExtra = (key: string) =>
    update((s) => ({ ...s, extras: s.extras.filter((x) => x.key !== key), ticked: s.ticked.filter((k) => k !== key) }))

  const ticked = (key: string) => state.ticked.includes(key)
  const place = (line: ListLine) => whereItGoes(line, state.answers[line.key])
  const toAsk = lines.filter((l) => place(l) === 'ask')
  const toBuy = lines.filter((l) => place(l) === 'buy')
  const atHome = lines.filter((l) => place(l) === 'have')
  const groups = [...new Set(toAsk.map(checkGroup))]
  const left = toBuy.filter((l) => !ticked(l.key)).length + state.extras.filter((x) => !ticked(x.key)).length
  const inTrolley: { key: string; name: string; line?: ListLine }[] = [
    ...toBuy.filter((l) => ticked(l.key)).map((line) => ({ key: line.key, name: line.name, line })),
    ...state.extras.filter((x) => ticked(x.key)),
  ]

  return (
    <main className="screen list has-tab-bar">
      <header className="list__header">
        <h1 className="screen-title">Shopping list</h1>
        <p className="list__range">For {rangeInWords(fromDayKey(plan.start), plan.length)}</p>
        <p className="list__summary">
          {left === 0 ? 'Nothing left to buy.' : `${left} ${left === 1 ? 'thing' : 'things'} to buy.`}
          {inTrolley.length > 0 && ` ${inTrolley.length} in the trolley.`}
        </p>
      </header>

      {toAsk.length > 0 && (
        <section className="list__check" aria-label="Check if you have these at home">
          <StickyNote title="Check if you have these at home" tilt="left">
            Tap Have it for anything already in your cupboard. The rest goes on your list.
          </StickyNote>
          {groups.map((group) => {
            const inGroup = toAsk.filter((l) => checkGroup(l) === group)
            return (
              <div key={group} className="list__group" role="group" aria-label={group}>
                <h2 className="label">{group}</h2>
                <div className="list__card">
                  <ul className="list__rows">
                    {inGroup.map((line) => (
                      <ShoppingRow key={line.key} name={line.name} detail={detail(line)}>
                        <Button variant="small" onClick={() => answer([line.key], 'have')} aria-label={`Have ${line.name}`}>
                          Have it
                        </Button>
                        <Button variant="small" onClick={() => answer([line.key], 'buy')} aria-label={`Add ${line.name} to list`}>
                          Add to list
                        </Button>
                      </ShoppingRow>
                    ))}
                  </ul>
                  {inGroup.length > 1 && (
                    <div className="list__card-foot">
                      <Button variant="small" onClick={() => answer(inGroup.map((l) => l.key), 'have')}>
                        Have all of these
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </section>
      )}

      {shopSections.map(({ id, name }) => {
        const inSection = toBuy.filter((l) => l.section === id && !ticked(l.key))
        if (!inSection.length) return null
        return (
          <section key={id} className="list__group" aria-label={name}>
            <h2 className="label">{name}</h2>
            <ul className="list__rows list__card">
              {inSection.map((line) => (
                <ShoppingRow key={line.key} name={line.name} detail={detail(line)} onTick={() => toggle(line.key)} />
              ))}
            </ul>
          </section>
        )
      })}

      <section className="list__group" aria-label="Your extras">
        <h2 className="label">Your extras</h2>
        <div className="list__card">
          {state.extras.some((x) => !ticked(x.key)) && (
            <ul className="list__rows">
              {state.extras
                .filter((x) => !ticked(x.key))
                .map((x) => (
                  <ShoppingRow key={x.key} name={x.name} onTick={() => toggle(x.key)}>
                    <button type="button" className="list__remove" aria-label={`Remove ${x.name}`} onClick={() => removeExtra(x.key)}>
                      <CrossIcon size={20} />
                    </button>
                  </ShoppingRow>
                ))}
            </ul>
          )}
          <form className="list__add" onSubmit={addExtra}>
            <label className="visually-hidden" htmlFor="list-extra">
              Add something else
            </label>
            <input
              id="list-extra"
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              placeholder="Add something else, like milk"
              autoComplete="off"
            />
            <Button variant="small" type="submit">
              Add
            </Button>
          </form>
        </div>
      </section>

      {inTrolley.length > 0 && (
        <section className="list__group" aria-label="In the trolley">
          <h2 className="label">In the trolley</h2>
          <ul className="list__rows list__card">
            {inTrolley.map((item) => (
              <ShoppingRow
                key={item.key}
                name={item.name}
                detail={item.line && detail(item.line)}
                ticked
                onTick={() => toggle(item.key)}
              />
            ))}
          </ul>
        </section>
      )}

      {atHome.length > 0 && (
        <section className="list__group" aria-label="You have these at home">
          <h2 className="label">You have these at home</h2>
          <ul className="list__rows list__card">
            {atHome.map((line) => (
              <ShoppingRow key={line.key} name={line.name} detail={detail(line)}>
                <Button variant="small" onClick={() => answer([line.key], 'buy')} aria-label={`Add ${line.name} to list`}>
                  Add to list
                </Button>
              </ShoppingRow>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}

function NoPlan() {
  return (
    <main className="screen list has-tab-bar">
      <header className="list__header">
        <h1 className="screen-title">Shopping list</h1>
      </header>
      <StickyNote title="Nothing to buy yet">Make a plan and your shopping list fills itself in.</StickyNote>
      <ButtonLink to="new-plan" variant="primary">
        Make a plan
      </ButtonLink>
    </main>
  )
}
