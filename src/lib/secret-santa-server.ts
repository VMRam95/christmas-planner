import { createServerClient } from '@/lib/supabase/server'
import { sendEmailBatch } from '@/lib/email/client'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://christmas-planner.vercel.app'

/** The Christmas a draw belongs to: early January still counts as the previous season. */
export const secretSantaSeason = (now = new Date()) => now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear()

const formatDate = (iso: string | null) => iso
  ? new Date(iso + 'T12:00:00Z').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
  : ''

/**
 * Tells every participant that the draw is done: a bell notice and an email that never names the recipient,
 * so mailboxes and email logs cannot reveal the result. Returns delivery counts for the administrator.
 */
export async function notifySecretSantaDraw(draw: { year: number; budget: string | null; exchange_date: string | null }, participantIds: string[]) {
  const db = createServerClient()
  const { error: bellError } = await db.from('notifications').insert(participantIds.map(user_id => ({
    user_id, type: 'secret_santa', title: 'Ya tienes amigo invisible', message: 'Entra para descubrir a quién le regalas', link: '/amigo-invisible',
  })))
  if (bellError) console.error('Secret santa bell notices failed:', bellError)

  if (process.env.EMAIL_DELIVERY_ENABLED !== 'true') return { bell: !bellError, emailed: 0, email_failed: 0, email_disabled: true }
  const { data: users, error } = await db.from('users').select('email, name').in('id', participantIds)
  if (error || !users) return { bell: !bellError, emailed: 0, email_failed: participantIds.length, email_disabled: false }
  const batch = await sendEmailBatch(users.map(u => ({
    email: u.email,
    data: { to_name: u.name, year: draw.year, budget: draw.budget || '', exchange_date: formatDate(draw.exchange_date), link: `${APP_URL}/amigo-invisible`, app_url: APP_URL },
  })), 'christmas-planner/secret-santa-draw')
  if (batch.failed) console.error('Secret santa emails failed:', batch.errors)
  return { bell: !bellError, emailed: batch.sent, email_failed: batch.failed, email_disabled: false }
}
