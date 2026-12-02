// StayFit Lab: the hotel-room suitability simulator. Owns the lab state
// (guests, luggage, belongings, purpose, lighting), a separate 3D group of
// simulation objects placed on free floor space (never moving the original
// furniture), and the stay-fit report logic per scenario.
//
// All 3D objects live in their own THREE.Group added to the room scene; on
// close the whole group is hidden, so the room looks exactly as before.

import * as THREE from 'three';

/* ------------------------------------------------------------ catalogue -- */

export const LUGGAGE = {
  carryon: { label: 'Carry-on', w: 0.55, d: 0.35, h: 0.65, colour: 0x8f7bd8 },
  medium: { label: 'Medium case', w: 0.65, d: 0.45, h: 0.70, colour: 0x6ea8ff },
  large: { label: 'Large case', w: 0.80, d: 0.55, h: 0.80, colour: 0x4d8fe0 },
  backpack: { label: 'Backpack', w: 0.35, d: 0.25, h: 0.50, colour: 0x74c69d },
  laptop: { label: 'Laptop', w: 0.35, d: 0.25, h: 0.03, colour: 0xa8adb8 },
  shopping: { label: 'Shopping bag', w: 0.35, d: 0.25, h: 0.45, colour: 0xffb86d },
  babycot: { label: 'Baby cot', w: 1.25, d: 0.70, h: 0.85, colour: 0xf4a8b8 },
  stroller: { label: 'Stroller', w: 0.60, d: 0.90, h: 1.00, colour: 0xe8c58c },
};

export const LUGGAGE_SETS = [
  { key: 'none', label: 'No luggage', items: [] },
  { key: 'c1', label: '1 carry-on', items: ['carryon'] },
  { key: 'c2', label: '2 carry-ons', items: ['carryon', 'carryon'] },
  { key: 'm1', label: '1 medium suitcase', items: ['medium'] },
  { key: 'm2', label: '2 medium suitcases', items: ['medium', 'medium'] },
  { key: 'l1', label: '1 large suitcase', items: ['large'] },
  { key: 'cl', label: '1 carry-on + 1 large', items: ['carryon', 'large'] },
];

export const PURPOSES = ['Leisure', 'Work', 'Family'];
export const LIGHTINGS = ['Morning light', 'Afternoon light', 'Low light', 'No preference'];

export const SCENARIOS = [
  { key: 'arrive', label: 'Arrive', sub: 'Enter with luggage' },
  { key: 'unpack', label: 'Unpack', sub: 'Open your suitcase' },
  { key: 'work', label: 'Work', sub: 'Use the desk' },
  { key: 'ready', label: 'Get ready', sub: 'Reach the bathroom' },
  { key: 'sleep', label: 'Sleep', sub: 'Check bed access' },
];

/* -------------------------------------------------------------- engine --- */

export function createStayFit({ scene }) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const state = {
    open: false,
    guests: 2,
    purpose: 'Leisure',
    lighting: 'No preference',
    items: [], // { kind, def: {w,d,h,colour,label}, custom?: true, mesh }
    scenario: 'arrive',
  };

  let ctx = null; // current room context
  let walk = null;
  const listeners = new Set();
  const emit = () => { for (const fn of listeners) fn(state); };

  /* ------------------------------------------------ 3D object placement -- */

  // Find a free rectangle on the floor for a w×d footprint, near the door
  // wall (z=0) first, using a 10 cm grid; returns {x, z} centre or null.
  function freeSpot(w, d) {
    if (!ctx || !walk) return null;
    const r = Math.max(w, d) / 2 + 0.05;
    for (let z = 0.35 + d / 2; z < ctx.L - d / 2 - 0.05; z += 0.1) {
      for (let x = 0.35 + w / 2; x < ctx.W - w / 2 - 0.05; x += 0.1) {
        if (!walk.collides(x, z, r) && !overlapAny(x, z, w, d)) return { x, z };
      }
    }
    return null;
  }

  function overlapAny(x, z, w, d) {
    for (const it of state.items) {
      const m = it.mesh;
      const iw = it.def.w / 2 + w / 2 + 0.04;
      const id = it.def.d / 2 + d / 2 + 0.04;
      if (Math.abs(m.position.x - x) < iw && Math.abs(m.position.z - z) < id) return true;
    }
    return false;
  }

  function buildMesh(def) {
    const mat = new THREE.MeshStandardMaterial({ color: def.colour, roughness: 0.6, metalness: 0.05 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(def.w, def.h, def.d), mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /* -------------------------------------------------------- public API --- */

  function build(roomCtx, walker) {
    ctx = roomCtx;
    walk = walker;
  }

  function clear() {
    // Dispose every simulation object; the room itself is untouched.
    while (group.children.length) {
      const m = group.children.pop();
      m.geometry?.dispose();
      m.material?.dispose();
    }
    state.items = [];
    emit();
  }

  function open() {
    state.open = true;
    group.visible = true;
    emit();
  }

  function close() {
    state.open = false;
    group.visible = false;
    emit();
  }

  // Preview custom item: returns ok/error string. Valid 0.05–2.50 m each.
  function previewCustom(w, d, h) {
    const bad = (v) => !(v >= 0.05 && v <= 2.5);
    if (bad(w) || bad(d) || bad(h)) {
      return { ok: false, error: 'Each dimension must be between 0.05 m and 2.50 m.' };
    }
    const def = { label: 'Custom item', w, d, h, colour: 0xb39ddb };
    return addItem('custom', def) ? { ok: true } : { ok: false, error: 'No free floor space for that item — try smaller dimensions.' };
  }

  // Add a luggage preset set (replaces nothing; each press adds the set).
  function addLuggageSet(setKey) {
    const set = LUGGAGE_SETS.find((s) => s.key === setKey);
    if (!set || !set.items.length) return 0;
    let added = 0;
    for (const kind of set.items) if (addItem(kind, LUGGAGE[kind])) added++;
    return added;
  }

  function addItem(kind, def) {
    const mesh = buildMesh(def);
    const spot = freeSpot(def.w, def.d);
    if (!spot) {
      mesh.geometry?.dispose();
      mesh.material?.dispose();
      return false;
    }
    mesh.position.set(spot.x, def.h / 2 + 0.008, spot.z);
    mesh.userData.stayfit = true;
    group.add(mesh);
    const item = { kind, def, mesh };
    state.items.push(item);
    select(item);
    emit();
    return true;
  }

  // Selected object (for the R key).
  let selected = null;
  function select(item) { selected = item || null; }
  function rotateSelected() {
    if (!selected || !state.open) return false;
    selected.mesh.rotation.y += Math.PI / 8;
    return true;
  }

  // Esc: nothing here previews unplaced items, so no preview to cancel.
  function cancelPreview() { return false; }

  /* ----------------------------------------------------------- report --- */

  function report() {
    if (!ctx) return null;
    const { W, L, H } = ctx;
    const area = W * L;
    const perGuest = area / state.guests;
    const items = state.items;
    const clutter = items.reduce((s, it) => s + it.def.w * it.def.d, 0);

    const rows = [];
    const push = (label, ok, note) => rows.push({ label, ok, note });

    // Space per guest.
    if (perGuest >= 14) push('Space per guest', true, `${perGuest.toFixed(1)} m² each — comfortable.`);
    else if (perGuest >= 9) push('Space per guest', true, `${perGuest.toFixed(1)} m² each — adequate.`);
    else push('Space per guest', false, `${perGuest.toFixed(1)} m² each — tight for ${state.guests}.`);

    // Luggage floor load.
    if (!items.length) push('Luggage', true, 'Nothing on the floor.');
    else if (clutter < area * 0.12) push('Luggage', true, `${items.length} item${items.length > 1 ? 's' : ''} — plenty of walking room left.`);
    else if (clutter < area * 0.22) push('Luggage', true, `${items.length} items — watch your step between them.`);
    else push('Luggage', false, `${items.length} items cover a lot of floor (${(clutter / area * 100).toFixed(0)}%) — hard to move around.`);

    // Scenario-specific checks.
    const s = state.scenario;
    if (s === 'arrive') {
      const doorZone = freeRectNear(0.8, ctx.W / 2, 0, 1.4);
      push('Doorway entry', doorZone, doorZone ? 'A 0.8 m path from the door is clear.' : 'Luggage blocks the entry path — clear a route from the door.');
    } else if (s === 'unpack') {
      const hasCase = items.some((i) => ['carryon', 'medium', 'large', 'custom'].includes(i.kind));
      push('Unpack space', hasCase, hasCase ? 'Your case is down — check clearance around it.' : 'Add a suitcase in the left panel to see unpacking space.');
    } else if (s === 'work') {
      const desk = ctx.minimapItems.find((it) => it.kind === 'desk') || null;
      push('Desk use', !!desk, desk ? 'The desk has a chair zone in the model.' : 'This room type has no desk in the model — a bed or table doubles as the workspace.');
      if (state.purpose === 'Work' && !desk) rows[rows.length - 1].note += ' For a work stay you may want a room with a desk.';
    } else if (s === 'ready') {
      const bath = ctx.minimapItems.find((it) => it.kind === 'bath' || it.kind === 'bathroom');
      push('Bathroom access', !!bath, bath ? 'The bathroom door is reachable.' : 'No separate bathroom zone in this model.');
    } else if (s === 'sleep') {
      const bed = ctx.minimapItems.find((it) => it.kind === 'bed');
      push('Bed access', !!bed, bed ? 'Bedside clearance looks workable.' : 'No bed zone found in this model.');
      if (state.guests >= 3) push('Extra guest', false, `${state.guests} guests — check the bed count and floor space for a rollaway.`);
    }

    // Purpose notes.
    if (state.purpose === 'Work' && perGuest < 10) push('Work stay', false, 'Little room for a work setup beyond the desk.');
    if (state.purpose === 'Family' && state.guests >= 4) push('Family stay', perGuest >= 10, perGuest >= 10 ? 'Roomy enough for the family.' : 'Cramped for a family of ' + state.guests + '.');

    const okCount = rows.filter((r) => r.ok).length;
    const score = Math.round((okCount / rows.length) * 100);

    const suggestions = [];
    for (const r of rows) if (!r.ok) suggestions.push(r.note);
    if (!suggestions.length) suggestions.push('Everything checks out for this setup.');
    if (state.items.some((i) => i.kind === 'babycot') && area < 30) suggestions.push('The baby cot takes a big share of the floor — a larger room type would help.');

    return { rows, score, suggestions };
  }

  // Is there an unobstructed w-wide corridor along the z=0..depth strip?
  function freeRectNear(width, cx, z0, depth) {
    if (!ctx || !walk) return false;
    const r = width / 2 + 0.05;
    for (let z = 0.3; z < depth; z += 0.1) {
      for (let x = r + 0.05; x < ctx.W - r - 0.05; x += 0.1) {
        let free = !walk.collides(x, z, r);
        if (free) for (const it of state.items) {
          if (Math.abs(it.mesh.position.x - x) < width / 2 + it.def.w / 2 && Math.abs(it.mesh.position.z - z) < 0.45 + it.def.d / 2) { free = false; break; }
        }
        if (free) return true;
      }
    }
    return false;
  }

  return {
    build,
    clear,
    open,
    close,
    addLuggageSet,
    previewCustom,
    addItem, // used by "Your belongings" buttons
    removeItem(item) {
      const i = state.items.indexOf(item);
      if (i >= 0) {
        group.remove(item.mesh);
        item.mesh.geometry?.dispose();
        item.mesh.material?.dispose();
        state.items.splice(i, 1);
        if (selected === item) selected = null;
        emit();
      }
    },
    set guests(n) { state.guests = Math.min(8, Math.max(1, n)); emit(); },
    set purpose(v) { state.purpose = v; emit(); },
    set lighting(v) { state.lighting = v; emit(); },
    set scenario(v) { state.scenario = v; emit(); },
    get state() { return state; },
    get on() { return state.open; },
    report,
    rotateSelected,
    cancelPreview,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    emit,
  };
}
