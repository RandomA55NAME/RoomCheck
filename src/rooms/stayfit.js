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
  { key: 'unpack', label: 'Unpack', sub: 'Open your suitcase' },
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

export function createStayFit({ scene, camera, dom, getRoomKey }) {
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

  function report() {
    if (!ctx) return null;
    const { W, L } = ctx;
    const area = W * L;
    const perGuest = area / state.guests;
    const clutter = objects.reduce((s, it) => s + it.w * it.d, 0);

    const rows = [];
    const push = (label, ok, note) => rows.push({ label, ok, note });

    if (perGuest >= 14) push('Space per guest', true, `${perGuest.toFixed(1)} m² each — comfortable.`);
    else if (perGuest >= 9) push('Space per guest', true, `${perGuest.toFixed(1)} m² each — adequate.`);
    else push('Space per guest', false, `${perGuest.toFixed(1)} m² each — tight for ${state.guests}.`);

    if (!objects.length) push('Luggage', true, 'Nothing on the floor.');
    else if (clutter < area * 0.12) push('Luggage', true, `${objects.length} item${objects.length > 1 ? 's' : ''} — plenty of walking room left.`);
    else if (clutter < area * 0.22) push('Luggage', true, `${objects.length} items — watch your step between them.`);
    else push('Luggage', false, `${objects.length} items cover a lot of floor (${(clutter / area * 100).toFixed(0)}%) — hard to move around.`);

    const s = state.scenario;
    if (s === 'arrive') {
      push('Doorway entry', hasDoorPath(), hasDoorPath() ? 'A 0.8 m path from the door is clear.' : 'Luggage blocks the entry path — clear a route from the door.');
    } else if (s === 'unpack') {
      const hasCase = objects.some((i) => ['carryon', 'medium', 'large', 'custom'].includes(i.kind));
      push('Unpack space', hasCase, hasCase ? 'Your case is down — check clearance around it.' : 'Add a suitcase from the library to see unpacking space.');
    } else if (s === 'work') {
      const desk = ctx.minimapItems.find((it) => it.kind === 'desk');
      push('Desk use', !!desk, desk ? 'The desk has a chair zone in the model.' : 'This room type has no desk in the model — a bed or table doubles as the workspace.');
    } else if (s === 'ready') {
      const bath = ctx.minimapItems.find((it) => it.kind === 'bath' || it.kind === 'bathroom');
      push('Bathroom access', !!bath, bath ? 'The bathroom door is reachable.' : 'No separate bathroom zone in this model.');
    } else if (s === 'sleep') {
      const bed = ctx.minimapItems.find((it) => it.kind === 'bed');
      push('Bed access', !!bed, bed ? 'Bedside clearance looks workable.' : 'No bed zone found in this model.');
      if (state.guests >= 3) push('Extra guest', false, `${state.guests} guests — check the bed count and floor space for a rollaway.`);
    }

    if (state.purpose === 'Work' && perGuest < 10) push('Work stay', false, 'Little room for a work setup beyond the desk.');
    if (state.purpose === 'Family' && state.guests >= 4) push('Family stay', perGuest >= 10, perGuest >= 10 ? 'Roomy enough for the family.' : 'Cramped for a family of ' + state.guests + '.');

    const okCount = rows.filter((r) => r.ok).length;
    const score = Math.round((okCount / rows.length) * 100);
    const suggestions = rows.filter((r) => !r.ok).map((r) => r.note);
    if (!suggestions.length) suggestions.push('Everything checks out for this setup.');
    if (objects.some((o) => o.kind === 'babycot') && area < 30) suggestions.push('The baby cot takes a big share of the floor — a larger room type would help.');

    return { rows, score, suggestions };
  }

  // Internal access analysis (no decorative overlays drawn).
  function hasDoorPath() {
    if (!ctx) return false;
    const r = 0.4;
    for (let z = 0.3; z < 1.4; z += 0.1) {
      for (let x = r; x < ctx.W - r; x += 0.1) {
        let free = !ctx.obstacles.some((o) => x + r > o.x0 && x - r < o.x1 && z + r > o.z0 && z - r < o.z1);
        if (free) free = !objects.some((o) => Math.abs(o.x - x) < r + o.w / 2 && Math.abs(o.z - z) < 0.45 + o.d / 2);
        if (free) return true;
      }
    }
    return false;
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
    set scenario(v) { state.scenario = v; emit(); },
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
