import { createElement, useCallback, useRef, useState, type ReactNode } from 'react'
import { UndoMessages, type Shown } from './UndoToast'

/** How long an Undo message stays before it leaves by itself. */
export const UNDO_TIME = 5000

export type UndoMessage = {
  /** What happened: "Milk: ran out". */
  title: string
  /** What it changed: "It's on your shopping list now." */
  text?: ReactNode
  /** Puts it back as it was. */
  onUndo: () => void
}

/**
 * Undo messages for one screen: show() adds one for each change, at the top, and each leaves by
 * itself after 5 seconds. Pass `only: true` when Undo can only put back the latest change
 * (home's plan): that one replaces any still showing.
 */
export function useUndoMessages() {
  const [shown, setShown] = useState<Shown[]>([])
  const next = useRef(0)
  const show = useCallback((message: UndoMessage, { only = false } = {}) => {
    const id = ++next.current
    // At most 3 at once: the oldest goes first.
    setShown((all) => [...(only ? [] : all), { ...message, id }].slice(-3))
  }, [])
  const hide = useCallback((id: number) => setShown((all) => all.filter((m) => m.id !== id)), [])
  const clear = useCallback(() => setShown([]), [])
  const messages = createElement(UndoMessages, { shown, onHide: hide })
  return { show, clear, messages }
}

