import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/cn'
import { useLockBody } from '@/lib/hooks'

interface OverlayProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  footer?: ReactNode
  className?: string
}

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
}

function useFocusOnOpen(open: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (open) ref.current?.focus()
  }, [open])
  return ref
}

/** Side panel; slides from the inline-end edge (right in LTR, left in RTL). */
export function Drawer({ open, onClose, title, children, footer, className, side = 'end' }: OverlayProps & { side?: 'start' | 'end' }) {
  const { t } = useTranslation()
  useLockBody(open)
  useEscape(open, onClose)
  const ref = useFocusOnOpen(open)
  const hidden = side === 'end' ? 'ltr:translate-x-full rtl:-translate-x-full' : 'ltr:-translate-x-full rtl:translate-x-full'

  return createPortal(
    <div className={cn('fixed inset-0 z-50', !open && 'pointer-events-none')} aria-hidden={!open}>
      <div
        className={cn('absolute inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')}
        onClick={onClose}
      />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className={cn(
          'absolute top-0 bottom-0 flex w-full max-w-md flex-col bg-bg shadow-2xl outline-none transition-transform duration-300 ease-out',
          side === 'end' ? 'end-0' : 'start-0',
          open ? 'translate-x-0' : hidden,
          className,
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-xl">{title}</h2>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-sand" aria-label={t('common.close')}>
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-line p-5">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Modal({ open, onClose, title, children, className }: OverlayProps) {
  const { t } = useTranslation()
  useLockBody(open)
  useEscape(open, onClose)
  const ref = useFocusOnOpen(open)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px] animate-fade-up" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className={cn(
          'relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-bg p-6 shadow-2xl outline-none animate-fade-up sm:rounded-3xl',
          className,
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          {title && <h2 className="font-display text-2xl">{title}</h2>}
          <button onClick={onClose} className="-m-2 ms-auto rounded-full p-2 hover:bg-sand" aria-label={t('common.close')}>
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
