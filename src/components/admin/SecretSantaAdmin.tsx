'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Art } from '@/components/ui/art'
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
  const titleRef = useRef<HTMLHeadingElement>(null)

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
  // The button that opened the confirmation disappears with the new state, so focus moves to the card title.
  const focusTitle = () => setTimeout(() => titleRef.current?.focus(), 0)
  const draw = () => run(async () => {
    await call('PUT', payload())
    const result = await call('POST')
    apply(result); setNotices(result.notices ?? null)
    showToast('Sorteo hecho. Cada participante ya puede ver a quién le regala.', 'success')
    focusTitle()
  })
  const reset = () => run(async () => { apply(await call('DELETE')); setNotices(null); showToast('Sorteo anulado. Puedes cambiarlo y volver a sortear.', 'success'); focusTitle() })

  return (
    <section className="surface mb-2 p-4" id="amigo-invisible" aria-labelledby="santa-title">
      <div className="flex items-center gap-3">
        <Art name="amigo-invisible" size={40} />
        <h2 id="santa-title" ref={titleRef} tabIndex={-1} className="flex-1 outline-none text-lg font-bold text-christmas-green-dark">Amigo invisible {config?.draw?.year ?? ''}</h2>
        {config && <span className={`chip ${drawn ? 'chip-green' : 'chip-muted'}`}>{drawn ? 'Sorteado' : 'Sin sortear'}</span>}
      </div>
      <p className="mt-1 text-sm text-muted">Nadie ve quién regala a quién, tampoco tú aquí. Cada persona ve solo el suyo en <Link href="/amigo-invisible" className="underline">Amigo invisible</Link>.</p>
      <div className="mt-3">
        {error ? <p role="alert" className="form-alert">{error}</p> : !config ? <div className="skeleton h-24" aria-label="Cargando el sorteo" /> : drawn ? (
          <div className="space-y-3">
            <p className="text-sm"><strong>{config.participant_ids.length} participantes:</strong> {config.participant_ids.map(name).join(', ')}.</p>
            {(config.draw?.budget || config.draw?.exchange_date) && <p className="text-sm text-muted">{config.draw?.budget && <>Presupuesto: <strong>{config.draw.budget}</strong>. </>}{config.draw?.exchange_date && <>Entrega: <strong>{new Date(config.draw.exchange_date + 'T12:00:00Z').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' })}</strong>.</>}</p>}
            {notices && <p role="status" className="rounded-xl bg-[var(--green-tint)] p-3 text-sm">Avisos: campana {notices.bell ? 'enviada a todos' : 'con errores'}; {notices.email_disabled ? 'el correo no está activado en este entorno' : `${notices.emailed} correos enviados${notices.email_failed ? `, ${notices.email_failed} fallidos` : ''}`}.</p>}
            <Button variant="outline" size="sm" disabled={busy} onClick={() => setConfirm('reset')}>Repetir el sorteo</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <fieldset>
              <legend className="field-label">Participantes ({participants.length})</legend>
              <div className="flex flex-wrap gap-2">
                {members.map(m => (
                  <label key={m.id} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm font-semibold ${participants.includes(m.id) ? 'border-christmas-green bg-[var(--green-tint)] text-christmas-green-dark' : 'border-border bg-white text-muted'}`}>
                    <input type="checkbox" className="h-4 w-4 accent-[var(--christmas-green)]" checked={participants.includes(m.id)} onChange={() => toggle(m.id)} />
                    {m.name}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="field-label">Parejas que no se regalan entre sí <span className="font-normal text-muted">(opcional)</span></legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <select aria-label="Primera persona de la pareja" className="field" value={pairA} onChange={e => setPairA(e.target.value)}>
                  <option value="">Elige…</option>{participants.map(id => <option key={id} value={id}>{name(id)}</option>)}
                </select>
                <select aria-label="Segunda persona de la pareja" className="field" value={pairB} onChange={e => setPairB(e.target.value)}>
                  <option value="">Elige…</option>{participants.filter(id => id !== pairA).map(id => <option key={id} value={id}>{name(id)}</option>)}
                </select>
                <Button type="button" variant="secondary" className="col-span-2 sm:col-span-1" disabled={!pairA || !pairB} onClick={addExclusion}>Añadir</Button>
              </div>
              {exclusions.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {exclusions.map(([a, b]) => (
                    <li key={a + b} className="chip chip-gold !py-0 !pr-0 text-sm">
                      {name(a)} y {name(b)}
                      <button type="button" className="grid h-9 w-9 place-items-center rounded-full text-base hover:bg-white/60" aria-label={`Quitar la exclusión de ${name(a)} y ${name(b)}`} onClick={() => setExclusions(prev => prev.filter(([x, y]) => !(x === a && y === b)))}>×</button>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>

            <div className="grid grid-cols-2 gap-2">
              <Input id="santa-budget" label="Presupuesto" placeholder="Ej: 30 €" maxLength={80} value={budget} onChange={e => setBudget(e.target.value)} />
              <Input id="santa-date" label="Fecha de entrega" type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button className="flex-1 sm:flex-none" disabled={busy || participants.length < 3} onClick={() => setConfirm('draw')}>Hacer el sorteo</Button>
              <Button variant="outline" className="flex-1 sm:flex-none" disabled={busy} onClick={save}>{busy ? 'Guardando…' : 'Guardar sin sortear'}</Button>
            </div>
            {participants.length < 3 && <p className="text-xs text-muted">Elige al menos 3 participantes.</p>}
          </div>
        )}
      </div>
      <ConfirmModal isOpen={confirm === 'draw'} onClose={() => setConfirm(null)} onConfirm={draw} loading={busy}
        title="Hacer el sorteo" confirmText="Sortear y avisar" cancelText="Cancelar"
        message={`Se sorteará entre ${participants.length} personas y se les avisará por la campana y por correo. Nadie, tampoco tú, verá el reparto completo.`} />
      <ConfirmModal isOpen={confirm === 'reset'} onClose={() => setConfirm(null)} onConfirm={reset} loading={busy} variant="danger"
        title="Repetir el sorteo" confirmText="Anular el sorteo" cancelText="Cancelar"
        message="Se borrará el reparto actual. Después podrás cambiar participantes y volver a sortear; se avisará de nuevo a todos." />
    </section>
  )
}
