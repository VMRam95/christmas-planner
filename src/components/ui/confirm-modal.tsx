'use client'

import { Modal } from './modal'
import { Button } from './button'

interface ConfirmModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  variant?: 'default' | 'danger'
  loading?: boolean
}

export function ConfirmModal({ isOpen, onClose, onConfirm, title, message, confirmText = 'Confirmar', cancelText = 'Cancelar', variant = 'default', loading = false }: ConfirmModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      art={variant === 'danger' ? 'eliminar' : undefined}
      preventClose={loading}
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={loading}>{cancelText}</Button>
        <Button variant={variant === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} disabled={loading}>{loading ? 'Procesando...' : confirmText}</Button>
      </>}
    >
      <p className="text-muted">{message}</p>
    </Modal>
  )
}
