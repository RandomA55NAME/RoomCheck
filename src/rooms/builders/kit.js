// Small shared helpers for the room builders: textures, simple meshes,
// common materials and wall collision.

import * as THREE from 'three';

export const T = 0.1; // wall thickness (same as the engine)

const loader = new THREE.TextureLoader();

// Texture from public/assets with its own repeat (so tiles keep their real size).
export function tex(name, repeatX = 1, repeatY = 1) {
  const t = loader.load(`assets/${name}`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.colorSpace = THREE.SRGBColorSpace;
  // Crisp textures at glancing angles: use the renderer's max anisotropy
  // (set on first load; loader runs after the renderer exists).
  t.anisotropy = Math.max(8, (typeof renderer !== 'undefined' && renderer.capabilities) ? renderer.capabilities.getMaxAnisotropy() : 8);
  return t;
}

export const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts });
export const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
export const cyl = (rt, rb, h, m, seg = 24) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);

// Shared look materials.
export const MAT = {
  gold: std(0xd9b562, { roughness: 0.22, metalness: 0.85 }),
  mirror: std(0xc9d3d9, { roughness: 0.08, metalness: 0.35 }), // reads as a mirror without an env map
  darkWood: std(0x3b3129, { roughness: 0.55 }),
  oak: std(0xc4a27a, { roughness: 0.6 }),
  black: std(0x1c1d20, { roughness: 0.5 }),
  steel: std(0xb9bcc0, { roughness: 0.3, metalness: 0.6 }),
  white: std(0xf4f2ee, { roughness: 0.4 }),
  glow: new THREE.MeshStandardMaterial({ color: 0xfff4dd, emissive: 0xffe2b0, emissiveIntensity: 1.2 }),
};

// Collision + minimap rectangle for walls/partitions that the engine doesn't record.
export function solid(ctx, x0, z0, x1, z1, colour = '#9a9187') {
  const r = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) };
  ctx.obstacles.push(r);
  ctx.minimapItems.push({ ...r, colour, kind: 'wall' });
}

// Partition wall along z at x (with door gaps) + its collision.
export function partitionX(ctx, x, from, to, gaps = []) {
  ctx.wallX(x, from, to, { gaps: gaps.map(([a, b]) => ({ from: a, to: b })) });
  let cur = from;
  for (const [a, b] of [...gaps, [to, to]]) {
    if (a > cur) solid(ctx, x - T / 2, cur, x + T / 2, a);
    cur = b;
  }
}

// Partition wall along x at z (with door gaps) + its collision.
export function partitionZ(ctx, z, from, to, gaps = []) {
  ctx.wallZ(z, from, to, { gaps: gaps.map(([a, b]) => ({ from: a, to: b })) });
  let cur = from;
  for (const [a, b] of [...gaps, [to, to]]) {
    if (a > cur) solid(ctx, cur, z - T / 2, a, z + T / 2);
    cur = b;
  }
}

// Outer walls just OUTSIDE the room box, so the room keeps its real size.
// x0To / xWTo: where the x = 0 / x = W walls stop (to leave room for a side window).
// zL: true to close the z = L side with a wall (when the window is elsewhere).
export function outerWalls(ctx, { x0To, xWTo, zL = false } = {}) {
  const { W, L } = ctx;
  ctx.wallX(-T / 2, -T, x0To ?? L);
  ctx.wallX(W + T / 2, -T, xWTo ?? L);
  ctx.wallZ(-T / 2, -T, W + T);
  if (zL) ctx.wallZ(L + T / 2, -T, W + T);
}

// A closed entry door panel (with gold handle) on the inside of the z = 0 wall.
export function entryDoor(ctx, x0, x1) {
  ctx.add(box(x1 - x0, 2.15, 0.04, MAT.darkWood), (x0 + x1) / 2, 1.075, 0.02);
  ctx.add(box(0.14, 0.025, 0.04, MAT.gold), x1 - 0.14, 1.02, 0.05, { shadow: false });
}

// Floor overlay (bathroom marble, rugs): 8 mm up + polygonOffset so it never flickers.
export function overlay(ctx, x0, x1, z0, z1, map, { y = 0.008, roughness = 0.3 } = {}) {
  const m = new THREE.MeshStandardMaterial({
    map, roughness, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), m);
  p.rotation.x = -Math.PI / 2;
  ctx.add(p, (x0 + x1) / 2, y, (z0 + z1) / 2, { shadow: false });
  return p;
}

// Glass panel (renderOrder 1 so it sorts before sheers).
export function glass(ctx, w, h, d, x, y, z, collide) {
  const g = box(w, h, d, ctx.materials.glassMat);
  g.renderOrder = 1;
  return ctx.add(g, x, y, z, { shadow: false, ...(collide ? { collide, plan: '#9bc2d8' } : {}) });
}
