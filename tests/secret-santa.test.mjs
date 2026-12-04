import { test } from 'node:test'
import assert from 'node:assert/strict'
import { drawSecretSanta, secretSantaConfigError } from '../src/lib/secret-santa.ts'

const people = ['ana', 'bea', 'carlos', 'dani', 'eva']
const isValid = (pairs, participants, exclusions = []) => {
  assert.equal(pairs.length, participants.length)
  assert.deepEqual(new Set(pairs.map(p => p.giver_id)), new Set(participants))
  assert.deepEqual(new Set(pairs.map(p => p.receiver_id)), new Set(participants))
  for (const p of pairs) {
    assert.notEqual(p.giver_id, p.receiver_id)
    assert.ok(!exclusions.some(e => e.giver_id === p.giver_id && e.receiver_id === p.receiver_id), 'excluded pair assigned')
  }
}

test('every participant gives and receives exactly once, never to themselves', () => {
  for (let i = 0; i < 500; i++) isValid(drawSecretSanta(people), people)
})

test('exclusions are always respected', () => {
  const exclusions = [{ giver_id: 'ana', receiver_id: 'bea' }, { giver_id: 'bea', receiver_id: 'ana' }, { giver_id: 'carlos', receiver_id: 'dani' }, { giver_id: 'dani', receiver_id: 'carlos' }]
  for (let i = 0; i < 500; i++) isValid(drawSecretSanta(people, exclusions), people, exclusions)
})

test('impossible draws and too few or repeated participants return null', () => {
  assert.equal(drawSecretSanta(['ana', 'bea']), null)
  assert.equal(drawSecretSanta(['ana', 'ana', 'bea']), null)
  const blockAll = ['bea', 'carlos'].map(r => ({ giver_id: 'ana', receiver_id: r }))
  assert.equal(drawSecretSanta(['ana', 'bea', 'carlos'], blockAll), null)
})

test('the result is random: every allowed recipient appears for a giver', () => {
  const seen = new Set()
  for (let i = 0; i < 400; i++) seen.add(drawSecretSanta(people).find(p => p.giver_id === 'ana').receiver_id)
  assert.deepEqual(seen, new Set(['bea', 'carlos', 'dani', 'eva']))
})

test('configuration only accepts family members, valid pairs, budget and date', () => {
  const members = new Set(people)
  const ok = { participant_ids: ['ana', 'bea', 'carlos'], exclusions: [['ana', 'bea']], budget: '30 €', exchange_date: '2026-12-24' }
  assert.equal(secretSantaConfigError(ok, members), null)
  assert.ok(secretSantaConfigError({ ...ok, participant_ids: ['ana', 'intruso'] }, members))
  assert.ok(secretSantaConfigError({ ...ok, participant_ids: ['ana', 'ana'] }, members))
  assert.ok(secretSantaConfigError({ ...ok, exclusions: [['ana', 'ana']] }, members))
  assert.ok(secretSantaConfigError({ ...ok, exclusions: [['ana', 'dani']] }, members), 'exclusion outside the participants')
  assert.ok(secretSantaConfigError({ ...ok, budget: 'x'.repeat(81) }, members))
  assert.ok(secretSantaConfigError({ ...ok, exchange_date: '24/12/2026' }, members))
  assert.ok(secretSantaConfigError([], members))
})
