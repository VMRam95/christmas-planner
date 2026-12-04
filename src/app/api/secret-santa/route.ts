import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase/server'
import { secretSantaSeason } from '@/lib/secret-santa-server'

// GET - The signed-in member's own Secret Santa: only whom they give to, never who gives to them.
export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ success: false, error: 'No autenticado' }, { status: 401 })
  try {
    const db = createServerClient()
    const { data: draw, error } = await db.from('secret_santa_draws').select('id, year, budget, exchange_date, status')
      .eq('year', secretSantaSeason()).maybeSingle()
    if (error) throw error
    if (!draw) return NextResponse.json({ success: true, data: { draw: null, participating: false, recipient: null } })

    const { data: participant, error: participantError } = await db.from('secret_santa_participants').select('user_id')
      .eq('draw_id', draw.id).eq('user_id', session.user.id).maybeSingle()
    if (participantError) throw participantError

    let recipient = null
    if (participant && draw.status === 'drawn') {
      const { data: own, error: ownError } = await db.from('secret_santa_assignments').select('receiver_id')
        .eq('draw_id', draw.id).eq('giver_id', session.user.id).maybeSingle()
      if (ownError) throw ownError
      if (own) {
        const { data: user, error: userError } = await db.from('users').select('id, name, avatar_url').eq('id', own.receiver_id).single()
        if (userError) throw userError
        recipient = user
      }
    }
    const { year, budget, exchange_date, status } = draw
    return NextResponse.json({ success: true, data: { draw: { year, budget, exchange_date, status }, participating: !!participant, recipient } })
  } catch (error) {
    console.error('Error reading secret santa:', error)
    return NextResponse.json({ success: false, error: 'No se ha podido cargar tu amigo invisible' }, { status: 500 })
  }
}
