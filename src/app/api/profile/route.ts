import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase/server'
import { SIZE_FIELDS, sizesError } from '@/lib/validation'
// Updates the name, the three sizes, or both. Sizes are only accepted all together.
export async function PUT(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') return NextResponse.json({ success: false, error: 'Datos no válidos.' }, { status: 400 })
  const update: Record<string, string> = {}
  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 80)
      return NextResponse.json({ success: false, error: 'El nombre debe tener entre 1 y 80 caracteres.' }, { status: 400 })
    update.name = body.name.trim()
  }
  if (SIZE_FIELDS.some(f => body[f.key] !== undefined)) {
    const error = sizesError(body)
    if (error) return NextResponse.json({ success: false, error }, { status: 400 })
    for (const f of SIZE_FIELDS) update[f.key] = body[f.key].trim()
  }
  if (!Object.keys(update).length) return NextResponse.json({ success: false, error: 'No hay cambios que guardar.' }, { status: 400 })
  const { data, error } = await createServerClient().from('users').update(update).eq('id', session.user.id).select().single()
  return error ? NextResponse.json({ success: false, error: 'No se pudo guardar el perfil.' }, { status: 500 }) : NextResponse.json({ success: true, data })
}
