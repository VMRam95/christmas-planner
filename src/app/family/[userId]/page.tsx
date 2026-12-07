'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { useApi } from '@/hooks/useApi'
import { Header, PageHeader } from '@/components/layout/Header'
import { GiftCard, SurpriseGiftModal } from '@/components/gifts'
import { MemberAvatar } from '@/components/ui/member-avatar'
import { Art } from '@/components/ui/art'
import { LoadingScreen } from '@/components/ui/loading-screen'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { useToast } from '@/components/ui/toast'
import { SIZE_FIELDS, hasSizes } from '@/lib/validation'
import type { User, Wish, WishWithAssignment, SurpriseGift } from '@/types'

type WishAssignment = { wish_id: string; assigned_by: string | null }

export default function FamilyMemberPage() {
  const router = useRouter()
  const userId = useParams().userId as string
  const { user: currentUser, isLoading: authLoading, isAuthenticated } = useAuth()
  const { showToast } = useToast()
  const ready = isAuthenticated && !!currentUser && currentUser.id !== userId
  const members = useApi<User[]>(ready ? '/api/users' : null)
  const wishesApi = useApi<Wish[]>(ready ? `/api/wishes?user_id=${userId}` : null)
  const wishIds = wishesApi.data?.map(w => w.id).join(',')
  // Masked server-side: another giver only appears as 'reserved'.
  const assignApi = useApi<WishAssignment[]>(wishIds ? `/api/wishes/assignments?wish_ids=${wishIds}` : null)
  const surprisesApi = useApi<SurpriseGift[]>(ready ? `/api/surprise-gifts?recipient_id=${userId}` : null)
  const [showAssigned, setShowAssigned] = useState(false)
  const [busy, setBusy] = useState(false)
  const [creating, setCreating] = useState(false)
  const [toDelete, setToDelete] = useState<SurpriseGift | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => { if (!authLoading && !isAuthenticated) router.push('/') }, [authLoading, isAuthenticated, router])
  useEffect(() => { if (currentUser && userId === currentUser.id) router.push('/my-wishes') }, [currentUser, userId, router])

  if (authLoading || !ready) return <LoadingScreen />
  const member = members.data?.find(u => u.id === userId)
  if (members.data && !member) {
    return (
      <div className="min-h-dvh">
        <Header />
        <main id="main-content" className="page page-narrow flex flex-col items-center text-center">
          <Art name="buzon-vacio" size={96} className="mt-8" />
          <h1 className="mt-3 font-display text-2xl font-semibold text-christmas-green-dark">Usuario no encontrado</h1>
          <Link href="/dashboard" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-christmas-green px-6 font-semibold text-white">Volver al inicio</Link>
        </main>
      </div>
    )
  }

  const wishes: WishWithAssignment[] = (wishesApi.data ?? []).map(w => {
    const info = assignApi.data?.find(a => a.wish_id === w.id)
    return { ...w, is_assigned: !!info, assigned_by_me: info?.assigned_by === currentUser.id, is_external_assignment: !!info && info.assigned_by === null }
  })
  const takenByOthers = wishes.filter(w => w.is_assigned && !w.assigned_by_me).length
  const visible = wishes.filter(w => w.assigned_by_me || !w.is_assigned || showAssigned)
  const surprises = surprisesApi.data ?? []
  const name = member?.name ?? ''
  const loading = !member || wishesApi.loading || (!!wishIds && assignApi.loading)

  const setAssignment = (wishId: string, assignedBy: string | null | undefined) =>
    assignApi.mutate(prev => [...(prev ?? []).filter(a => a.wish_id !== wishId), ...(assignedBy === undefined ? [] : [{ wish_id: wishId, assigned_by: assignedBy }])])

  const act = async (request: Promise<Response>, onOk: () => void, ok: string, fail: string) => {
    setBusy(true)
    try {
      const result = await request.then(r => r.json())
      if (!result.success) throw new Error(result.error || fail)
      onOk(); showToast(ok, 'success')
    } catch (e) { showToast(e instanceof Error && e.message ? e.message : fail, 'error') }
    finally { setBusy(false) }
  }
  const post = (body: object) => fetch('/api/assignments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

  const removeSurprise = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      const result = await fetch(`/api/surprise-gifts?id=${toDelete.id}`, { method: 'DELETE' }).then(r => r.json())
      if (!result.success) throw new Error(result.error)
      surprisesApi.mutate(prev => (prev ?? []).filter(g => g.id !== toDelete.id))
      showToast('Regalo sorpresa eliminado', 'success')
      setToDelete(null)
    } catch (e) { showToast(e instanceof Error && e.message ? e.message : 'Error al eliminar regalo sorpresa', 'error') }
    finally { setDeleting(false) }
  }

  return (
    <div className="min-h-dvh">
      <Header />
      <main id="main-content" className="page">
        <PageHeader title={member ? `Carta de ${name}` : 'Carta'} subtitle="Elige qué le regalas. Nadie más sabrá que eres tú." back="/dashboard" help="/help#familia">
          {member && <MemberAvatar name={name} avatarUrl={member.avatar_url} size="lg" className="hidden sm:block" />}
        </PageHeader>

        {member && (
          <section aria-labelledby="tallas-title" className="surface mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
            <h2 id="tallas-title" className="flex items-center gap-2 font-bold text-christmas-green-dark"><Art name="regalo" size={28} />Sus tallas</h2>
            {hasSizes(member)
              ? <dl className="flex flex-wrap gap-2">{SIZE_FIELDS.map(f => <div key={f.key} className="chip chip-muted min-h-9 px-3 text-sm"><dt className="font-medium">{f.short}</dt><dd className="text-christmas-green-dark">{member[f.key]}</dd></div>)}</dl>
              : <p className="text-sm text-muted">{name} aún no ha indicado sus tallas.</p>}
          </section>
        )}

        <div className="section-title mt-0 flex-wrap">
          <Art name="carta" size={30} />
          <h2>Deseos de {name}</h2>
          {!loading && <span className="count">{visible.length}</span>}
        </div>
        {takenByOthers > 0 && (
          <label className="mb-3 flex min-h-11 cursor-pointer items-center gap-3 text-sm text-muted">
            <input type="checkbox" className="h-5 w-5 accent-[var(--christmas-green)]" checked={showAssigned} onChange={e => setShowAssigned(e.target.checked)} />
            Mostrar asignados ({takenByOthers})
          </label>
        )}

        {loading ? (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3" aria-label="Cargando su carta">{[0, 1, 2].map(i => <div key={i} className="skeleton h-40" />)}</div>
        ) : wishesApi.error ? (
          <div role="alert" className="form-alert">{wishesApi.error} <button className="font-semibold underline" onClick={wishesApi.reload}>Reintentar</button></div>
        ) : wishes.length === 0 ? (
          <div className="surface flex flex-col items-center px-6 py-10 text-center"><Art name="buzon-vacio" size={88} /><p className="mt-2 text-muted">{name} aún no ha añadido deseos</p></div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {visible.map(wish => (
              <GiftCard key={wish.id} gift={wish} type="wish" showAssignment isLoading={busy}
                disabled={wish.is_assigned && !wish.assigned_by_me && !wish.is_external_assignment}
                onAssign={w => act(post({ wish_id: w.id }), () => setAssignment(w.id, currentUser.id), 'Regalo asignado correctamente', 'Error al asignar regalo')}
                onAssignExternal={w => act(post({ wish_id: w.id, external: true }), () => setAssignment(w.id, null), 'Regalo asignado a otra persona', 'Error al asignar regalo')}
                onUnassign={w => act(fetch(`/api/assignments?wish_id=${w.id}`, { method: 'DELETE' }), () => setAssignment(w.id, undefined), 'Asignación eliminada', 'Error al quitar asignación')} />
            ))}
          </div>
        )}

        {surprises.length > 0 && (
          <>
            <h2 className="section-title"><Art name="celebracion" size={30} />Regalos sorpresa para {name}<span className="count">{surprises.length}</span></h2>
            <p className="-mt-1 mb-3 text-sm text-muted">Tu familia ya se ha comprometido con estos regalos. Evita repetirlos.</p>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {surprises.map(gift => {
                const mine = gift.giver_id === currentUser.id
                return <GiftCard key={gift.id} gift={gift} type="surprise" showPriority={false} isOwner={mine} ownerLabel={mine ? 'Tuyo' : undefined}
                  onDelete={mine ? () => setToDelete(gift) : undefined} isLoading={deleting} />
              })}
            </div>
          </>
        )}

        {member && (
          <button type="button" onClick={() => setCreating(true)} className="tile mt-7 w-full items-center" style={{ flexDirection: 'row' }}>
            <Art name="regalo" size={52} />
            <span className="min-w-0 flex-1"><h3>Crear regalo sorpresa</h3><p>Algo para {name} que no está en su carta</p></span>
            <span className="inline-flex min-h-11 items-center rounded-full bg-christmas-green px-4 text-sm font-semibold text-white">Crear</span>
          </button>
        )}
      </main>

      {member && <SurpriseGiftModal isOpen={creating} onClose={() => setCreating(false)} recipient={member} onSuccess={() => { showToast('Regalo sorpresa creado correctamente', 'success'); void surprisesApi.reload() }} />}
      <ConfirmModal
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={removeSurprise}
        title="Eliminar regalo sorpresa"
        message={`¿Seguro que quieres eliminar "${toDelete?.title}"?`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        variant="danger"
        loading={deleting}
      />
    </div>
  )
}
