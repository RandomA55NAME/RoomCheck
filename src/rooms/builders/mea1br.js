// Marriott Executive Apartments KL — 1 Bedroom Apartment, 1 King
// (7.2 × 9.0 m, ceiling 2.8 m), from notes/room-layouts.md.
// Entry at z = 0 (x 2.6–3.5) → hall. Left: a closed store/closet block
// (x 0–2.5, z 0–2.3), the marble bathroom (x 0–2.5, z 2.3–5.2) and the
// bedroom (x 0–3.6, z 5.2–L). Right: kitchen along the entry wall, dining
// table with pendant lamps, and the living room by the window.

import * as THREE from 'three';
import { makeRoomContext } from '../context.js';
import { bed, toilet, tv, sofa, armchair, floorLamp, diningChair } from '../furniture.js';
import { T, tex, std, box, cyl, MAT, outerWalls, partitionX, partitionZ, entryDoor, overlay, glass, solid } from './kit.js';

export function buildMea1br() {
  const ctx = makeRoomContext({ key: 'mea1br', name: '1 Bedroom Apartment, 1 King', size3d: [7.2, 9.0, 2.8] });
  const { W, L, H, add, place } = ctx;
  const doorX = [2.6, 3.5];
  const bathDoor = [3.0, 3.85]; // in the x = 2.5 wall
  const bedDoor = [2.6, 3.5]; // in the z = 5.2 wall

  const marble = (rx = 1, ry = 1) => new THREE.MeshStandardMaterial({ map: tex('mea_marble.jpg', rx, ry), roughness: 0.35 });
  const kitLow = std(0x8a7b74, { roughness: 0.6 });
  const kitUp = std(0xd8d0c6, { roughness: 0.7 });
  const chairMat = 0xb9aea2;

  ctx.materials.wallMat.color.set(0xeae6df);
  ctx.floor({ texture: 'mea_wood.jpg', tileSize: 1.6 });
  overlay(ctx, 0, 2.5, 2.3, 5.2, tex('mea_marble.jpg', 2.5 / 0.6, 2.9 / 0.6), { roughness: 0.35 });
  ctx.ceiling();

  /* walls */
  outerWalls(ctx);
  partitionX(ctx, 2.5, 0, 5.2, [bathDoor]);
  partitionZ(ctx, 2.3, 0, 2.5);
  partitionZ(ctx, 5.2, 0, 3.6, [bedDoor]);
  partitionX(ctx, 3.6, 5.2, L);
  // Closet block (not part of the walkable apartment).
  add(box(2.45, H, 2.25, ctx.materials.wallMat), 1.225, H / 2, 1.125);
  solid(ctx, 0, 0, 2.5, 2.3, '#3a3f4c');
  entryDoor(ctx, doorX[0], doorX[1]);
  ctx.doorAt('z', 2.5, bathDoor[0], bathDoor[1], 1); // bathroom door
  ctx.doorAt('x', 5.2, bedDoor[0], bedDoor[1], 1); // bedroom door
  // Windows: bedroom part and living part of the z = L wall.
  ctx.windowZ(L, 0, 3.6, { facing: 1 });
  ctx.windowZ(L, 3.6, W, { facing: 1 });

  /* bathroom: marble walls, vanity + mirror, WC, glass shower */
  ctx.skin('x', 0, 2.3 + T / 2, 5.2 - T / 2, 0, H, 1, 'mea_marble.jpg', 0.6);
  ctx.skinRun('x', 2.5 - T / 2, 2.3 + T / 2, 5.2 - T / 2, 0, H, -1, 'mea_marble.jpg', 0.6, [{ from: bathDoor[0], to: bathDoor[1] }]);
  ctx.skin('z', 2.3 + T / 2, 0, 2.5 - T / 2, 0, H, 1, 'mea_marble.jpg', 0.6);
  ctx.skin('z', 5.2 - T / 2, 0, 2.5 - T / 2, 0, H, -1, 'mea_marble.jpg', 0.6);
  add(box(0.55, 0.5, 1.3, kitLow), 0.275, 0.55, 4.45, { collide: { x0: 0, z0: 3.8, x1: 0.55, z1: 5.1 }, plan: '#786961' });
  add(box(0.58, 0.12, 1.34, marble()), 0.29, 0.86, 4.45);
  add(box(0.02, 0.9, 1.25, MAT.mirror), 0.012, 1.5, 4.45, { shadow: false });
  place(toilet(), 0.32, 3.55, Math.PI / 2, { collide: { x0: 0, z0: 3.33, x1: 0.65, z1: 3.77 }, plan: '#eeeeee' });
  add(box(1.2, 0.04, 0.85, std(0x8f8a84, { roughness: 0.5 })), 0.6, 0.02, 2.78);
  glass(ctx, 0.012, 2.0, 0.85, 1.2, 1.0, 2.78, { x0: 1.18, z0: 2.35, x1: 1.22, z1: 3.2 });

  /* bedroom: king bed with its headboard on x = 0 */
  const bz = 7.05;
  ctx.skin('x', 0, bz - 1.0, bz + 1.0, 0.4, 1.65, 1, 'jw_fabric.jpg', 1.0);
  place(bed(1.93, 2.03, { base: 0xeeeae3, runner: 0x6b5b52 }), 0.1 + 1.015, bz, Math.PI / 2, {
    collide: { x0: 0, z0: bz - 0.98, x1: 2.15, z1: bz + 0.98 },
    plan: '#ddd6ca',
  });
  for (const nz of [bz - 1.29, bz + 1.29]) {
    add(box(0.5, 0.5, 0.55, MAT.darkWood), 0.27, 0.25, nz, { collide: { x0: 0, z0: nz - 0.28, x1: 0.52, z1: nz + 0.28 }, plan: '#5a4a40' });
    add(box(0.52, 0.03, 0.57, marble()), 0.27, 0.515, nz);
    add(cyl(0.05, 0.05, 0.22, MAT.glow, 16), 0.12, 1.55, nz, { shadow: false });
  }
  // Desk along the partition + chair, TV, tall wardrobe by the window.
  add(box(0.45, 0.05, 2.0, MAT.oak), 3.6 - T / 2 - 0.225, 0.72, 7.3, { collide: { x0: 3.1, z0: 6.3, x1: 3.55, z1: 8.3 }, plan: '#bfa684' });
  const chair = place(diningChair(), 2.85, 8.0, -Math.PI / 2, { collide: { w: 0.5, d: 0.5 }, plan: '#b9aea2' });
  chair.traverse((o) => { if (o.isMesh) o.material = std(chairMat, { roughness: 0.9 }); });
  place(tv(1.3), 3.6 - T / 2 - 0.03, 6.4, -Math.PI / 2).position.y = 1.45;
  add(box(0.6, 2.6, 0.55, MAT.oak), 3.6 - T / 2 - 0.3, 1.3, L - 0.55, { collide: { x0: 3.0, z0: L - 0.83, x1: 3.55, z1: L - 0.27 }, plan: '#bfa684' });

  /* kitchen along the entry wall */
  add(box(0.75, 1.85, 0.7, MAT.steel), 4.0, 0.925, 0.37, { collide: { x0: 3.62, z0: 0, x1: 4.38, z1: 0.72 }, plan: '#b9bcc0' });
  add(box(2.6, 0.86, 0.6, kitLow), 5.75, 0.43, 0.3, { collide: { x0: 4.45, z0: 0, x1: 7.05, z1: 0.6 }, plan: '#8a7b74' });
  add(box(2.62, 0.04, 0.62, marble(2, 0.5)), 5.75, 0.88, 0.31);
  add(box(2.6, 0.7, 0.35, kitUp), 5.75, 1.95, 0.18);
  add(box(0.6, 0.86, 1.0, kitLow), 6.75, 0.43, 1.1, { collide: { x0: 6.45, z0: 0.6, x1: 7.05, z1: 1.6 }, plan: '#8a7b74' });
  add(box(0.62, 0.04, 0.98, marble(0.5, 1)), 6.75, 0.88, 1.11);
  add(box(1.7, 0.9, 0.6, kitLow), 5.45, 0.45, 1.95, { collide: { x0: 4.6, z0: 1.65, x1: 6.3, z1: 2.25 }, plan: '#8a7b74' });
  add(box(1.74, 0.04, 0.64, marble(1.4, 0.5)), 5.45, 0.92, 1.95);

  /* dining table for 4 with three pendant lamps */
  const table = new THREE.Group();
  const tt = box(1.5, 0.04, 0.9, marble(1, 0.6));
  tt.position.y = 0.75;
  table.add(tt);
  for (const [x, z] of [[-0.6, -0.35], [0.6, -0.35], [-0.6, 0.35], [0.6, 0.35]]) {
    const leg = cyl(0.02, 0.02, 0.73, MAT.darkWood, 8);
    leg.position.set(x, 0.365, z);
    table.add(leg);
  }
  place(table, 6.0, 3.35, 0, { collide: { x0: 5.25, z0: 2.9, x1: 6.75, z1: 3.8 }, plan: '#d9d4ce' });
  for (const cx of [5.65, 6.35]) {
    for (const [cz, rot] of [[2.6, 0], [4.1, Math.PI]]) {
      const c = place(diningChair(), cx, cz, rot, { collide: { w: 0.45, d: 0.45 }, plan: '#b9aea2' });
      c.traverse((o) => { if (o.isMesh) o.material = std(chairMat, { roughness: 0.9 }); });
    }
  }
  for (const px of [5.5, 6.0, 6.5]) {
    add(cyl(0.004, 0.004, 0.9, MAT.black, 4), px, H - 0.45, 3.35, { shadow: false });
    add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), MAT.steel), px, H - 0.9, 3.35, { shadow: false });
    add(cyl(0.05, 0.05, 0.02, MAT.glow, 16), px, H - 0.98, 3.35, { shadow: false });
  }
  ctx.light(6.0, 2.0, 3.35, 0.35, 1.6);

  /* living room */
  place(sofa(2.1, { colour: 0xa9a7a3 }), W - 0.47, 6.9, -Math.PI / 2, { collide: { x0: W - 0.87, z0: 5.85, x1: W, z1: 7.95 }, plan: '#a9a7a3' });
  overlay(ctx, 5.55 - 0.85, 5.55 + 0.85, 6.9 - 1.3, 6.9 + 1.3, tex('mea_rug.jpg', 1.3, 2), { y: 0.012, roughness: 1 });
  const ct = new THREE.Group();
  const ctTop = box(0.62, 0.04, 1.05, marble());
  ctTop.position.y = 0.4;
  const ctBase = box(0.4, 0.36, 0.8, MAT.black);
  ctBase.position.y = 0.18;
  ct.add(ctTop, ctBase);
  place(ct, 5.35, 6.9, 0, { collide: { x0: 5.04, z0: 6.37, x1: 5.66, z1: 7.43 }, plan: '#d9d4ce' });
  place(armchair({ colour: 0x5a2c2f }), 6.45, 8.3, -Math.PI * 0.7, { collide: { w: 0.85, d: 0.85 }, plan: '#5a2c2f' });
  // Painting above the sofa (plane in front of a thin black frame).
  add(box(0.02, 1.26, 0.96, MAT.black), W - 0.012, 1.55, 6.9, { shadow: false });
  const art = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), std(0xffffff, { map: tex('mea_painting.jpg'), roughness: 0.7 }));
  art.rotation.y = -Math.PI / 2;
  add(art, W - 0.03, 1.55, 6.9, { shadow: false });
  // TV cabinet + tall cabinet on the partition (living side).
  add(box(0.4, 0.32, 2.2, MAT.oak), 3.6 + T / 2 + 0.2, 0.55, 6.7, { collide: { x0: 3.65, z0: 5.6, x1: 4.05, z1: 7.8 }, plan: '#bfa684' });
  place(tv(1.4), 3.6 + T / 2 + 0.03, 6.7, Math.PI / 2).position.y = 1.35;
  add(box(0.45, 2.6, 0.8, MAT.oak), 3.6 + T / 2 + 0.225, 1.3, 5.65, { collide: { x0: 3.65, z0: 5.25, x1: 4.1, z1: 6.05 }, plan: '#bfa684' });
  place(floorLamp(), 6.95, 5.5, 0, { collide: { w: 0.3, d: 0.3 }, plan: '#15161a' });

  for (const [x, z] of [[1.8, 7.1], [5.4, 7.0], [5.0, 1.2], [1.25, 3.7], [3.05, 2.6]]) ctx.downlight(x, z);

  ctx.labels = [['BED', 1.1, bz], ['BATH', 1.3, 3.8], ['KITCHEN', 5.6, 1.0], ['DINING', 6.0, 3.35], ['LIVING', 5.5, 6.9], ['ENTRY', 3.05, 0.4]];
  ctx.start = { x: (doorX[0] + doorX[1]) / 2, z: 0.6, yaw: Math.PI };
  // These photos are wide (2.364:1), so the spots use yaw/pitch instead of a look-at point.
  ctx.spots = [
    { photo: 'mea_bedroom.jpg', label: 'Bedroom', pos: [3.2, 1.3, 5.42], yaw: Math.PI - 0.5, pitch: -0.14, hfov: 86, aspect: 2.364 },
    { photo: 'mea_living.jpg', label: 'Living', pos: [4.55, 1.3, 2.75], yaw: Math.PI + 0.2, pitch: -0.13, hfov: 84, aspect: 2.364 },
    { photo: 'mea_kitchen.jpg', label: 'Kitchen', pos: [6.55, 1.35, 6.1], yaw: 0.33, pitch: -0.08, hfov: 80, aspect: 2.364 },
    { photo: 'mea_bathroom.jpg', label: 'Bathroom', pos: [2.3, 1.35, 3.5], yaw: Math.PI / 2 + 0.3, pitch: -0.12, hfov: 84, aspect: 2.364 },
  ];
  ctx.targets = {
    Bathroom: (x, z) => x < 2.45 && z > 2.35 && z < 5.15,
    Bedside: (x, z) => x > 2.15 && x < 3.05 && z > 6.0 && z < 8.1,
    Window: (x, z, c) => z > c.L - 1.0,
  };
  return ctx;
}
