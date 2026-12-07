'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Art } from '@/components/ui/art'
import type { Notification } from '@/types'

const timeAgo = (value: string) => {
  const mins = Math.floor((Date.now() - new Date(value).getTime()) / 60000)
  if (mins < 1) return 'Ahora'
  if (mins < 60) return `Hace ${mins} min`
  if (mins < 1440) return `Hace ${Math.floor(mins / 60)} h`
  if (mins < 10080) return `Hace ${Math.floor(mins / 1440)} d`
  return new Date(value).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
}

export function NotificationBell() {
  const router = useRouter()
  const [items, setItems] = useState<Notification[]>([])
  const [unread, setUnread] = useState(0)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const load = useCallback(async () => {
    try {
      const data = await fetch('/api/notifications?limit=20').then(r => r.json())
      if (!data.success) throw new Error(data.error)
      setItems(data.data.notifications); setUnread(data.data.unread_count); setError('')
    } catch { setError('No se pudieron cargar los avisos. Inténtalo de nuevo.') }
  }, [])

  useEffect(() => {
    void load()
    const interval = setInterval(load, 60000)
    const refresh = () => { if (document.visibilityState === 'visible') void load() }
    document.addEventListener('visibilitychange', refresh)
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', refresh) }
  }, [load])

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false) }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); buttonRef.current?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])

  const setRead = async (n: Notification, read: boolean) => {
    const response = await fetch('/api/notifications', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ notification_ids: [n.id], ...(read ? {} : { unread: true }) }) })
    if (!response.ok) { setError('No se pudo actualizar el aviso.'); return false }
    setItems(prev => prev.map(i => i.id === n.id ? { ...i, read_at: read ? new Date().toISOString() : null } : i))
    setUnread(prev => Math.max(0, prev + (read ? -1 : 1)))
    return true
  }

  const openItem = async (n: Notification) => {
    if (!n.read_at && !await setRead(n, true)) return
    setOpen(false)
    if (n.link?.startsWith('/') && !n.link.startsWith('//')) router.push(n.link)
  }

  const markAll = async () => {
    setBusy(true)
    try {
      const response = await fetch('/api/notifications', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mark_all: true }) })
      if (!response.ok) throw new Error()
      setUnread(0); setItems(prev => prev.map(i => ({ ...i, read_at: i.read_at || new Date().toISOString() })))
    } catch { setError('No se pudieron marcar los avisos. Inténtalo de nuevo.') }
    finally { setBusy(false) }
  }

  return (
    <div className="relative" ref={rootRef}>
      <button ref={buttonRef} onClick={() => setOpen(!open)} className="icon-btn" aria-label="Notificaciones" aria-expanded={open} aria-controls="notification-panel" data-tour="avisos">
        <Art name="campana" size={30} />
        {unread > 0 && <span className="count-badge" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {unread > 0 && <span className="sr-only" role="status">{unread} avisos sin leer</span>}
      {open && (
        <div id="notification-panel" className="notif-panel" role="region" aria-label="Avisos">
          <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3.5">
            <h2 className="font-display text-lg font-semibold text-christmas-green-dark">Avisos</h2>
            {unread > 0 && <button onClick={markAll} disabled={busy} className="min-h-10 rounded-full px-3 text-sm font-semibold text-christmas-green hover:bg-[var(--green-tint)] disabled:opacity-50">Marcar todas como leídas</button>}
          </div>
          {error && <div role="alert" className="mx-3 mb-2 form-alert">{error}<button className="block min-h-11 font-semibold underline" onClick={load}>Reintentar</button></div>}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2">
            {items.length === 0 && !error ? (
              <div className="flex flex-col items-center px-4 py-8 text-center">
                <Art name="campana" size={72} />
                <p className="mt-2 font-semibold">Todo al día</p>
                <p className="text-sm text-muted">Aquí verás cuándo tu familia añade deseos nuevos.</p>
              </div>
            ) : (
              <ul className="space-y-1">
                {items.map(n => (
                  <li key={n.id} className={`flex items-start gap-1 rounded-2xl ${n.read_at ? '' : 'bg-[var(--green-tint)]/60'}`}>
                    <button onClick={() => openItem(n)} className="flex min-w-0 flex-1 items-start gap-3 rounded-2xl p-2.5 text-left hover:bg-[var(--surface-2)]">
                      <Art name={n.type === 'new_wish' ? 'regalo' : n.type === 'release' ? 'novedades' : 'campana'} size={40} />
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm leading-snug ${n.read_at ? 'text-muted' : 'font-semibold text-foreground'}`}>{n.title}</span>
                        <span className="mt-0.5 block truncate text-sm text-muted">{n.message}</span>
                        <span className="mt-0.5 block text-xs text-muted">{timeAgo(n.created_at)}{n.link ? (n.type === 'release' ? ' · Ver novedades' : ' · Ver carta') : ''}</span>
                      </span>
                    </button>
                    <button onClick={() => setRead(n, !n.read_at)} className="icon-btn mt-1.5 shrink-0" aria-label={n.read_at ? `Marcar como no leído: ${n.title}` : `Marcar como leído: ${n.title}`} title={n.read_at ? 'Marcar como no leído' : 'Marcar como leído'}>
                      {n.read_at
                        ? <span className="h-3 w-3 rounded-full border-2 border-muted" aria-hidden="true" />
                        : <span className="h-3 w-3 rounded-full bg-christmas-green" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link href="/settings#avisos" onClick={() => setOpen(false)} className="flex min-h-12 items-center justify-center border-t border-border text-sm font-semibold text-christmas-green">Configurar avisos</Link>
        </div>
      )}
    </div>
  )
}
