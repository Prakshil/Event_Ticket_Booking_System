import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react'

interface DialogProps {
  open: boolean
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

/**
 * Built on the native `<dialog>` element: `showModal()` gives focus trapping, Esc-to-close
 * and an inert background for free, so there is no hand-written focus management to get
 * wrong. React still owns the `open` state, so Esc is mirrored back through `onClose`.
 */
export function Dialog({ open, title, description, onClose, children, footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (dialog === null) return

    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    const dialog = ref.current
    if (dialog === null) return

    const handleCancel = (event: Event) => {
      event.preventDefault()
      onClose()
    }

    dialog.addEventListener('cancel', handleCancel)
    return () => dialog.removeEventListener('cancel', handleCancel)
  }, [onClose])

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    // Only a click on the backdrop itself closes; clicks inside the panel bubble up with
    // a different target.
    if (event.target === ref.current) onClose()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClick={handleClick}
      className="w-[min(30rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    >
      <div className="space-y-5 p-6">
        <div className="space-y-1">
          <h2 id={titleId} className="text-lg font-semibold tracking-tight">
            {title}
          </h2>
          {description === undefined ? null : (
            <p className="text-sm text-slate-600">{description}</p>
          )}
        </div>

        <div className="space-y-4">{children}</div>

        {footer === undefined ? null : (
          <div className="flex flex-wrap justify-end gap-2 pt-1">{footer}</div>
        )}
      </div>
    </dialog>
  )
}
