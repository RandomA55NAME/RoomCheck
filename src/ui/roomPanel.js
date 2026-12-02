// Left-hand room panel (scrollable; collapses to a ☰ button on phones):
// room + hotel, listed vs 3D floor area, bed and ceiling, listing facts, the
// "fits your group" note, warnings, photo thumbnails, "View as", action
// buttons, "Compare other rooms here" and the compact booking widget.

import { rooms } from '../data/rooms.js';
import { createBookingWidget, guestCount, onStayChange } from './booking.js';
import { createSaveButton } from './savedStays.js';

export const VIEWERS = {
  stand: { label: 'Standing adult (eye 1.60 m)', eye: 1.6, r: 0.22 },
  wheel: { label: 'Wheelchair user (eye 1.20 m, 0.72 m wide)', eye: 1.2, r: 0.36 },
  child: { label: 'Child (eye 1.05 m)', eye: 1.05, r: 0.18 },
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createRoomPanel({ toast, actions }) {
  const el = document.createElement('aside');
  el.className = 'room-panel';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'room-panel-toggle';
  toggle.textContent = '☰ Room';
  toggle.addEventListener('click', () => {
    el.classList.toggle('open');
    if (el.classList.contains('open')) setHidden(false); // phones: ☰ reopens after ✕
  });

  // Desktop: a ✕ in the panel header hides it; a small "Show info" pill
  // brings it back. Hiding only changes display — no rebuild, no state reset.
  function setHidden(v) {
    hidden = v;
    el.classList.toggle('hidden', v);
    if (v) el.classList.remove('open'); // phones: ✕ closes the open sheet
    // The show pill appears only when ✕-hidden AND not currently lab-hidden.
    showPill.style.display = v && !labHidden ? '' : 'none';
  }
  const showPill = document.createElement('button');
  showPill.type = 'button';
  showPill.className = 'room-panel-show';
  showPill.style.display = 'none';
  showPill.textContent = 'ⓘ Show room info';
  showPill.title = 'Show the room information panel';
  showPill.addEventListener('click', () => setHidden(false));

  let current = null; // { hotel, room, ctx }
  let hidden = false; // panel hidden via ✕ — state is kept, only the DOM hides
  let labHidden = false; // hidden because the StayFit Lab owns the screen
  let viewer = 'stand';
  let sheersOpen = false;
  let routes = null; // { Bathroom: true, … } for the wheelchair
  let measures = [];
  let measuring = false;
  let spotsOn = true;
  let touring = false;
  let gridOn = false;
  let mineOn = false;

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
      <div class="rp-head"><h2>${esc(room.name)}</h2><span class="rp-save-slot"></span><button type="button" class="rp-close" title="Hide the room information panel">✕</button><div class="rp-sub">${esc(hotel.shortName)}</div></div>
      <div class="rp-size">
        <div><span>Listing says</span><b>${esc(room.listedSize)}</b></div>
        <div><span>3D model floor area</span><b>${area} m²</b><small>${ctx.W} × ${ctx.L} m</small></div>
      </div>
      <div class="rp-line">🛏 ${esc(room.beds)}</div>
      ${room.bedOptions ? `<div class="rp-beds">${room.bedOptions.map((b) => `<button type="button" data-bed="${b}" class="${ctx.bed === b ? 'on' : ''}">${b === 'twin' ? '2 Twin beds' : '1 King bed'}</button>`).join('')}</div>` : ''}
      <div class="rp-line">↕ Ceiling ${ctx.H.toFixed(2)} m</div>
      <ul class="rp-facts">${room.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      <div class="rp-fits">${fitsHtml(room)}</div>
      ${(room.warnings || []).map((w) => `<div class="rp-note warn">🔎 ${esc(w)}</div>`).join('')}
      ${room.photos?.length ? `<div class="rp-label">Listing photos</div><div class="rp-thumbs">${room.photos.map((p, i) => `<img src="assets/${esc(p)}" alt="Listing photo ${i + 1}" data-i="${i}">`).join('')}</div>` : ''}
      <label class="rp-label" for="rp-viewer">View as</label>
      <select id="rp-viewer">${Object.entries(VIEWERS).map(([k, v]) => `<option value="${k}"${k === viewer ? ' selected' : ''}>${esc(v.label)}</option>`).join('')}</select>
      <div class="rp-routes"></div>
      <div class="rp-buttons">
        <button type="button" data-a="measure" class="${measuring ? 'on' : ''}">📏 ${measuring ? 'Measuring…' : 'Measure'}</button>
        <button type="button" data-a="door">🚪 Back to door</button>
        <button type="button" data-a="window">🪟 Go to window</button>
        <button type="button" data-a="sheers">${sheersOpen ? '🌫 Close sheers' : '🌤 Open sheers'}</button>
        <button type="button" data-a="spots" class="wide ${spotsOn ? 'on' : ''}">📷 Photo spots ${spotsOn ? 'shown' : 'hidden'}</button>
        <button type="button" data-a="tour" class="${touring ? 'on' : ''}">${touring ? '⏹ Stop tour' : '▶ Auto tour'}</button>
        <button type="button" data-a="grid" class="${gridOn ? 'on' : ''}">📐 1 m grid</button>
        <button type="button" data-a="mine" class="${mineOn ? 'on' : ''}">🏠 Vs my room</button>
        <button type="button" data-a="link">🔗 Copy room link</button>
        ${hotel.roomTypes.length >= 2 ? '<button type="button" data-a="plans" class="wide">🗺 All floor plans (same scale)</button>' : ''}
      </div>
      <div class="rp-mine"></div>
      <div class="rp-measures"></div>
      ${others.length ? `<div class="rp-label">Compare other rooms here</div><div class="rp-swap">${others.map((r) => `<button type="button" data-room="${r.key}">${esc(r.name)} · ${esc(r.listedSize)}</button>`).join('')}</div>` : ''}
      <div class="rp-booking"></div>
    `;
    el.querySelector('.rp-booking').appendChild(createBookingWidget({ hotel, toast, compact: true }));
    el.querySelector('.rp-close')?.addEventListener('click', () => setHidden(true));
    // Room-level save button (♡ ↔ ♥) in the header row.
    const saveSlot = el.querySelector('.rp-save-slot');
    if (saveSlot) {
      const saveBtn = createSaveButton(`room:${room.key}`, { hotelName: hotel.shortName });
      saveBtn.addEventListener('saved-toggle', (e) => {
        toast(e.detail.on ? `Saved ${room.name} to your stays.` : `Removed ${room.name} from your stays.`);
      });
      saveSlot.appendChild(saveBtn);
    }
    el.querySelector('#rp-viewer').addEventListener('change', (e) => {
      viewer = e.target.value;
      actions.viewer?.(VIEWERS[viewer]);
      e.target.blur();
      renderRoutes();
    });
    renderRoutes();
    renderMeasures();
    renderMine();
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
        } else if (a === 'tour') {
          touring = !!actions.tour?.();
          b.textContent = touring ? '⏹ Stop tour' : '▶ Auto tour';
          b.classList.toggle('on', touring);
        } else if (a === 'grid') {
          gridOn = !!actions.grid?.();
          b.classList.toggle('on', gridOn);
        } else if (a === 'mine') {
          mineOn = !!actions.mine?.();
          b.classList.toggle('on', mineOn);
          renderMine();
        } else if (a === 'spots') {
          spotsOn = actions.spots();
          b.textContent = `📷 Photo spots ${spotsOn ? 'shown' : 'hidden'}`;
          b.classList.toggle('on', spotsOn);
        } else if (actions[a]) actions[a]();

      })
    );
    el.querySelectorAll('[data-bed]').forEach((b) =>
      b.addEventListener('click', () => actions.bed?.(b.dataset.bed))
    );
    el.querySelectorAll('[data-room]').forEach((b) =>
      b.addEventListener('click', () => actions.switchRoom?.(rooms.find((r) => r.key === b.dataset.room)))
    );
    el.querySelectorAll('.rp-thumbs img').forEach((img) =>
      img.addEventListener('click', () => (actions.photo ? actions.photo(+img.dataset.i) : window.open(img.src, '_blank')))
    );
  }

  // Wheelchair route line (only shown in wheelchair view).
  function renderRoutes() {
    const box = el.querySelector('.rp-routes');
    if (!box) return;
    if (viewer !== 'wheel' || !routes) {
      box.innerHTML = '';
      return;
    }
    const parts = Object.entries(routes).map(([k, ok]) => `<b class="${ok ? 'yes' : 'no'}">${esc(k)} ${ok ? '✓' : '✗'}</b>`);
    box.innerHTML = `<div class="rp-note ${Object.values(routes).every(Boolean) ? 'ok' : 'warn'}">♿ Wheelchair route from the door (0.72 m wide): ${parts.join(' ')}</div>`;
  }

  // "Vs my room": your room's size + how this floor compares.
  function renderMine() {
    const box = el.querySelector('.rp-mine');
    if (!box) return;
    if (!mineOn || !current) {
      box.innerHTML = '';
      return;
    }
    const m = actions.getMine?.() || { w: 3.5, l: 4.0 };
    const ratio = (current.ctx.W * current.ctx.L) / (m.w * m.l);
    box.innerHTML = `
      <div class="rp-mine-row">My room at home
        <input type="number" min="1" max="30" step="0.1" value="${m.w}" aria-label="Your room width (m)"> ×
        <input type="number" min="1" max="30" step="0.1" value="${m.l}" aria-label="Your room length (m)"> m</div>
      <div class="rp-note ok">🟧 This room's floor is <b>${ratio.toFixed(1)}×</b> yours (orange outline on the floor).</div>`;
    const [wi, li] = box.querySelectorAll('input');
    const changed = () => {
      if (actions.mineSize?.(parseFloat(wi.value), parseFloat(li.value))) {
        const r = (current.ctx.W * current.ctx.L) / (parseFloat(wi.value) * parseFloat(li.value));
        box.querySelector('b').textContent = `${r.toFixed(1)}×`;
      }
    };
    wi.addEventListener('change', changed);
    li.addEventListener('change', changed);
    // Typing numbers shouldn't walk you around (WASD).
    for (const i of [wi, li]) i.addEventListener('keydown', (e) => e.stopPropagation());
  }

  // Measurements list with a clear button.
  function renderMeasures() {
    const box = el.querySelector('.rp-measures');
    if (!box) return;
    box.innerHTML = measures.length
      ? `<div class="rp-label">Measurements <button type="button" class="rp-clear">clear</button></div><div class="rp-mlist">${measures.map((m) => `<span>${esc(m)}</span>`).join('')}</div>`
      : '';
    box.querySelector('.rp-clear')?.addEventListener('click', () => actions.clearMeasures?.());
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
      document.body.append(el, toggle, showPill);
      // Keep the hidden choice across room switches (state is never reset).
      setHidden(hidden);
    },
    hide() {
      el.remove();
      toggle.remove();
      showPill.remove();
      el.classList.remove('open');
    },
    // StayFit Lab takes over the screen: hide the panel (DOM kept, state
    // untouched) and restore it exactly when the Lab closes.
    hideForLab() {
      labHidden = true;
      el.classList.add('lab-hidden');
      showPill.style.display = 'none'; // the Lab owns the left column too
      toggle.style.display = 'none';
    },
    unhideFromLab() {
      if (!labHidden) return; // nothing to restore
      labHidden = false;
      el.classList.remove('lab-hidden');
      toggle.style.display = '';
      // Back to the exact pre-Lab visibility: ✕-hidden shows the pill again.
      showPill.style.display = hidden ? '' : 'none';
    },
    // Safety: if the Lab is closed by any route, ensure the panel is never
    // left stuck in lab-hidden (the stage calls this on lab close).
    get labHidden() { return labHidden; },
    get viewer() {
      return VIEWERS[viewer];
    },
    setTour(on) {
      touring = on;
      const b = el.querySelector('[data-a="tour"]');
      if (b) {
        b.textContent = on ? '⏹ Stop tour' : '▶ Auto tour';
        b.classList.toggle('on', on);
      }
    },
    setRoutes(r) {
      routes = r;
      renderRoutes();
    },
    setMeasures(list, on) {
      measures = list;
      if (on !== measuring) {
        measuring = on;
        const b = el.querySelector('[data-a="measure"]');
        if (b) {
          b.textContent = `📏 ${on ? 'Measuring…' : 'Measure'}`;
          b.classList.toggle('on', on);
        }
      }
      renderMeasures();
    },
  };
}
