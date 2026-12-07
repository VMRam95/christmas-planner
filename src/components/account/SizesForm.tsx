'use client'
import { useId, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { useToast } from '@/components/ui/toast'
import { SIZE_FIELDS, sizesError, type SizeKey, type Sizes } from '@/lib/validation'
import type { User } from '@/types'

const SUGGESTIONS: Record<SizeKey, string[]> = {
  shoe_size: ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46'],
  top_size: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  bottom_size: ['34', '36', '38', '40', '42', '44', '46', '48', 'XS', 'S', 'M', 'L', 'XL'],
}

/** Shoe, top and bottom sizes. Remount it with a key when the saved sizes change. */
export function SizesForm({ user, refresh, submitLabel = 'Guardar tallas' }: { user: User; refresh: () => Promise<void>; submitLabel?: string }) {
  const id = useId()
  const [sizes, setSizes] = useState(() => Object.fromEntries(SIZE_FIELDS.map(f => [f.key, user[f.key] ?? ''])) as Sizes)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { showToast } = useToast()
  const changed = SIZE_FIELDS.some(f => sizes[f.key].trim() !== (user[f.key] ?? ''))
  async function save(e: React.FormEvent) {
    e.preventDefault()
    const invalid = sizesError(sizes)
    if (invalid) { setError(invalid); return }
    setSaving(true)
    try {
      const result = await fetch('/api/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sizes) }).then(r => r.json())
      if (!result.success) throw new Error(result.error)
      showToast('Tallas guardadas', 'success')
      await refresh()
    } catch (e) { setError(e instanceof Error && e.message ? e.message : 'No se pudieron guardar las tallas') }
    finally { setSaving(false) }
  }
  return <form onSubmit={save} noValidate className="space-y-4">
    <div className="grid gap-4 sm:grid-cols-3">
      {SIZE_FIELDS.map(f => <div key={f.key}>
        <Input id={`${id}-${f.key}`} label={f.label} required maxLength={20} placeholder={f.placeholder} autoComplete="off" list={`${id}-${f.key}-list`}
          value={sizes[f.key]} onChange={e => { setSizes({ ...sizes, [f.key]: e.target.value }); setError('') }} disabled={saving} />
        <datalist id={`${id}-${f.key}-list`}>{SUGGESTIONS[f.key].map(v => <option key={v} value={v} />)}</datalist>
      </div>)}
    </div>
    {error && <p role="alert" className="form-alert">{error}</p>}
    <Button type="submit" isLoading={saving} disabled={!changed} className="w-full sm:w-auto">{submitLabel}</Button>
  </form>
}

/** Members without their sizes cannot use the app until they fill them in. */
export function SizesGate({ user, refresh, logout }: { user: User; refresh: () => Promise<void>; logout: () => void }) {
  return <Modal isOpen preventClose onClose={() => {}} title="Tus tallas" art="regalo">
    <p className="mb-4 text-sm text-muted">Para que tu familia acierte con la ropa y el calzado, indica tus tallas. Las verán en tu carta y puedes cambiarlas cuando quieras en Mi cuenta.</p>
    <SizesForm user={user} refresh={refresh} submitLabel="Guardar y continuar" />
    <button type="button" onClick={logout} className="mt-3 min-h-11 w-full rounded-full text-sm font-semibold text-muted hover:bg-[var(--surface-2)] sm:w-auto sm:px-4">Salir</button>
  </Modal>
}

export const sizesKey = (user: User) => SIZE_FIELDS.map(f => user[f.key] ?? '').join('|')
