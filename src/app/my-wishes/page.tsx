'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { useApi } from '@/hooks/useApi'
import { Header, PageHeader } from '@/components/layout/Header'
import { GiftForm, GiftCard, type GiftFormData } from '@/components/gifts'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Art } from '@/components/ui/art'
import { LoadingScreen } from '@/components/ui/loading-screen'
import { Busy } from '@/components/ui/busy'
import { useToast } from '@/components/ui/toast'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import type { Wish, SurpriseGift } from '@/types'

export default function MyWishesPage() {
  const router = useRouter()
  const { user, isLoading: authLoading, isAuthenticated } = useAuth()
  const { showToast } = useToast()
  const wishes = useApi<Wish[]>(isAuthenticated ? '/api/wishes' : null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Wish | null>(null)
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState<Wish | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => { if (!authLoading && !isAuthenticated) router.push('/') }, [authLoading, isAuthenticated, router])

  const closeForm = () => { if (!saving) { setFormOpen(false); setEditing(null) } }

  const save = async (data: GiftFormData) => {
    setSaving(true)
    try {
      const response = await fetch('/api/wishes', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing ? { id: editing.id, ...data, priority: data.priority ?? editing.priority } : { ...data, priority: data.priority ?? 2 }),
      })
      const result = await response.json()
      if (!result.success) throw new Error(result.error || (editing ? 'Error al actualizar el deseo' : 'Error al crear el deseo'))
      wishes.mutate(prev => editing ? (prev ?? []).map(w => w.id === editing.id ? result.data : w) : [result.data, ...(prev ?? [])])
      showToast(editing ? 'Deseo actualizado correctamente' : 'Deseo añadido a tu carta', 'success')
      if (result.notification_warning) showToast(result.notification_warning, 'warning')
      setFormOpen(false); setEditing(null)
    } finally { setSaving(false) }
  }

  const remove = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      const result = await fetch(`/api/wishes?id=${toDelete.id}`, { method: 'DELETE' }).then(r => r.json())
      if (!result.success) throw new Error(result.error)
      wishes.mutate(prev => (prev ?? []).filter(w => w.id !== toDelete.id))
      showToast('Deseo eliminado de tu carta', 'success')
      setToDelete(null)
    } catch (e) { showToast(e instanceof Error && e.message ? e.message : 'Error al eliminar el deseo', 'error') }
    finally { setDeleting(false) }
  }

  if (authLoading) return <LoadingScreen />
  if (!isAuthenticated) return null
  const list = wishes.data ?? []

  return (
    <div className="min-h-dvh">
      <Header />
      <main id="main-content" className="page page-narrow">
        <PageHeader title="Mi carta" subtitle={`Lo que te gustaría recibir esta Navidad, ${user?.name}.`} back="/dashboard" help="/help#carta">
          <Button className="hidden lg:inline-flex" onClick={() => setFormOpen(true)}>Añadir deseo</Button>
        </PageHeader>

        {wishes.loading ? (
          <Busy title="Cargando tu carta…" detail="Un momento: traemos tus deseos" />
        ) : wishes.error ? (
          <div role="alert" className="form-alert">{wishes.error} <button className="font-semibold underline" onClick={wishes.reload}>Reintentar</button></div>
        ) : list.length === 0 ? (
          <div className="surface flex flex-col items-center px-6 py-10 text-center">
            <Art name="buzon-vacio" size={96} />
            <p className="mt-3 font-display text-xl font-semibold text-christmas-green-dark">Tu carta está vacía</p>
            <p className="mt-1 max-w-xs text-sm text-muted">Añade tu primer deseo y tu familia lo verá en tu carta.</p>
            <Button className="mt-5" onClick={() => setFormOpen(true)}>Escribir mi primer deseo</Button>
          </div>
        ) : (
          <>
            <h2 className="section-title"><Art name="regalo" size={30} />Mis deseos<span className="count">{list.length}</span></h2>
            <div className="space-y-3">
              {list.map(wish => (
                <GiftCard key={wish.id} gift={wish} type="wish" isOwner
                  onEdit={(g: Wish | SurpriseGift) => { setEditing(g as Wish); setFormOpen(true) }}
                  onDelete={(g: Wish | SurpriseGift) => setToDelete(g as Wish)}
                  isLoading={saving || deleting} />
              ))}
            </div>
          </>
        )}

        <p className="mt-5 flex items-center justify-center gap-2 text-center text-sm text-muted"><Art name="secreto" size={22} />Nunca verás quién te regala cada cosa.</p>
      </main>

      <button type="button" className="fab" onClick={() => setFormOpen(true)}>
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M11 4v14M4 11h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        Añadir deseo
      </button>

      <Modal isOpen={formOpen} onClose={closeForm} preventClose={saving} title={editing ? 'Editar deseo' : 'Nuevo deseo'} art="carta">
        <GiftForm
          key={editing?.id ?? 'new'}
          mode="wish"
          initialData={editing ? { title: editing.title, description: editing.description || '', url: editing.url || '', priority: editing.priority } : undefined}
          onSubmit={save}
          onCancel={closeForm}
          isLoading={saving}
        />
      </Modal>

      {saving && <Busy overlay title={editing ? 'Guardando los cambios…' : 'Añadiendo a tu carta…'} detail="Buscamos también la foto del producto" />}
      {deleting && <Busy overlay title="Eliminando el deseo…" detail={toDelete?.title} />}

      <ConfirmModal
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
        title="Eliminar deseo"
        message={`¿Seguro que quieres eliminar "${toDelete?.title}" de tu carta?`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        variant="danger"
        loading={deleting}
      />
    </div>
  )
}
