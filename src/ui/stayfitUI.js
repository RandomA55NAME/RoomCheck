// StayFit Lab UI: three-column glass overlay.
// Left: ROOMCHECK LAB set-up + the 3D belongings library (chips start
// PREVIEWS, never instant placements) + guests/purpose/lighting/custom item.
// Centre: view tabs (3D Room / Floor Plan / Real Photos). The Floor Plan tab
// is interactive: previews follow the pointer, click confirms, placed items
// can be re-selected and dragged. Real Photos reuses the room's photos.
// Right: live Stay fit report. Bottom: five scenario buttons.
// A selection bar under the library shows the three states: no selection /
// placing preview (Place, Rotate, Cancel) / placed object (Rotate, Remove).

import { LIBRARY, LUGGAGE_SETS, PURPOSES, LIGHTINGS, SCENARIOS } from '../rooms/stayfit.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createStayFitUI({ lab, getRoom, toast, getRoomKey, photoAction }) {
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
      <label class="sf-label">Guests</label>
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

      <label class="sf-label">Your belongings — 3D library</label>
      <div class="sf-belong" id="sf-belong"></div>

      <div class="sf-selection" id="sf-selection"></div>

      <label class="sf-label">Custom item dimensions</label>
      <div class="sf-custom">
        <span>W <input id="sf-cw" type="number" min="0.05" max="2.5" step="0.05" value="0.5" aria-label="Width (m)"> m</span>
        <span>D <input id="sf-cd" type="number" min="0.05" max="2.5" step="0.05" value="0.4" aria-label="Depth (m)"> m</span>
        <span>H <input id="sf-ch" type="number" min="0.05" max="2.5" step="0.05" value="0.6" aria-label="Height (m)"> m</span>
      </div>
      <div class="sf-error" id="sf-cerr"></div>
      <button type="button" class="sf-btn" id="sf-preview">Preview custom item</button>

      <label class="sf-label">Reset</label>
      <button type="button" class="sf-btn sf-reset" id="sf-reset">Clear this room's StayFit layout</button>
    </div>
  `;

  // Guests stepper.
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
    lab.guests = Math.min(8, Math.max(1, n));
    gVal.textContent = String(lab.state.guests);
  };
  gMinus.addEventListener('click', () => setGuests(lab.state.guests - 1));
  gPlus.addEventListener('click', () => setGuests(lab.state.guests + 1));

  // Purpose + lighting segmented buttons.
  const purposeEl = left.querySelector('#sf-purpose');
  const lightEl = left.querySelector('#sf-lighting');
  for (const p of PURPOSES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = p;
    b.addEventListener('click', () => { lab.purpose = p; refreshAll(); });
    purposeEl.appendChild(b);
  }
  for (const l of LIGHTINGS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = l;
    b.addEventListener('click', () => { lab.lighting = l; refreshAll(); });
    lightEl.appendChild(b);
  }
  function syncSegs() {
    for (const b of purposeEl.children) b.classList.toggle('on', b.textContent === lab.state.purpose);
    for (const b of lightEl.children) b.classList.toggle('on', b.textContent === lab.state.lighting);
  }

  // Belongings library chips: start a placement PREVIEW (never place).
  const belong = left.querySelector('#sf-belong');
  for (const def of LIBRARY) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sf-chip';
    b.textContent = `+ ${def.label}`;
    b.title = `${def.w} × ${def.d} × ${def.h} m`;
    b.addEventListener('click', () => {
      lab.startPreview(def.kind, def);
      renderSelection();
    });
    belong.appendChild(b);
  }

  // Luggage set: adds each piece as its own preview-confirmed object? The
  // spec says presets may add multiple pieces together, each independently
  // movable — so place each piece directly (no preview) at free spots.
  const lugSelect = left.querySelector('#sf-luggage');
  left.querySelector('#sf-add-luggage').addEventListener('click', () => {
    const set = LUGGAGE_SETS.find((s) => s.key === lugSelect.value);
    if (!set || !set.items.length) return;
    let added = 0;
    for (const kind of set.items) {
      const def = LIBRARY.find((l) => l.kind === kind);
      if (lab.quickPlace(kind, def)) added++;
    }
    if (!added) toast('Not enough free floor for that set.');
    renderSelection();
  });

  // Custom item.
  const cerr = left.querySelector('#sf-cerr');
  left.querySelector('#sf-preview').addEventListener('click', () => {
    const w = parseFloat(left.querySelector('#sf-cw').value);
    const d = parseFloat(left.querySelector('#sf-cd').value);
    const h = parseFloat(left.querySelector('#sf-ch').value);
    const bad = (v) => !(v >= 0.05 && v <= 2.5);
    if (bad(w) || bad(d) || bad(h)) {
      cerr.textContent = 'Each dimension must be between 0.05 m and 2.50 m.';
      cerr.classList.add('show');
      return;
    }
    cerr.classList.remove('show');
    lab.startPreview('custom', { label: 'Custom item', w, d, h });
    renderSelection();
  });

  // Reset clears only this room's layout.
  left.querySelector('#sf-reset').addEventListener('click', () => {
    lab.resetRoom();
    toast('Cleared this room\u2019s StayFit layout.');
    renderSelection();
  });

  left.querySelector('.sf-close').addEventListener('click', () => lab.close());

  // Typing in number inputs must not walk the player or rotate objects.
  for (const id of ['sf-cw', 'sf-cd', 'sf-ch']) {
    left.querySelector('#' + id).addEventListener('keydown', (e) => e.stopPropagation());
  }

  /* -------------------------------------------------- selection states -- */

  const selBox = left.querySelector('#sf-selection');
  function renderSelection() {
    selBox.replaceChildren();
    const preview = lab.preview;
    const selected = lab.selected;
    if (preview) {
      selBox.innerHTML = `
        <div class="sf-sel placing">
          <b>Placing: ${esc(preview.label)}</b>
          <span>${preview.w.toFixed(2)} × ${preview.d.toFixed(2)} × ${preview.h.toFixed(2)} m — ${preview.valid ? '<em class="ok">valid spot</em>' : '<em class="bad">blocked spot</em>'}</span>
          <div class="sf-sel-actions">
            <button type="button" class="sf-btn small ok" id="sf-place">✓ Place</button>
            <button type="button" class="sf-btn small" id="sf-rot">⟳ Rotate (R)</button>
            <button type="button" class="sf-btn small bad" id="sf-cancel">✕ Cancel (Esc)</button>
          </div>
        </div>`;
      selBox.querySelector('#sf-place').addEventListener('click', () => {
        if (!lab.place()) toast('That spot is blocked — move the preview to a valid position first.');
        renderSelection();
      });
      selBox.querySelector('#sf-rot').addEventListener('click', () => { lab.rotatePreview(); renderSelection(); });
      selBox.querySelector('#sf-cancel').addEventListener('click', () => { lab.cancelPreview(); renderSelection(); });
    } else if (selected) {
      selBox.innerHTML = `
        <div class="sf-sel selected">
          <b>Selected: ${esc(selected.label)}</b>
          <span>${selected.w.toFixed(2)} × ${selected.d.toFixed(2)} × ${selected.h.toFixed(2)} m</span>
          <span class="sf-sel-hint">Drag it in the 3D room or floor plan to move it at any time.</span>
          <div class="sf-sel-actions">
            <button type="button" class="sf-btn small" id="sf-rot2">⟳ Rotate (R)</button>
            <button type="button" class="sf-btn small bad" id="sf-remove">🗑 Remove</button>
          </div>
        </div>`;
      selBox.querySelector('#sf-rot2').addEventListener('click', () => { lab.rotateSelected(); renderSelection(); });
      selBox.querySelector('#sf-remove').addEventListener('click', () => { lab.removeObject(selected.id); renderSelection(); });
    } else {
      selBox.innerHTML = `
        <div class="sf-sel none">
          <b>No selection</b>
          <span>Pick a belonging above to place it. Click a placed item to select it.</span>
        </div>`;
    }
  }

  /* ------------------------------------------------------ centre tabs -- */

  const tabs = document.createElement('div');
  tabs.className = 'sf-tabs';
  const planHost = document.createElement('div');
  planHost.className = 'sf-plan';
  const photosHost = document.createElement('div');
  photosHost.className = 'sf-photos';
  for (const t of [
    { key: '3d', label: '3D Room' },
    { key: 'plan', label: 'Floor Plan' },
    { key: 'photos', label: 'Real Photos' },
  ]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t.label;
    b.dataset.key = t.key;
    b.addEventListener('click', () => {
      activeView = t.key;
      lab.view = t.key;
      syncTabs();
    });
    tabs.appendChild(b);
  }
  function syncTabs() {
    for (const b of tabs.children) b.classList.toggle('on', b.dataset.key === activeView);
    planHost.style.display = activeView === 'plan' ? '' : 'none';
    photosHost.style.display = activeView === 'photos' ? '' : 'none';
    if (activeView === 'photos') renderPhotos();
    if (activeView === 'plan') drawPlan();
  }

  /* --------------------------------------------------- interactive plan -- */

  // Large plan canvas drawn from the room's own data (same style as the
  // minimap). Supports the full preview/confirm/drag workflow via pointer
  // events mapped back into room coordinates. No route lines drawn.
  let plan = null; // { canvas, g, s, pad, X, Z, xFromPx, zFromPx }
  function drawPlan() {
    const ctxR = lab.ctx;
    if (!ctxR) return;
    if (!planHost.querySelector('canvas')) {
      planHost.replaceChildren(document.createElement('canvas'));
    }
    const canvas = planHost.querySelector('canvas');
    const MAXP = Math.min(Math.max(window.innerWidth - 660, 300), 520);
    const s = Math.min(MAXP / ctxR.W, 420 / ctxR.L);
    const pad = 14;
    const w = Math.round(ctxR.W * s + pad * 2);
    const h = Math.round(ctxR.L * s + pad * 2);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    plan = {
      canvas, g, s, pad,
      X: (x) => pad + x * s,
      Z: (z) => pad + (ctxR.L - z) * s,
      xFromPx: (px) => (px - pad) / s,
      zFromPx: (py) => ctxR.L - (py - pad) / s,
    };
    renderPlanFrame();
  }

  function renderPlanFrame() {
    const ctxR = lab.ctx;
    if (!plan || !ctxR) return;
    const { g, s, X, Z } = plan;
    const w = plan.canvas.width / Math.min(window.devicePixelRatio || 1, 2);
    const h = plan.canvas.height / Math.min(window.devicePixelRatio || 1, 2);
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#20242d';
    g.fillRect(X(0), Z(ctxR.L), ctxR.W * s, ctxR.L * s);
    for (const it of ctxR.minimapItems) {
      g.fillStyle = it.colour || '#8a8f96';
      g.fillRect(X(it.x0), Z(it.z1), Math.max(1, (it.x1 - it.x0) * s), Math.max(1, (it.z1 - it.z0) * s));
    }
    g.strokeStyle = '#cfd5e0';
    g.lineWidth = 2.5;
    g.strokeRect(X(0), Z(ctxR.L), ctxR.W * s, ctxR.L * s);
    g.strokeStyle = '#6fb6ff';
    g.lineWidth = 5;
    g.beginPath();
    for (const [x0, z0, x1, z1] of ctxR.winLines || []) {
      g.moveTo(X(x0), Z(z0));
      g.lineTo(X(x1), Z(z1));
    }
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.font = '600 11px Inter, sans-serif';
    g.textAlign = 'center';
    for (const [text, x, z] of ctxR.labels || []) g.fillText(text, X(x), Z(z) + 4);

    // Placed StayFit objects: purple filled rects with white outline.
    for (const o of lab.objects) {
      const swap = Math.abs(Math.round((o.rot || 0) / (Math.PI / 2))) % 2 === 1;
      const ow = (swap ? o.d : o.w) * s;
      const od = (swap ? o.w : o.d) * s;
      g.fillStyle = 'rgba(167,139,250,.55)';
      g.fillRect(X(o.x) - ow / 2, Z(o.z) - od / 2, ow, od);
      g.strokeStyle = lab.selected && lab.selected.id === o.id ? '#fff' : '#a78bfa';
      g.lineWidth = lab.selected && lab.selected.id === o.id ? 2.5 : 1.5;
      g.strokeRect(X(o.x) - ow / 2, Z(o.z) - od / 2, ow, od);
    }

    // Preview footprint: turquoise when valid, red when blocked.
    const p = lab.preview;
    if (p) {
      const swap = Math.abs(Math.round((p.rot || 0) / (Math.PI / 2))) % 2 === 1;
      const pw = (swap ? p.d : p.w) * s;
      const pd = (swap ? p.w : p.d) * s;
      g.fillStyle = p.valid ? 'rgba(45,212,167,.5)' : 'rgba(255,90,90,.5)';
      g.strokeStyle = p.valid ? '#2dd4a7' : '#ff5a5a';
      g.lineWidth = 2;
      g.fillRect(X(p.x) - pw / 2, Z(p.z) - pd / 2, pw, pd);
      g.strokeRect(X(p.x) - pw / 2, Z(p.z) - pd / 2, pw, pd);
    }
  }

  // Plan pointer events → same engine workflow.
  let planDrag = null; // { objId, dx, dz }
  let planMoved = false;
  function planRoomPt(e) {
    const r = plan.canvas.getBoundingClientRect();
    return {
      x: plan.xFromPx(e.clientX - r.left),
      z: plan.zFromPx(e.clientY - r.top),
    };
  }
  planHost.addEventListener('pointerdown', (e) => {
    if (!plan || !lab.on) return;
    const p = planRoomPt(e);
    // Hit a placed object first (topmost): start a drag / select it.
    const hit = [...lab.objects].reverse().find((o) => {
      const swap = Math.abs(Math.round((o.rot || 0) / (Math.PI / 2))) % 2 === 1;
      const hw = (swap ? o.d : o.w) / 2;
      const hd = (swap ? o.w : o.d) / 2;
      return Math.abs(o.x - p.x) <= hw && Math.abs(o.z - p.z) <= hd;
    });
    if (hit) {
      lab.select(hit.id);
      planDrag = { objId: hit.id, dx: p.x - hit.x, dz: p.z - hit.z };
      planMoved = false;
    } else if (lab.preview) {
      lab.preview ? null : null; // click handled on pointerup (below)
    }
    renderPlanFrame();
    renderSelection();
    e.stopPropagation();
  });
  planHost.addEventListener('pointermove', (e) => {
    if (!plan || !lab.on) return;
    const p = planRoomPt(e);
    if (lab.preview) {
      lab.movePreviewFromPlan(p.x, p.z);
      renderPlanFrame();
      renderSelection();
    } else if (planDrag) {
      planMoved = true;
      const obj = lab.objects.find((o) => o.id === planDrag.objId);
      if (obj) lab.moveObject(obj.id, p.x - planDrag.dx, p.z - planDrag.dz);
      renderPlanFrame();
    }
    e.stopPropagation();
  });
  planHost.addEventListener('pointerup', (e) => {
    if (!plan || !lab.on) return;
    if (planDrag) { planDrag = null; }
    else if (lab.preview) { lab.place(); }
    renderPlanFrame();
    renderSelection();
    e.stopPropagation();
  });

  /* ------------------------------------------------------- real photos -- */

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

  /* ----------------------------------------------------- right column -- */

  const right = document.createElement('div');
  right.className = 'sf-panel sf-right';
  right.innerHTML = `
    <div class="sf-head"><b>Stay fit report</b></div>
    <p class="sf-sub">How well does this room suit your setup?</p>
    <div class="sf-body">
      <div class="sf-progress"><div class="sf-progress-bar"><div></div></div><span></span></div>
      <div class="sf-recommendation"></div>
      <div class="sf-results"></div>
      <div class="sf-suggest"></div>
      <button type="button" class="sf-btn" id="sf-simulate">↻ Simulate my stay</button>
      <p class="sf-note"></p>
    </div>
  `;

  // "Simulate my stay": re-runs every check now (the report also refreshes
  // automatically after each change; this is the explicit re-run).
  right.querySelector('#sf-simulate').addEventListener('click', () => {
    renderReport();
    toast && toast('Simulated — the report below is up to date.');
  });

  function renderReport() {
    const r = lab.report();
    if (!r) return;
    const results = right.querySelector('.sf-results');
    results.replaceChildren();
    // Status badge per row: green (Clear/Suitable/Completed), amber
    // (Restricted/Review placement), grey (Not tested / Add laptop / Not
    // identified).
    const statusClass = (s) =>
      ['Suitable', 'Clear', 'Completed'].includes(s) ? 'ok' :
      ['Restricted', 'Review placement'].includes(s) ? 'warn' : 'neutral';
    for (const row of r.rows) {
      const el = document.createElement('div');
      el.className = 'sf-result ' + statusClass(row.status);
      el.innerHTML = `<span class="sf-r-dot"></span><div><b>${esc(row.label)} · <em class="sf-status">${esc(row.status)}</em></b><span>${esc(row.note)}</span></div>`;
      results.appendChild(el);
    }
    const inner = right.querySelector('.sf-progress-bar > div');
    inner.style.width = `${r.score}%`;
    inner.style.background = r.score >= 70 ? 'rgba(80,200,120,.85)' : r.score >= 40 ? 'rgba(255,178,86,.85)' : 'rgba(255,120,100,.85)';
    right.querySelector('.sf-progress > span').textContent = `${r.clearCount} clear · ${r.attentionCount} to review`;
    const rec = right.querySelector('.sf-recommendation');
    if (rec) {
      rec.textContent = r.recommendation;
      rec.classList.toggle('warn', r.attentionCount > 0);
    }
    right.querySelector('.sf-note').textContent = r.disclaimer;
  }

  // The lighting preference is a stored preference only — the note says so.
  // (No sun-position simulation is claimed.)

  /* --------------------------------------------------- bottom scenario -- */

  const bar = document.createElement('div');
  bar.className = 'sf-scenarios';
  for (const s of SCENARIOS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<b>${esc(s.label)}</b><span>${esc(s.sub)}</span>`;
    b.dataset.key = s.key;
    b.addEventListener('click', () => { lab.scenario = s.key; syncScenarios(); renderReport(); });
    bar.appendChild(b);
  }
  function syncScenarios() {
    for (const b of bar.children) b.classList.toggle('on', b.dataset.key === lab.state.scenario);
  }

  /* --------------------------------------------------------- assemble -- */

  root.append(left, tabs, planHost, photosHost, right, bar);
  document.body.appendChild(root);

  function refreshAll() {
    syncSegs();
    syncTabs();
    syncScenarios();
    renderReport();
    renderSelection();
    if (activeView === 'plan') renderPlanFrame();
  }

  // The engine re-renders us on every state change (preview moves included).
  lab.onChange(() => {
    root.style.display = lab.state.open ? '' : 'none';
    if (lab.state.open) {
      refreshAll();
    }
  });

  return {
    root,
    renderReport,
    open() { lab.open(); },
  };
}
