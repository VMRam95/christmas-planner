import { createServerClient } from '@/lib/supabase/server'
import { sendPush } from '@/lib/push'
import { RELEASE } from '@/lib/release'

let announced: string | null = null

/**
 * Once per release: the first signed-in request after a production deploy claims RELEASE.id and
 * tells every member (bell + device push). Vercel previews share the database, so they never announce.
 * ponytail: the claim is taken before notifying; if that insert fails the release is not retried.
 */
export async function announceRelease() {
  if (announced === RELEASE.id || (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production')) return
  const db = createServerClient()
  const { error } = await db.from('release_notices').insert({ id: RELEASE.id })
  if (error) { if (error.code === '23505') announced = RELEASE.id; else console.error('Release notice claim failed', error.code); return }
  announced = RELEASE.id
  const { data: users } = await db.from('users').select('id')
  if (!users?.length) return
  const title = 'Nueva versión de Christmas Planner', link = '/help#novedades'
  const { error: bellError } = await db.from('notifications').insert(users.map(u => ({ user_id: u.id, type: 'release', title, message: RELEASE.title, link })))
  if (bellError) console.error('Release notice failed', bellError.code)
  await sendPush(users.map(u => u.id), { title, body: RELEASE.title, link, tag: 'release-' + RELEASE.id })
}
