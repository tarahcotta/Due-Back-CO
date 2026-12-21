import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPglite } from '../server/store.js';
import { createPersona } from '../server/personas.js';
import { publicProfile, sendCode } from '../server/profiles.js';
import { loadTrip, publicTrip } from '../server/trips.js';
import { PERSONAS } from '../public/shared/personas.js';

const NOW = Date.parse('2026-12-21T15:00:00-07:00');
const MIN = 60 * 1000;

test('each persona gets a profile that is ready for their first screen', async () => {
  const store = await openPglite();
  for (const [key, persona] of Object.entries(PERSONAS)) {
    const { profile, trip } = await createPersona(store, key, {}, NOW);
    const view = await publicProfile(store, profile, NOW);
    assert.equal(view.name, persona.name);
    assert.equal(view.under18, key === 'teen');
    assert.equal(view.phone, persona.phone || null);
    assert.deepEqual(view.contacts.map((c) => c.status), persona.contacts.map(() => 'yes'));
    assert.equal(!!trip, key === 'responder', 'only the coordinator starts with a trip');
  }
});

test('the teen still has to agree before their number is used', async () => {
  const store = await openPglite();
  const { profile } = await createPersona(store, 'teen', {}, NOW);
  assert.equal(profile.phoneVerified, false);
  await assert.rejects(sendCode(store, profile.id, PERSONAS.teen.pendingPhone, NOW), (err) => !!err.fields?.consent);
  await sendCode(store, profile.id, PERSONAS.teen.pendingPhone, NOW, true);
});

test('the coordinator gets an open case whose steps ran at their own times', async () => {
  const store = await openPglite();
  const { trip: ref } = await createPersona(store, 'responder', {}, NOW);
  const t = await publicTrip(store, await loadTrip(store, ref.id, NOW), NOW);
  assert.equal(t.caseStatus, 'open');
  assert.equal(t.packet.county, 'Boulder');
  assert.equal(t.packet.replies.length, 1);
  assert.equal(t.events.find((e) => e.kind === 'responder').at, NOW - 5 * MIN);
  const times = t.events.map((e) => e.at);
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
  assert.ok(new Set(times).size >= 5, 'the history is spread out');
});

test('an unknown persona is refused', async () => {
  const store = await openPglite();
  for (const key of ['nobody', 'constructor']) await assert.rejects(createPersona(store, key, {}, NOW), /Invalid/);
});

test('sample numbers are all in the range set aside for fiction', () => {
  const numbers = JSON.stringify(PERSONAS).match(/\d{3}-?\d{3}-?\d{4}/g);
  assert.ok(numbers.length >= 6);
  for (const n of numbers) assert.match(n.replace(/-/g, ''), /^\d{3}55501\d\d$/);
});
