// StayFit Lab UI: a three-column glass overlay for the room stage.
// Left: set-up (guests, luggage, purpose, lighting, belongings, custom item).
// Centre: view tabs (3D Room / Floor Plan / Real Photos) — the 3D room stays
// the actual RoomCheck scene; Floor Plan reuses the room's own minimap-style
// plan; Real Photos reuses the room's listing photos.
// Right: the live Stay fit report. Bottom: five stay scenario buttons.

import { LUGGAGE, LUGGAGE_SETS, PURPOSES, LIGHTINGS, SCENARIOS } from '../rooms/stayfit.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createStayFitUI({ lab, getRoom, toast, minimap, photoAction }) {
  const root = document.createElement('div');
  root.className = 'stayfit';
  root.style.display = 'none';

  let activeView = '3d';

  /* ------------------------------------------------------- left column -- */

  const left = document.createElement('div');
  left.className = 'sf-panel sf-left';
  left.innerHTML = `
    <div class="sf-head">
      <b>ROOMCHECK LAB</b>
      <button type="button" class="sf-close" title="Close StayFit Lab">✕</button>
    </div>
    <h3>Set up your stay</h3>
    <p class="sf-sub">Personalise your room simulation.</p>
    <div class="sf-body">
      <label class="sf-label" for="sf-guests">Guests</label>
      <div class="sf-row" id="sf-guests-row"></div>

      <label class="sf-label">Luggage</label>
      <select class="sf-select" id="sf-luggage">
        ${LUGGAGE_SETS.map((s) => `<option value="${s.key}">${esc(s.label)}</option>`).join('')}
      </select>
      <button type="button" class="sf-btn" id="sf-add-luggage">Add selected luggage</button>

      <label class="sf-label">Purpose of stay</label>
      <div class="sf-seg" id="sf-purpose"></div>

      <label class="sf-label">Lighting preference</label>
      <div class="sf-seg sf-light" id="sf-lighting"></div>

      <label class="sf-label">Your belongings</label>
      <div class="sf-belong" id="sf-belong"></div>

      <label class="sf-label">Custom item dimensions</label>
      <div class="sf-custom">
        <span>W <input id="sf-cw" type="number" min="0.05" max="2.5" step="0.05" value="0.5" aria-label="Width (m)"> m</span>
        <span>D <input id="sf-cd" type="number" min="0.05" max="2.5" step="0.05" value="0.4" aria-label="Depth (m)"> m</span>
        <span>H <input id="sf-ch" type="number" min="0.05" max="2.5" step="0.05" value="0.6" aria-label="Height (m)"> m</span>
      </div>
      <div class="sf-error" id="sf-cerr"></div>
      <button type="button" class="sf-btn" id="sf-preview">Preview custom item</button>
    </div>
  `;

  // Guests stepper 1–8.
  const guestsRow = left.querySelector('#sf-guests-row');
  const gMinus = document.createElement('button');
  gMinus.type = 'button';
  gMinus.textContent = '−';
  const gVal = document.createElement('b');
  gVal.textContent = '2';
  const gPlus = document.createElement('button');
  gPlus.type = 'button';
  gPlus.textContent = '+';
  guestsRow.append(gMinus, gVal, gPlus);
  const setGuests = (n) => {
    const v = Math.min(8, Math.max(1, n));
    lab.guests = v;
    gVal.textContent = String(v);
  };
  gMinus.addEventListener('click', () => setGuests(lab.state.guests - 1));
  gPlus.addEventListener('click', () => setGuests(lab.state.guests + 1));

  // Purpose segmented.
  const purposeEl = left.querySelector('#sf-purpose');
  for (const p of PURPOSES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = p;
    b.addEventListener('click', () => {
      lab.purpose = p;
      syncSegs();
      renderReport();
    });
    purposeEl.appendChild(b);
  }

  // Lighting segmented.
  const lightEl = left.querySelector('#sf-lighting');
  for (const l of LIGHTINGS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = l;
    b.addEventListener('click', () => {
      lab.lighting = l;
      syncSegs();
      renderReport();
    });
    lightEl.appendChild(b);
  }
  function syncSegs() {
    for (const b of purposeEl.children) b.classList.toggle('on', b.textContent === lab.state.purpose);
    for (const b of lightEl.children) b.classList.toggle('on', b.textContent === lab.state.lighting);
  }

  // Belongings chips.
  const belong = left.querySelector('#sf-belong');
  for (const [kind, def] of Object.entries(LUGGAGE)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sf-chip';
    b.textContent = `+ ${def.label}`;
    b.title = `${def.w} × ${def.d} × ${def.h} m`;
    b.addEventListener('click', () => {
      if (lab.addItem(kind, def)) renderReport();
      else toast('No free floor space for the ' + def.label.toLowerCase() + ' — remove something first.');
    });
    belong.appendChild(b);
  }

  // Luggage set add.
  const lugSelect = left.querySelector('#sf-luggage');
  left.querySelector('#sf-add-luggage').addEventListener('click', () => {
    const n = lab.addLuggageSet(lugSelect.value);
    if (n) renderReport();
    else if (LUGGAGE_SETS.find((s) => s.key === lugSelect.value).items.length) toast('Not enough free floor for that set.');
  });

  // Custom item preview + validation.
  const cerr = left.querySelector('#sf-cerr');
  left.querySelector('#sf-preview').addEventListener('click', () => {
    const w = parseFloat(left.querySelector('#sf-cw').value);
    const d = parseFloat(left.querySelector('#sf-cd').value);
    const h = parseFloat(left.querySelector('#sf-ch').value);
    const res = lab.previewCustom(w, d, h);
    cerr.textContent = res.ok ? '' : res.error;
    cerr.classList.toggle('show', !res.ok);
    if (res.ok) renderReport();
  });

  left.querySelector('.sf-close').addEventListener('click', () => lab.close());

  // Typing in the number inputs must not walk the player.
  for (const id of ['sf-cw', 'sf-cd', 'sf-ch']) {
    left.querySelector('#' + id).addEventListener('keydown', (e) => e.stopPropagation());
  }

  /* ------------------------------------------------------ centre tabs -- */

  const tabs = document.createElement('div');
  tabs.className = 'sf-tabs';
  const TABS = [
    { key: '3d', label: '3D Room' },
    { key: 'plan', label: 'Floor Plan' },
    { key: 'photos', label: 'Real Photos' },
  ];
  const planHost = document.createElement('div');
  planHost.className = 'sf-plan';
  const photosHost = document.createElement('div');
  photosHost.className = 'sf-photos';
  for (const t of TABS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t.label;
    b.addEventListener('click', () => {
      activeView = t.key;
      syncTabs();
    });
    b.dataset.key = t.key;
    tabs.appendChild(b);
  }
  function syncTabs() {
    for (const b of tabs.children) b.classList.toggle('on', b.dataset.key === activeView);
    // Floor plan / photos live above the 3D view; the 3D room always renders.
    planHost.style.display = activeView === 'plan' ? '' : 'none';
    photosHost.style.display = activeView === 'photos' ? '' : 'none';
    if (activeView === 'photos') renderPhotos();
  }

  // Floor plan: reuse the existing minimap element clone? The minimap is a
  // live element in the HUD; instead draw a fresh large canvas here from the
  // same ctx data on open.
  function renderPlan() {
    const ctx = lab.report ? null : null; // placeholder, replaced below
  }

  /* ----------------------------------------------------- right column -- */

  const right = document.createElement('div');
  right.className = 'sf-panel sf-right';
  right.innerHTML = `
    <div class="sf-head">
      <b>Stay fit report</b>
    </div>
    <p class="sf-sub">How well does this room suit your setup?</p>
    <div class="sf-body">
      <div class="sf-progress"><div class="sf-progress-bar"><div></div></div><span></span></div>
      <div class="sf-results"></div>
      <div class="sf-suggest"></div>
      <p class="sf-note">Measurements and layouts are model estimates — check important dimensions with the hotel before booking.</p>
    </div>
  `;

  function renderReport() {
    const r = lab.report();
    if (!r) return;
    const results = right.querySelector('.sf-results');
    results.replaceChildren();
    for (const row of r.rows) {
      const el = document.createElement('div');
      el.className = 'sf-result ' + (row.ok ? 'ok' : 'bad');
      el.innerHTML = `<span class="sf-r-dot"></span><div><b>${esc(row.label)}</b><span>${esc(row.note)}</span></div>`;
      results.appendChild(el);
    }
    const bar = right.querySelector('.sf-progress-bar > div');
    bar.style.width = `${r.score}%`;
    bar.style.background = r.score >= 70 ? 'rgba(80,200,120,.85)' : r.score >= 40 ? 'rgba(255,178,86,.85)' : 'rgba(255,120,100,.85)';
    right.querySelector('.sf-progress > span').textContent = `${r.score}% stay fit`;
    const sug = right.querySelector('.sf-suggest');
    sug.innerHTML = `<div class="sf-label">Suggestions</div>` + r.suggestions.map((s) => `<div class="sf-sug">💡 ${esc(s)}</div>`).join('');
  }

  /* --------------------------------------------------- bottom scenario -- */

  const bar = document.createElement('div');
  bar.className = 'sf-scenarios';
  for (const s of SCENARIOS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<b>${esc(s.label)}</b><span>${esc(s.sub)}</span>`;
    b.addEventListener('click', () => {
      lab.scenario = s.key;
      syncScenarios();
      renderReport();
    });
    b.dataset.key = s.key;
    bar.appendChild(b);
  }
  function syncScenarios() {
    for (const b of bar.children) b.classList.toggle('on', b.dataset.key === lab.state.scenario);
  }

  /* --------------------------------------------------------- assemble -- */

  root.append(left, tabs, planHost, photosHost, right, bar);
  document.body.appendChild(root);

  // Re-render everything whenever the lab state changes (open/close too).
  lab.onChange((state) => {
    root.style.display = state.open ? '' : 'none';
    if (state.open) {
      syncSegs();
      syncTabs();
      syncScenarios();
      renderReport();
      renderPlanFromCtx();
    }
  });

  // Large floor plan (same drawing style as the minimap, scaled up).
  function renderPlanFromCtx() {
    const canvas = planHost.querySelector('canvas');
    // The stage passes a drawPlan(ctx2d, size) callback; call it.
    if (photoAction && photoAction.drawPlan) photoAction.drawPlan(planHost);
  }

  function renderPhotos() {
    const room = getRoom && getRoom();
    photosHost.replaceChildren();
    if (!room?.photos?.length) {
      photosHost.innerHTML = '<p class="sf-sub">No listing photos for this room type.</p>';
      return;
    }
    for (let i = 0; i < room.photos.length; i++) {
      const img = document.createElement('img');
      img.src = `assets/${room.photos[i]}`;
      img.alt = `${room.name} listing photo ${i + 1}`;
      img.loading = 'lazy';
      img.addEventListener('click', () => photoAction && photoAction.openPhoto && photoAction.openPhoto(i));
      photosHost.appendChild(img);
    }
  }

  // The room stage provides the live minimap canvas to mirror in the plan tab.
  function attachPlan(canvas) {
    planHost.replaceChildren();
    if (canvas) {
      const c = canvas.cloneNode();
      planHost.appendChild(c);
      planHost._src = canvas;
    }
  }

  return {
    root,
    renderReport,
    open() { lab.open(); },
  };
}
