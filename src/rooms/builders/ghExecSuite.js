// G Hotel Gurney — Executive Suite (78 m², 8.0 × 9.75 m, ceiling 2.8 m).
// Layout estimated from the listing photos + listed size. Built in this
// plan, then mirrored (the photos show the living room on the left):
// bathroom (x 0–4.0, z 0–3.6) off the foyer, bedroom behind it with the
// headboard on the bathroom wall — a glass window beside the headboard looks
// into the bathroom — and the living room (x 4.0–W) with wardrobe, coffee
// station, oak TV wall, L-shaped sofa and the sea-view desk at the window.

import { makeRoomContext } from '../context.js';
import { bed } from '../furniture.js';
import { T, tex, box, outerWalls, partitionX, partitionZ, overlay, glass, solid } from './kit.js';
import {
  GM, nightstandFloat, wallLamp, bench, xDesk, meshChair, deskLamp, cageLamp, roundTable, chairBox,
  sofaDeep, wardrobeTall, consoleBar, tubDeck, tvPanel, wc, rug, mirrorRoom,
} from './ghKit.js';

export function buildGhExecSuite() {
  const ctx = makeRoomContext({ key: 'ghExecSuite', name: 'Executive Suite', size3d: [8.0, 9.75, 2.8] });
  const { W, L, H, add, place } = ctx;
  const P = 4.0; // bathroom+bedroom / living partition (x)
  const BZ = 3.6; // bathroom / bedroom wall (z)
  const bathDoor = [1.4, 2.2]; // from the foyer, in the partition
  const bedDoor = [4.2, 5.1]; // from the living room, in the partition
  const g0 = 0.02; // glass window in the bath/bed wall, beside the headboard
  const g1 = 0.9;

  ctx.materials.wallMat.color.set(0xe7e3dc);
  ctx.floor({ texture: 'gh_carpet.jpg', tileSize: 1.4 });
  overlay(ctx, 0, P, 0, BZ, tex('gh_tile_black.jpg', P / 0.6, BZ / 0.6), { roughness: 0.25 });
  ctx.ceiling();

  /* walls */
  outerWalls(ctx);
  partitionX(ctx, P, 0, L, [bathDoor, bedDoor]);
  partitionZ(ctx, BZ, g1, P);
  // Low wall + glass + header between the bathroom and the bed.
  add(box(g1 - g0, 0.95, T, ctx.materials.wallMat), (g0 + g1) / 2, 0.475, BZ);
  add(box(g1 - g0, H - 2.25, T, ctx.materials.wallMat), (g0 + g1) / 2, (H + 2.25) / 2, BZ);
  glass(ctx, g1 - g0, 1.3, 0.012, (g0 + g1) / 2, 1.6, BZ);
  solid(ctx, 0, BZ - T / 2, g1, BZ + T / 2);
  ctx.doorAt('z', P, bathDoor[0], bathDoor[1], 1);
  ctx.doorAt('z', P, bedDoor[0], bedDoor[1], 1);
  add(box(0.9, 2.15, 0.05, GM.oak), 5.6, 1.075, 0.03);

  /* bathroom: black mosaic, tub against the glass wall, vanity, WC, shower */
  ctx.skin('x', 0, 0, BZ, 0, H, 1, 'gh_tile_black.jpg', 0.6);
  ctx.skin('z', 0, 0, P - T / 2, 0, H, 1, 'gh_tile_black.jpg', 0.6);
  ctx.skinRun('x', P - T / 2, 0, BZ - T / 2, 0, H, -1, 'gh_tile_black.jpg', 0.6, [{ from: bathDoor[0], to: bathDoor[1] }]);
  ctx.skin('z', BZ - T / 2, g1, P - T / 2, 0, H, -1, 'gh_tile_black.jpg', 0.6);
  place(tubDeck(1.7, 0.8), 0.95, BZ - T / 2 - 0.42, Math.PI / 2, { collide: { x0: 0.1, z0: BZ - T / 2 - 0.82, x1: 1.8, z1: BZ - T / 2 }, plan: '#d8d2c8' });
  add(box(0.55, 0.1, 1.1, GM.white), 0.275, 0.85, 1.85, { collide: { x0: 0, z0: 1.3, x1: 0.55, z1: 2.4 }, plan: '#e8e8e8' });
  add(box(0.5, 0.34, 1.05, GM.black), 0.27, 0.62, 1.85);
  add(box(0.38, 0.14, 0.5, GM.white), 0.3, 0.95, 1.85);
  add(box(0.02, 0.9, 1.05, GM.mirror), 0.012, 1.6, 1.85, { shadow: false });
  place(wc(), P - T / 2 - 0.32, 3.0, -Math.PI / 2, { collide: { x0: P - T / 2 - 0.62, z0: 2.8, x1: P - T / 2, z1: 3.2 }, plan: '#eeeeee' });
  add(box(1.05, 0.04, 1.1, GM.stone), 0.525, 0.02, 0.55);
  glass(ctx, 0.012, 2.0, 1.1, 1.05, 1.0, 0.55);
  glass(ctx, 0.5, 2.0, 0.012, 0.25, 1.0, 1.1);
  solid(ctx, 0, 0, 1.07, 1.12, '#9bc2d8'); // shower enclosure
  ctx.downlight(2.0, 1.6);
  ctx.downlight(3.0, 3.0);

  /* bedroom: headboard on the bath wall (damask + oak), window ahead */
  const bx0 = 2.15; // leaves a 0.83 m walkway between the bed and the door wall
  ctx.skin('z', BZ + T / 2, bx0 - 0.6, bx0 + 0.6, 0, H, 1, 'gh_damask.jpg', 0.7);
  ctx.skin('z', BZ + T / 2, g1, bx0 - 0.6, 0, H, 1, 'gh_oak.jpg', 1.2);
  ctx.skin('z', BZ + T / 2, bx0 + 0.6, P - T / 2, 0, H, 1, 'gh_oak.jpg', 1.2);
  add(box(2.4, 1.1, 0.08, GM.head), bx0, 1.05, BZ + T / 2 + 0.04, { shadow: false });
  const bz = BZ + T / 2 + 0.08 + 1.015;
  place(bed(1.93, 2.03, { base: 0xf1efea, runner: 0x3b3c40 }), bx0, bz, 0, {
    collide: { x0: bx0 - 0.965, z0: BZ + T / 2, x1: bx0 + 0.965, z1: bz + 1.015 },
    plan: '#ddd6ca',
  });
  for (const x of [bx0 - 1.27, bx0 + 1.27]) {
    place(nightstandFloat(0.5, 0.42, 0.55, GM.oak), x, BZ + T / 2 + 0.24, 0, { collide: { x0: x - 0.25, z0: BZ + T / 2, x1: x + 0.25, z1: BZ + T / 2 + 0.45 }, plan: '#bfa684' });
    place(wallLamp(), x, BZ + T / 2 + 0.01, 0).position.y = 1.45;
  }
  ctx.bedZones = [[BZ + 0.5, BZ + 2.1]];
  ctx.bedX = [[0.2, bx0 - 1.0], [bx0 + 1.0, P - 0.1]];
  ctx.skin('x', P - T / 2, bedDoor[1], L, 0, H, -1, 'gh_oak.jpg', 1.2);
  // Bench past the foot of the bed, so the walkway from the door stays open.
  place(bench(1.3, 0.42, 0.45, GM.base), P - T / 2 - 0.22, 7.05, -Math.PI / 2, { collide: { x0: P - T / 2 - 0.43, z0: 6.4, x1: P - T / 2, z1: 7.7 }, plan: '#3a3a3e' });
  place(chairBox(GM.brown), 0.75, L - 0.85, 2.45, { collide: { w: 0.8, d: 0.8 }, plan: '#8a6a4a' });
  ctx.windowZ(L, 0, P, { facing: 1 });
  ctx.downlight(1.9, 6.6);
  ctx.downlight(1.9, 8.8);
  ctx.light(1.9, 2.0, 5.0, 0.3, 2);

  /* living: foyer wardrobe + coffee station, oak TV wall, L-shaped sofa, desk */
  place(wardrobeTall(1.4, 2.3, 0.6, GM.oak), W - 0.3, 1.0, -Math.PI / 2, { collide: { x0: W - 0.6, z0: 0.3, x1: W, z1: 1.7 }, plan: '#bfa684' });
  place(consoleBar(0.9, 0.5, 0.85, GM.stone, GM.oak), W - 0.26, 2.4, -Math.PI / 2, { collide: { x0: W - 0.52, z0: 1.95, x1: W, z1: 2.85 }, plan: '#bfa684' });
  add(box(0.24, 0.34, 0.3, GM.black), W - 0.26, 1.04, 2.25);
  ctx.skin('x', P + T / 2, bedDoor[1], L, 0, H, 1, 'gh_oak.jpg', 1.2);
  place(bench(2.0, 0.45, 0.5, GM.oak), P + T / 2 + 0.23, 6.4, Math.PI / 2, { collide: { x0: P + T / 2, z0: 5.4, x1: P + T / 2 + 0.46, z1: 7.4 }, plan: '#bfa684' });
  place(tvPanel(1.5), P + T / 2 + 0.04, 6.4, Math.PI / 2).position.y = 1.4;
  place(sofaDeep(2.6, GM.sofaGrey), W - 0.47, 6.3, -Math.PI / 2, { collide: { x0: W - 0.92, z0: 5.0, x1: W, z1: 7.6 }, plan: '#c9c6c1' });
  // Chaise end of the L-shaped sofa.
  add(box(0.95, 0.42, 0.9, GM.sofaGrey), W - 1.41, 0.21, 7.15, { collide: { x0: W - 1.89, z0: 6.7, x1: W - 0.92, z1: 7.6 }, plan: '#c9c6c1' });
  add(box(0.95, 0.5, 0.2, GM.sofaGrey), W - 1.41, 0.62, 7.5);
  rug(ctx, 2.4, 2.8, 6.1, 6.3, tex('gh_carpet.jpg', 1.6, 2));
  place(roundTable(0.8, 0.42), 6.0, 6.0, 0, { collide: { w: 0.8, d: 0.8 }, plan: '#333333' });
  place(roundTable(0.55, 0.36), 5.75, 6.85, 0, { collide: { w: 0.55, d: 0.55 }, plan: '#333333' });
  // The listing photo's coffee-table vignette: a red fruit bowl and a tray.
  add(box(0.28, 0.09, 0.2, GM.orange), 6.05, 0.49, 5.95, { shadow: false });
  add(box(0.24, 0.035, 0.16, GM.orange), 6.05, 0.53, 5.95, { shadow: false });
  add(box(0.26, 0.02, 0.18, GM.black, ), 6.0, 0.445, 6.08, { shadow: false });
  place(chairBox(GM.sofaGrey), 6.9, 4.35, -0.5, { collide: { w: 0.8, d: 0.8 }, plan: '#c9c6c1' });
  place(xDesk(1.4, 0.6, GM.oak), 5.6, L - 0.4, 0, { collide: { x0: 4.9, z0: L - 0.7, x1: 6.3, z1: L - 0.1 }, plan: '#bfa684' });
  place(meshChair(), 5.6, L - 1.05, 0, { collide: { w: 0.5, d: 0.5 }, plan: '#222222' });
  place(deskLamp(0.5, 0.12), 5.1, L - 0.35, 0).position.y = 0.76;
  place(cageLamp(1.65), W - 0.35, L - 0.4, 0, { collide: { w: 0.4, d: 0.4 }, plan: '#15161a' });
  ctx.windowZ(L, P, W, { facing: 1 });
  for (const [x, z] of [[6.0, 1.6], [6.0, 4.0], [6.2, 8.4], [5.6, 0.7]]) ctx.downlight(x, z);
  ctx.light(6.0, 2.0, 6.3, 0.3, 2.2);

  // Labels, start and targets in this plan; mirrorRoom() flips them.
  ctx.labels = [['BED', 2.15, 4.7], ['BATH', 2.2, 1.8], ['LIVING', 6.4, 6.6], ['DESK', 5.6, 9.3], ['TV', 4.3, 6.4], ['ENTRY', 5.6, 0.4]];
  ctx.start = { x: 5.6, z: 0.6, yaw: Math.PI };
  // Auto tour stops: [name, x, z] (mirrored with the room).
  ctx.tour = [
    ['Wardrobe & coffee', 7.2, 1.7],
    ['Bathroom (side door from the foyer)', 2.3, 1.8],
    ['Living room', 6.0, 5.2],
    ['Sea-view desk', 5.6, 8.6],
    ['Bedroom', 2.35, 6.6],
    ['Glass wall into the bathroom', 0.5, 4.4],
    ['Window', 1.9, 9.2],
  ];
  ctx.targets = {
    Bathroom: (x, z) => x < 3.9 && z < 3.5,
    Bedside: (x, z, c) => z > c.bedZones[0][0] && z < c.bedZones[0][1] && c.bedX.some(([a, b]) => x > a && x < b),
    Window: (x, z, c) => z > c.L - 1.1 && x > 4.1,
  };
  // Photo spots in the final (mirrored) layout.
  ctx.spots = [
    { photo: 'g_esuite_bed.jpg', label: 'Bedroom', pos: [4.6, 1.55, 9.3], at: [6.3, 0.9, 3.6], hfov: 94, aspect: 2.17 },
    { photo: 'g_esuite_bed2.jpg', label: 'Bedroom toward the living room', pos: [7.7, 1.5, 8.7], at: [4.5, 0.9, 4.6], hfov: 94, aspect: 2.17 },
    { photo: 'g_esuite_living.jpg', label: 'Living room', pos: [3.0, 1.35, 3.2], at: [1.2, 0.9, 9.75], hfov: 94, aspect: 2.17 },
    { photo: 'g_esuite_desk.jpg', label: 'Sea-view desk', pos: [3.6, 1.35, 7.0], at: [2.2, 0.95, 9.75], hfov: 90, aspect: 2.17 },
    { photo: 'g_esuite_bath.jpg', label: 'Bathtub behind the glass', pos: [6.4, 1.35, 1.15], at: [7.2, 1.0, 3.6], hfov: 94, aspect: 2.17 },
  ];
  return mirrorRoom(ctx);
}
