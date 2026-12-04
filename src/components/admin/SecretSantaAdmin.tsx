'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { useToast } from '@/components/ui/toast'
import type { User } from '@/types'

type Config = {
  draw: { year: number; budget: string | null; exchange_date: string | null; status: 'draft' | 'drawn'; drawn_at: string | null } | null
  participant_ids: string[]
  exclusions: [string, string][]
}
type Notices = { bell: boolean; emailed: number; email_failed: number; email_disabled: boolean }

const call = async (method: string, body?: unknown) => {
  const result = await fetch('/api/admin/secret-santa', { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined }).then(r => r.json())
  if (!result.success) throw new Error(result.error)
  return result.data as Config & { participants?: number; notices?: Notices }
}

/** Administrator setup of the yearly draw. It never shows who gives to whom: only the result counts. */
export function SecretSantaAdmin({ members }: { members: User[] }) {
  const { showToast } = useToast()
  const [config, setConfig] = useState<Config | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [participants, setParticipants] = useState<string[]>([])
  const [exclusions, setExclusions] = useState<[string, string][]>([])
  const [budget, setBudget] = useState('')
  const [date, setDate] = useState('')
  const [pairA, setPairA] = useState('')
  const [pairB, setPairB] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<'draw' | 'reset' | null>(null)
  const [notices, setNotices] = useState<Notices | null>(null)

  const apply = (data: Config, preselect: string[] = []) => {
    setConfig(data)
    setParticipants(data.draw ? data.participant_ids : preselect)
    setExclusions(data.exclusions)
    setBudget(data.draw?.budget ?? '')
    setDate(data.draw?.exchange_date ?? '')
  }
  const memberIds = members.map(m => m.id).join(',')
  useEffect(() => {
    if (!memberIds) return
    // A first draw starts with the whole family selected.
    call('GET').then(data => apply(data, memberIds.split(','))).catch(e => setError(e.message || 'No se ha podido cargar el sorteo'))
  }, [memberIds])

  const name = (id: string) => members.find(m => m.id === id)?.name ?? 'Miembro eliminado'
  const drawn = config?.draw?.status === 'drawn'
  const toggle = (id: string) => {
    setParticipants(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id])
    setExclusions(prev => prev.filter(pair => !pair.includes(id)))
  }
  const addExclusion = () => {
    if (!pairA || !pairB || pairA === pairB) return
    if (!exclusions.some(([a, b]) => (a === pairA && b === pairB) || (a === pairB && b === pairA))) setExclusions(prev => [...prev, [pairA, pairB]])
    setPairA(''); setPairB('')
  }
  const payload = () => ({ participant_ids: participants, exclusions, budget: budget.trim() || null, exchange_date: date || null })

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    try { await action() } catch (e) { showToast(e instanceof Error && e.message ? e.message : 'Algo ha fallado', 'error') }
    finally { setBusy(false); setConfirm(null) }
  }
  const save = () => run(async () => { apply(await call('PUT', payload())); showToast('Sorteo guardado', 'success') })
  const draw = () => run(async () => {
    await call('PUT', payload())
    const result = await call('POST')
    apply(result); setNotices(result.notices ?? null)
    showToast('Sorteo hecho. Cada participante ya puede ver a quién le regala.', 'success')
  })
  const reset = () => run(async () => { apply(await call('DELETE')); setNotices(null); showToast('Sorteo anulado. Puedes cambiarlo y volver a sortear.', 'success') })

  return (
    <Card className="mb-4 sm:mb-6" id="amigo-invisible">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-3 text-base sm:text-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/amigo-invisible.webp" alt="" width={36} height={36} className="h-9 w-9" />
          Amigo invisible {config?.draw?.year ?? ''}
          {config && <span className={`ml-auto rounded-full px-3 py-1 text-xs font-semibold ${drawn ? 'bg-christmas-green text-white' : 'bg-christmas-snow text-christmas-green-dark'}`}>{drawn ? 'Sorteado' : 'Sin sortear'}</span>}
        </CardTitle>
        <p className="text-sm text-muted mt-1">Ninguna pantalla muestra quién regala a quién, tampoco esta. Cada persona solo ve el suyo en <Link href="/amigo-invisible" className="underline">Amigo invisible</Link>.</p>
      </CardHeader>
      <CardContent>
        {error ? <p role="alert" className="text-sm text-christmas-red">{error}</p> : !config ? <p className="text-sm text-muted">Cargando…</p> : drawn ? (
          <div className="space-y-4">
            <p className="text-sm"><strong>{config.participant_ids.length} participantes:</strong> {config.participant_ids.map(name).join(', ')}.</p>
            {(config.draw?.budget || config.draw?.exchange_date) && <p className="text-sm text-muted">{config.draw?.budget && <>Presupuesto: <strong>{config.draw.budget}</strong>. </>}{config.draw?.exchange_date && <>Entrega: <strong>{new Date(config.draw.exchange_date + 'T12:00:00Z').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' })}</strong>.</>}</p>}
            {notices && <p role="status" className="rounded-lg bg-christmas-snow p-3 text-sm">Avisos: campana {notices.bell ? 'enviada a todos' : 'con errores'}; {notices.email_disabled ? 'el correo no está activado en este entorno' : `${notices.emailed} correos enviados${notices.email_failed ? `, ${notices.email_failed} fallidos` : ''}`}.</p>}
            <Button variant="secondary" className="min-h-11" disabled={busy} onClick={() => setConfirm('reset')}>Repetir el sorteo</Button>
          </div>
        ) : (
          <div className="space-y-5">
            <fieldset>
              <legend className="text-sm font-semibold mb-2">Participantes ({participants.length})</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {members.map(m => (
                  <label key={m.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-3">
                    <input type="checkbox" className="h-5 w-5 accent-[var(--christmas-green)]" checked={participants.includes(m.id)} onChange={() => toggle(m.id)} />
                    <span className="truncate">{m.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-semibold mb-1">Parejas que no se regalan entre sí</legend>
              <p className="text-xs text-muted mb-2">Por ejemplo, una pareja que ya se hace regalos.</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <select aria-label="Primera persona de la pareja" className="min-h-11 flex-1 rounded-lg border border-border bg-white px-3" value={pairA} onChange={e => setPairA(e.target.value)}>
                  <option value="">Elige a alguien</option>{participants.map(id => <option key={id} value={id}>{name(id)}</option>)}
                </select>
                <select aria-label="Segunda persona de la pareja" className="min-h-11 flex-1 rounded-lg border border-border bg-white px-3" value={pairB} onChange={e => setPairB(e.target.value)}>
                  <option value="">Elige a alguien</option>{participants.filter(id => id !== pairA).map(id => <option key={id} value={id}>{name(id)}</option>)}
                </select>
                <Button type="button" variant="secondary" className="min-h-11" disabled={!pairA || !pairB} onClick={addExclusion}>Añadir</Button>
              </div>
              {exclusions.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {exclusions.map(([a, b]) => (
                    <li key={a + b} className="flex items-center gap-2 rounded-full bg-christmas-snow pl-3 text-sm">
                      {name(a)} y {name(b)}
                      <button type="button" className="min-h-9 min-w-9 rounded-full hover:bg-white" aria-label={`Quitar la exclusión de ${name(a)} y ${name(b)}`} onClick={() => setExclusions(prev => prev.filter(([x, y]) => !(x === a && y === b)))}>×</button>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input id="santa-budget" label="Presupuesto (opcional)" placeholder="Ej: 30 €" maxLength={80} value={budget} onChange={e => setBudget(e.target.value)} />
              <Input id="santa-date" label="Fecha de entrega (opcional)" type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button variant="secondary" className="min-h-11" disabled={busy} onClick={save}>{busy ? 'Guardando…' : 'Guardar sin sortear'}</Button>
              <Button className="min-h-11" disabled={busy || participants.length < 3} onClick={() => setConfirm('draw')}>Hacer el sorteo</Button>
            </div>
            {participants.length < 3 && <p className="text-xs text-muted">Elige al menos 3 participantes.</p>}
          </div>
        )}
      </CardContent>
      <ConfirmModal isOpen={confirm === 'draw'} onClose={() => setConfirm(null)} onConfirm={draw} loading={busy}
        title="Hacer el sorteo" confirmText="Sortear y avisar" cancelText="Cancelar"
        message={`Se sorteará entre ${participants.length} personas y se les avisará por la campana y por correo. Nadie, tampoco tú, verá el reparto completo.`} />
      <ConfirmModal isOpen={confirm === 'reset'} onClose={() => setConfirm(null)} onConfirm={reset} loading={busy} variant="danger"
        title="Repetir el sorteo" confirmText="Anular el sorteo" cancelText="Cancelar"
        message="Se borrará el reparto actual. Después podrás cambiar participantes y volver a sortear; se avisará de nuevo a todos." />
    </Card>
  )
}
