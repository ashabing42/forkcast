import { useState, type FormEvent } from 'react'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { StickyNote } from '../components/StickyNote'
import { Tag } from '../components/Tag'
import {
  haveIt,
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

/** What's at home. Mark what's run out in one tap; the shopping list follows (PRD 3.5). */
export function Pantry() {
  const pantry = usePantry()
  const [filling, setFilling] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [undo, setUndo] = useState<{ item: PantryItem } | null>(null)
  const [adding, setAdding] = useState('')

  if (filling) return <FillIn onDone={() => setFilling(false)} />

  const items = Object.values(pantry)
  const have = items.filter((i) => i.status === 'have').sort(byName)
  const out = items.filter((i) => i.status === 'out').sort(byName)
  const openItem = open ? pantry[open] : undefined

  const markOut = (item: PantryItem) => {
    setUndo({ item })
    runOut(item.key)
  }

  const onAdd = (e: FormEvent) => {
    e.preventDefault()
    const name = adding.trim()
    if (!name) return
    haveIt(name)
    setAdding('')
  }

  return (
    <main className="screen pantry has-tab-bar">
      <header className="pantry__header">
        <h1 className="screen-title">Pantry</h1>
        <p className="pantry__summary">
          {items.length === 0
            ? 'Nothing here yet.'
            : `${have.length} ${have.length === 1 ? 'thing' : 'things'} at home${out.length ? `, ${out.length} run out` : ''}.`}
        </p>
      </header>

      {undo && (
        <div className="pantry__done" role="status">
          <div>
            <p className="pantry__done-title">{undo.item.name} marked as run out</p>
            <p className="small">
              {undo.item.keepStocked
                ? "It's on your next shopping list."
                : 'It goes on your shopping list when a plan needs it.'}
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
                    <span className="item">{item.name}</span>
                    {item.keepStocked && <Tag>Keep stocked</Tag>}
                  </button>
                  <Button variant="small" onClick={() => markOut(item)} aria-label={`${item.name} has run out`}>
                    Run out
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
        <section className="pantry__group" aria-label="Run out">
          <h2 className="label">Run out</h2>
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
        <p className="small muted">{item.status === 'out' ? 'Run out.' : 'At home.'}</p>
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
