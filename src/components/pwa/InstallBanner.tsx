'use client'

import { useState } from 'react'
import { Art } from '@/components/ui/art'
import { useInstallState } from '@/lib/pwa'

const KEY = 'cp-install-dismissed'

/** Offers installing the app once; hidden when installed, unsupported or dismissed. */
export function InstallBanner() {
  const { state, install } = useInstallState()
  // Safe during hydration: the banner renders nothing until the install state is known on the client.
  const [dismissed, setDismissed] = useState(() => { try { return typeof window !== 'undefined' && localStorage.getItem(KEY) === '1' } catch { return false } })
  if (dismissed || (state !== 'prompt' && state !== 'ios')) return null

  const dismiss = () => { setDismissed(true); try { localStorage.setItem(KEY, '1') } catch { /* private mode */ } }
  return (
    <section className="surface mt-4 flex items-center gap-3 p-3.5" aria-label="Instalar la app">
      <Art name="instalar" size={48} />
      <div className="min-w-0 flex-1">
        <p className="font-bold text-christmas-green-dark">Tenla en tu pantalla de inicio</p>
        <p className="text-sm text-muted">{state === 'ios' ? 'En Safari pulsa Compartir y luego «Añadir a pantalla de inicio».' : 'Se abre como una app y recibe avisos.'}</p>
      </div>
      {state === 'prompt' && <button type="button" onClick={() => void install()} className="min-h-11 shrink-0 rounded-full bg-christmas-green px-4 text-sm font-semibold text-white active:scale-[.97]">Instalar</button>}
      <button type="button" onClick={dismiss} className="icon-btn shrink-0" aria-label="Ocultar aviso de instalación">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </button>
    </section>
  )
}
