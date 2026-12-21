// Creates the sample data behind each persona on the start screen: a profile,
// contacts who already said yes and, for the search and rescue coordinator,
// a trip that is already overdue. It is ordinary data, so every screen and
// the clock treat it like anyone else's.
import { PERSONAS } from '../public/shared/personas.js';
import { STAGES, MINUTE, DEFAULT_GRACE, stageDueAt } from '../public/shared/stages.js';
import { createProfile, addContact } from './profiles.js';
import { createTrip, advanceTrip, receiveReply, InputError } from './trips.js';

export async function createPersona(store, key, input, now) {
  const persona = Object.hasOwn(PERSONAS, key) ? PERSONAS[key] : null;
  if (!persona) throw new InputError({ persona: 'Choose one of the people on the start screen.' });
  const { profile, token } = await createProfile(store, { under18: persona.under18 }, now);
  profile.name = persona.name;
  profile.phone = persona.phone || null;
  profile.phoneVerified = !!persona.phone;
  profile.pendingPhone = persona.pendingPhone || null;
  await store.transaction((tx) => tx.put('profiles', profile));

  const contacts = [];
  for (const c of persona.contacts) {
    const { id } = await addContact(store, profile, c, now);
    contacts.push(await store.transaction(async (tx) => {
      const row = await tx.row('contacts', id, true);
      Object.assign(row, { status: 'yes', answeredAt: now, shared: true });
      await tx.put('contacts', row);
      return row;
    }));
  }
  const trip = persona.overdueTrip
    ? await createOverdueTrip(store, persona.overdueTrip, { profile, contacts, timeZone: input.timeZone }, now) : null;
  return { profile, token, trip };
}

// Plays a trip through all five steps at the times they would have run, so
// the coordinator sees a believable history that ended 5 minutes ago.
async function createOverdueTrip(store, sample, { profile, contacts, timeZone }, now) {
  const { reply, ...plan } = sample;
  const lastStep = stageDueAt({ backBy: 0, graceMinutes: DEFAULT_GRACE }, STAGES.at(-1));
  const backBy = now - lastStep - 5 * MINUTE;
  const { trip, token } = await createTrip(store, {
    ...plan, backBy, timeZone, contactIds: contacts.map((c) => c.id),
  }, backBy - 6 * 60 * MINUTE, { profile, contacts });
  for (const stage of STAGES) {
    const at = stageDueAt(trip, stage);
    await advanceTrip(store, trip.id, at);
    if (stage.key === 'contact') await receiveReply(store, trip.id, 'contact', reply, at + 4 * MINUTE);
  }
  return { id: trip.id, token };
}
