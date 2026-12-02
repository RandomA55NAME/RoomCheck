// G Hotel Gurney — One-Bedroom Suite (67 m², 7.4 × 9.05 m, ceiling 2.8 m).
// Layout estimated from the listing photos + listed size.
// Entry at z = 0 (x 4.0–4.9) into the living room (x 3.6–W): kitchenette
// along the entry wall, desk, TV on the partition, sofa facing it, window.
// Through a door in the partition (x = 3.6, near the entry): the bedroom
// (z 0–6.0) with a side window on x = 0, and behind it the black-mosaic
// bathroom with the tub under the window (z 6.0–L).

import { makeRoomContext } from '../context.js';
import { bed } from '../furniture.js';
import { T, tex, box, outerWalls, partitionX, partitionZ, overlay, glass, solid } from './kit.js';
import {
  GM, nightstandFloat, wallLamp, bench, xDesk, meshChair, cageLamp, roundTable, chairBox, sofaDeep,
  wardrobeTall, tubDeck, tvPanel, wc, kitchenette, rug,
} from './ghKit.js';

export function buildGhSuite() {
  const ctx = makeRoomContext({ key: 'ghSuite', name: 'One-Bedroom Suite', size3d: [7.4, 9.05, 2.8] });
  const { W, L, H, add, place } = ctx;
  const P = 3.6; // bedroom / living partition (x)
  const BZ = 6.0; // bedroom / bathroom wall (z)
  const bedDoor = [0.45, 1.3]; // in the partition
  const bathDoor = [0.8, 1.8]; // in the z = BZ wall

  ctx.materials.wallMat.color.set(0xe7e3dc);
  ctx.floor({ texture: 'gh_carpet.jpg', tileSize: 1.4 });
  overlay(ctx, 0, P, BZ, L, tex('gh_tile_black.jpg', P / 0.6, (L - BZ) / 0.6), { roughness: 0.25 });
  ctx.ceiling();

  /* walls: the x = 0 wall stops for the bedroom's side window */
  outerWalls(ctx, { x0To: 0.4 });
  ctx.wallX(-T / 2, 5.6, L);
  partitionX(ctx, P, 0, L, [bedDoor]);
  partitionZ(ctx, BZ, 0, P, [bathDoor]);
  ctx.doorAt('z', P, bedDoor[0], bedDoor[1], 1);
  ctx.doorAt('x', BZ, bathDoor[0], bathDoor[1], 1);
  add(box(0.9, 2.15, 0.05, GM.ash), 4.45, 1.075, 0.03);

  /* bedroom: side window, headboard on the partition (damask + oak) */
  ctx.windowX(0, 0.4, 5.6, { facing: -1 });
  ctx.skin('x', P - T / 2, 2.4, 3.8, 0, H, -1, 'gh_damask.jpg', 0.7);
  ctx.skin('x', P - T / 2, 1.4, 2.4, 0, H, -1, 'gh_oak.jpg', 1.2);
  ctx.skin('x', P - T / 2, 3.8, BZ - T / 2, 0, H, -1, 'gh_oak.jpg', 1.2);
  add(box(0.08, 1.15, 2.3, GM.head), P - T / 2 - 0.04, 1.05, 3.1, { shadow: false });
  const bx0 = P - T / 2 - 0.08 - 1.015;
  place(bed(1.93, 2.03, { base: 0xf1efea, runner: 0x3b3c40 }), bx0, 3.1, -Math.PI / 2, {
    collide: { x0: bx0 - 1.015, z0: 3.1 - 0.965, x1: P - T / 2, z1: 3.1 + 0.965 },
    plan: '#ddd6ca',
  });
  for (const z of [1.8, 4.4]) {
    place(nightstandFloat(0.5, 0.42, 0.55, GM.oak), P - T / 2 - 0.24, z, -Math.PI / 2, { collide: { x0: P - T / 2 - 0.45, z0: z - 0.25, x1: P - T / 2, z1: z + 0.25 }, plan: '#bfa684' });
    place(wallLamp(), P - T / 2 - 0.01, z, -Math.PI / 2).position.y = 1.45;
  }
  ctx.bedZones = [[1.4, 2.08], [4.12, 4.9]];
  place(wardrobeTall(1.3, 2.3, 0.6, GM.oak), 2.75, BZ - T / 2 - 0.3, Math.PI, { collide: { x0: 2.1, z0: BZ - T / 2 - 0.6, x1: 3.4, z1: BZ - T / 2 }, plan: '#bfa684' });
  place(tvPanel(1.1), 1.6, 0.07, 0).position.y = 1.4;
  place(bench(1.4, 0.4, 0.45, GM.base), 1.6, 0.25, 0, { collide: { x0: 0.9, z0: 0.05, x1: 2.3, z1: 0.45 }, plan: '#3a3a3e' });
  ctx.downlight(1.6, 1.4);
  ctx.downlight(1.6, 4.8);
  ctx.light(2.0, 2.0, 3.1, 0.3, 2);

  /* bathroom: black mosaic, tub under the window, vanity, WC, glass shower */
  ctx.skin('x', 0, BZ, L, 0, H, 1, 'gh_tile_black.jpg', 0.6);
  ctx.skin('x', P - T / 2, BZ + T / 2, L, 0, H, -1, 'gh_tile_black.jpg', 0.6);
  ctx.skinRun('z', BZ + T / 2, 0, P - T / 2, 0, H, 1, 'gh_tile_black.jpg', 0.6, [{ from: bathDoor[0], to: bathDoor[1] }]);
  ctx.windowZ(L, 0, P, { facing: 1 });
  place(tubDeck(1.75, 0.8), 1.0, L - 0.45, Math.PI / 2, { collide: { x0: 0.12, z0: L - 0.85, x1: 1.88, z1: L }, plan: '#d8d2c8' });
  add(box(0.55, 0.1, 1.25, GM.white), 0.275, 0.85, 7.35, { collide: { x0: 0, z0: 6.72, x1: 0.55, z1: 7.98 }, plan: '#e8e8e8' });
  add(box(0.5, 0.34, 1.2, GM.black), 0.27, 0.62, 7.35);
  add(box(0.38, 0.14, 0.5, GM.white), 0.3, 0.95, 7.35);
  add(box(0.02, 0.9, 1.15, GM.mirror), 0.012, 1.6, 7.35, { shadow: false });
  place(wc(), 0.36, 6.45, Math.PI / 2, { collide: { x0: 0.05, z0: 6.25, x1: 0.68, z1: 6.65 }, plan: '#eeeeee' });
  add(box(0.94, 0.04, 1.14, GM.stone), 3.07, 0.02, 6.63);
  glass(ctx, 0.012, 2.0, 1.14, 2.6, 1.0, 6.63);
  glass(ctx, 0.5, 2.0, 0.012, 3.29, 1.0, 7.2);
  solid(ctx, 2.58, BZ, P, 7.22, '#9bc2d8'); // shower enclosure
  ctx.downlight(1.8, 7.4);
  ctx.downlight(1.0, 8.4);

  /* living: kitchenette, oak TV wall, sofa, coffee table, armchair, desk */
  place(kitchenette(2.1), 6.2, 0.3, 0, { collide: { x0: 5.14, z0: 0, x1: 7.26, z1: 0.62 }, plan: '#bfa684' });
  ctx.skin('x', P + T / 2, 4.3, 7.4, 0, H, 1, 'gh_oak.jpg', 1.2);
  place(bench(2.0, 0.45, 0.5, GM.oak), P + T / 2 + 0.23, 5.85, Math.PI / 2, { collide: { x0: P + T / 2, z0: 4.85, x1: P + T / 2 + 0.46, z1: 6.85 }, plan: '#bfa684' });
  place(tvPanel(1.4), P + T / 2 + 0.04, 5.85, Math.PI / 2).position.y = 1.4;
  place(sofaDeep(2.3, GM.sofa), W - 0.47, 5.85, -Math.PI / 2, { collide: { x0: W - 0.92, z0: 4.7, x1: W, z1: 7.0 }, plan: '#d5c7b0' });
  rug(ctx, 2.2, 2.8, 5.4, 5.85, tex('gh_carpet.jpg', 1.5, 2));
  place(roundTable(0.8, 0.42), 5.3, 5.85, 0, { collide: { w: 0.8, d: 0.8 }, plan: '#333333' });
  place(chairBox(GM.pattern), 4.9, 4.85, 0.58, { collide: { w: 0.8, d: 0.8 }, plan: '#2b2b2e' });
  place(cageLamp(1.65), W - 0.35, 7.4, 0, { collide: { w: 0.4, d: 0.4 }, plan: '#15161a' });
  place(xDesk(1.2, 0.55, GM.oak), P + T / 2 + 0.3, 3.0, Math.PI / 2, { collide: { x0: P + T / 2, z0: 2.4, x1: P + T / 2 + 0.58, z1: 3.6 }, plan: '#bfa684' });
  place(meshChair(), P + T / 2 + 0.95, 3.0, -Math.PI / 2, { collide: { w: 0.5, d: 0.5 }, plan: '#222222' });
  ctx.windowZ(L, P, W, { facing: 1 });
  for (const [x, z] of [[5.5, 2.2], [5.5, 4.6], [5.5, 7.6], [4.45, 0.9]]) ctx.downlight(x, z);
  ctx.light(5.6, 2.0, 6.0, 0.3, 2.2);

  ctx.labels = [['BED', 2.4, 3.1], ['BATH', 1.6, 7.6], ['LIVING', 5.6, 6.9], ['KITCHEN', 6.2, 0.9], ['DESK', 4.0, 3.0], ['ENTRY', 4.45, 0.4]];
  ctx.start = { x: 4.45, z: 0.6, yaw: Math.PI };
  // Auto tour stops: [name, x, z].
  ctx.tour = [['Kitchenette', 6.2, 0.9], ['Desk', 4.0, 3.0], ['Living room', 5.6, 6.8], ['Bedroom', 1.6, 3.1], ['Bathtub by the window', 1.6, 7.9]];
  ctx.targets = {
    Bathroom: (x, z) => x < 3.5 && z > 6.1,
    Bedside: (x, z, c) => x > 1.7 && x < 3.1 && c.bedZones.some(([a, b]) => z > a && z < b),
    Window: (x, z, c) => z > c.L - 1.1 && x > 3.7,
  };
  ctx.spots = [
    { photo: 'g_suite1_bed.jpg', label: 'Bedroom', pos: [0.45, 1.5, 4.9], at: [3.6, 0.9, 2.6], hfov: 84, aspect: 1.5 },
    { photo: 'g_suite1_living.jpg', label: 'Living room', pos: [3.95, 1.4, 4.3], at: [7.4, 0.75, 6.6], hfov: 84, aspect: 1.5 },
    { photo: 'g_suite1_bathview.jpg', label: 'Bathtub by the window', pos: [1.9, 1.5, 7.3], at: [0.9, 1.0, 9.05], hfov: 72, aspect: 1.5 },
    { photo: 'g_suite1_bath.jpg', label: 'Bathroom', pos: [3.1, 1.5, 8.4], at: [0, 1.0, 7.0], hfov: 84, aspect: 1.5 },
  ];
  return ctx;
}
