import type { ReactNode } from 'react'
import { TickIcon } from './icons'
import './ShoppingRow.css'

type ShoppingRowProps = {
  name: string
  /** Second line: the amount, then which recipes need it. */
  detail?: string
  /** A pantry note under it, like "You marked this as run out". */
  note?: string
  /** With onTick, the row has a box to tick it off. Without, it just shows the item (and any buttons). */
  ticked?: boolean
  onTick?: () => void
  /** Buttons for this item, like "Have it" or "Remove". */
  children?: ReactNode
  /** Shopping mode: bigger rows, easier to hit with a trolley in the other hand. */
  big?: boolean
  /** The button sits on the right of the name (a small icon button), not under it. */
  side?: boolean
}

/** One thing to buy. Tap anywhere on the row to tick it off; tap again to put it back. */
export function ShoppingRow({ name, detail, note, ticked = false, onTick, children, big = false, side = false }: ShoppingRowProps) {
  const text = (
    <span className="shopping-row__text">
      <span className="shopping-row__name">{name}</span>
      {detail && <span className="shopping-row__detail">{detail}</span>}
      {note && <span className="shopping-row__note">{note}</span>}
    </span>
  )
  return (
    <li className={['shopping-row', ticked && 'shopping-row--ticked', big && 'shopping-row--big', side && 'shopping-row--side'].filter(Boolean).join(' ')}>
      {onTick ? (
        <label className="shopping-row__tick">
          <input type="checkbox" checked={ticked} onChange={onTick} />
          <span className="shopping-row__box" aria-hidden="true">
            {ticked && <TickIcon size={big ? 22 : 18} strokeWidth={2.6} />}
          </span>
          {text}
        </label>
      ) : (
        text
      )}
      {children && <span className="shopping-row__actions">{children}</span>}
    </li>
  )
}
