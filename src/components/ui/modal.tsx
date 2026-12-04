'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { Art, type ArtName } from './art'
import { cn } from '@/lib/utils'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  art?: ArtName
  className?: string
  preventClose?: boolean
  size?: 'md' | 'lg'
}

/** Bottom sheet on phones, centered dialog from 640 px. Escape, backdrop and ✕ close it unless busy. */
export function Modal({ isOpen, onClose, title, children, footer, art, className, preventClose = false, size = 'md' }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialogFocus(isOpen, ref)
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !preventClose) onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen, preventClose, onClose])
  if (!isOpen) return null
  return (
    <div className="dialog-root" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="dialog-backdrop" onClick={preventClose ? undefined : onClose} />
      <div ref={ref} tabIndex={-1} className={cn('dialog-panel', size === 'lg' && 'dialog-lg', className)}>
        <div className="dialog-head">
          {art && <Art name={art} size={44} />}
          <h2 id={titleId}>{title}</h2>
          {!preventClose && (
            <button type="button" onClick={onClose} className="icon-btn -mr-2" aria-label="Cerrar">
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
          )}
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-foot">{footer}</div>}
      </div>
    </div>
  )
}
