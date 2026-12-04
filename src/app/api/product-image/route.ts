import { createHash } from 'node:crypto'
import { getSession } from '@/lib/auth'
import { loadProductImage, productUrl } from '@/lib/product-image'
import { createServerClient } from '@/lib/supabase/server'

import type { NextRequest } from 'next/server'

export const runtime = 'nodejs'
const noStore = { 'Cache-Control': 'no-store' }
const BUCKET = 'christmas-product-previews'
// The request URL is versioned (&v=), so a stored preview can be cached by the browser for a month.
const cached = { 'Cache-Control': 'private, max-age=2592000, immutable', 'X-Content-Type-Options': 'nosniff' }

export async function GET(request: NextRequest): Promise<Response> {
  if (!await getSession()) return new Response(null, { status: 401, headers: noStore })
  const url = request.nextUrl.searchParams.get('url')
  try { productUrl(url ?? '') } catch { return new Response(null, { status: 400, headers: noStore }) }

  const storage = createServerClient().storage.from(BUCKET)
  const key = createHash('sha256').update(url!).digest('hex')
  // A missing preview is remembered for a day so a page without image is not scraped on every visit.
  const missKey = `missing/${key}-${new Date().toISOString().slice(0, 10)}`
  const [hit, miss] = await Promise.all([storage.download(key), storage.download(missKey)])
  if (hit.data && hit.data.type.startsWith('image/')) return new Response(hit.data, { headers: { ...cached, 'Content-Type': hit.data.type } })
  if (miss.data) return new Response(null, { status: 404, headers: noStore })

  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(8000)])
    const image = await loadProductImage(url!, signal)
    if (image) {
      await storage.upload(key, image.body, { contentType: image.type, upsert: true }).catch(() => null)
      return new Response(new Uint8Array(image.body), { headers: { ...cached, 'Content-Type': image.type } })
    }
    await storage.upload(missKey, 'none', { contentType: 'text/plain', upsert: true }).catch(() => null)
  } catch { /* Store unavailable, blocked preview or timeout: keep the wish usable and retry next time. */ }
  return new Response(null, { status: 404, headers: noStore })
}
