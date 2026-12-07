'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useApi } from '@/hooks/useApi'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Art, type ArtName } from '@/components/ui/art'
import { RELEASE } from '@/lib/release'
import type { UserPreferences } from '@/types'

type Prefs = UserPreferences & { seen_release: string | null; tour_completed_at: string | null }

const STEPS = [
  { target: 'familia', title: 'Tu familia', text: 'Aquí están todos. Toca a alguien para ver su carta y sus tallas y pedirte un regalo sin que se entere. Desliza hacia abajo para actualizar.' },
  { target: 'carta', title: 'Mi carta', text: 'Escribe lo que te gustaría recibir. Nunca verás quién te lo va a regalar.' },
  { target: 'amigo', title: 'Amigo invisible', text: 'Cuando se haga el sorteo, aquí descubres a quién le regalas. Solo lo ves tú.' },
  { target: 'avisos', title: 'Avisos', text: 'La campana te cuenta cuándo alguien añade un deseo o hay una versión nueva de la app. Puedes recibirlos también en el móvil.' },
  { target: 'avatar', title: 'Tu cuenta', text: 'Tu foto, tus tallas, tu contraseña, los avisos y la instalación de la app.' },
  { target: 'ayuda', title: 'Ayuda', text: 'Tutoriales, novedades y esta visita, siempre a mano.' },
]

/** Opens the "Novedades" sheet or the guided tour from anywhere (Ayuda, Mi cuenta). */
export const openWhatsNew = () => window.dispatchEvent(new Event('cp:whatsnew'))
export const startTour = () => window.dispatchEvent(new Event('cp:tour'))

const save = (body: object) => fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)

export function Onboarding() {
  const { data: prefs, mutate } = useApi<Prefs>('/api/settings')
  const [news, setNews] = useState(false)
  const [tour, setTour] = useState(false)
  // A release the member has not seen opens by itself; closing it marks it seen in the shared cache.
  const showNews = news || (!!prefs && prefs.seen_release !== RELEASE.id)

  useEffect(() => {
    const showNews = () => setNews(true)
    const showTour = () => { setNews(false); setTour(true) }
    window.addEventListener('cp:whatsnew', showNews)
    window.addEventListener('cp:tour', showTour)
    return () => { window.removeEventListener('cp:whatsnew', showNews); window.removeEventListener('cp:tour', showTour) }
  }, [])

  const closeNews = useCallback(() => {
    setNews(false)
    if (prefs && prefs.seen_release !== RELEASE.id) { mutate(p => ({ ...p!, seen_release: RELEASE.id })); void save({ seen_release: RELEASE.id }) }
  }, [prefs, mutate])

  const finishTour = useCallback(() => {
    setTour(false)
    if (prefs) mutate({ ...prefs, seen_release: RELEASE.id, tour_completed_at: new Date().toISOString() })
    void save({ tour_completed: true, seen_release: RELEASE.id })
  }, [prefs, mutate])

  return <>
    <Modal isOpen={showNews} onClose={closeNews} title="Novedades" art="novedades" footer={<>
      <Button variant="outline" onClick={closeNews}>Entendido</Button>
      <Button onClick={() => { closeNews(); setTour(true) }}>{prefs?.tour_completed_at ? 'Repetir visita' : 'Visita guiada'}</Button>
    </>}>
      <p className="eyebrow text-christmas-green">{RELEASE.date}</p>
      <p className="mb-4 mt-1 font-display text-xl font-semibold text-christmas-green-dark">{RELEASE.title}</p>
      <ul className="space-y-3">
        {RELEASE.items.map(item => (
          <li key={item.title} className="flex items-start gap-3 rounded-2xl bg-[var(--surface-2)] p-3">
            <Art name={item.art as ArtName} size={44} />
            <span><span className="block font-semibold">{item.title}</span><span className="text-sm text-muted">{item.text}</span></span>
          </li>
        ))}
      </ul>
    </Modal>
    {tour && <Tour onDone={finishTour} />}
  </>
}

function visibleTarget(name: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)).find(el => el.getClientRects().length > 0) ?? null
}

function Tour({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const steps = STEPS.filter(s => typeof document === 'undefined' || visibleTarget(s.target))
  const step = steps[index]
  useDialogFocus(true, cardRef)

  useLayoutEffect(() => {
    if (!step) return
    const update = () => setRect(visibleTarget(step.target)?.getBoundingClientRect() ?? null)
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => { window.removeEventListener('resize', update); window.removeEventListener('scroll', update, true) }
  }, [step])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onDone() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onDone])

  if (!step) return null
  const pad = 6
  const below = rect ? rect.top < window.innerHeight / 2 : true
  const cardStyle = rect ? (below ? { top: rect.bottom + 16 } : { bottom: window.innerHeight - rect.top + 16 }) : { top: '30%' }
  const last = index === steps.length - 1
  return <>
    {rect && <div className="tour-hole" style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />}
    {!rect && <div className="fixed inset-0 z-[70] bg-[rgb(18_32_26/.62)]" />}
    <div ref={cardRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" className="tour-card" style={cardStyle}>
      <div className="flex items-start gap-3">
        <Art name="tour" size={44} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-muted">Paso {index + 1} de {steps.length}</p>
          <h2 id="tour-title" className="font-display text-lg font-semibold text-christmas-green-dark">{step.title}</h2>
          <p id="tour-text" className="mt-1 text-sm text-muted">{step.text}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button onClick={onDone} className="min-h-11 rounded-full px-3 text-sm font-semibold text-muted hover:bg-[var(--surface-2)]">Saltar</button>
        <div className="flex gap-2">
          {index > 0 && <Button variant="outline" size="sm" onClick={() => setIndex(index - 1)}>Atrás</Button>}
          <Button size="sm" onClick={() => last ? onDone() : setIndex(index + 1)}>{last ? 'Terminar' : 'Siguiente'}</Button>
        </div>
      </div>
    </div>
  </>
}

/** Buttons for /help: reopen the release notes or the tour (signed-in members only). */
export function HelpActions() {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" onClick={openWhatsNew}><Art name="novedades" size={22} />Ver novedades</Button>
      <Button variant="secondary" size="sm" onClick={startTour}><Art name="tour" size={22} />Hacer la visita guiada</Button>
    </div>
  )
}
