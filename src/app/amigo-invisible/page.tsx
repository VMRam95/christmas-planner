'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { Header } from '@/components/layout/Header'
import { BackLink } from '@/components/ui/back-link'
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
    <dl className="mt-5 grid gap-3 sm:grid-cols-2 text-left">
      {draw.budget && <div className="rounded-xl bg-christmas-snow p-3"><dt className="text-xs uppercase tracking-wide text-muted">Presupuesto</dt><dd className="font-semibold text-christmas-green-dark">{draw.budget}</dd></div>}
      {draw.exchange_date && <div className="rounded-xl bg-christmas-snow p-3"><dt className="text-xs uppercase tracking-wide text-muted">Entrega de regalos</dt><dd className="font-semibold text-christmas-green-dark first-letter:uppercase">{longDate(draw.exchange_date)}</dd></div>}
    </dl>
  )

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main id="main-content" className="max-w-2xl mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 md:py-8">
        <Link href="/help#amigo-invisible" className="help-link mb-5">Guía de esta pantalla →</Link>
        <BackLink href="/dashboard" label="Volver al dashboard" className="mb-4 sm:mb-6" />
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground">Amigo invisible</h1>
        <p className="text-sm sm:text-base text-muted mt-1 sm:mt-2">Solo tú ves a quién le regalas. Nadie más, tampoco el administrador.</p>

        <section className="mt-6 rounded-2xl border border-border bg-white p-5 sm:p-8 text-center shadow-sm" aria-live="polite">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/amigo-invisible.webp" alt="" width={112} height={112} className="mx-auto h-28 w-28" />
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
                <Link href={`/family/${data.recipient.id}`} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-christmas-green px-5 font-semibold text-white hover:bg-christmas-green-dark">Ver su carta</Link>
                <Button variant="secondary" className="min-h-11" onClick={() => setRevealed(false)}>Ocultar</Button>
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
