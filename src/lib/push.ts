import webpush from 'web-push'
import { createServerClient } from '@/lib/supabase/server'

export type PushMessage = { title: string; body: string; link?: string | null; tag?: string }

export function pushAvailable() {
  return !!(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT)
}

/**
 * Best effort: a push failure never undoes the in-app notification that triggered it.
 * Subscriptions the push service reports as gone (404/410) are removed.
 */
export async function sendPush(userIds: string[], message: PushMessage): Promise<number> {
  if (!pushAvailable() || userIds.length === 0) return 0
  webpush.setVapidDetails(process.env.VAPID_SUBJECT!, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!)
  const supabase = createServerClient()
  const { data: subs, error } = await supabase.from('push_subscriptions').select('id, endpoint, p256dh, auth').in('user_id', userIds)
  if (error || !subs) return 0
  const link = message.link?.startsWith('/') && !message.link.startsWith('//') ? message.link : '/dashboard'
  const payload = JSON.stringify({ title: message.title, body: message.body, link, tag: message.tag })
  let sent = 0
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400, timeout: 5000 })
      sent++
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode
      if (status === 404 || status === 410) await supabase.from('push_subscriptions').delete().eq('id', s.id)
      else console.error('Push delivery failed', status ?? 'network')
    }
  }))
  return sent
}
