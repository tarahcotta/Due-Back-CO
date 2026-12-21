// The start screen: pick one of the four personas and go through their flow
// with sample details, or use Due Back as yourself. Each persona keeps its
// own data on this phone (see setPersona in core.js), so trying one never
// touches a visitor's own trip.
import {
  main, esc, render, api, local, setProfile, persona, setPersona, peek, busy, showError, badge, timeZone, hhmm, sameDay,
} from './core.js';
import { PERSONAS } from '../shared/personas.js';
import { MINUTE } from '../shared/stages.js';

export async function startScreen() {
  const own = await ownTripCard();
  render(`
    <h1>Leave a plan before you go</h1>
    <p class="lede">If you don't check in, we make sure someone does.</p>
    ${own}
    <h2>Who do you want to try it as?</h2>
    <p>Pick a person to go through their flow. Their details are made up and filled in for you.</p>
    <div id="err"></div>
    <ul class="sticker-list">${Object.entries(PERSONAS).map(([key, p]) => personaCard(key, p)).join('')}</ul>
    <h2>Or try it another way</h2>
    <ul class="list">
      <li><a class="list-link" href="#/home" data-own><span><span class="list-title">Use it as yourself</span><br><span class="secondary small">Set it up with your own details.</span></span></a></li>
      <li><a class="list-link" href="#/sticker" data-own><span><span class="list-title">Start from a sticker</span><br><span class="secondary small">Make a plan by text, with no app.</span></span></a></li>
    </ul>
  `, '');
  main.querySelectorAll('[data-own]').forEach((a) => a.addEventListener('click', () => setPersona(null)));
  main.querySelectorAll('[data-try]').forEach((b) => b.addEventListener('click', () => busy(b, 'Opening…', () => begin(b.dataset.try))));
  main.querySelectorAll('[data-continue]').forEach((b) => b.addEventListener('click', () => resume(b.dataset.continue)));
}

function personaCard(key, p) {
  const started = !!peek(key).profile;
  return `<li class="sticker"><div>
    <div class="msg-meta"><h3 id="p-${key}">${esc(p.title)}</h3>${started ? badge('accent', 'Started') : ''}</div>
    <p>${esc(p.who)}</p>
    <p class="secondary small">${esc(p.todo)}</p>
    ${started ? `<div class="btn-row">
      <button type="button" class="btn btn-secondary" data-continue="${key}" aria-describedby="p-${key}">Continue</button>
      <button type="button" class="btn btn-secondary" data-try="${key}" aria-describedby="p-${key}">Start over</button></div>`
    : `<button type="button" class="btn btn-secondary" data-try="${key}">${esc(p.button)}</button>`}
  </div></li>`;
}

// Someone's own running trip comes before anything else on this screen.
async function ownTripCard() {
  const { trip, pending } = peek(null);
  if (!trip && !pending) return '';
  if (trip) {
    try {
      const { status, data } = await api(`/api/trips/${trip.id}`, { token: trip.token });
      if (status === 404 || data.trip?.status === 'safe') return '';
    } catch { /* No connection: it may still be running, so keep the way in. */ }
  }
  return `<a class="card card-link" href="#/trip" data-own><h2 class="h3">You have a trip of your own</h2><p class="small">Open trip</p></a>`;
}

function resume(key) {
  setPersona(key);
  const p = PERSONAS[key];
  if (key === 'responder') location.hash = p.start;
  else if (local.trip() || local.pending()) location.hash = '#/trip';
  // Still in setup, or a plan not started yet: pick up at the beginning,
  // where what they typed is kept.
  else if (local.after() || local.draft().kind) location.hash = p.start;
  else location.hash = '#/home';
}

// Creates the persona's sample data and opens the first screen of their flow.
// Starting over deletes the last run first.
async function begin(key) {
  const before = persona();
  const p = PERSONAS[key];
  setPersona(key);
  // The practice "no signal" switch would block starting over.
  local.setNoSignal(false);
  try {
    if (local.profileKey()) {
      const gone = await api('/api/profile/delete', { method: 'POST', body: { whenClosed: true } });
      if (![200, 401].includes(gone.status)) throw new Error('server');
      local.clearAll();
    }
    const { status, data } = await api('/api/profile', { method: 'POST', body: { persona: key, timeZone: timeZone() } });
    if (status !== 201) throw new Error('server');
    local.setProfileKey(data.key);
    setProfile(data.profile);
    if (data.trip) local.addTrip(data.trip);
    if (p.draft) local.setDraft(withTime(p.draft));
    if (p.after) local.setAfter(p.after);
    location.hash = p.start;
  } catch (err) {
    setPersona(before);
    showError(main.querySelector('#err'), err);
    main.querySelector('#err').scrollIntoView({ block: 'center' });
  }
}

// The time field has to match the quick option the sample plan picked.
function withTime(draft) {
  if (!draft.chip) return draft;
  const at = Date.now() + draft.chip * MINUTE;
  return { ...draft, backTime: hhmm(at), backDay: sameDay(at, Date.now()) ? '0' : '1' };
}

// The bar under the header: who you're trying it as, and the way back to the
// start screen. It's on every screen except the start screen itself.
export function updateBar(onStart) {
  const bar = document.getElementById('start-bar');
  bar.hidden = onStart;
  const p = PERSONAS[persona()];
  bar.querySelector('#trying-as').textContent = p ? `Trying it as: ${p.short}` : '';
}
