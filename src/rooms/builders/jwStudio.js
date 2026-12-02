// JW Marriott KL — Studio Suite (7.4 × 8.8 m, ceiling 2.8 m), from
// notes/room-layouts.md. Entry foyer (x 0–3.4) beside a big marble bathroom
// (x 3.4–W) along the door wall; then one open room: king bed on the right
// (headboard x = W), TV wall + desk on the left, daybed sofa under the window
// and a round dining table for 4 in the window corner.

import * as THREE from 'three';
import { makeRoomContext } from '../context.js';
import {
  bed, nightstand, drumLamp, officeChair, consoleTable, tv, wardrobe, tubOval, vanity, toilet, sofa, floorLamp, diningTable,
} from '../furniture.js';
import { T, tex, box, cyl, MAT, outerWalls, partitionX, partitionZ, entryDoor, overlay, glass } from './kit.js';

export function buildJwStudio() {
  const ctx = makeRoomContext({ key: 'jwStudio', name: 'Studio Suite', size3d: [7.4, 8.8, 2.8] });
  const { W, L, H, add, place } = ctx;
  const bz = 3.4; // foyer/bathroom depth
  const bathX = 3.4; // bathroom starts here
  const doorX = [2.2, 3.1];
  const bathDoor = [1.3, 2.2];
  const opening = [1.3, 3.2]; // foyer → room opening in the z = bz wall

  ctx.materials.wallMat.color.set(0xe3d8c6);
  ctx.floor({ texture: 'jw_carpet.jpg', tileSize: 1.8 });
  overlay(ctx, bathX, W, 0, bz, tex('jw_marble.jpg', (W - bathX) / 1.2, bz / 1.2), { roughness: 0.25 });
  ctx.ceiling();

  outerWalls(ctx);
  partitionX(ctx, bathX, 0, bz, [bathDoor]);
  partitionZ(ctx, bz, 0, W, [opening]);
  entryDoor(ctx, doorX[0], doorX[1]);
  ctx.doorAt('z', bathX, bathDoor[0], bathDoor[1], 1); // swings into the bathroom
  ctx.windowZ(L, 0, W, { facing: 1 });

  // Marble bathroom walls.
  ctx.skin('x', W, 0, bz - T / 2, 0, H, -1, 'jw_marble.jpg', 1.2);
  ctx.skin('z', 0, bathX + T / 2, W, 0, H, 1, 'jw_marble.jpg', 1.2);
  ctx.skinRun('x', bathX + T / 2, 0, bz - T / 2, 0, H, 1, 'jw_marble.jpg', 1.2, [{ from: bathDoor[0], to: bathDoor[1] }]);
  ctx.skin('z', bz - T / 2, bathX + T / 2, W, 0, H, -1, 'jw_marble.jpg', 1.2);

  /* foyer: wardrobe on x = 0, coffee console by the door */
  place(wardrobe(), 0.3, 1.3, Math.PI / 2, { collide: { x0: 0, z0: 0.3, x1: 0.6, z1: 2.3 }, plan: '#4e3d2c' }).scale.x = 1.54;
  place(consoleTable(), 1.5, 0.22, 0, { collide: { x0: 1.0, z0: 0, x1: 2.0, z1: 0.42 }, plan: '#4e3d2c' }).scale.x = 0.72;
  ctx.downlight(1.6, 1.7);

  /* bathroom: oversized freestanding tub, glass shower, double vanity, WC */
  place(tubOval(), 5.3, 2.45, Math.PI / 2, { collide: { x0: 4.85, z0: 1.6, x1: 5.75, z1: 3.3 }, plan: '#eeeeee' });
  add(box(1.1, 0.04, 1.2, new THREE.MeshStandardMaterial({ map: tex('jw_marble.jpg'), roughness: 0.25 })), W - 0.55, 0.02, 0.6);
  glass(ctx, 0.012, 2.0, 1.2, W - 1.1, 1.0, 0.6, { x0: W - 1.12, z0: 0, x1: W - 1.08, z1: 1.2 });
  place(vanity(), 4.7, 0.27, 0, { collide: { x0: 3.95, z0: 0, x1: 5.45, z1: 0.53 }, plan: '#5a4a40' }).scale.x = 1.25;
  add(box(1.45, 0.85, 0.02, MAT.mirror), 4.7, 1.6, 0.012, { shadow: false });
  place(toilet(), W - 0.36, 2.4, -Math.PI / 2, { collide: { x0: W - 0.68, z0: 2.18, x1: W, z1: 2.62 }, plan: '#eeeeee' });
  ctx.downlight(5.2, 1.2);
  ctx.downlight(5.4, 2.6);

  /* bed on the x = W wall */
  const zc = 6.4;
  ctx.skin('x', W, zc - 1.15, zc + 1.15, 0.45, 2.45, -1, 'jw_fabric.jpg', 1.1);
  ctx.skin('x', W, zc - 1.65, zc - 1.15, 0, 2.45, -1, 'jw_woodpanel.jpg', 0.5);
  ctx.skin('x', W, zc + 1.15, zc + 1.65, 0, 2.45, -1, 'jw_woodpanel.jpg', 0.5);
  place(bed(1.93, 2.03, { base: 0xe9e4d8, runner: 0x7a4a52 }), W - 0.1 - 1.015, zc, -Math.PI / 2, {
    collide: { x0: W - 2.15, z0: zc - 0.98, x1: W, z1: zc + 0.98 },
    plan: '#ddd6ca',
  });
  for (const z of [zc - 1.4, zc + 1.4]) {
    place(nightstand(), W - 0.21, z, -Math.PI / 2, { collide: { x0: W - 0.42, z0: z - 0.25, x1: W, z1: z + 0.25 }, plan: '#4e3d2c' });
    place(drumLamp(), W - 0.22, z, 0).position.y = 0.78;
  }
  ctx.light(W - 0.35, 2.5, zc, 0.4, 1.6);

  /* TV wall opposite the bed (x = 0) + marble desk by the foyer opening */
  ctx.skin('x', 0, 5.0, 7.0, 0.9, 2.2, 1, 'jw_fabric.jpg', 1.1);
  place(tv(1.4), 0.03, 6.0, Math.PI / 2).position.y = 1.55;
  place(consoleTable(), 0.2, 6.0, Math.PI / 2, { collide: { x0: 0, z0: 4.75, x1: 0.4, z1: 7.25 }, plan: '#4e3d2c' }).scale.x = 1.8;
  const desk = new THREE.Group();
  const top = box(1.1, 0.04, 0.6, new THREE.MeshStandardMaterial({ map: tex('jw_marble.jpg'), roughness: 0.25 }));
  top.position.y = 0.75;
  desk.add(top);
  for (const s of [-1, 1]) {
    const leg = box(0.03, 1.0, 0.03, MAT.steel);
    leg.position.set(0.45 * s, 0.37, 0);
    leg.rotation.x = 0.6 * s;
    desk.add(leg);
  }
  place(desk, 0.3, 4.15, Math.PI / 2, { collide: { x0: 0, z0: 3.6, x1: 0.6, z1: 4.7 }, plan: '#cfc8bd' });
  place(officeChair(), 0.95, 4.15, -Math.PI / 2, { collide: { w: 0.55, d: 0.55 }, plan: '#222222' });

  /* living: daybed sofa under the window, glass side table, floor lamp */
  // (Sofa and dining table leave a 0.8 m gap so a wheelchair can reach the window.)
  place(sofa(2.0, { colour: 0x6e625a }), 3.95, L - 0.5, Math.PI, { collide: { x0: 2.95, z0: L - 0.9, x1: 4.95, z1: L - 0.1 }, plan: '#6e625a' });
  const side = new THREE.Group();
  const gt = cyl(0.25, 0.25, 0.02, ctx.materials.glassMat, 32);
  gt.position.y = 0.55;
  const stem = cyl(0.012, 0.012, 0.55, MAT.steel, 8);
  stem.position.y = 0.27;
  side.add(gt, stem);
  place(side, 5.35, L - 0.55, 0, { collide: { w: 0.5, d: 0.5 }, plan: '#cccccc' });
  place(floorLamp(), 5.9, L - 0.45, 0, { collide: { w: 0.3, d: 0.3 }, plan: '#15161a' });
  ctx.light(5.8, 1.5, L - 0.6, 0.2, 1.4);

  /* dining: round table for 4 in the window corner, console with lamps */
  place(diningTable(4), 1.4, 7.55, 0, { collide: { x0: 0.7, z0: 6.85, x1: 2.1, z1: 8.25 }, plan: '#3b2f29' });
  place(consoleTable(), 0.2, 8.1, Math.PI / 2, { collide: { x0: 0, z0: 7.6, x1: 0.4, z1: 8.6 }, plan: '#4e3d2c' }).scale.x = 0.72;
  for (const dz of [-0.35, 0.35]) place(drumLamp(), 0.2, 8.1 + dz, 0).position.y = 0.83;

  ctx.downlight(1.4, 7.55);
  ctx.downlight(2.8, 5.6);
  ctx.downlight(3.9, 7.8);
  ctx.downlight(4.6, 4.3);

  ctx.labels = [['BED', W - 1.1, zc], ['BATH', 5.4, 1.5], ['SOFA', 3.95, L - 0.6], ['DINING', 1.4, 7.6], ['DESK', 0.4, 4.15], ['ENTRY', 2.65, 0.4]];
  ctx.start = { x: (doorX[0] + doorX[1]) / 2, z: 0.6, yaw: Math.PI };
  ctx.spots = [{ photo: 'jw_studio.jpg', label: 'Studio', pos: [5.2, 1.2, 6.55], at: [0, 1.0, 7.3], hfov: 78, aspect: 1.5 }];
  ctx.targets = {
    Bathroom: (x, z) => x > bathX + 0.05 && z < bz - 0.05,
    Bedside: (x, z) => x > 5.2 && x < 6.95 && (z < zc - 1.0 || z > zc + 1.0),
    Window: (x, z, c) => z > c.L - 1.2,
  };
  return ctx;
}
