export const isId = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
export const isEmail = (value: unknown): value is string => typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
export function giftError(data: { title?: unknown; description?: unknown; url?: unknown; priority?: unknown }, partial = false, requireUrl = false): string | null {
  if ((!partial || data.title !== undefined) && (typeof data.title !== 'string' || !data.title.trim() || data.title.trim().length > 120)) return 'El título debe tener entre 1 y 120 caracteres.'
  if (requireUrl && (!partial || data.url !== undefined) && (typeof data.url !== 'string' || !data.url.trim())) return 'Añade el enlace del producto.'
  if (data.description != null && (typeof data.description !== 'string' || data.description.length > 2000)) return 'La descripción admite hasta 2.000 caracteres.'
  if (data.url != null && data.url !== '') {
    if (typeof data.url !== 'string' || data.url.length > 2048) return 'El enlace no es válido.'
    try { const url = new URL(data.url.trim()); if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return 'Utiliza un enlace http o https sin credenciales.' } catch { return 'Introduce un enlace completo, como https://tienda.com/producto.' }
  }
  if (data.priority !== undefined && ![1, 2, 3].includes(data.priority as number)) return 'Selecciona una prioridad válida.'
  return null
}

export function passwordError(value: unknown): string | null {
  return typeof value !== 'string' || value.length < 12 || value.length > 128
    ? 'La contraseña debe tener entre 12 y 128 caracteres.'
    : null
}

/** Validates a browser PushSubscription.toJSON() payload before it is stored. */
export function parseSubscription(value: unknown) {
  if (!value || typeof value !== 'object') return null
  const { endpoint, keys } = value as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }
  if (typeof endpoint !== 'string' || endpoint.length > 2048 || !keys || typeof keys !== 'object') return null
  try { if (new URL(endpoint).protocol !== 'https:') return null } catch { return null }
  const b64 = /^[A-Za-z0-9_-]+=*$/
  if (typeof keys.p256dh !== 'string' || keys.p256dh.length > 256 || !b64.test(keys.p256dh)) return null
  if (typeof keys.auth !== 'string' || keys.auth.length > 64 || !b64.test(keys.auth)) return null
  return { endpoint, p256dh: keys.p256dh, auth: keys.auth }
}
