'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { Header, PageHeader } from '@/components/layout/Header'
import { Art } from '@/components/ui/art'
import { Button } from '@/components/ui/button'
import { MemberAvatar } from '@/components/ui/member-avatar'

type SecretSanta = {
  draw: { year: number; budget: string | null; exchange_date: string | null; status: 'draft' | 'drawn' } | null
  participating: boolean
  recipient: { id: string; name: string; avatar_url: string | null } | null
}

const longDate = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

export default function SecretSantaPage() {
  const router = useRouter()
  const { isLoading: authLoading, isAuthenticated } = useAuth()
  const [data, setData] = useState<SecretSanta | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => { if (!authLoading && !isAuthenticated) router.push('/') }, [authLoading, isAuthenticated, router])

  const load = useCallback(async () => {
    setError(null)
    try {
      const result = await fetch('/api/secret-santa').then(r => r.json())
      if (!result.success) throw new Error(result.error)
      setData(result.data)
    } catch (e) { setError(e instanceof Error && e.message ? e.message : 'No se ha podido cargar tu amigo invisible') }
  }, [])
  useEffect(() => { if (isAuthenticated) void load() }, [isAuthenticated, load])

  if (authLoading || !isAuthenticated) return null
  const draw = data?.draw
  const details = draw && (draw.budget || draw.exchange_date) && (
    <dl className="mt-5 grid grid-cols-2 gap-2 text-left">
      {draw.budget && <div className="rounded-xl bg-[var(--surface-2)] p-3"><dt className="text-xs uppercase tracking-wide text-muted">Presupuesto</dt><dd className="font-semibold text-christmas-green-dark">{draw.budget}</dd></div>}
      {draw.exchange_date && <div className="rounded-xl bg-[var(--surface-2)] p-3"><dt className="text-xs uppercase tracking-wide text-muted">Entrega de regalos</dt><dd className="font-semibold text-christmas-green-dark first-letter:uppercase">{longDate(draw.exchange_date)}</dd></div>}
    </dl>
  )

  return (
    <div className="min-h-dvh">
      <Header />
      <main id="main-content" className="page page-narrow">
        <PageHeader title="Amigo invisible" subtitle="Solo tú ves a quién le regalas. Nadie más, tampoco el administrador." back="/dashboard" help="/help#amigo-invisible" />

        <section className="surface p-5 text-center sm:p-8" aria-live="polite">
          <Art name="amigo-invisible" size={112} className="mx-auto block" />
          {error ? (
            <div role="alert" className="mt-4 text-sm text-christmas-red">{error} <button type="button" className="font-semibold underline min-h-11" onClick={() => void load()}>Reintentar</button></div>
          ) : !data ? (
            <p className="mt-4 text-muted">Cargando…</p>
          ) : !draw || draw.status === 'draft' ? (
            <>
              <h2 className="mt-4 text-lg font-semibold text-christmas-green-dark">El sorteo aún no se ha hecho</h2>
              <p className="mt-1 text-sm text-muted">Te avisaremos por la campana y por correo en cuanto esté listo.</p>
            </>
          ) : !data.participating ? (
            <>
              <h2 className="mt-4 text-lg font-semibold text-christmas-green-dark">Este año no participas</h2>
              <p className="mt-1 text-sm text-muted">Si crees que es un error, díselo a quien administra la familia.</p>
            </>
          ) : !revealed ? (
            <>
              <h2 className="mt-4 text-lg font-semibold text-christmas-green-dark">Ya tienes amigo invisible</h2>
              <p className="mt-1 text-sm text-muted">Asegúrate de que nadie mira tu pantalla.</p>
              <Button className="mt-5 min-h-11" onClick={() => setRevealed(true)}>Descubrir a quién le regalo</Button>
              {details}
            </>
          ) : data.recipient ? (
            <>
              <p className="mt-4 text-sm uppercase tracking-wide text-muted">Te ha tocado regalar a</p>
              <MemberAvatar name={data.recipient.name} avatarUrl={data.recipient.avatar_url} size="lg" className="mx-auto mt-3" />
              <h2 className="mt-2 text-2xl font-bold text-christmas-green-dark">{data.recipient.name}</h2>
              <div className="mt-5 flex flex-col sm:flex-row gap-2 justify-center">
                <Link href={`/family/${data.recipient.id}`} className="inline-flex min-h-11 items-center justify-center rounded-full bg-christmas-green px-5 font-semibold text-white hover:bg-christmas-green-dark">Ver su carta</Link>
                <Button variant="outline" onClick={() => setRevealed(false)}>Ocultar</Button>
              </div>
              {details}
            </>
          ) : (
            <p className="mt-4 text-muted">No encontramos tu asignación. Díselo a quien administra la familia.</p>
          )}
        </section>
      </main>
    </div>
  )
}
