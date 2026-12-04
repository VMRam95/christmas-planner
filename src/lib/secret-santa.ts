import { randomInt } from 'node:crypto'

export type Pair = { giver_id: string; receiver_id: string }

const shuffle = <T,>(items: T[]): T[] => {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) { const j = randomInt(i + 1); [out[i], out[j]] = [out[j], out[i]] }
  return out
}

/**
 * Random Secret Santa assignment: every participant gives exactly one gift and receives exactly one,
 * never to themselves nor to an excluded person. Returns null when the exclusions make it impossible.
 */
export function drawSecretSanta(participants: string[], exclusions: Pair[] = []): Pair[] | null {
  if (participants.length < 3 || new Set(participants).size !== participants.length) return null
  const blocked = new Set(exclusions.map(e => e.giver_id + '>' + e.receiver_id))
  const givers = shuffle(participants)
  const taken = new Set<string>()
  const result: Pair[] = []
  const place = (index: number): boolean => {
    if (index === givers.length) return true
    const giver = givers[index]
    for (const receiver of shuffle(participants)) {
      if (receiver === giver || taken.has(receiver) || blocked.has(giver + '>' + receiver)) continue
      taken.add(receiver); result.push({ giver_id: giver, receiver_id: receiver })
      if (place(index + 1)) return true
      taken.delete(receiver); result.pop()
    }
    return false
  }
  return place(0) ? result : null
}

/** Validates an administrator's draw configuration against the current family members. */
export function secretSantaConfigError(body: unknown, memberIds: Set<string>): string | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'Datos inválidos'
  const { participant_ids, exclusions, budget, exchange_date } = body as Record<string, unknown>
  if (!Array.isArray(participant_ids) || participant_ids.length > 100 || participant_ids.some(id => typeof id !== 'string' || !memberIds.has(id)) || new Set(participant_ids).size !== participant_ids.length)
    return 'Elige participantes de la familia.'
  if (!Array.isArray(exclusions) || exclusions.length > 200) return 'Las exclusiones no son válidas.'
  const chosen = new Set(participant_ids as string[])
  for (const pair of exclusions) {
    if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1] || !chosen.has(pair[0]) || !chosen.has(pair[1])) return 'Cada exclusión une a dos participantes distintos.'
  }
  if (budget != null && (typeof budget !== 'string' || budget.trim().length > 80)) return 'El presupuesto admite hasta 80 caracteres.'
  if (exchange_date != null && exchange_date !== '' && (typeof exchange_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(exchange_date) || Number.isNaN(Date.parse(exchange_date + 'T00:00:00Z'))))
    return 'La fecha no es válida.'
  return null
}
