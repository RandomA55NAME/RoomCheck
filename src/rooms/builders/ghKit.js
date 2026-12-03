// G Hotel Gurney (Penang) look: materials, furniture pieces and the room
// mirror helper shared by the four G Hotel builders.
//
// Furniture follows the library convention: origin at the footprint centre,
// ground level, front facing +z.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { sharedMaterials } from '../furniture.js';
import { std, MAT } from './kit.js';

const { glowShadeMat, ledStripMat, chromeMat, blackMat, whiteMat } = sharedMaterials;

/* -------------------------------------------------------- materials -- */

export const GM = {
  head: std(0x3b3c40, { roughness: 1 }), // upholstered charcoal headboards
  base: std(0x2c2c30, { roughness: 1 }), // bed bases, benches
  ash: std(0x4b4542, { roughness: 0.6 }), // dark ash wood (Deluxe)
  oak: std(0xc4a27a, { roughness: 0.6 }), // light oak (Executive, suites)
  orange: std(0xd8743a, { roughness: 0.9 }), // the orange armchair
  brown: std(0x8a6a4a, { roughness: 0.85 }), // warm brown armchair by the window
  sofa: std(0xd5c7b0, { roughness: 1 }),
  sofaGrey: std(0xd8d2c2, { roughness: 1 }), // warm beige (listing photo sofa)
  pattern: std(0x2b2b2e, { roughness: 0.95 }),
  stone: std(0x141416, { roughness: 0.12, metalness: 0.15 }), // glossy black stone tops
  steel: std(0xb9bcc0, { roughness: 0.3, metalness: 0.6 }),
  screen: new THREE.MeshStandardMaterial({ color: 0x0e1116, emissive: 0x101a2a, emissiveIntensity: 0.4, roughness: 0.12 }),
  mirror: MAT.mirror,
  white: whiteMat,
  black: blackMat,
  chrome: chromeMat,
};

/* ---------------------------------------------------------- helpers -- */

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
const bx = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
const rbx = (w, h, d, m, x, y, z, r = 0.05) =>
  mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), m, x, y, z);
const cy = (rt, rb, h, m, x, y, z, seg = 24) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
function grp(...kids) {
  const g = new THREE.Group();
  if (kids.length) g.add(...kids);
  return g;
}

/* ------------------------------------------------------- furniture -- */

// Floating drawer unit with a stone top.
export function nightstandFloat(w = 0.5, d = 0.42, h = 0.55, m = GM.ash) {
  return grp(bx(w, 0.18, d, m, 0, h - 0.09, 0), bx(w - 0.04, 0.01, d - 0.03, GM.stone, 0, h + 0.005, 0));
}

// Black wall-mounted reading lamp (mount it at y ≈ 1.45 against a wall at -z).
export function wallLamp() {
  return grp(
    bx(0.05, 0.14, 0.03, GM.black, 0, 0, 0.015),
    bx(0.02, 0.02, 0.22, GM.black, 0, 0.05, 0.13),
    cy(0.035, 0.07, 0.11, GM.black, 0, 0, 0.25, 16),
    cy(0.05, 0.05, 0.01, glowShadeMat, 0, -0.055, 0.25, 16)
  );
}

// Long low upholstered bench (TV bench / end-of-wall bench).
export function bench(len, d = 0.45, h = 0.45, m = GM.base) {
  return grp(rbx(len, h - 0.05, d, m, 0, (h - 0.05) / 2 + 0.05, 0, 0.03), bx(len - 0.1, 0.05, d - 0.1, GM.black, 0, 0.025, 0));
}

// Desk with crossed black legs.
export function xDesk(len = 1.2, d = 0.55, top = GM.ash) {
  const g = grp(bx(len, 0.035, d, top, 0, 0.74, 0));
  for (const s of [-1, 1]) {
    for (const r of [-0.62, 0.62]) {
      const leg = bx(0.022, 0.86, 0.022, GM.black, s * (len / 2 - 0.1), 0.37, 0);
      leg.rotation.x = r;
      g.add(leg);
    }
  }
  return g;
}

// Small mesh office chair.
export function meshChair() {
  const g = grp(
    rbx(0.48, 0.07, 0.46, GM.black, 0, 0.47, 0, 0.03),
    rbx(0.46, 0.5, 0.05, GM.black, 0, 0.78, -0.22, 0.03),
    cy(0.025, 0.025, 0.38, GM.chrome, 0, 0.25, 0, 8)
  );
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = bx(0.3, 0.025, 0.03, GM.chrome, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15);
    leg.rotation.y = -a;
    g.add(leg);
  }
  return g;
}

// Table lamp (for desks).
export function deskLamp(h = 0.5, shadeR = 0.12) {
  return grp(
    cy(0.08, 0.09, 0.02, GM.black, 0, 0.01, 0),
    cy(0.012, 0.012, h - 0.1, GM.chrome, 0, (h - 0.1) / 2, 0, 8),
    cy(shadeR, shadeR, 0.2, glowShadeMat, 0, h - 0.02, 0, 32)
  );
}

export function floorLampTall(h = 1.5) {
  return grp(cy(0.16, 0.18, 0.03, GM.black, 0, 0.015, 0), cy(0.013, 0.013, h, GM.chrome, 0, h / 2, 0, 8), cy(0.2, 0.2, 0.28, glowShadeMat, 0, h, 0, 32));
}

// Floor lamp with a glowing cube shade inside a black wire cage.
export function cageLamp(h = 1.6) {
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.42, 0.44, 0.42)),
    new THREE.LineBasicMaterial({ color: 0x111111 })
  );
  edges.position.set(0, h - 0.2, 0);
  return grp(
    cy(0.17, 0.17, 0.02, GM.black, 0, 0.01, 0),
    cy(0.012, 0.012, h - 0.4, GM.black, 0, (h - 0.4) / 2, 0, 8),
    bx(0.38, 0.4, 0.38, glowShadeMat, 0, h - 0.2, 0),
    edges
  );
}

// Round side/coffee table, black stone top.
export function roundTable(d = 0.8, h = 0.42, top = GM.stone) {
  return grp(cy(d / 2, d / 2, 0.025, top, 0, h, 0, 40), cy(0.03, 0.03, h, GM.black, 0, h / 2, 0, 10), cy(d * 0.3, d * 0.3, 0.02, GM.black, 0, 0.01, 0, 24));
}

// Upholstered armchair in one colour.
export function chairBox(m) {
  return grp(
    rbx(0.75, 0.42, 0.72, m, 0, 0.27, 0, 0.06),
    rbx(0.75, 0.45, 0.14, m, 0, 0.62, -0.3, 0.05),
    rbx(0.12, 0.25, 0.72, m, -0.32, 0.55, 0, 0.04),
    rbx(0.12, 0.25, 0.72, m, 0.32, 0.55, 0, 0.04),
    ...[[-0.3, -0.28], [0.3, -0.28], [-0.3, 0.28], [0.3, 0.28]].map(([x, z]) => cy(0.015, 0.015, 0.12, GM.black, x, 0.06, z, 6))
  );
}

// Deep sofa with three back cushions.
export function sofaDeep(len, m) {
  const g = grp(
    rbx(len, 0.42, 0.9, m, 0, 0.21, 0, 0.07),
    rbx(len, 0.5, 0.2, m, 0, 0.62, -0.35, 0.06),
    rbx(0.18, 0.58, 0.9, m, -len / 2 + 0.09, 0.29, 0, 0.05),
    rbx(0.18, 0.58, 0.9, m, len / 2 - 0.09, 0.29, 0, 0.05)
  );
  for (let i = 0; i < 3; i++) {
    const c = rbx(0.42, 0.38, 0.12, m, -len / 2 + 0.45 + (i * (len - 0.9)) / 2, 0.6, -0.22, 0.06);
    c.rotation.x = -0.2;
    g.add(c);
  }
  return g;
}

// Tall wardrobe with door lines.
export function wardrobeTall(len, h = 2.3, d = 0.6, m = GM.ash) {
  const g = grp(bx(len, h, d, m, 0, h / 2, 0));
  for (let x = -len / 2 + len / 4; x < len / 2; x += len / 2) g.add(bx(0.01, h - 0.1, 0.01, GM.black, x, h / 2, d / 2 + 0.005));
  return g;
}

// Minibar console with an LED strip under the top.
export function consoleBar(len, d = 0.5, h = 0.85, top = GM.stone, body = GM.ash) {
  return grp(bx(len, 0.32, d, body, 0, h - 0.16, 0), bx(len + 0.02, 0.03, d + 0.02, top, 0, h + 0.015, 0), bx(len - 0.1, 0.02, d - 0.1, ledStripMat, 0, h - 0.33, 0));
}

// Built-in tub with a stone deck; length runs along z.
export function tubDeck(len = 1.7, w = 0.8, deck = GM.stone) {
  return grp(bx(w, 0.55, len, deck, 0, 0.275, 0), bx(w - 0.16, 0.02, len - 0.16, GM.white, 0, 0.555, 0));
}

export function tvPanel(w = 1.25) {
  return grp(bx(w, w * 0.57, 0.05, GM.black, 0, 0, 0), bx(w - 0.04, w * 0.57 - 0.04, 0.005, GM.screen, 0, 0, 0.028));
}

// Oak kitchenette: base units, stone top, wall cupboards, microwave,
// coffee machine, kettle and a steel fridge door.
export function kitchenette(len = 2.1) {
  const body = GM.oak;
  const g = grp(
    bx(len, 0.86, 0.6, body, 0, 0.43, 0),
    bx(len + 0.02, 0.04, 0.62, GM.stone, 0, 0.88, 0),
    bx(len, 0.6, 0.35, body, 0, 1.95, -0.125),
    bx(0.52, 0.3, 0.38, GM.black, len / 2 - 0.4, 1.05, -0.06),
    bx(0.44, 0.22, 0.02, GM.screen, len / 2 - 0.42, 1.05, 0.135),
    bx(0.22, 0.34, 0.3, GM.black, -len / 2 + 0.3, 1.07, -0.08),
    cy(0.07, 0.08, 0.2, GM.chrome, -len / 2 + 0.65, 1.0, -0.05, 16)
  );
  for (let x = -len / 2 + 0.45; x < len / 2; x += 0.55) g.add(bx(0.008, 0.7, 0.004, GM.black, x, 0.45, 0.302));
  g.add(bx(0.55, 0.76, 0.004, GM.steel, -len / 2 + 0.9, 0.42, 0.308));
  return g;
}

// Toilet (front faces +z).
export function wc() {
  return grp(rbx(0.38, 0.4, 0.58, GM.white, 0, 0.4, 0.02, 0.12), bx(0.4, 0.02, 0.5, GM.white, 0, 0.61, 0));
}

// Flat rug: a thin plane just above the floor (polygonOffset: no flicker).
export function rug(ctx, w, d, x, z, map) {
  const m = new THREE.MeshStandardMaterial({ map, color: 0x9a958d, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
  p.rotation.x = -Math.PI / 2;
  ctx.add(p, x, 0.012, z, { shadow: false });
  return p;
}

/* ----------------------------------------------------------- mirror -- */

// Flip a finished room left↔right (x → W − x). The listing photos of some
// G Hotel rooms show the mirror image of the plan they share with another
// room. three.js handles the reversed winding of a negative scale; the
// collision boxes, minimap, windows, doors, labels, start pose and
// wheelchair targets are flipped here to match. Photo spots are already
// written in the final (mirrored) coordinates.
export function mirrorRoom(ctx) {
  const { W } = ctx;
  ctx.group.scale.x = -1;
  ctx.group.position.x = W;
  const flipRect = (r) => {
    const a = W - r.x1;
    const b = W - r.x0;
    r.x0 = a;
    r.x1 = b;
  };
  for (const r of ctx.obstacles) flipRect(r);
  for (const r of ctx.minimapItems) if (r.x0 !== undefined && !ctx.obstacles.includes(r)) flipRect(r);
  for (const w of ctx.winLines) {
    w[0] = W - w[0];
    w[2] = W - w[2];
  }
  for (const d of ctx.doors || []) {
    d.cx = d.axis === 'z' ? W - d.hinge.position.x : W - (d.from + d.to) / 2;
  }
  if (ctx.labels) ctx.labels = ctx.labels.map(([t, x, z]) => [t, W - x, z]);
  if (ctx.tour) ctx.tour = ctx.tour.map(([t, x, z]) => [t, W - x, z]);
  if (ctx.start) ctx.start = { x: W - ctx.start.x, z: ctx.start.z, yaw: -ctx.start.yaw };
  if (ctx.targets) {
    ctx.targets = Object.fromEntries(Object.entries(ctx.targets).map(([k, f]) => [k, (x, z, c) => f(W - x, z, c)]));
  }
  ctx.mirrored = true;
  return ctx;
}
