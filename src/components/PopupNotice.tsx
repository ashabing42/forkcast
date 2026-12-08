import { useId, type ReactNode } from 'react'
import { BowlIcon } from './icons'
import { useModal } from './useModal'
import './PopupNotice.css'

type PopupNoticeProps = {
  /** In the handwritten face: "Your sample plan". */
  title: string
  /** Esc calls this. Leave it out when one of the buttons must be picked. */
  onClose?: () => void
  /** One short paragraph. */
  children: ReactNode
  /** The buttons: one coral, the rest outline. */
  actions: ReactNode
}

/**
 * A card in front of the app, with the screen greyed out behind it: the Forkcast plate logo on a
 * gingham top, a title, a few lines and the buttons. Only for rare moments outside the everyday
 * flow, like the end of getting started. Never for problems, tips or "done" messages.
 */
export function PopupNotice({ title, onClose, children, actions }: PopupNoticeProps) {
  const titleId = useId()
  const card = useModal(onClose ?? (() => {}))
  return (
    <div className="popup-backdrop">
      <div ref={card} className="popup" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <div className="popup__gingham" aria-hidden="true">
          <span className="popup__plate">
            <span className="popup__bowl">
              <BowlIcon size={34} strokeWidth={2.2} />
            </span>
          </span>
        </div>
        <div className="popup__body">
          <h2 className="popup__title" id={titleId}>
            {title}
          </h2>
          <div className="popup__text">{children}</div>
          <div className="popup__actions">{actions}</div>
        </div>
      </div>
    </div>
  )
}
