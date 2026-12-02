// Saved stays: bookmark whole hotels or individual room types, persisted in
// localStorage under a namespaced key. Provides the ♡ entry point for the
// globe panel, the save buttons used by the hotel card and room panel, and
// the glass modal that lists saved items with Explore / Remove actions.
// Invalid JSON or unavailable storage degrades to an in-memory list.

import { hotels } from '../data/hotels.js';
import { places } from '../data/places.js';
import { rooms } from '../data/rooms.js';
import { ROOM_HASH } from '../rooms/builders/index.js';

const KEY = 'roomcheck.savedStays';
const listeners = new Set();

/* ------------------------------------------------------------ storage --- */

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const v = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    // Keep only well-formed entries with a known hotel/room.
    return v.filter((e) => e && typeof e.id === 'string' && resolve(e.id));
  } catch (e) {
    /* storage unavailable or invalid JSON */
    return [];
  }
}

function persist(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch (e) {
    /* storage unavailable — keep working in memory */
  }
}

let saved = load();

function emit() {
  persist(saved);
  for (const fn of listeners) fn(saved);
}

/* ------------------------------------------------------------- lookup --- */

// id: 'hotel:jw' or 'room:jwKing'. Resolves to live data objects.
export function resolve(id) {
  const [kind, key] = id.split(':');
  if (kind === 'hotel') {
    const hotel = hotels.find((h) => h.key === key);
    return hotel ? { kind, hotel } : null;
  }
  if (kind === 'room') {
    const room = rooms.find((r) => r.key === key);
    const hotel = room && hotels.find((h) => h.roomTypes.includes(room.key));
    return room && hotel ? { kind, room, hotel } : null;
  }
  return null;
}

function placeOf(hotel) {
  return places.find((p) => p.hotels.includes(hotel.key)) || null;
}

/* ------------------------------------------------------------- public --- */

export function isSaved(id) {
  return saved.some((e) => e.id === id);
}

export function count() {
  return saved.length;
}

export function onSavedChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Toggle: returns the new saved state for the id.
export function toggleSave(id) {
  const item = resolve(id);
  if (!item) return false;
  const i = saved.findIndex((e) => e.id === id);
  if (i >= 0) saved.splice(i, 1);
  else saved.push({ id, at: Date.now() });
  emit();
  return i < 0;
}

export function removeSaved(id) {
  saved = saved.filter((e) => e.id !== id);
  emit();
}

/* --------------------------------------------------------------- modal --- */

let modalEl = null;
let navigate = null; // set by main.js at boot: ({ hotel, room? }) => void

export function setExploreNavigation(fn) {
  navigate = fn;
}

export function openSavedStays() {
  closeSavedStays();

  modalEl = document.createElement('div');
  modalEl.className = 'saved-modal';

  const box = document.createElement('div');
  box.className = 'saved-box';

  const head = document.createElement('div');
  head.className = 'saved-head';
  const title = document.createElement('b');
  title.textContent = '♡ Saved stays';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'saved-close';
  closeBtn.textContent = '✕';
  closeBtn.setAttribute('aria-label', 'Close saved stays');
  closeBtn.addEventListener('click', closeSavedStays);
  head.append(title, closeBtn);

  const list = document.createElement('div');
  list.className = 'saved-list';
  renderList(list);
  box.append(head, list);
  modalEl.appendChild(box);

  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) closeSavedStays();
  });
  document.body.appendChild(modalEl);
}

export function closeSavedStays() {
  if (modalEl) {
    modalEl.remove();
    modalEl = null;
  }
}

function renderList(listEl) {
  listEl.replaceChildren();
  if (!saved.length) {
    const empty = document.createElement('div');
    empty.className = 'saved-empty';
    empty.textContent = 'Nothing saved yet. Open a hotel on the city map and tap ♡ Save, or use Save in a room panel, to keep it here.';
    listEl.appendChild(empty);
    return;
  }
  for (const entry of saved) {
    const item = resolve(entry.id);
    if (!item) continue;
    listEl.appendChild(row(item));
  }
}

function row({ kind, hotel, room }) {
  const el = document.createElement('div');
  el.className = 'saved-row';

  const thumb = document.createElement('img');
  thumb.src = `assets/${room ? room.photos[0] : (hotel.heroPhoto || rooms.find((r) => r.key === hotel.roomTypes[0])?.photos[0])}`;
  thumb.alt = (room || hotel).name;
  thumb.loading = 'lazy';

  const info = document.createElement('div');
  info.className = 'saved-info';
  const name = document.createElement('b');
  name.textContent = room ? room.name : hotel.name;
  const sub = document.createElement('span');
  sub.textContent = room
    ? `${hotel.shortName} · ${placeOf(hotel)?.name || ''} · ${room.listedSize}`
    : `${placeOf(hotel)?.name || ''} · ${hotel.roomTypes.length} room types`;
  info.append(name, sub);

  const actions = document.createElement('div');
  actions.className = 'saved-actions';
  const explore = document.createElement('button');
  explore.type = 'button';
  explore.className = 'saved-explore';
  explore.textContent = 'Explore';
  explore.addEventListener('click', () => {
    closeSavedStays();
    if (navigate) navigate({ hotel, room });
  });
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'saved-remove';
  remove.textContent = 'Remove';
  remove.addEventListener('click', () => {
    removeSaved(`${kind}:${room ? room.key : hotel.key}`);
    // Re-render this modal's list (and every other open button state).
    if (modalEl) renderList(modalEl.querySelector('.saved-list'));
  });
  actions.append(explore, remove);

  el.append(thumb, info, actions);
  return el;
}

/* -------------------------------------------------------- save buttons --- */

// Compact ♡/♥ button for the hotel card or the room panel. Keeps itself in
// sync with the shared saved state.
export function createSaveButton(id, { hotelName }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'save-btn';
  const sync = () => {
    const on = isSaved(id);
    btn.textContent = on ? '♥ Saved' : '♡ Save';
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
  };
  btn.addEventListener('click', () => {
    const on = toggleSave(id);
    const what = id.startsWith('room:')
      ? `Room ${hotelName ? hotelName + ' ' : ''}${(resolve(id)?.room || {}).name || ''}`
      : (resolve(id)?.hotel || {}).name || '';
    // A tiny confirmation comes from the caller's toast if provided.
    btn.dispatchEvent(new CustomEvent('saved-toggle', { detail: { on, what }, bubbles: true }));
  });
  onSavedChange(sync);
  sync();
  return btn;
}

/* ------------------------------------------------------------ entry pt --- */

// "♡ Saved stays" chip with live count badge, for the globe panel.
export function createSavedEntry() {
  const wrap = document.createElement('div');
  wrap.className = 'saved-entry';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '♡ Saved stays';
  const badge = document.createElement('span');
  badge.className = 'saved-count';
  const sync = () => {
    const n = count();
    badge.textContent = n > 9 ? '9+' : String(n);
    badge.style.display = n ? '' : 'none';
  };
  btn.addEventListener('click', openSavedStays);
  onSavedChange(sync);
  sync();
  wrap.append(btn, badge);
  return wrap;
}
