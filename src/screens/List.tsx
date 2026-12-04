import { useState, type FormEvent } from 'react'
import { Button, ButtonLink } from '../components/Button'
import { CrossIcon, TrolleyIcon } from '../components/icons'
import { ShoppingRow } from '../components/ShoppingRow'
import { StickyNote } from '../components/StickyNote'
import { shopSections } from '../data/foods'
import { fromDayKey, rangeInWords, type Plan } from '../data/planner'
import { checkGroup, lineDetail } from '../data/shoppingList'
import { useShoppingList } from '../data/useShoppingList'
import { Link } from '../navigation/Link'
import './List.css'

/** The shopping list: everything the plan needs, added together and grouped by part of the shop. */
export function List({ plan }: { plan: Plan | null }) {
  if (!plan) return <NoPlan />
  return <ShoppingList key={`${plan.start}/${plan.length}`} plan={plan} />
}

function ShoppingList({ plan }: { plan: Plan }) {
  const { state, toAsk, toBuy, atHome, isTicked: ticked, toggle, answer, addExtra, removeExtra } = useShoppingList(plan)
  const [extra, setExtra] = useState('')

  const onAdd = (e: FormEvent) => {
    e.preventDefault()
    const name = extra.trim()
    if (!name) return
    addExtra(name)
    setExtra('')
  }

  const groups = [...new Set(toAsk.map(checkGroup))]
  const left = toBuy.filter((l) => !ticked(l.key)).length + state.extras.filter((x) => !ticked(x.key)).length
  const got = toBuy.filter((l) => ticked(l.key)).length + state.extras.filter((x) => ticked(x.key)).length

  return (
    <main className="screen list has-tab-bar">
      <header className="list__header">
        <h1 className="screen-title">Shopping list</h1>
        <p className="list__range">For {rangeInWords(fromDayKey(plan.start), plan.length)}</p>
        <p className="list__summary">
          {left === 0 ? 'Nothing left to buy.' : `${left} ${left === 1 ? 'thing' : 'things'} to buy.`}
          {got > 0 && ` ${got} ticked off.`}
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
                      <ShoppingRow key={line.key} name={line.name} detail={lineDetail(line)}>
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
        const inSection = toBuy.filter((l) => l.section === id)
        if (!inSection.length) return null
        return (
          <section key={id} className="list__group" aria-label={name}>
            <h2 className="label">{name}</h2>
            <ul className="list__rows list__card">
              {inSection.map((line) => (
                <ShoppingRow key={line.key} name={line.name} detail={lineDetail(line)} ticked={ticked(line.key)} onTick={() => toggle(line.key)} />
              ))}
            </ul>
          </section>
        )
      })}

      <section className="list__group" aria-label="Your extras">
        <h2 className="label">Your extras</h2>
        <div className="list__card">
          {state.extras.length > 0 && (
            <ul className="list__rows">
              {state.extras.map((x) => (
                  <ShoppingRow key={x.key} name={x.name} ticked={ticked(x.key)} onTick={() => toggle(x.key)}>
                    <button type="button" className="list__remove" aria-label={`Remove ${x.name}`} onClick={() => removeExtra(x.key)}>
                      <CrossIcon size={20} />
                    </button>
                  </ShoppingRow>
                ))}
            </ul>
          )}
          <form className="list__add" onSubmit={onAdd}>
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

      {atHome.length > 0 && (
        <section className="list__group list__home" aria-label="You have these at home">
          <h2 className="label">You have these at home</h2>
          <p className="small muted">Tap one to open your pantry.</p>
          <ul className="list__home-items">
            {atHome.map((line) => (
              <li key={line.key}>
                <Link to="pantry">{line.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="list__go">
        <ButtonLink to="shop" variant="primary">
          <TrolleyIcon size={22} />
          {got > 0 ? 'Carry on shopping' : 'Go shopping'}
        </ButtonLink>
      </div>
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
