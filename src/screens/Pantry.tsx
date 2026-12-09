import { useState, type FormEvent } from 'react'
import { AmountField } from '../components/AmountField'
import { answerLeftToCheck, leftToCheck, type LeftToCheck } from '../data/cook'
import { BottomSheet } from '../components/BottomSheet'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { EmptyState, InfoBox } from '../components/EmptyState'
import { JarIcon, PlusIcon } from '../components/icons'
import { Tag } from '../components/Tag'
import { useUndoMessages } from '../components/useUndoMessages'
import {
  addToPantry,
  amountInWords,
  setAmount,
  type PantryAmount,
  pantryGroup,
  pantryGroups,
  pantryKey,
  removeFromPantry,
  restore,
  runOut,
  setKeepStocked,
  usePantry,
  usualThings,
  type PantryItem,
} from '../data/pantry'
import './Pantry.css'

const byName = (a: PantryItem, b: PantryItem) => a.name.localeCompare(b.name)

/** What's at home. Mark what's ran out; the shopping list follows (PRD 3.5). */
export function Pantry() {
  const pantry = usePantry()
  const [filling, setFilling] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const undo = useUndoMessages()
  const [adding, setAdding] = useState('')
  // On an empty pantry the add box stays hidden until you tap "Add one thing".
  const [addingOne, setAddingOne] = useState(false)
  const [asking, setAsking] = useState<string | null>(null)
  const [ranOut, setRanOut] = useState<string | null>(null)
  // Skipped "what's left?" after cooking: ask here instead (PRD 3.6).
  const [toCheck, setToCheck] = useState(leftToCheck)
  const [checking, setChecking] = useState<LeftToCheck | null>(null)
  const answerCheck = (c: LeftToCheck, left: Parameters<typeof answerLeftToCheck>[1]) => {
    answerLeftToCheck(c.food, left)
    setToCheck(leftToCheck())
    setChecking(null)
  }

  if (filling) return <FillIn onDone={() => setFilling(false)} />

  const items = Object.values(pantry)
  const have = items.filter((i) => i.status === 'have').sort(byName)
  const openItem = open ? pantry[open] : undefined

  const ranOutItem = ranOut ? pantry[ranOut] : undefined

  /** Keep stocked things always go on the list, so there's nothing to ask. */
  const tapRanOut = (item: PantryItem) => {
    if (item.keepStocked) markOut(item, true)
    else setRanOut(item.key)
  }
  const markOut = (item: PantryItem, onList: boolean) => {
    runOut(item.key, onList)
    undo.show({
      title: `${item.name}: ran out`,
      text:
        onList || item.keepStocked
          ? "It's off your pantry and on your shopping list now."
          : "It's off your pantry. It goes on your shopping list when a plan needs it.",
      onUndo: () => restore(item.key, item),
    })
    setRanOut(null)
  }

  // Adding by hand asks roughly how much you have.
  const onAdd = (e: FormEvent) => {
    e.preventDefault()
    const name = adding.trim()
    if (!name) return
    setAsking(name)
  }

  return (
    <main className="screen pantry has-tab-bar">
      <header className="pantry__header">
        <h1 className="screen-title">Pantry</h1>
        <p className="pantry__summary">
          {have.length === 0 ? 'Nothing saved yet.' : `${have.length} ${have.length === 1 ? 'thing' : 'things'} at home.`}
        </p>
      </header>

      {toCheck.length > 0 && (
        <section className="pantry__group" aria-label="Check what's left">
          <h2 className="label">Check what's left</h2>
          <p className="small muted">
            After cooking {[...new Set(toCheck.map((c) => c.dish.toLowerCase()))].join(' and ')}. How much is left?
          </p>
          <ul className="pantry__card">
            {toCheck.map((c) => {
              const amount = pantry[c.food]?.status === 'have' ? pantry[c.food].amount : undefined
              return (
                <li key={c.food} className="pantry-row">
                  <span className="pantry-row__text pantry-row__grow">
                    <span className="item">{c.name}</span>
                    {amount && <span className="small muted">About {amountInWords(amount)}?</span>}
                  </span>
                  <Button variant="small" onClick={() => answerCheck(c, 'finished')} aria-label={`${c.name}: finished`}>
                    Finished
                  </Button>
                  <Button variant="small" onClick={() => setChecking(c)} aria-label={`${c.name}: some left`}>
                    Some left
                  </Button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {undo.messages}

      {have.length === 0 && (
        <>
          <EmptyState
            icon={<JarIcon size={30} />}
            title="Your pantry is empty"
            actions={
              <>
                <Button onClick={() => setFilling(true)}>Fill in lots at once</Button>
                <Button onClick={() => setAddingOne(true)}>
                  <PlusIcon />
                  Add one thing
                </Button>
              </>
            }
          >
            That's fine. When you shop, the rice, spices and other cupboard things you tick off land here by themselves.
          </EmptyState>
          <InfoBox title="Why fill it in?">
            We won't put things you already have on your shopping list, and we'll pick recipes that use them up.
          </InfoBox>
        </>
      )}

      {pantryGroups.map((group) => {
        const inGroup = have.filter((i) => pantryGroup(i.key).id === group.id)
        if (!inGroup.length) return null
        return (
          <section key={group.id} className="pantry__group" aria-label={group.name}>
            <h2 className="label">{group.name}</h2>
            <ul className="pantry__card">
              {inGroup.map((item) => (
                <li key={item.key} className="pantry-row">
                  <button type="button" className="pantry-row__name" onClick={() => setOpen(item.key)} aria-label={`More about ${item.name}`}>
                    <span className="pantry-row__text">
                      <span className="item">{item.name}</span>
                      <span className="small muted">{item.amount ? `About ${amountInWords(item.amount)}` : 'Some'}</span>
                    </span>
                    {item.keepStocked && <Tag>Keep stocked</Tag>}
                  </button>
                  <Button variant="small" onClick={() => tapRanOut(item)} aria-label={`${item.name} ran out`}>
                    Ran out
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}

      {(have.length > 0 || addingOne) && (
        <section className="pantry__group" aria-label="Add more">
          <form className="pantry__add" onSubmit={onAdd}>
            <label className="visually-hidden" htmlFor="pantry-add">
              Add to your pantry
            </label>
            <input
              id="pantry-add"
              value={adding}
              onChange={(e) => setAdding(e.target.value)}
              placeholder="Add something, like rice"
              autoComplete="off"
              autoFocus={have.length === 0}
            />
            <Button variant="small" type="submit">
              Add
            </Button>
          </form>
          {have.length > 0 && (
            <button type="button" className="text-link pantry__fill" onClick={() => setFilling(true)}>
              Note what's in your cupboards
            </button>
          )}
        </section>
      )}

      {openItem && (
        <ItemSheet
          item={openItem}
          onClose={() => setOpen(null)}
          onRemoved={(item) =>
            undo.show({ title: `${item.name}: taken out`, text: "It's off your pantry.", onUndo: () => restore(item.key, item) })
          }
        />
      )}
      {ranOutItem && (
        <RanOutSheet item={ranOutItem} onPick={(onList) => markOut(ranOutItem, onList)} onClose={() => setRanOut(null)} />
      )}
      {checking && (
        <AmountSheet
          name={checking.name}
          label="How much is left?"
          action="Save"
          onSave={(amount) => answerCheck(checking, amount)}
          onClose={() => setChecking(null)}
        />
      )}
      {asking && (
        <AmountSheet
          name={asking}
          action="Add to pantry"
          onSave={(amount) => {
            addToPantry(asking, amount)
            setAsking(null)
            setAdding('')
          }}
          onClose={() => setAsking(null)}
        />
      )}
    </main>
  )
}

/** Tap an item's name: Keep this stocked, or take it out of the pantry (with Undo). */
function ItemSheet({
  item,
  onClose,
  onRemoved,
}: {
  item: PantryItem
  onClose: () => void
  onRemoved: (item: PantryItem) => void
}) {
  return (
    <BottomSheet
      title={item.name}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>Done</Button>
          <button
            type="button"
            className="text-link"
            onClick={() => {
              removeFromPantry(item.key)
              onClose()
              onRemoved(item)
            }}
          >
            Remove from pantry
          </button>
        </>
      }
    >
      <p className="small muted">
        {item.status === 'out' ? 'Ran out.' : item.amount ? `About ${amountInWords(item.amount)} at home.` : 'Some at home.'}
      </p>
      {item.status === 'have' && <AmountField name={item.name} amount={item.amount} onChange={(a) => setAmount(item.key, a)} />}
      <label className="switch-row">
        <span className="switch-row__text">
          <span className="item">Keep this stocked</span>
          <span className="small muted">When it runs out, it goes straight on your next list, plan or no plan.</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          className="switch"
          checked={item.keepStocked}
          onChange={(e) => setKeepStocked(item.key, e.target.checked)}
        />
      </label>
    </BottomSheet>
  )
}

/** Tapping Ran out asks when to buy it: now, or when a plan needs it. */
function RanOutSheet({ item, onPick, onClose }: { item: PantryItem; onPick: (onList: boolean) => void; onClose: () => void }) {
  return (
    <BottomSheet
      title={`Ran out of ${item.name.toLowerCase()}?`}
      label={`Ran out of ${item.name}`}
      onClose={onClose}
      actions={
        <>
          <Button variant="primary" onClick={() => onPick(true)}>
            Add to list now
          </Button>
          <Button onClick={() => onPick(false)}>When a plan needs it</Button>
          <button type="button" className="text-link" onClick={onClose}>
            Cancel
          </button>
        </>
      }
    >
      <p className="small muted">When do you want to buy more?</p>
    </BottomSheet>
  )
}

/** Adding by hand or from the cupboard chips: asks roughly how much. Left empty, it's saved as "some". */
function AmountSheet({
  name,
  label,
  action,
  onSave,
  onClose,
}: {
  name: string
  label?: string
  action: string
  onSave: (a: PantryAmount | undefined) => void
  onClose: () => void
}) {
  const [amount, setAmountHere] = useState<PantryAmount | undefined>()
  return (
    <BottomSheet
      title={name.charAt(0).toUpperCase() + name.slice(1)}
      label={`How much ${name}?`}
      onClose={onClose}
      actions={
        <>
          <Button variant="primary" onClick={() => onSave(amount)}>
            {action}
          </Button>
          <button type="button" className="text-link" onClick={onClose}>
            Cancel
          </button>
        </>
      }
    >
      <AmountField name={name} label={label} onChange={setAmountHere} />
      <p className="small muted">Roughly is fine. Leave it empty if you just have some.</p>
    </BottomSheet>
  )
}

/** "Note what's in your cupboards": tap what's there now; each one asks roughly how much. Optional, never part of getting started. */
function FillIn({ onDone }: { onDone: () => void }) {
  const pantry = usePantry()
  const has = (name: string) => pantry[pantryKey(name)]?.status === 'have'
  const [asking, setAsking] = useState<string | null>(null)

  return (
    <main className="screen pantry has-tab-bar">
      <header className="pantry__header">
        <h1 className="screen-title">What's in your kitchen right now?</h1>
        <p className="pantry__summary">Tap what you've got. You can say roughly how much, or just that you have some.</p>
      </header>
      {usualThings.map(({ group, names }) => (
        <section key={group} className="pantry__group" aria-label={group}>
          <h2 className="label">{group}</h2>
          <div className="pantry__chips">
            {names.map((name) => (
              <Chip
                key={name}
                picked={has(name)}
                onClick={() => (has(name) ? removeFromPantry(name) : setAsking(name))}
              >
                {name}
              </Chip>
            ))}
          </div>
        </section>
      ))}
      <div className="pantry__sticky">
        <Button variant="primary" onClick={onDone}>
          Done
        </Button>
      </div>
      {asking && (
        <AmountSheet
          name={asking}
          action="Add to pantry"
          onSave={(amount) => {
            addToPantry(asking, amount)
            setAsking(null)
          }}
          onClose={() => setAsking(null)}
        />
      )}
    </main>
  )
}
