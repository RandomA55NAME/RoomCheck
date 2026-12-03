// StayFit Lab engine: the hotel-room suitability simulator, now with a real
// 3D belongings library. Every placed object is a simple but realistic 3D
// model built from boxes/cylinders in the room's metre coordinate system.
//
// Placement workflow: choosing a library item starts a semi-transparent
// PREVIEW that follows the cursor over the floor (3D scene or floor plan),
// green when valid, red when invalid. Click or the Place button confirms;
// Esc/Cancel discards. Confirmed objects stay editable forever: drag to move
// (3D and plan), rotate (button or R), remove. Positions persist per room in
// localStorage; unconfirmed previews are never saved.
//
// All objects live in their own group — original furniture is never touched.

import * as THREE from 'three';

/* ------------------------------------------------------------ catalogue -- */

// Footprints (w × d, metres) and heights from the spec.
export const LIBRARY = [
  { kind: 'carryon', label: 'Carry-on', w: 0.55, d: 0.23, h: 0.65 },
  { kind: 'medium', label: 'Medium case', w: 0.68, d: 0.28, h: 0.68 },
  { kind: 'large', label: 'Large case', w: 0.78, d: 0.32, h: 0.78 },
  { kind: 'backpack', label: 'Backpack', w: 0.32, d: 0.20, h: 0.50 },
  { kind: 'laptop', label: 'Laptop', w: 0.32, d: 0.23, h: 0.05 },
  { kind: 'shopping', label: 'Shopping bag', w: 0.28, d: 0.18, h: 0.45 },
  { kind: 'babycot', label: 'Baby cot', w: 0.65, d: 0.95, h: 0.85 },
  { kind: 'stroller', label: 'Stroller', w: 0.55, d: 0.85, h: 1.00 },
];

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
  { key: 'work', label: 'Work', sub: 'Use the desk' },
  { key: 'ready', label: 'Get ready', sub: 'Reach the bathroom' },
  { key: 'sleep', label: 'Sleep', sub: 'Check bed access' },
];

/* -------------------------------------------------------- 3D builders --- */

const COL = { body: 0x8f7bd8, accent: 0x6ea8ff, dark: 0x4a4f56, metal: 0xb8bcc4, wood: 0xc9a876, cloth: 0xe8e4dc, screen: 0x3a3f46 };

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...opts });
}

// Each builder returns a Group sized so the footprint spans w×d on the floor
// and the total height is h. Origin is the footprint centre on the floor.
const BUILDERS = {
  carryon(w, d, h) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(COL.body, { roughness: 0.5 }));
    body.position.y = h / 2;
    g.add(body);
    // Telescopic handle up.
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, h * 0.55, 8), mat(COL.metal, { metalness: 0.7, roughness: 0.3 }));
    bar.position.set(0, h + h * 0.26, -d / 2 + 0.03);
    g.add(bar);
    for (const s of [-1, 1]) {
      const side = bar.clone();
      side.position.x = (w / 3) * s;
      g.add(side);
    }
    g.add(crossBar(w, h, d));
    // Wheels.
    for (const sx of [-1, 1]) for (const sz of [1, -1]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.025, 10), mat(COL.dark));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set((w / 2 - 0.05) * sx, 0.03, (d / 2 - 0.04) * sz);
      g.add(wheel);
    }
    return g;
  },
  medium(w, d, h) { return BUILDERS.carryon(w, d, h); },
  large(w, d, h) { return BUILDERS.carryon(w, d, h); },
  backpack(w, d, h) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.9, d), mat(0x74c69d, { roughness: 0.8 }));
    body.position.y = h * 0.48;
    g.add(body);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, h * 0.35, d * 1.05), mat(0x5ba583, { roughness: 0.8 }));
    flap.position.set(0, h * 0.75, d * 0.02);
    g.add(flap);
    // Front pocket + straps hint.
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, h * 0.3, d * 0.4), mat(0x659e7f));
    pocket.position.set(0, h * 0.3, d / 2 + d * 0.2);
    g.add(pocket);
    return g;
  },
  laptop(w, d, h) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.015, d), mat(COL.metal, { metalness: 0.6, roughness: 0.3 }));
    base.position.y = 0.008;
    g.add(base);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(w, h || 0.012, d * 0.98), mat(COL.metal, { metalness: 0.6, roughness: 0.3 }));
    lid.position.set(0, (h || 0.012) / 2 + 0.015, -d / 2 + 0.01);
    lid.rotation.x = -0.25;
    g.add(lid);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, (h || 0.012) * 0.9, 0.004), mat(COL.screen, { emissive: 0x2a4d8f, emissiveIntensity: 0.4 }));
    screen.position.set(0, lid.position.y + 0.002, -d / 2 + 0.035);
    screen.rotation.x = -0.25;
    g.add(screen);
    return g;
  },
  shopping(w, d, h) {
    const g = new THREE.Group();
    const bag = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.85, d), mat(0xffb86d, { roughness: 0.9 }));
    bag.position.y = h * 0.45;
    g.add(bag);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(w * 0.35, 0.012, 8, 20, Math.PI), mat(0xd99b4d));
    handle.position.y = h * 0.85;
    g.add(handle);
    return g;
  },
  babycot(w, d, h) {
    const g = new THREE.Group();
    // Mesh base + legs + rail.
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.04, d * 0.96), mat(COL.cloth, { transparent: true, opacity: 0.85 }));
    mesh.position.y = h * 0.55;
    g.add(mesh);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, h * 0.55, 0.05), mat(COL.wood));
      leg.position.set((w / 2 - 0.04) * sx, h * 0.275, (d / 2 - 0.04) * sz);
      g.add(leg);
    }
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.025, 0.025), mat(COL.wood));
      rail.position.set(0, h - 0.1, (d / 2) * side);
      g.add(rail);
      const rail2 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, d + 0.04), mat(COL.wood));
      rail2.position.set((w / 2) * side, h - 0.1, 0);
      g.add(rail2);
    }
    return g;
  },
  stroller(w, d, h) {
    const g = new THREE.Group();
    // Seat, frame, wheels. Facing -z (handle at back).
    const seat = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.35, d * 0.45), mat(0x3d5a80, { roughness: 0.8 }));
    seat.position.set(0, h * 0.45, d * 0.1);
    seat.rotation.x = -0.3;
    g.add(seat);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.12, d * 0.3), mat(0x2f4560, { roughness: 0.8 }));
    hood.position.set(0, h * 0.68, d * 0.28);
    hood.rotation.x = 0.5;
    g.add(hood);
    for (const sx of [-1, 1]) {
      const legFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, h * 0.5, 8), mat(COL.metal, { metalness: 0.7 }));
      legFrame.position.set((w / 3) * sx, h * 0.3, 0);
    g.add(legFrame);
    }
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.18, 8), mat(COL.dark));
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, h * 0.8, -d / 2 + 0.05);
    g.add(handle);
    for (const sz of [0.32, -0.34]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 14), mat(COL.dark));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.07, d * sz);
      g.add(wheel);
    }
    return g;
  },
  custom(w, d, h) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(0xb39ddb, { roughness: 0.5, transparent: true, opacity: 0.9 }));
    body.position.y = h / 2;
    g.add(body);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, 0.02, d + 0.01), mat(0x9575cd));
    edge.position.y = h;
    g.add(edge);
    return g;
  },
};

function crossBar(w, h, d) {
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, w * 0.66, 8), mat(COL.metal, { metalness: 0.7 }));
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, h + h * 0.26, -d / 2 + 0.03);
  return bar;
}

function buildObject(def) {
  const g = (BUILDERS[def.kind] || BUILDERS.custom)(def.w, def.d, def.h);
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.userData.baseOpacity = o.material.transparent ? o.material.opacity : null;
    }
  });
  return g;
}

/* -------------------------------------------------------------- engine --- */

const STORE_KEY = 'roomcheck.stayfit.layouts';
const LISTENERS = new Set();

function loadLayouts() {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY));
    return v && typeof v === 'object' ? v : {};
  } catch (e) { return {}; }
}
function persistLayouts(layouts) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(layouts)); } catch (e) { /* unavailable */ }
}

export function createStayFit({ scene, camera, dom, getRoomKey, getRoomDef }) {
  const group = new THREE.Group(); // confirmed objects
  group.visible = false;
  scene.add(group);
  const previewGroup = new THREE.Group(); // the single live preview
  previewGroup.visible = false;
  scene.add(previewGroup);

  const ray = new THREE.Raycaster();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();

  let ctx = null; // room context {W, L, H, obstacles, group, minimapItems}
  let roomDef = null; // listing data {maxGuests, name, ...} for capacity checks
  let layouts = loadLayouts();

  // A placed object: { id, kind, label, w, d, h, x, z, rot, mesh }
  let objects = [];
  let preview = null; // { kind, label, w, d, h, mesh, x, z, rot, valid }
  let selectedId = null;
  let dragging = null; // { obj, grabDX, grabDZ }
  let mode = 'idle'; // idle | preview | drag

  const state = {
    open: false,
    guests: 2,
    purpose: 'Leisure',
    lighting: 'No preference',
    scenario: 'arrive',
    view: '3d',
  };

  const emit = () => { for (const fn of LISTENERS) fn(publicAPI); };

  /* ----------------------------------------------------- validity test -- */

  // Half extents after rotation about Y (footprint may be swapped).
  function halfExt(obj) {
    const swap = Math.abs(Math.round((obj.rot || 0) / (Math.PI / 2))) % 2 === 1;
    const w = swap ? obj.d : obj.w;
    const d = swap ? obj.w : obj.d;
    return { w: w / 2, d: d / 2 };
  }

  function isValid(x, z, w, d, { ignoreId = null } = {}) {
    if (!ctx) return false;
    // Room bounds with a small wall margin.
    if (x - w / 2 < 0.03 || x + w / 2 > ctx.W - 0.03 || z - d / 2 < 0.03 || z + d / 2 > ctx.L - 0.03) return false;
    // Original furniture collision rectangles: STRICT — no StayFit object may
    // overlap any obstacle (beds, tables, kitchen units, walls) in any room.
    for (const o of ctx.obstacles) {
      if (x + w / 2 > o.x0 && x - w / 2 < o.x1 && z + d / 2 > o.z0 && z - d / 2 < o.z1) return false;
    }
    // Other StayFit objects.
    for (const it of objects) {
      if (it.id === ignoreId) continue;
      const h2 = halfExt(it);
      if (Math.abs(it.x - x) < w / 2 + h2.w && Math.abs(it.z - z) < d / 2 + h2.d) return false;
    }
    return true;
  }

  /* ------------------------------------------------------ preview API --- */

  function startPreview(kind, def) {
    cancelPreview();
    const full = { kind, label: def.label, w: def.w, d: def.d, h: def.h };
    const mesh = buildObject(full);
    applyGhost(mesh);
    previewGroup.add(mesh);
    const spot = initialSpot(full);
    preview = { ...full, mesh, x: spot.x, z: spot.z, rot: 0, valid: spot.valid };
    mode = 'preview';
    movePreview(spot.x, spot.z);
    emit();
  }

  function initialSpot(def) {
    // A reasonable starting spot: near the middle of the free area by the
    // entry wall. Scan outward from the room centre-bottom.
    for (let z = 0.5; z < ctx.L; z += 0.15) {
      for (let x = ctx.W / 2; x > 0.2; x -= 0.15) {
        if (isValid(x, z, def.w, def.d)) return { x, z, valid: true };
      }
      for (let x = ctx.W / 2; x < ctx.W - 0.2; x += 0.15) {
        if (isValid(x, z, def.w, def.d)) return { x, z, valid: true };
      }
    }
    return { x: ctx.W / 2, z: ctx.L / 2, valid: false };
  }

  function movePreview(x, z) {
    if (!preview) return;
    preview.x = x;
    preview.z = z;
    preview.valid = isValid(x, z, preview.w, preview.d);
    preview.mesh.position.set(x, 0, z);
    preview.mesh.rotation.y = preview.rot || 0;
    tint(preview.mesh, preview.valid);
    emit();
  }

  function rotatePreview() {
    if (!preview) return false;
    preview.rot = ((preview.rot || 0) + Math.PI / 4) % (Math.PI * 2);
    preview.mesh.rotation.y = preview.rot;
    movePreview(preview.x, preview.z);
    return true;
  }

  function applyGhost(mesh) {
    mesh.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = Math.min(o.material.opacity ?? 1, 0.55);
        o.castShadow = false;
      }
    });
  }

  function tint(mesh, valid) {
    const c = valid ? 0x2dd4a7 : 0xff5a5a; // turquoise / red
    mesh.traverse((o) => {
      if (o.isMesh) o.material.emissive = new THREE.Color(c).multiplyScalar(valid ? 0.35 : 0.45);
    });
  }

  function place() {
    if (!preview || !preview.valid) return false;
    const obj = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: preview.kind,
      label: preview.label,
      w: preview.w, d: preview.d, h: preview.h,
      x: preview.x, z: preview.z, rot: preview.rot || 0,
    };
    const mesh = buildObject(obj);
    mesh.position.set(obj.x, 0, obj.z);
    mesh.rotation.y = obj.rot;
    group.add(mesh);
    obj.mesh = mesh;
    objects.push(obj);
    selectedId = obj.id;
    cancelPreview();
    save();
    emit();
    return true;
  }

  function cancelPreview() {
    if (!preview) return false;
    previewGroup.remove(preview.mesh);
    disposeGroup(preview.mesh);
    preview = null;
    mode = 'idle';
    emit();
    return true;
  }

  // Direct place (used by luggage presets): each piece lands at its own free
  // spot and is independently movable afterwards. Returns success.
  function quickPlace(kind, def) {
    const obj = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind, label: def.label, w: def.w, d: def.d, h: def.h,
      x: 0, z: 0, rot: 0,
    };
    const spot = initialSpot(obj);
    if (!spot.valid) return false;
    obj.x = spot.x;
    obj.z = spot.z;
    const mesh = buildObject(obj);
    mesh.position.set(obj.x, 0, obj.z);
    mesh.rotation.y = obj.rot;
    group.add(mesh);
    obj.mesh = mesh;
    objects.push(obj);
    selectedId = obj.id;
    save();
    emit();
    return true;
  }

  // Preview movement driven by the floor-plan tab.
  function movePreviewFromPlan(x, z) {
    if (!preview) return;
    // Keep the footprint inside the room even if the pointer strays outside.
    const cx = THREE.MathUtils.clamp(x, 0.05, ctx.W - 0.05);
    const cz = THREE.MathUtils.clamp(z, 0.05, ctx.L - 0.05);
    movePreview(cx, cz);
  }

  /* ------------------------------------------------ placed object edits -- */

  function select(id) {
    selectedId = id;
    emit();
  }
  function getSelected() {
    return objects.find((o) => o.id === selectedId) || null;
  }

  function rotateSelected() {
    const obj = getSelected();
    if (!obj) return false;
    const prevRot = obj.rot;
    obj.rot = (obj.rot + Math.PI / 4) % (Math.PI * 2);
    // A rotation that would land the footprint inside furniture is forbidden:
    // revert to the previous orientation instead of overlapping.
    if (!isValid(obj.x, obj.z, obj.w, obj.d, { ignoreId: obj.id })) {
      obj.rot = prevRot;
      return false;
    }
    obj.mesh.rotation.y = obj.rot;
    save();
    emit();
    return true;
  }

  function moveObject(id, x, z) {
    const obj = objects.find((o) => o.id === id);
    if (!obj) return false;
    if (!isValid(x, z, obj.w, obj.d, { ignoreId: id })) return false;
    obj.x = x;
    obj.z = z;
    obj.mesh.position.set(x, 0, z);
    save();
    emit();
    return true;
  }

  function removeObject(id) {
    const i = objects.findIndex((o) => o.id === id);
    if (i < 0) return false;
    group.remove(objects[i].mesh);
    disposeGroup(objects[i].mesh);
    objects.splice(i, 1);
    if (selectedId === id) selectedId = null;
    save();
    emit();
    return true;
  }

  function disposeGroup(g) {
    g.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
    });
  }

  /* ------------------------------------------------------ persistence --- */

  function save() {
    if (!getRoomKey) return;
    layouts[getRoomKey()] = objects.map(({ id, kind, label, w, d, h, x, z, rot }) => ({ id, kind, label, w, d, h, x, z, rot }));
    persistLayouts(layouts);
  }

  function restore() {
    // Rebuild confirmed objects from this room's saved layout. Every saved
    // position is RE-VALIDATED against the room's obstacles: if a saved
    // object now overlaps furniture (e.g. placed under an earlier, looser
    // rule), it is re-seated to a valid free spot; if no spot exists it is
    // dropped. Overlaps are never tolerated.
    for (const o of objects) { group.remove(o.mesh); disposeGroup(o.mesh); }
    objects = [];
    selectedId = null;
    const key = getRoomKey ? getRoomKey() : null;
    const saved = key ? layouts[key] || [] : [];
    let changed = false;
    for (const s of saved) {
      const def = LIBRARY.find((l) => l.kind === s.kind) || { kind: 'custom', label: s.label, w: s.w, d: s.d, h: s.h };
      const obj = { ...s, mesh: buildObject({ ...def, kind: s.kind }) };
      if (!isValid(obj.x, obj.z, obj.w, obj.d)) {
        const spot = initialSpot(obj);
        if (!spot.valid) { disposeGroup(obj.mesh); changed = true; continue; }
        obj.x = spot.x;
        obj.z = spot.z;
        changed = true;
      }
      obj.mesh.position.set(obj.x, 0, obj.z);
      obj.mesh.rotation.y = obj.rot;
      group.add(obj.mesh);
      objects.push(obj);
      if (!selectedId) selectedId = obj.id; // first restored object is selected
    }
    if (changed) save(); // persist the corrected layout
    emit();
  }

  function resetRoom() {
    if (getRoomKey) {
      delete layouts[getRoomKey()];
      persistLayouts(layouts);
    }
    for (const o of objects) { group.remove(o.mesh); disposeGroup(o.mesh); }
    objects = [];
    selectedId = null;
    checkHistory = {}; // full reset also clears the Completed ticks
    cancelPreview();
    emit();
  }

  /* ------------------------------------------------------- interaction -- */

  // Pointer handling for the 3D scene: preview follows the cursor; click
  // confirms; drag moves a selected placed object. The floor plan drives the
  // same engine through planPoint()/planClick() from the UI.
  function floorPoint(e) {
    const rect = dom.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    ray.setFromCamera(ndc, camera);
    const target = ray.ray.intersectPlane(floorPlane, hit);
    return target ? { x: hit.x, z: hit.z } : null;
  }

  // Raycast the placed objects' meshes (returns the owning object id).
  function pickObject(e) {
    if (!objects.length || !camera) return null;
    const rect = dom.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    ray.setFromCamera(ndc, camera);
    const meshes = [];
    for (const o of objects) o.mesh.traverse((m) => { if (m.isMesh) { meshes.push(m); m.userData.stayfitOwner = o.id; } });
    const hits = ray.intersectObjects(meshes, false);
    return hits.length ? hits[0].object.userData.stayfitOwner || null : null;
  }

  let pressPt = null;
  function onPointerDown(e) {
    if (!state.open) return;
    const p = floorPoint(e);
    if (!p) return;
    // Pressing directly on a placed object selects it and starts a drag —
    // objects are always re-selectable and movable.
    const hitId = pickObject(e);
    if (hitId && !preview) {
      beginDrag(hitId, p);
      return; // don't treat this press as a preview confirm / look-drag
    }
    pressPt = { x: e.clientX, y: e.clientY, world: p };
  }

  function onPointerMove(e) {
    if (!state.open || !ctx) return;
    const p = floorPoint(e);
    if (!p) return;
    if (mode === 'preview') {
      movePreview(p.x, p.z);
    } else if (mode === 'drag' && dragging) {
      const nx = p.x - dragging.dx;
      const nz = p.z - dragging.dz;
      const obj = dragging.obj;
      if (isValid(nx, nz, obj.w, obj.d, { ignoreId: obj.id })) {
        obj.x = nx; obj.z = nz;
        obj.mesh.position.set(nx, 0, nz);
        tintInvalid(obj, false);
        save();
      } else {
        // Show red tint while over an invalid spot but don't commit.
        tintInvalid(obj, true);
      }
      emit();
    }
  }

  function onPointerUp(e) {
    if (!state.open) { dragging = null; mode = preview ? 'preview' : 'idle'; return; }
    // A click on a placed object that stayed still = select only.
    if (mode === 'drag' && dragging) {
      const moved = pressPt ? Math.hypot(e.clientX - pressPt.x, e.clientY - pressPt.y) : 0;
      const obj = dragging.obj;
      if (moved >= 6) {
        // Snap the object out of any invalid end position.
        if (!isValid(obj.x, obj.z, obj.w, obj.d, { ignoreId: obj.id })) {
          obj.x = dragging.origX; obj.z = dragging.origZ;
          obj.mesh.position.set(obj.x, 0, obj.z);
          save();
        }
      }
      tintInvalid(obj, false);
      dragging = null;
      mode = preview ? 'preview' : 'idle';
      pressPt = null;
      emit();
      return;
    }
    if (!pressPt) return;
    const moved = Math.hypot(e.clientX - pressPt.x, e.clientY - pressPt.y);
    const p = floorPoint(e) || pressPt.world;
    if (moved < 6 && mode === 'preview' && p) {
      // Click confirms a valid preview.
      place();
    }
    pressPt = null;
  }

  function tintInvalid(obj, on) {
    obj.mesh.traverse((o) => {
      if (o.isMesh) o.material.emissive = new THREE.Color(on ? 0xff5a5a : 0x000000).multiplyScalar(on ? 0.4 : 0);
    });
  }

  // The UI calls this when a placed object's mesh is picked (raycast hit).
  function beginDrag(objId, worldPt) {
    const obj = objects.find((o) => o.id === objId);
    if (!obj || preview) return;
    selectedId = objId;
    dragging = { obj, dx: worldPt.x - obj.x, dz: worldPt.z - obj.z, origX: obj.x, origZ: obj.z };
    mode = 'drag';
    emit();
  }

  // Plan-tab equivalents: the floor-plan canvas maps to the same room space.
  function planPoint(nx, ny, plan) {
    // plan: {X(x)->px, Z(z)->px, inverse helpers supplied by the UI}
    return { x: plan.xFromPx(nx), z: plan.zFromPx(ny) };
  }

  /* ----------------------------------------------------------- report --- */

  // Check history: a check that PASSED at least once (per room, per
  // scenario) stays ticked "Completed" after its item is removed — the test
  // has been run, we just are not showing that object right now. Persisted
  // with the room's layout so it survives reloads. Reset clears it.
  let checkHistory = {}; // `${scenario}::${label}` → true

  // Readable statuses: Suitable / Clear / Restricted / Review placement /
  // Not tested / Add laptop / Not identified / Completed (passed earlier).
  // ok=true → no attention needed. 'Not tested', 'Add laptop', 'Not
  // identified' are neutral — the check couldn't run on this setup.
  function report() {
    if (!ctx) return null;
    const { W, L } = ctx;
    const area = W * L;
    const perGuest = area / state.guests;

    const rows = [];
    const push = (label, status, note) => {
      const ok = ['Suitable', 'Clear'].includes(status);
      const key = `${state.scenario}::${label}`;
      if (ok) checkHistory[key] = true;
      rows.push({ label, status, note, ok });
    };
    // A neutral "nothing here now" answer for a check that previously passed
    // becomes "Completed — verified earlier" instead, keeping its tick.
    const pushRemembering = (label, status, note) => {
      const key = `${state.scenario}::${label}`;
      if (checkHistory[key] && ['Not tested', 'Add laptop', 'Not identified'].includes(status)) {
        rows.push({ label, status: 'Completed', note: 'Already checked and passed — the item is not placed right now.', ok: true });
        return;
      }
      push(label, status, note);
    };

    // ---- always-on checks -------------------------------------------------
    // 1. Guest capacity (from the room listing, not the model).
    const maxGuests = roomDef ? roomDef.maxGuests : null;
    if (maxGuests != null) {
      if (state.guests <= maxGuests) push('Guest capacity', 'Suitable', `${state.guests} of max ${maxGuests} guests — fits the listing.`);
      else push('Guest capacity', 'Restricted', `${state.guests} guests exceeds the listed maximum of ${maxGuests}. Choose a room with a higher guest capacity.`);
    }

    // 2. Every placed object must be valid (collision + bounds).
    const invalid = objects.filter((o) => !isValid(o.x, o.z, o.w, o.d, { ignoreId: o.id }));
    if (!objects.length) pushRemembering('Objects on floor', 'Not tested', 'No items placed yet — add belongings to test the room.');
    else if (!invalid.length) push('Objects on floor', 'Clear', `${objects.length} placed item${objects.length > 1 ? 's' : ''} all sit on free floor.`);
    else push('Objects on floor', 'Review placement', `${invalid.length} item${invalid.length > 1 ? 's' : ''} overlap furniture or another object — drag ${invalid.length > 1 ? 'them' : 'it'} to a free spot.`);

    // ---- scenario-specific checks ----------------------------------------
    const s = state.scenario;

    if (s === 'arrive') {
      // Compare the entry corridor with and without your items: only blame
      // luggage when YOUR items narrow what the empty room already provides.
      const withItems = entryPathWidth();
      const without = entryPathWidth(true);
      if (withItems == null) push('Doorway entry', 'Not identified', 'No entry zone marked in this room model.');
      else if (withItems >= 0.8) push('Doorway entry', 'Clear', 'The way in from the door is clear.');
      else if (withItems < without - 0.05) {
        // your items made it worse than the bare room
        if (withItems >= 0.5) push('Doorway entry', 'Restricted', `Your items narrow the entry to ~${withItems.toFixed(2)} m — move luggage away from the door.`);
        else push('Doorway entry', 'Review placement', 'Your luggage blocks the entry path — clear a route from the door.');
      } else if (without < 0.45) {
        // narrow even empty — the room's own layout, not the luggage
        push('Doorway entry', 'Restricted', `The room's own layout leaves ~${without.toFixed(2)} m at the entry — tight even without luggage.`);
      } else {
        push('Doorway entry', 'Clear', `About ${withItems.toFixed(2)} m free at the entry.`);
      }

      const room = zoneRect('ENTRY');
      if (room) {
        const items = objectsNear(room.x0, room.z0, room.x1, room.z1, 0.2);
        if (items) push('Luggage at door', 'Review placement', `${items} item${items > 1 ? 's' : ''} sit right by the entry — you would step over them on arrival.`);
        else push('Luggage at door', 'Clear', 'Nothing parked in the entry zone.');
      }
    }

    if (s === 'work') {
      const desk = zoneRect('DESK');
      if (!desk) pushRemembering('Desk', 'Not identified', 'No desk marked in this room model — confirm desk availability with the hotel.');
      else {
        // Desks sit against any wall (or free-standing), so probe all four
        // sides and keep the most open one: that's where you pull the chair
        // out and sit. Compare with the empty room so only YOUR items are
        // blamed for blocking it.
        const clearance = deskClearance(desk);
        const baseline = deskClearance(desk, true);
        if (clearance >= 0.5) push('Desk space', 'Clear', 'Working clearance beside the desk chair is open.');
        else if (clearance < baseline - 0.05) {
          if (clearance >= 0.3) push('Desk space', 'Restricted', `Your items leave only ~${clearance.toFixed(2)} m to sit at the desk — move them away from the working side.`);
          else push('Desk space', 'Review placement', 'Your items block the desk chair — keep the working side clear.');
        } else push('Desk space', 'Restricted', `The room's own layout leaves ~${clearance.toFixed(2)} m at the desk — tight even without your items.`);
      }
      const laptopItem = objects.find((o) => o.kind === 'laptop');
      if (!laptopItem) pushRemembering('Laptop', 'Add laptop', 'Place a laptop from the library to check desk proximity.');
      else if (desk) {
        const dist = Math.hypot(laptopItem.x - (desk.x0 + desk.x1) / 2, laptopItem.z - (desk.z0 + desk.z1) / 2);
        if (dist <= 1.2) push('Laptop', 'Suitable', `Laptop sits ${dist.toFixed(2)} m from the desk — plug in and work.`);
        else push('Laptop', 'Review placement', `Laptop is ${dist.toFixed(2)} m from the desk — place the laptop closer to the desk.`);
      }
    }

    if (s === 'ready') {
      const bath = zoneRect('BATH');
      if (!bath) push('Bathroom', 'Not identified', 'No bathroom zone marked in this room model.');
      else {
        // Route from the entry strip (the whole door wall, since the exact
        // door position varies per room) to the bathroom's open edge.
        const from = { x0: 0.2, z0: 0.05, x1: W - 0.2, z1: 0.5 };
        const to = { x0: bath.x0 - 0.3, z0: bath.z0 - 0.3, x1: bath.x1 + 0.3, z1: bath.z1 + 0.3 };
        // Baseline: the EMPTY room. Only blame luggage when your items change
        // the outcome; a narrow bare room is the room's own layout.
        const route = pathWidth(from, to, 0.55);
        const baseline = pathWidth(from, to, 0.55, true);
        if (route == null && baseline == null) {
          push('Bathroom route', 'Not identified', 'No walking route exists in this model even without items.');
        } else if (route != null && route >= 0.55) {
          push('Bathroom route', 'Clear', 'A clear walking route reaches the bathroom from the entry.');
        } else if (baseline != null && baseline >= 0.55) {
          // the empty room was fine — your items narrow it now
          if (route != null) push('Bathroom route', 'Review placement', 'Your items narrow the route to the bathroom — move luggage away from the bathroom route.');
          else push('Bathroom route', 'Review placement', 'Your items block the route to the bathroom — move luggage away from the bathroom route.');
        } else {
          // narrow even empty — the room's own layout
          push('Bathroom route', 'Restricted', `The room's own layout gives a narrow bathroom route — keep luggage out of the corridor to preserve it.`);
        }
      }
    }

    if (s === 'sleep') {
      const bed = zoneRect('BED') || zoneRect('BEDS');
      if (!bed) pushRemembering('Bedside', 'Not identified', 'No bed zone marked in this room model.');
      else {
        const sides = bedsideClearance(bed);
        if (sides.best >= 0.6) push('Bedside access', 'Clear', `Best side has ~${sides.best.toFixed(2)} m — you can get in and out comfortably.`);
        else if (sides.best >= 0.4) push('Bedside access', 'Restricted', `Bedside clearance is ~${sides.best.toFixed(2)} m — tight for getting in and out.`);
        else push('Bedside access', 'Review placement', 'Both bed sides are blocked — keep a clear side to climb into bed.');
        if (sides.both && sides.worst >= 0.4) push('Second bedside', 'Clear', 'Both sides are passable — two people can use the bed.');
      }
      if (state.guests >= 3 && roomDef) {
        // 1 king = 2 sleepers; the model has no rollaway placed.
        push('Sleeping capacity', 'Restricted', `${state.guests} guests but the modelled bed sleeps 2 — check rollaway or connecting-room options with the hotel.`);
      }
    }

    // ---- purpose-linked extras -------------------------------------------
    if (state.purpose === 'Family') {
      const familyItems = objects.filter((o) => ['babycot', 'stroller'].includes(o.kind));
      if (!familyItems.length) pushRemembering('Family setup', 'Not tested', 'Family selected — add a baby cot or stroller to check the space they need.');
      else {
        const okItems = familyItems.filter((o) => isValid(o.x, o.z, o.w, o.d, { ignoreId: o.id }));
        push('Family setup', okItems.length === familyItems.length ? 'Suitable' : 'Review placement',
          okItems.length === familyItems.length
            ? `${familyItems.length} family item${familyItems.length > 1 ? 's' : ''} placed on free floor.`
            : 'A family item overlaps furniture — move it to a free spot.');
      }
    }

    // ---- summary ----------------------------------------------------------
    const clearCount = rows.filter((r) => r.ok).length;
    const attention = rows.filter((r) => !r.ok && !['Not tested', 'Add laptop', 'Not identified'].includes(r.status));
    const score = rows.length ? Math.round((clearCount / rows.length) * 100) : 0;

    let recommendation;
    if (!attention.length) {
      recommendation = rows.some((r) => ['Not tested', 'Add laptop', 'Not identified'].includes(r.status))
        ? 'Setup looks good so far — add the missing items to complete the checks.'
        : 'Everything checks out for this setup.';
    } else {
      recommendation = attention[0].note;
    }
    if (state.guests > 1 && perGuest < 9) recommendation += ` Space is tight: ${perGuest.toFixed(1)} m² per guest.`;

    return {
      rows,
      scenario: s,
      score,
      clearCount,
      attentionCount: attention.length,
      neutralCount: rows.length - clearCount - attention.length,
      recommendation,
      disclaimer: 'Results are estimated from the modelled room and listing information — not a hotel-certified accessibility or safety assessment. Confirm important measurements with the hotel.',
    };
  }

  // ---- internal geometry helpers (invisible; nothing is drawn) -----------

  // Zone rectangle from the room's minimap label position, expanded to the
  // nearest furniture rect or a fixed 1.2 m box around the label.
  function zoneRect(name) {
    if (!ctx || !ctx.labels) return null;
    const label = ctx.labels.find((l) => l[0] === name);
    if (!label) return null;
    const [lx, lz] = [label[1], label[2]];
    // Snap to the obstacle whose centre is nearest the label.
    let best = null;
    for (const o of ctx.obstacles) {
      const cx = (o.x0 + o.x1) / 2;
      const cz = (o.z0 + o.z1) / 2;
      const d = Math.hypot(cx - lx, cz - lz);
      if (!best || d < best.d) best = { ...o, d };
    }
    if (best && best.d < 2.2) return best;
    return { x0: lx - 0.6, z0: lz - 0.6, x1: lx + 0.6, z1: lz + 0.6 };
  }

  function entryRect() {
    return zoneRect('ENTRY');
  }

  function centre(r) {
    return { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 };
  }

  // Grid walk (0.05 m cells): widest clear corridor width along the first
  // 1.4 m from the entry wall. ignoreItems=true measures the EMPTY room
  // (baseline); default counts furniture AND StayFit objects.
  function entryPathWidth(ignoreItems = false) {
    if (!ctx) return null;
    let best = 0;
    for (let x = 0.3; x < ctx.W - 0.3; x += 0.05) {
      let clear = true;
      for (let z = 0.15; z < 1.4 && clear; z += 0.05) {
        if (!pointClear(x, z, 0.3, ignoreItems)) clear = false;
      }
      if (clear) best = Math.max(best, 0.6); // corridor of ≥ 0.6 exists
      else {
        // measure narrower corridors too
        let narrow = 0;
        for (let z = 0.15; z < 1.4; z += 0.05) {
          if (pointClear(x, z, 0.22, ignoreItems)) narrow++;
        }
        if (narrow * 0.05 > 0.8) best = Math.max(best, 0.45);
      }
    }
    return best || 0;
  }

  // Is a 2r-wide body centred at (x, z) clear of everything?
  // ignoreItems=true skips StayFit objects (the empty-room baseline).
  function pointClear(x, z, r, ignoreItems = false) {
    if (x - r < 0.02 || x + r > ctx.W - 0.02 || z - r < 0.02 || z + r > ctx.L - 0.02) return false;
    for (const o of ctx.obstacles) {
      if (x + r > o.x0 && x - r < o.x1 && z + r > o.z0 && z - r < o.z1) return false;
    }
    if (!ignoreItems) {
      for (const it of objects) {
        const h = halfExt(it);
        if (Math.abs(it.x - x) < r + h.w && Math.abs(it.z - z) < r + h.d) return false;
      }
    }
    return true;
  }

  // Approximate free clearance (m) around a point in the 4 main directions.
  function freeAround(x, z, want, ignoreItems = false) {
    let best = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let d = 0;
      while (d < want && pointClear(x + dx * (d + 0.05), z + dz * (d + 0.05), 0.12, ignoreItems)) d += 0.05;
      best = Math.max(best, d);
    }
    return best;
  }

  // Working space at a desk: from the desk centre, step out in each of the
  // 4 directions past the desk (and its chair) to the first free spot, then
  // measure the clear space there. Returns the best side's clearance (m).
  function deskClearance(desk, ignoreItems = false) {
    const mid = centre(desk);
    let best = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let x = mid.x;
      let z = mid.z;
      for (let step = 0; step < 25; step++) {
        x += 0.1 * dx;
        z += 0.1 * dz;
        if (x < 0.2 || z < 0.2 || x > ctx.W - 0.2 || z > ctx.L - 0.2) break;
        if (pointClear(x, z, 0.2, ignoreItems)) {
          best = Math.max(best, freeAround(x, z, 0.7, ignoreItems));
          break;
        }
      }
    }
    return best;
  }

  // BFS on a 0.1 m grid from a start rect to a target rect. `width` is the
  // CLEAR CORRIDOR WIDTH in metres a person needs (e.g. 0.55 m); internally
  // the body radius is width/2. Returns the widest corridor width that still
  // connects (tries the requested width first, then 0.45, then 0.3), or null
  // when even 0.3 m does not fit. ignoreItems=true = the empty-room baseline.
  // Invisible: nothing is drawn.
  function pathWidth(from, to, width, ignoreItems = false) {
    if (!ctx) return null;
    const STEP = 0.1;
    const nx = Math.floor(ctx.W / STEP);
    const nz = Math.floor(ctx.L / STEP);
    const inRect = (i, j, r) => i * STEP + STEP / 2 >= r.x0 - 0.15 && i * STEP + STEP / 2 <= r.x1 + 0.15 && j * STEP + STEP / 2 >= r.z0 - 0.15 && j * STEP + STEP / 2 <= r.z1 + 0.15;
    const start = [];
    const goal = new Set();
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (inRect(i, j, from)) start.push(j * nx + i);
      if (inRect(i, j, to)) goal.add(j * nx + i);
    }
    if (!start.length || !goal.size) return null;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const w of [width, 0.45, 0.3]) {
      const radius = w / 2;
      const prev = new Map();
      const q = [...start];
      for (const s of q) prev.set(s, s);
      let head = 0;
      let found = false;
      while (head < q.length && !found) {
        const k = q[head++];
        const i = k % nx;
        const j = (k / nx) | 0;
        if (goal.has(k)) { found = true; break; }
        for (const [a, b] of dirs) {
          const ni = i + a;
          const nj = j + b;
          if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
          const nk = nj * nx + ni;
          if (prev.has(nk)) continue;
          if (!pointClear(ni * STEP + STEP / 2, nj * STEP + STEP / 2, radius, ignoreItems)) continue;
          prev.set(nk, k);
          q.push(nk);
        }
      }
      if (found) return w;
    }
    return null;
  }

  // Bedside clearance on both long sides of the bed rect.
  function bedsideClearance(bed) {
    const alongX = bed.x1 - bed.x0 >= bed.z1 - bed.z0;
    const sides = [];
    for (const s of [-1, 1]) {
      const x = alongX ? (bed.x0 + bed.x1) / 2 : (s < 0 ? bed.x0 - 0.3 : bed.x1 + 0.3);
      const z = alongX ? (s < 0 ? bed.z0 - 0.3 : bed.z1 + 0.3) : (bed.z0 + bed.z1) / 2;
      sides.push(freeAround(x, z, 0.8));
    }
    return { best: Math.max(...sides), worst: Math.min(...sides), both: sides.every((v) => v > 0.35) };
  }

  // Count StayFit objects whose footprint intrudes into a rect (+ margin).
  function objectsNear(x0, z0, x1, z1, margin) {
    let n = 0;
    for (const o of objects) {
      const h = halfExt(o);
      if (o.x + h.w > x0 - margin && o.x - h.w < x1 + margin && o.z + h.d > z0 - margin && o.z - h.d < z1 + margin) n++;
    }
    return n || null;
  }

  /* ------------------------------------------------------- open/close --- */

  function open() {
    state.open = true;
    group.visible = true;
    emit();
  }
  function close() {
    // Set the closed state BEFORE any emit: cancelPreview() also emits, and
    // listeners must never observe a "still open" state during a close.
    state.open = false;
    group.visible = false;
    previewGroup.visible = false;
    cancelPreview();
    emit();
  }

  /* ----------------------------------------------------------- lifecycle - */

  function build(roomCtx, walker) {
    ctx = roomCtx;
    roomDef = getRoomDef ? getRoomDef() : null;
    // Entering a different room resets the report's check history — each
    // room's report starts fresh (statuses like "Not tested" return).
    checkHistory = {};
    restore();
  }

  // Per-frame: keep the preview group's visibility in sync (a fresh preview
  // sets it; closing the lab hides everything).
  function update() {
    previewGroup.visible = state.open && !!preview;
  }

  // Attach 3D-scene pointer events (the stage owns the canvas).
  let attached = false;
  function attach() {
    if (attached || !dom) return;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    attached = true;
  }
  function detach() {
    if (!attached) return;
    dom.removeEventListener('pointerdown', onPointerDown);
    dom.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    attached = false;
  }

  const publicAPI = {
    build,
    attach,
    detach,
    open,
    close,
    startPreview,
    place,
    cancelPreview,
    rotatePreview,
    rotateSelected,
    removeObject,
    resetRoom,
    select,
    beginDrag,
    quickPlace,
    movePreviewFromPlan,
    moveObject,
    isValid,
    report,
    onChange(fn) { LISTENERS.add(fn); return () => LISTENERS.delete(fn); },
    set guests(n) { state.guests = Math.min(8, Math.max(1, n)); emit(); },
    set purpose(v) { state.purpose = v; emit(); },
    set lighting(v) { state.lighting = v; emit(); },
    set scenario(v) {
      // Guard: only known scenarios (an old 'unpack' value falls back).
      const known = SCENARIOS.some((sc) => sc.key === v);
      state.scenario = known ? v : 'arrive';
      emit();
    },
    set view(v) { state.view = v; emit(); },
    get state() { return state; },
    get on() { return state.open; },
    get objects() { return objects; },
    get preview() { return preview; },
    get selected() { return getSelected(); },
    get placing() { return mode === 'preview'; },
    get ctx() { return ctx; },
    update,
  };
  emit();
  return publicAPI;
}
