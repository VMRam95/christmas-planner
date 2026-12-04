'use client'

import { useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { GiftForm, type GiftFormData } from './GiftForm'
import type { User } from '@/types'

type Props = {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  /** Fixed recipient (their letter) or a list to choose from (home). */
  recipient?: Pick<User, 'id' | 'name'>
  recipients?: User[]
}

export function SurpriseGiftModal({ isOpen, onClose, onSuccess, recipient, recipients }: Props) {
  const [loading, setLoading] = useState(false)
  const submit = async (data: GiftFormData) => {
    setLoading(true)
    try {
      const response = await fetch('/api/surprise-gifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipient_id: recipient?.id ?? data.recipient_id, title: data.title, description: data.description || undefined, url: data.url || undefined }),
      })
      const result = await response.json().catch(() => null)
      if (!result?.success) throw new Error(result?.error || 'Error al crear el regalo')
      onSuccess()
      onClose()
    } finally { setLoading(false) }
  }
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={recipient ? `Regalo sorpresa para ${recipient.name}` : 'Crear regalo sorpresa'} art="regalo" preventClose={loading}>
      <p className="mb-4 text-sm text-muted">Algo que no está en su carta. Solo lo verá el resto de la familia, nunca quien lo recibe.</p>
      <GiftForm key={String(isOpen)} mode="surprise" recipients={recipient ? undefined : recipients} onSubmit={submit} onCancel={onClose} isLoading={loading} />
    </Modal>
  )
}
