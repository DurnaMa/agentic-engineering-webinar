import { useEffect, useId, useRef, type ReactNode, type SyntheticEvent } from 'react'
import './Modal.scss'

interface ModalProps {
  open: boolean
  title: string
  /** Called on Escape. Omit to make the dialog non-dismissable. */
  onClose?: () => void
  children: ReactNode
}

/** Native modal <dialog>: focus trap, inert background and Escape handling come for free. */
export function Modal({ open, title, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const handleCancel = (event: SyntheticEvent) => {
    event.preventDefault()
    onClose?.()
  }

  return (
    <dialog ref={dialogRef} className="modal" aria-labelledby={titleId} onCancel={handleCancel}>
      {open && (
        <div className="modal__content">
          <h2 id={titleId} className="modal__title">
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  )
}
