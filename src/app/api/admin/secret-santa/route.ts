import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase/server'
import { drawSecretSanta, secretSantaConfigError } from '@/lib/secret-santa'
import { notifySecretSantaDraw, secretSantaSeason } from '@/lib/secret-santa-server'

const ADMIN_EMAIL = 'victor.95.manuel@gmail.com'
const fail = (error: string, status: number) => NextResponse.json({ success: false, error }, { status })

async function isAdmin() {
  const session = await getSession()
  return session?.user.email === ADMIN_EMAIL
}

async function currentDraw() {
  const { data, error } = await createServerClient().from('secret_santa_draws')
    .select('id, year, budget, exchange_date, status, drawn_at').eq('year', secretSantaSeason()).maybeSingle()
  if (error) throw error
  return data
}

/** Configuration only. The result is never returned here: the administrator sees just their own recipient. */
async function configuration() {
  const db = createServerClient()
  const draw = await currentDraw()
  if (!draw) return { draw: null, participant_ids: [], exclusions: [] }
  const [participants, exclusions] = await Promise.all([
    db.from('secret_santa_participants').select('user_id').eq('draw_id', draw.id),
    db.from('secret_santa_exclusions').select('giver_id, receiver_id').eq('draw_id', draw.id),
  ])
  if (participants.error) throw participants.error
  if (exclusions.error) throw exclusions.error
  const pairs = exclusions.data.filter(e => e.giver_id < e.receiver_id).map(e => [e.giver_id, e.receiver_id])
  const { year, budget, exchange_date, status, drawn_at } = draw
  return { draw: { year, budget, exchange_date, status, drawn_at }, participant_ids: participants.data.map(p => p.user_id), exclusions: pairs }
}

export async function GET() {
  if (!(await isAdmin())) return fail('Acceso denegado', 403)
  try { return NextResponse.json({ success: true, data: await configuration() }) }
  catch (error) { console.error('Error reading secret santa config:', error); return fail('No se ha podido cargar el sorteo', 500) }
}

// PUT - Save participants, exclusions, budget and date while the draw is still a draft.
export async function PUT(request: NextRequest) {
  if (!(await isAdmin())) return fail('Acceso denegado', 403)
  const body = await request.json().catch(() => null)
  try {
    const db = createServerClient()
    const { data: members, error: membersError } = await db.from('users').select('id')
    if (membersError) throw membersError
    const invalid = secretSantaConfigError(body, new Set(members.map(m => m.id)))
    if (invalid) return fail(invalid, 400)
    const { participant_ids, exclusions, budget, exchange_date } = body as { participant_ids: string[]; exclusions: [string, string][]; budget?: string | null; exchange_date?: string | null }

    let draw = await currentDraw()
    if (draw?.status === 'drawn') return fail('El sorteo ya está hecho. Repítelo para cambiar la configuración.', 409)
    const fields = { budget: budget?.trim() || null, exchange_date: exchange_date || null, updated_at: new Date().toISOString() }
    if (draw) {
      const { error } = await db.from('secret_santa_draws').update(fields).eq('id', draw.id).eq('status', 'draft')
      if (error) throw error
    } else {
      const { data, error } = await db.from('secret_santa_draws').insert({ year: secretSantaSeason(), ...fields })
        .select('id, year, budget, exchange_date, status, drawn_at').single()
      if (error) throw error
      draw = data
    }
    const { error } = await db.rpc('save_secret_santa_config', {
      draw_id: draw!.id,
      participant_ids,
      exclusion_givers: exclusions.flatMap(([a, b]) => [a, b]),
      exclusion_receivers: exclusions.flatMap(([a, b]) => [b, a]),
    })
    if (error) return error.message.includes('draw_not_editable') ? fail('El sorteo ya está hecho.', 409) : Promise.reject(error)
    return NextResponse.json({ success: true, data: await configuration() })
  } catch (error) {
    console.error('Error saving secret santa config:', error)
    return fail('No se ha podido guardar el sorteo', 500)
  }
}

// POST - Run the draw with the saved configuration and tell every participant.
export async function POST() {
  if (!(await isAdmin())) return fail('Acceso denegado', 403)
  try {
    const db = createServerClient()
    const draw = await currentDraw()
    if (!draw) return fail('Guarda primero los participantes del sorteo.', 400)
    if (draw.status === 'drawn') return fail('El sorteo ya está hecho.', 409)
    const config = await configuration()
    if (config.participant_ids.length < 3) return fail('Hacen falta al menos 3 participantes.', 400)
    const pairs = drawSecretSanta(config.participant_ids, config.exclusions.flatMap(([a, b]) => [{ giver_id: a, receiver_id: b }, { giver_id: b, receiver_id: a }]))
    if (!pairs) return fail('Con estas exclusiones no hay ningún reparto posible. Quita alguna exclusión.', 422)
    const { error } = await db.rpc('save_secret_santa_result', { draw_id: draw.id, giver_ids: pairs.map(p => p.giver_id), receiver_ids: pairs.map(p => p.receiver_id) })
    if (error) return error.message.includes('draw_not_editable') ? fail('El sorteo ya está hecho.', 409) : Promise.reject(error)
    const notices = await notifySecretSantaDraw(draw, config.participant_ids)
    return NextResponse.json({ success: true, data: { ...(await configuration()), participants: config.participant_ids.length, notices } })
  } catch (error) {
    console.error('Error running secret santa:', error)
    return fail('No se ha podido hacer el sorteo', 500)
  }
}

// DELETE - Forget the result and return to the draft, to change participants and draw again.
export async function DELETE() {
  if (!(await isAdmin())) return fail('Acceso denegado', 403)
  try {
    const draw = await currentDraw()
    if (!draw) return fail('No hay sorteo que repetir.', 404)
    const { error } = await createServerClient().rpc('reset_secret_santa_draw', { draw_id: draw.id })
    if (error) throw error
    return NextResponse.json({ success: true, data: await configuration() })
  } catch (error) {
    console.error('Error resetting secret santa:', error)
    return fail('No se ha podido reiniciar el sorteo', 500)
  }
}
