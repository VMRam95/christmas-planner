'use client'

import { useId, useState } from 'react'
import { giftError } from '@/lib/validation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Art } from '@/components/ui/art'
import type { User } from '@/types'

export type GiftFormData = { title: string; description: string; url: string; priority?: number; recipient_id?: string }

type GiftFormProps = {
  initialData?: GiftFormData
  mode?: 'wish' | 'surprise'
  /** Surprise gifts without a fixed recipient choose one here. */
  recipients?: User[]
  onSubmit: (data: GiftFormData) => Promise<void>
  onCancel?: () => void
  isLoading?: boolean
}

const PRIORITIES = [
  { value: 1, label: 'Baja', art: 'prioridad-baja' },
  { value: 2, label: 'Media', art: 'prioridad-media' },
  { value: 3, label: 'Alta', art: 'prioridad-alta' },
] as const

export function GiftForm({ initialData, mode = 'wish', recipients, onSubmit, onCancel, isLoading = false }: GiftFormProps) {
  const ids = useId()
  const [title, setTitle] = useState(initialData?.title || '')
  const [description, setDescription] = useState(initialData?.description || '')
  const [url, setUrl] = useState(initialData?.url || '')
  const [priority, setPriority] = useState<number>(initialData?.priority || 2)
  const [recipientId, setRecipientId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const isEditing = !!initialData

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const validationError = giftError({ title, description, url, priority }, false, mode === 'wish')
    if (validationError) { setError(validationError); return }
    if (!title.trim()) { setError('El título es requerido'); return }
    if (recipients && !recipientId) { setError('Debes seleccionar un destinatario'); return }
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        url: url.trim(),
        ...(mode === 'wish' && { priority }),
        ...(recipients && { recipient_id: recipientId }),
      })
      if (!isEditing) { setTitle(''); setDescription(''); setUrl(''); setPriority(2); setRecipientId('') }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al guardar')
    }
  }

  // noValidate: our Spanish messages replace the browser bubbles, whose language depends on the browser.
  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && <p role="alert" className="form-alert">{error}</p>}
      {recipients && (
        <div>
          <label htmlFor={ids + 'r'} className="field-label">Para quién</label>
          <select id={ids + 'r'} className="field" value={recipientId} onChange={(e) => setRecipientId(e.target.value)} disabled={isLoading} required>
            <option value="">Selecciona un destinatario</option>
            {recipients.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      )}
      <Input
        label={mode === 'wish' ? '¿Qué te gustaría recibir?' : '¿Qué vas a regalar?'}
        placeholder={mode === 'wish' ? 'Ej: Auriculares Bluetooth' : 'Ej: Libro de cocina'}
        maxLength={120}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        disabled={isLoading}
      />
      <div>
        <label htmlFor={ids + 'd'} className="field-label">Descripción (opcional)</label>
        <textarea id={ids + 'd'} className="field" placeholder="Añade detalles: talla, color, marca, modelo…" maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} rows={3} disabled={isLoading} />
      </div>
      <Input
        label={mode === 'wish' ? 'Enlace del producto' : 'Enlace (opcional)'}
        type="url"
        inputMode="url"
        placeholder="https://tienda.com/producto"
        maxLength={2048}
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        required={mode === 'wish'}
        disabled={isLoading}
      />
      {mode === 'wish' && (
        <fieldset>
          <legend className="field-label">Prioridad</legend>
          <div className="grid grid-cols-3 gap-2">
            {PRIORITIES.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPriority(opt.value)}
                aria-pressed={priority === opt.value}
                disabled={isLoading}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border text-sm font-semibold transition-[background-color,border-color,transform] duration-150 active:scale-[.97] ${priority === opt.value ? 'border-christmas-green bg-[var(--green-tint)] text-christmas-green-dark' : 'border-border bg-[var(--surface-2)] text-muted hover:border-christmas-green/40'}`}
              >
                <Art name={opt.art} size={28} />
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>Cancelar</Button>}
        <Button type="submit" isLoading={isLoading}>
          {isEditing ? 'Guardar cambios' : mode === 'wish' ? 'Añadir a mi carta' : 'Crear regalo'}
        </Button>
      </div>
    </form>
  )
}
