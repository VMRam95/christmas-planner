'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { useApi } from '@/hooks/useApi'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { MemberAvatar } from '@/components/ui/member-avatar'
import { Art } from '@/components/ui/art'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { LoadingScreen } from '@/components/ui/loading-screen'
import { SurpriseGiftModal } from '@/components/gifts'
import { InstallBanner } from '@/components/pwa/InstallBanner'
import { useToast } from '@/components/ui/toast'
import { PRIORITY_COLORS, PRIORITY_LABELS } from '@/types'
import type { User, Wish, AssignmentWithWish, SurpriseGiftWithRecipient } from '@/types'

function daysToChristmasEve() {
  const now = new Date()
  let eve = new Date(now.getFullYear(), 11, 24)
  if (now > new Date(now.getFullYear(), 11, 25)) eve = new Date(now.getFullYear() + 1, 11, 24)
  return Math.ceil((eve.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000)
}

export default function DashboardPage() {
  const router = useRouter()
  const { user, isLoading, isAuthenticated } = useAuth()
  const { showToast } = useToast()
  const members = useApi<User[]>(isAuthenticated ? '/api/users' : null)
  const myWishes = useApi<Wish[]>(isAuthenticated ? '/api/wishes' : null)
  const assignments = useApi<AssignmentWithWish[]>(isAuthenticated ? '/api/assignments' : null)
  const surprises = useApi<SurpriseGiftWithRecipient[]>(isAuthenticated ? '/api/surprise-gifts' : null)
  const [giftsOpen, setGiftsOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [confirm, setConfirm] = useState<{ kind: 'assignment' | 'surprise'; id: string; title: string } | null>(null)
  const [removing, setRemoving] = useState(false)

  useEffect(() => { if (!isLoading && !isAuthenticated) router.push('/') }, [isLoading, isAuthenticated, router])
  if (isLoading) return <LoadingScreen />
  if (!isAuthenticated || !user) return null

  const others = (members.data ?? []).filter(m => m.id !== user.id)
  const nameOf = (id: string) => members.data?.find(m => m.id === id)?.name ?? 'Familia'
  const myAssignments = (assignments.data ?? []).filter(a => a.wishes)
  const mySurprises = surprises.data ?? []
  const giftCount = myAssignments.length + mySurprises.length
  const days = daysToChristmasEve()

  const remove = async () => {
    if (!confirm) return
    setRemoving(true)
    try {
      const url = confirm.kind === 'assignment' ? `/api/assignments?wish_id=${confirm.id}` : `/api/surprise-gifts?id=${confirm.id}`
      const result = await fetch(url, { method: 'DELETE' }).then(r => r.json())
      if (!result.success) throw new Error(result.error)
      if (confirm.kind === 'assignment') assignments.mutate(prev => (prev ?? []).filter(a => a.wish_id !== confirm.id))
      else surprises.mutate(prev => (prev ?? []).filter(g => g.id !== confirm.id))
      showToast(confirm.kind === 'assignment' ? 'Regalo desasignado correctamente' : 'Regalo sorpresa eliminado', 'success')
      setConfirm(null)
    } catch (e) { showToast(e instanceof Error && e.message ? e.message : 'No se pudo completar la acción', 'error') }
    finally { setRemoving(false) }
  }

  return (
    <div className="min-h-dvh">
      <Header />
      <main id="main-content" className="page">
        <section className="hero flex items-center gap-4">
          <MemberAvatar name={user.name} avatarUrl={user.avatar_url} size="lg" className="ring-2 ring-[#e2c991] ring-offset-2 ring-offset-[#1d493a]" />
          <div className="relative z-[1] min-w-0 flex-1">
            <h1 className="[overflow-wrap:break-word] [hyphens:auto]">¡Hola, {user.name}!</h1>
            <p className="mt-1 text-sm">{days === 0 ? '¡Hoy es Nochebuena!' : days === 1 ? 'Mañana es Nochebuena.' : `Faltan ${days} días para Nochebuena.`}</p>
          </div>
          <Art name="arbol" size={84} className="relative z-[1] -my-3 -mr-2 hidden min-[480px]:block" />
        </section>

        <InstallBanner />

        <div className="mt-4 grid grid-cols-2 gap-3">
          <Link href="/my-wishes" className="tile">
            <Art name="carta" size={52} />
            <span><h3>Mi carta</h3><p>{myWishes.data ? `${myWishes.data.length} ${myWishes.data.length === 1 ? 'deseo' : 'deseos'}` : 'Lo que te gustaría recibir'}</p></span>
          </Link>
          <button type="button" className="tile" onClick={() => setCreating(true)}>
            <Art name="regalo" size={52} />
            <span><h3>Regalo sorpresa</h3><p>Algo que no está en su carta</p></span>
          </button>
          <Link href="/amigo-invisible" className="tile col-span-2 !flex-row items-center">
            <Art name="amigo-invisible" size={52} />
            <span><h3>Amigo invisible</h3><p>Descubre a quién le regalas este año</p></span>
          </Link>
        </div>

        <h2 className="section-title"><Art name="familia" size={30} />Tu familia{others.length > 0 && <span className="count">{others.length}</span>}</h2>
        {members.loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label="Cargando familia">{[0, 1, 2, 3].map(i => <div key={i} className="skeleton h-36" />)}</div>
        ) : members.error ? (
          <div role="alert" className="form-alert">{members.error} <button className="font-semibold underline" onClick={members.reload}>Reintentar</button></div>
        ) : others.length === 0 ? (
          <div className="surface flex flex-col items-center p-6 text-center"><Art name="familia" size={72} /><p className="mt-2 text-muted">Todavía no hay más familia en la app.</p></div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {others.map(member => (
              <Link key={member.id} href={`/family/${member.id}`} className="tile items-center text-center">
                <MemberAvatar name={member.name} avatarUrl={member.avatar_url} size="lg" />
                <span className="min-w-0 max-w-full"><h3 className="truncate">{member.name}</h3><p>Ver su carta</p></span>
              </Link>
            ))}
          </div>
        )}

        <section className="surface mt-7 overflow-hidden">
          <button type="button" onClick={() => setGiftsOpen(!giftsOpen)} aria-expanded={giftsOpen} aria-controls="my-gifts" className="flex min-h-16 w-full items-center gap-3 px-4 text-left">
            <Art name="secreto" size={40} />
            <span className="min-w-0 flex-1"><span className="block font-bold text-christmas-green-dark">Mis regalos asignados</span><span className="block text-sm text-muted">{giftsOpen ? 'Solo tú los ves' : 'Toca para verlos. Solo tú los ves.'}</span></span>
            {giftCount > 0 && <span className="chip chip-green">{giftCount}</span>}
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className={`transition-transform duration-200 ${giftsOpen ? 'rotate-180' : ''}`}><path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          {giftsOpen && (
            <div id="my-gifts" className="border-t border-border p-2">
              {assignments.loading || surprises.loading ? <div className="skeleton m-2 h-16" /> : giftCount === 0 ? (
                <div className="flex flex-col items-center px-4 py-6 text-center"><Art name="arbol" size={64} /><p className="mt-2 text-sm text-muted">Aún no tienes regalos asignados. Abre la carta de alguien de tu familia y pulsa «Me lo pido».</p></div>
              ) : (
                <ul className="list-divided">
                  {myAssignments.map(a => (
                    <li key={a.id} className="flex flex-wrap items-center gap-3 p-2.5">
                      <Art name="carta" size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold [overflow-wrap:anywhere]">{a.wishes.title}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-muted">Para {nameOf(a.wishes.user_id)} <span className={`chip ${PRIORITY_COLORS[a.wishes.priority]}`}>{PRIORITY_LABELS[a.wishes.priority]}</span></p>
                      </div>
                      <div className="flex gap-1.5">
                        <Link href={`/family/${a.wishes.user_id}`} className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-christmas-green hover:bg-[var(--green-tint)]">Ver carta</Link>
                        <Button variant="outline" size="sm" onClick={() => setConfirm({ kind: 'assignment', id: a.wish_id, title: a.wishes.title })}>Quitar</Button>
                      </div>
                    </li>
                  ))}
                  {mySurprises.map(g => (
                    <li key={g.id} className="flex flex-wrap items-center gap-3 p-2.5">
                      <Art name="celebracion" size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold [overflow-wrap:anywhere]">{g.title}</p>
                        <p className="mt-0.5 text-sm text-muted">Sorpresa para {g.recipient.name}</p>
                      </div>
                      <div className="flex gap-1.5">
                        <Link href={`/family/${g.recipient_id}`} className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-christmas-green hover:bg-[var(--green-tint)]">Ver carta</Link>
                        <Button variant="outline" size="sm" onClick={() => setConfirm({ kind: 'surprise', id: g.id, title: g.title })}>Eliminar</Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </main>

      <ConfirmModal
        isOpen={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={remove}
        title={confirm?.kind === 'surprise' ? 'Eliminar regalo sorpresa' : 'Quitar asignación'}
        message={confirm?.kind === 'surprise' ? `¿Seguro que quieres eliminar "${confirm.title}"?` : `¿Seguro que quieres dejar de encargarte de "${confirm?.title}"?`}
        confirmText={confirm?.kind === 'surprise' ? 'Eliminar' : 'Quitar'}
        variant="danger"
        loading={removing}
      />
      <SurpriseGiftModal isOpen={creating} onClose={() => setCreating(false)} recipients={others} onSuccess={() => { showToast('Regalo creado correctamente', 'success'); void surprises.reload() }} />
    </div>
  )
}
