import { useState, type FormEvent } from 'react'
import { Button, ButtonLink } from '../components/Button'
import { CrossIcon, JarIcon, TrolleyIcon } from '../components/icons'
import { BottomSheet } from '../components/BottomSheet'
import { ShoppingRow } from '../components/ShoppingRow'
import { StickyNote } from '../components/StickyNote'
import { Warning } from '../components/Warning'
import { useUndoMessages } from '../components/useUndoMessages'
import { InfoBox } from '../components/EmptyState'
import { offlineText, useOnline } from '../data/online'
import { signIn, useAccount } from '../data/account'
import { shopSections } from '../data/foods'
import { fromDayKey, rangeInWords, type Plan } from '../data/planner'
import { checkGroup, lineAmount, type ListLine } from '../data/shoppingList'
import { useShoppingList } from '../data/useShoppingList'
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
    waiting,
    checkDetail,
    pantryNote,
    isTicked: ticked,
    haveIt: putInPantry,
    answer,
    clearAnswer,
    addExtra,
    removeExtra,
  } = useShoppingList(plan)
  const [extra, setExtra] = useState('')
  const account = useAccount()
  // Signed out (straight after getting started): this is where we ask you to sign in, to keep it all.
  const askToSignIn = account.available && account.ready && !account.user
  // Signed out, "Have it" asks you to sign in first: the pantry is kept in your account.
  const [signInFirst, setSignInFirst] = useState(false)
  const undo = useUndoMessages()

  const haveIt = (items: ListLine[]) => {
    if (askToSignIn) {
      setSignInFirst(true)
      return
    }
    const putBack = putInPantry(items)
    const title = items.length === 1 ? `${items[0].name} is in your pantry.` : 'In your pantry.'
    undo.show({ title, text: "It's off the list.", onUndo: putBack })
  }
  // "Enough": it's in the pantry, so it leaves the pantry check, with a way to bring it back.
  const enough = (line: ListLine) => {
    answer([line.key], 'have')
    undo.show({ title: `${line.name} is in your pantry.`, text: "You said there's enough.", onUndo: () => clearAnswer([line.key]) })
  }
  const online = useOnline()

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
          {summary(left, waiting)}
          {got > 0 && ` ${got} ticked off.`}
        </p>
      </header>

      {askToSignIn && (
        <InfoBox
          title="Log in to save this list for later"
          action={
            <Button variant="small" onClick={() => void signIn()}>
              Sign in with Google
            </Button>
          }
        >
          Until you sign in, your list and plan are kept on this phone only.
        </InfoBox>
      )}

      {!online && <InfoBox>{offlineText}</InfoBox>}

      {undo.messages}

      {/* Still on its way is what's happening (yellow); didn't load is a problem (red). */}
      {waiting === 'loading' && (
        <StickyNote title="Getting your recipes…" tilt="right">
          Some recipes in your plan come from our recipe library. The list fills in as soon as they arrive.
        </StickyNote>
      )}
      {waiting && waiting !== 'loading' && (
        <Warning title="Some recipes didn't load">
          {waiting === 'limit'
            ? "Some recipes in your plan come from our recipe library, and we've used up today's look-ups. Their ingredients will be here tomorrow."
            : "Some recipes in your plan come from our recipe library, and we couldn't reach it. Check your signal, then open the list again."}
        </Warning>
      )}

      {toCheck.length > 0 && (
        <section className="list__check" aria-label="Double-check your pantry goods">
          <StickyNote title="Double-check your pantry goods" tilt="right">
            Your pantry says you have these, so they're not on the list. Have a quick look that there's enough.
          </StickyNote>
          <ul className="list__rows list__card">
            {toCheck.map((line) => (
              <ShoppingRow key={line.key} name={line.name} detail={checkDetail(line)}>
                <Button variant="small" onClick={() => enough(line)} aria-label={`Enough ${line.name}`}>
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
                      <ShoppingRow key={line.key} name={line.name} detail={lineAmount(line)}>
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
                  detail={lineAmount(line)}
                  note={ticked(line.key) ? 'In the trolley' : pantryNote(line)}
                  ticked={ticked(line.key)}
                  side
                >
                  {/* A small pantry jar on the right: you have it, so it goes in your pantry. */}
                  {!ticked(line.key) && (
                    <button
                      type="button"
                      className="list__pantry"
                      onClick={() => haveIt([line])}
                      aria-label={`Have ${line.name}`}
                      title="Have it: put in pantry"
                    >
                      <JarIcon size={22} />
                    </button>
                  )}
                </ShoppingRow>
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
                  <ShoppingRow key={x.key} name={x.name} ticked={ticked(x.key)}>
                    <button type="button" className="list__remove" aria-label={`Remove ${x.name}`} onClick={() =>
                        undo.show({ title: `${x.name}: taken off`, text: "It's off the list.", onUndo: removeExtra(x.key) })
                      }>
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

      <div className="list__go">
        <ButtonLink to="shop" variant="primary">
          <TrolleyIcon size={22} />
          {got > 0 ? 'Carry on shopping' : 'Go shopping'}
        </ButtonLink>
      </div>

      {signInFirst && (
        <BottomSheet
          title="Sign in to use your pantry"
          onClose={() => setSignInFirst(false)}
          actions={
            <>
              <Button variant="primary" onClick={() => void signIn()}>
                Sign in with Google
              </Button>
              <button type="button" className="text-link" onClick={() => setSignInFirst(false)}>
                Cancel
              </button>
            </>
          }
        >
          <p className="body">
            Have it puts things in your pantry, so you're not asked about them again. Your pantry is kept in your
            account, so sign in first.
          </p>
        </BottomSheet>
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

/** "3 things to buy." Recipes still missing means the list isn't finished, not that there's nothing to buy. */
function summary(left: number, waiting: string | null) {
  if (left > 0) return `${left} ${left === 1 ? 'thing' : 'things'} to buy.`
  if (waiting === 'loading') return 'Getting your list ready…'
  if (waiting) return "Your list isn't ready yet."
  return 'Nothing left to buy.'
}
