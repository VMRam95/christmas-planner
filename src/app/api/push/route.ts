import { NextResponse, type NextRequest } from 'next/server'
import { getSession } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase/server'
import { pushAvailable } from '@/lib/push'
import { parseSubscription } from '@/lib/validation'

const json = (body: object, status = 200) => NextResponse.json(body, { status })

// GET - Whether this device's subscription is registered for the current member.
export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) return json({ success: false, error: 'No autorizado' }, 401)
  const endpoint = request.nextUrl.searchParams.get('endpoint')
  let subscribed = false
  if (endpoint && endpoint.length <= 2048) {
    const { data } = await createServerClient().from('push_subscriptions').select('id').eq('endpoint', endpoint).eq('user_id', session.user.id).maybeSingle()
    subscribed = !!data
  }
  return json({ success: true, data: { available: pushAvailable(), public_key: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null, subscribed } })
}

// POST - Register this device. An endpoint belongs to one member: a shared device moves to whoever subscribes last.
export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return json({ success: false, error: 'No autorizado' }, 401)
  if (!pushAvailable()) return json({ success: false, error: 'Las notificaciones push no están disponibles' }, 503)
  const sub = parseSubscription(await request.json().catch(() => null))
  if (!sub) return json({ success: false, error: 'Suscripción inválida' }, 400)
  const { error } = await createServerClient().from('push_subscriptions')
    .upsert({ ...sub, user_id: session.user.id }, { onConflict: 'endpoint' })
  if (error) return json({ success: false, error: 'No se pudo activar el aviso en este dispositivo' }, 500)
  return json({ success: true, data: null })
}

// DELETE - Unregister this device (only the member's own subscription).
export async function DELETE(request: NextRequest) {
  const session = await getSession()
  if (!session) return json({ success: false, error: 'No autorizado' }, 401)
  const body = await request.json().catch(() => null)
  const endpoint = body && typeof body.endpoint === 'string' && body.endpoint.length <= 2048 ? body.endpoint : null
  if (!endpoint) return json({ success: false, error: 'Datos inválidos' }, 400)
  const { error } = await createServerClient().from('push_subscriptions').delete().eq('endpoint', endpoint).eq('user_id', session.user.id)
  if (error) return json({ success: false, error: 'No se pudo desactivar el aviso' }, 500)
  return json({ success: true, data: null })
}
