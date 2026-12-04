import { useState, type FormEvent } from 'react'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { StickyNote } from '../components/StickyNote'
import { Tag } from '../components/Tag'
import {
  addToPantry,
  amountInWords,
  amountUnits,
  haveIt,
  likelyUnit,
  setAmount,
  toAmount,
  type AmountUnitId,
  type PantryAmount,
  pantryGroup,
  pantryGroups,
  pantryKey,
  removeFromPantry,
  restore,
  runOut,
  setKeepStocked,
  setOnList,
  usePantry,
  usualThings,
  type PantryItem,
} from '../data/pantry'
import { Link } from '../navigation/Link'
import './Pantry.css'

const byName = (a: PantryItem, b: PantryItem) => a.name.localeCompare(b.name)

/** What's at home. Mark what's ran out; the shopping list follows (PRD 3.5). */
export function Pantry() {
  const pantry = usePantry()
  const [filling, setFilling] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [undo, setUndo] = useState<{ item: PantryItem; onList: boolean } | null>(null)
  const [adding, setAdding] = useState('')
  const [asking, setAsking] = useState<string | null>(null)
  const [ranOut, setRanOut] = useState<string | null>(null)

  if (filling) return <FillIn onDone={() => setFilling(false)} />

  const items = Object.values(pantry)
  const have = items.filter((i) => i.status === 'have').sort(byName)
  const out = items.filter((i) => i.status === 'out').sort(byName)
  const openItem = open ? pantry[open] : undefined

  const ranOutItem = ranOut ? pantry[ranOut] : undefined

  /** Keep stocked things always go on the list, so there's nothing to ask. */
  const tapRanOut = (item: PantryItem) => {
    if (item.keepStocked) markOut(item, true)
    else setRanOut(item.key)
  }
  const markOut = (item: PantryItem, onList: boolean) => {
    setUndo({ item, onList: onList || item.keepStocked })
    runOut(item.key, onList)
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
          {items.length === 0
            ? 'Nothing here yet.'
            : `${have.length} ${have.length === 1 ? 'thing' : 'things'} at home${out.length ? `, ${out.length} ran out` : ''}.`}
        </p>
      </header>

      {undo && (
        <div className="pantry__done" role="status">
          <div>
            <p className="pantry__done-title">{undo.item.name}: ran out</p>
            <p className="small">
              {undo.onList ? "It's on your shopping list now." : 'It goes on your shopping list when a plan needs it.'}
            </p>
          </div>
          <Button
            variant="small"
            onClick={() => {
              restore(undo.item.key, undo.item)
              setUndo(null)
            }}
          >
            Undo
          </Button>
        </div>
      )}

      {items.length === 0 && (
        <>
          <StickyNote title="Your pantry fills itself in" tilt="left">
            When your shopping list asks about rice or spices, tap Have it and they land here. Or add what you usually have now.
          </StickyNote>
          <Button variant="primary" onClick={() => setFilling(true)}>
            Fill in lots at once
          </Button>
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
                      {item.amount && <span className="small muted">About {amountInWords(item.amount)}</span>}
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

      {items.length > 0 && (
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
            />
            <Button variant="small" type="submit">
              Add
            </Button>
          </form>
          <button type="button" className="text-link pantry__fill" onClick={() => setFilling(true)}>
            Fill in lots at once
          </button>
        </section>
      )}

      {out.length > 0 && (
        <section className="pantry__group" aria-label="Ran out">
          <h2 className="label">Ran out</h2>
          <p className="small muted">These go back on your list when a plan needs them.</p>
          <ul className="pantry__out">
            {out.map((item) => (
              <li key={item.key} className="pantry-out">
                <div className="pantry-out__text">
                  <button type="button" className="pantry-row__name" onClick={() => setOpen(item.key)} aria-label={`More about ${item.name}`}>
                    <span className="item">{item.name}</span>
                  </button>
                  {item.keepStocked ? (
                    <Tag tone="coral">On your list: Keep stocked</Tag>
                  ) : item.onList ? (
                    <Tag tone="coral">On your list</Tag>
                  ) : null}
                </div>
                <div className="pantry-out__actions">
                  <Button variant="small" onClick={() => haveIt(item.key)} aria-label={`Got more ${item.name}`}>
                    Got more
                  </Button>
                  {!item.keepStocked && (
                    <Button variant="small" onClick={() => setOnList(item.key, !item.onList)} aria-label={`${item.onList ? 'Take' : 'Add'} ${item.name} ${item.onList ? 'off' : 'to'} list`}>
                      {item.onList ? 'Take off list' : 'Add to list'}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className="small muted">
            Bought something? Tick it on your <Link to="list">shopping list</Link> and it comes back here.
          </p>
        </section>
      )}

      {openItem && <ItemSheet item={openItem} onClose={() => setOpen(null)} />}
      {ranOutItem && (
        <RanOutSheet item={ranOutItem} onPick={(onList) => markOut(ranOutItem, onList)} onClose={() => setRanOut(null)} />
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

/** Tap an item's name: Keep this stocked, or take it out of the pantry. */
function ItemSheet({ item, onClose }: { item: PantryItem; onClose: () => void }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={item.name} onClick={(e) => e.stopPropagation()}>
        <span className="sheet__handle" aria-hidden="true" />
        <h2 className="sheet__title">{item.name}</h2>
        <p className="small muted">
          {item.status === 'out' ? 'Ran out.' : item.amount ? `About ${amountInWords(item.amount)} at home.` : 'At home.'}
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
        <div className="sheet__actions">
          <Button onClick={onClose}>Done</Button>
          <button
            type="button"
            className="text-link"
            onClick={() => {
              removeFromPantry(item.key)
              onClose()
            }}
          >
            Remove from pantry
          </button>
        </div>
      </div>
    </div>
  )
}

/** Tapping Ran out asks when to buy it: now, or when a plan needs it. */
function RanOutSheet({ item, onPick, onClose }: { item: PantryItem; onPick: (onList: boolean) => void; onClose: () => void }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`Ran out of ${item.name}`} onClick={(e) => e.stopPropagation()}>
        <span className="sheet__handle" aria-hidden="true" />
        <h2 className="sheet__title">Ran out of {item.name.toLowerCase()}?</h2>
        <p className="small muted">When do you want to buy more?</p>
        <div className="sheet__actions">
          <Button variant="primary" onClick={() => onPick(true)}>
            Add to list now
          </Button>
          <Button onClick={() => onPick(false)}>When a plan needs it</Button>
          <button type="button" className="text-link" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

/** How much do you have? A number and a unit. Optional: spices don't need one. */
function AmountField({ name, amount, onChange }: { name: string; amount?: PantryAmount; onChange: (a: PantryAmount | undefined) => void }) {
  const start = amount ? (amount.unit === 'count' ? 'count' : amount.unit) : likelyUnit(name)
  const [unit, setUnit] = useState<AmountUnitId>(start)
  const [value, setValue] = useState(amount ? String(amount.value) : '')
  const update = (v: string, u: AmountUnitId) => onChange(toAmount(Number(v.replace(',', '.')), u))
  return (
    <div className="amount-field">
      <label className="item" htmlFor="pantry-amount">
        How much do you have?
      </label>
      <div className="amount-field__row">
        <input
          id="pantry-amount"
          inputMode="decimal"
          value={value}
          placeholder="About…"
          autoComplete="off"
          onChange={(e) => {
            setValue(e.target.value)
            update(e.target.value, unit)
          }}
        />
      </div>
      <div className="pantry__chips" role="group" aria-label="Unit">
        {amountUnits.map((u) => (
          <Chip
            key={u.id}
            picked={unit === u.id}
            onClick={() => {
              setUnit(u.id)
              update(value, u.id)
            }}
          >
            {u.name}
          </Chip>
        ))}
      </div>
    </div>
  )
}

/** Adding by hand: asks roughly how much, or you can skip it. */
function AmountSheet({
  name,
  action,
  onSave,
  onClose,
}: {
  name: string
  action: string
  onSave: (a: PantryAmount | undefined) => void
  onClose: () => void
}) {
  const [amount, setAmountHere] = useState<PantryAmount | undefined>()
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`How much ${name}?`} onClick={(e) => e.stopPropagation()}>
        <span className="sheet__handle" aria-hidden="true" />
        <h2 className="sheet__title">{name.charAt(0).toUpperCase() + name.slice(1)}</h2>
        <AmountField name={name} onChange={setAmountHere} />
        <p className="small muted">Roughly is fine. The list uses it to see if you have enough.</p>
        <div className="sheet__actions">
          <Button variant="primary" onClick={() => onSave(amount)} disabled={!amount}>
            {action}
          </Button>
          <button type="button" className="text-link" onClick={() => onSave(undefined)}>
            Skip, I just have some
          </button>
        </div>
      </div>
    </div>
  )
}

/** "Fill in lots at once": tap what you usually have. Optional, never part of getting started. */
function FillIn({ onDone }: { onDone: () => void }) {
  const pantry = usePantry()
  const has = (name: string) => pantry[pantryKey(name)]?.status === 'have'

  return (
    <main className="screen pantry has-tab-bar">
      <header className="pantry__header">
        <h1 className="screen-title">What do you usually have?</h1>
        <p className="pantry__summary">Tap everything in your kitchen right now. You can change it any time.</p>
      </header>
      {usualThings.map(({ group, names }) => (
        <section key={group} className="pantry__group" aria-label={group}>
          <h2 className="label">{group}</h2>
          <div className="pantry__chips">
            {names.map((name) => (
              <Chip
                key={name}
                picked={has(name)}
                onClick={() => (has(name) ? removeFromPantry(name) : haveIt(name))}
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
    </main>
  )
}
