// Left-hand room panel (scrollable; collapses to a ☰ button on phones):
// room + hotel, listed vs 3D floor area, bed and ceiling, listing facts, the
// "fits your group" note, warnings, photo thumbnails, "View as", action
// buttons, "Compare other rooms here" and the compact booking widget.

import { rooms } from '../data/rooms.js';
import { createBookingWidget, guestCount, onStayChange } from './booking.js';

export const VIEWERS = {
  stand: { label: 'Standing adult (eye 1.60 m)', eye: 1.6, r: 0.22 },
  wheel: { label: 'Wheelchair user (eye 1.20 m, 0.72 m wide)', eye: 1.2, r: 0.36 },
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createRoomPanel({ toast, actions }) {
  const el = document.createElement('aside');
  el.className = 'room-panel';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'room-panel-toggle';
  toggle.textContent = '☰ Room';
  toggle.addEventListener('click', () => el.classList.toggle('open'));

  let current = null; // { hotel, room, ctx }
  let viewer = 'stand';
  let sheersOpen = false;
  let measurements = []; // [{text}] from the measure tool

  function fitsHtml(room) {
    const n = guestCount();
    return n <= room.maxGuests
      ? `<div class="rp-note ok">✓ Fits your group of ${n}.</div>`
      : `<div class="rp-note warn">⚠ Your group is ${n}, but this room takes max ${room.maxGuests}.</div>`;
  }

  function render() {
    if (!current) return;
    const { hotel, room, ctx } = current;
    const area = (ctx.W * ctx.L).toFixed(1);
    const others = hotel.roomTypes.filter((k) => k !== room.key).map((k) => rooms.find((r) => r.key === k)).filter(Boolean);
    el.innerHTML = `
      <div class="rp-head"><h2>${esc(room.name)}</h2><div class="rp-sub">${esc(hotel.shortName)}</div></div>
      <div class="rp-size">
        <div><span>Listing says</span><b>${esc(room.listedSize)}</b></div>
        <div><span>3D model floor area</span><b>${area} m²</b><small>${ctx.W} × ${ctx.L} m</small></div>
      </div>
      <div class="rp-line">🛏 ${esc(room.beds)}</div>
      <div class="rp-line">↕ Ceiling ${ctx.H.toFixed(2)} m</div>
      <ul class="rp-facts">${room.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      <div class="rp-fits">${fitsHtml(room)}</div>
      ${(room.warnings || []).map((w) => `<div class="rp-note warn">🔎 ${esc(w)}</div>`).join('')}
      ${room.photos?.length ? `<div class="rp-label">Listing photos</div><div class="rp-thumbs">${room.photos.map((p, i) => `<img src="assets/${esc(p)}" alt="Listing photo ${i + 1}" data-i="${i}">`).join('')}</div>` : ''}
      <label class="rp-label" for="rp-viewer">View as</label>
      <select id="rp-viewer">${Object.entries(VIEWERS).map(([k, v]) => `<option value="${k}"${k === viewer ? ' selected' : ''}>${esc(v.label)}</option>`).join('')}</select>
      <div class="rp-buttons">
        <button type="button" data-a="measure">📏 Measure (M)</button>
        <button type="button" data-a="door">🚪 Back to door</button>
        <button type="button" data-a="window">🪟 Go to window</button>
        <button type="button" data-a="sheers">${sheersOpen ? '🌫 Close sheers' : '🌤 Open sheers'}</button>
        <button type="button" data-a="spots" class="wide">📷 Photo spots</button>
      </div>
      ${measurements.length ? `<div class="rp-label">Measurements</div><div class="rp-measure">${measurements.map((m, i) => `<div class="rp-measure-row"><span>${i + 1}.</span><b>${esc(m.text)}</b></div>`).join('')}<button type="button" data-a="clearMeasure">clear</button></div>` : ''}
      ${others.length ? `<div class="rp-label">Compare other rooms here</div><div class="rp-swap">${others.map((r) => `<button type="button" data-room="${r.key}">${esc(r.name)} · ${esc(r.listedSize)}</button>`).join('')}</div>` : ''}
      <div class="rp-booking"></div>
    `;
    el.querySelector('.rp-booking').appendChild(createBookingWidget({ hotel, toast, compact: true }));
    el.querySelector('#rp-viewer').addEventListener('change', (e) => {
      viewer = e.target.value;
      actions.viewer?.(VIEWERS[viewer]);
      e.target.blur();
    });
    el.querySelectorAll('[data-a]').forEach((b) =>
      b.addEventListener('click', () => {
        const a = b.dataset.a;
        if (a === 'sheers') {
          sheersOpen = !sheersOpen;
          actions.sheers?.(sheersOpen);
          b.textContent = sheersOpen ? '🌫 Close sheers' : '🌤 Open sheers';
        } else if (a === 'window') {
          sheersOpen = true;
          actions.window?.();
          render();
        } else if (actions[a]) actions[a]();
      })
    );
    el.querySelectorAll('[data-room]').forEach((b) =>
      b.addEventListener('click', () => actions.switchRoom?.(rooms.find((r) => r.key === b.dataset.room)))
    );
    el.querySelectorAll('.rp-thumbs img').forEach((img) =>
      img.addEventListener('click', () => (actions.photo ? actions.photo(+img.dataset.i) : window.open(img.src, '_blank')))
    );
  }

  // Keep the fits note in sync with the guest count.
  onStayChange(() => {
    if (!current) return;
    const box = el.querySelector('.rp-fits');
    if (box) box.innerHTML = fitsHtml(current.room);
  });

  return {
    el,
    toggle,
    show(hotel, room, ctx) {
      current = { hotel, room, ctx };
      sheersOpen = false;
      render();
      document.body.append(el, toggle);
    },
    hide() {
      el.remove();
      toggle.remove();
      el.classList.remove('open');
    },
    get viewer() {
      return VIEWERS[viewer];
    },
    // Called by the measure tool with its current measurement list.
    showMeasurements(list) {
      measurements = (list || []).map((m) => ({
        text: m.dist < 1 ? `${Math.round(m.dist * 100)} cm` : `${m.dist.toFixed(2)} m`,
      }));
      render();
    },
    refresh() {
      render();
    },
  };
}
