import { useState, type FormEvent } from 'react'
import { Button, ButtonLink } from '../components/Button'
import { CrossIcon, TrolleyIcon } from '../components/icons'
import { ShoppingRow } from '../components/ShoppingRow'
import { SignInCard } from '../components/SignIn'
import { StickyNote } from '../components/StickyNote'
import { useAccount } from '../data/account'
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
  const {
    state,
    toAsk,
    toCheck,
    toBuy,
    fromPantryShelf,
    pantryNote,
    isTicked: ticked,
    toggle,
    haveIt,
    actuallyOut,
    answer,
    addExtra,
    removeExtra,
  } = useShoppingList(plan)
  const [extra, setExtra] = useState('')
  const account = useAccount()
  // Signed out (straight after getting started): this is where we ask you to sign in, to keep it all.
  const askToSignIn = account.available && account.ready && !account.user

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
            Tap Have it for anything already in your cupboard. It goes in your pantry, so you won't be asked again.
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
                        <Button variant="small" onClick={() => haveIt([line])} aria-label={`Have ${line.name}`}>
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
                      <Button variant="small" onClick={() => haveIt(inGroup)}>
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

      {toCheck.length > 0 && (
        <section className="list__check" aria-label="Check you have enough">
          <StickyNote title="Check you have enough" tilt="right">
            Your pantry has these, but this plan uses quite a bit. Have a quick look.
          </StickyNote>
          <ul className="list__rows list__card">
            {toCheck.map((line) => (
              <ShoppingRow key={line.key} name={line.name} detail={`Plan needs ${lineDetail(line)}`}>
                <Button variant="small" onClick={() => answer([line.key], 'have')} aria-label={`Enough ${line.name}`}>
                  Enough
                </Button>
                <Button variant="small" onClick={() => answer([line.key], 'buy')} aria-label={`Add ${line.name} to list`}>
                  Add to list
                </Button>
              </ShoppingRow>
            ))}
          </ul>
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
                <ShoppingRow
                  key={line.key}
                  name={line.name}
                  detail={lineDetail(line)}
                  note={pantryNote(line)}
                  ticked={ticked(line.key)}
                  onTick={() => toggle(line.key)}
                />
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

      {fromPantryShelf.length > 0 && (
        <section className="list__group" aria-label="Using from your pantry">
          <h2 className="label">Using from your pantry</h2>
          <p className="small muted">
            Not on the list: your <Link to="pantry">pantry</Link> says you have these. If you're out of one, tap I'm actually out.
          </p>
          <ul className="list__rows list__card">
            {fromPantryShelf.map((line) => (
              <ShoppingRow key={line.key} name={line.name} detail={lineDetail(line)} note={pantryNote(line)}>
                <Button variant="small" onClick={() => actuallyOut(line)} aria-label={`I'm actually out of ${line.name}`}>
                  I'm actually out
                </Button>
              </ShoppingRow>
            ))}
          </ul>
        </section>
      )}

      {askToSignIn && (
        <SignInCard
          title="Keep this list"
          text="Sign in with Google to save this list for later. Your plan, your answers and what's in your cupboard come with you."
          action="Sign in to save this list for later"
        />
      )}

      <div className="list__go">
        <ButtonLink to="shop" variant={askToSignIn ? 'secondary' : 'primary'}>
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
