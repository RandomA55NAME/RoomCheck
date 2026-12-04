// Pullman Paris Tour Eiffel — Junior Suite, 1 King Bed with Sofa Bed.
// (Accor room code SLD, listed as "Junior Suite with One King-Size Bed and One
// Sofa Bed for Two People".)
// Hotel-published facts: 43 m² / 462 sq ft, two separate rooms with a lounge,
// maximum 4 guests, 1 king bed + 1 sofa bed for 2, 2 TVs, mini-fridge, Nespresso
// machine, bathroom with tub + rain shower, separate WC, bathrobes, slippers, safe.
// NOT published: the room's width × length, ceiling height, bed / sofa sizes or
// furniture positions. The 4.80 × 8.96 m footprint (= 43.01 m²), 2.6 m ceiling,
// 1.93 × 2.03 m king bed and the layout below are model estimates, not an
// official floor plan. The window panorama is illustrative.
//
// Plan (x = 0..W width, z = 0..L length, y up, entry at z = 0, window on x = W):
//   bathroom   x 0–2.3,  z 0–2.4   (tub + rain shower, vanity; door on x = 2.3)
//   separate WC x 0–1.45, z 2.4–3.8 (door on x = 1.45, opens to the lounge)
//   entry foyer x 2.3–4.8, z 0–2.4  (wardrobe + minibar console on x = W)
//   lounge     z 2.4–5.8: sofa bed under the window, TV unit on x = 0, coffee table
//   bedroom    z 5.8–8.96, door in the z = 5.8 wall: king bed headboard on z = L,
//              nightstands either side, wall-mounted TV on x = 0.
//   window x = W from z = 2.5 to L (floor-to-ceiling, sheers + curtains).

import { makeRoomContext } from '../context.js';
import { bed, nightstand, drumLamp, consoleTable, tv, wardrobe, toilet, tubBuiltIn, sofa } from '../furniture.js';
import { T, tex, box, cyl, std, MAT, outerWalls, partitionX, partitionZ, entryDoor, overlay, glass } from './kit.js';

export function buildPullmanJuniorSuite() {
  const ctx = makeRoomContext({ key: 'pullmanJuniorSuite', name: 'Junior Suite · King + Sofa Bed', size3d: [4.8, 8.96, 2.6] });
  const { W, L, H, add, place } = ctx;

  const bathW = 2.3;
  const bathL = 2.4;
  const bathDoor = [0.9, 1.8];
  const wcW = 1.45;
  const wcZ1 = 3.8;
  const wcDoor = [2.55, 3.4];
  const doorX = [3.2, 4.0];
  const winFrom = 2.5;
  const zp = 5.8; // lounge | bedroom partition
  const bedDoor = [2.6, 3.5];

  ctx.materials.wallMat.color.set(0xc9c1b3); // same taupe finish as the other Pullman rooms

  // Carpeted suite, tiled bathroom + WC.
  ctx.floor({ texture: 'pullman_carpet.jpg', tileSize: 1.8 });
  overlay(ctx, 0, bathW, 0, bathL, tex('pullman_floor_tile.jpg', bathW / 1.2, bathL / 1.2), { roughness: 0.35 });
  overlay(ctx, 0, wcW, bathL, wcZ1, tex('pullman_floor_tile.jpg', wcW / 1.2, (wcZ1 - bathL) / 1.2), { roughness: 0.35 });
  ctx.ceiling();

  // Outer shell, bathroom / WC / bedroom partitions, entrance and doors.
  outerWalls(ctx, { xWTo: winFrom, zL: true });
  partitionX(ctx, bathW, 0, bathL, [bathDoor]);
  partitionZ(ctx, bathL, 0, bathW + T / 2);
  partitionX(ctx, wcW, bathL, wcZ1, [wcDoor]);
  partitionZ(ctx, wcZ1, 0, wcW + T / 2);
  partitionZ(ctx, zp, 0, W, [bedDoor]);
  entryDoor(ctx, doorX[0], doorX[1]);
  ctx.doorAt('z', bathW, bathDoor[0], bathDoor[1], 1);
  ctx.doorAt('z', wcW, wcDoor[0], wcDoor[1], 1);
  ctx.doorAt('x', zp, bedDoor[0], bedDoor[1], 1);

  // Stone-effect wall finish in the bathroom and the WC (same as the other Pullman rooms).
  const bt = 'pullman_tile.jpg';
  ctx.skin('x', 0, 0, bathL - T / 2, 0, H, 1, bt, 1.2);
  ctx.skin('z', 0, 0, bathW - T / 2, 0, H, 1, bt, 1.2);
  ctx.skinRun('x', bathW - T / 2, 0, bathL - T / 2, 0, H, -1, bt, 1.2, [{ from: bathDoor[0], to: bathDoor[1] }]);
  ctx.skin('z', bathL - T / 2, 0, bathW - T / 2, 0, H, -1, bt, 1.2);
  ctx.skin('x', 0, bathL + T / 2, wcZ1 - T / 2, 0, H, 1, bt, 1.2);
  ctx.skinRun('x', wcW - T / 2, bathL + T / 2, wcZ1 - T / 2, 0, H, -1, bt, 1.2, [{ from: wcDoor[0], to: wcDoor[1] }]);
  ctx.skin('z', bathL + T / 2, 0, wcW - T / 2, 0, H, 1, bt, 1.2);
  ctx.skin('z', wcZ1 - T / 2, 0, wcW - T / 2, 0, H, -1, bt, 1.2);

  /* bathroom: tub with glass screen + rain shower, white vanity, mirror */
  const white = std(0xf1efea, { roughness: 0.35 });
  place(tubBuiltIn(), 1.05, 0.45, 0, { collide: { x0: 0.15, z0: 0.05, x1: 1.95, z1: 0.85 }, plan: '#e8e8e8' });
  glass(ctx, 0.9, 1.45, 0.012, 1.5, 1.28, 0.85);
  add(cyl(0.12, 0.12, 0.012, MAT.steel), 0.5, 2.05, 0.22, { shadow: false }); // rain shower head
  add(box(0.02, 0.02, 0.2, MAT.steel), 0.5, 2.07, 0.1, { shadow: false });
  add(box(1.2, 0.08, 0.5, white), 1.4, 0.85, 2.1, { collide: { x0: 0.8, z0: 1.85, x1: 2.0, z1: 2.35 }, plan: '#f1efea' });
  add(box(0.6, 0.012, 0.34, std(0xdedbd4, { roughness: 0.3 })), 1.4, 0.894, 2.08, { shadow: false });
  add(box(1.1, 0.74, 0.3, white), 1.4, 0.43, 2.2);
  add(cyl(0.015, 0.015, 0.22, MAT.steel), 1.4, 1.0, 2.28);
  add(box(0.02, 0.02, 0.16, MAT.steel), 1.4, 1.1, 2.2, { shadow: false });
  add(box(1.0, 0.8, 0.02, MAT.mirror), 1.4, 1.55, bathL - T / 2 - 0.012, { shadow: false });
  add(box(1.0, 0.03, 0.025, MAT.glow), 1.4, 1.13, bathL - T / 2 - 0.016, { shadow: false });
  ctx.downlight(0.9, 1.0);
  ctx.downlight(1.6, 1.7);

  /* separate WC */
  place(toilet(), 0.33, 3.5, Math.PI / 2, { collide: { x0: 0, z0: 3.28, x1: 0.66, z1: 3.72 }, plan: '#eeeeee' });
  ctx.downlight(0.75, 3.1);

  /* entry foyer: wardrobe and a compact coffee / minibar console on x = W */
  place(wardrobe(), W - 0.3, 0.95, -Math.PI / 2, { collide: { x0: W - 0.6, z0: 0.3, x1: W, z1: 1.6 }, plan: '#4e3d2c' });
  place(consoleTable(), W - 0.2, 2.0, -Math.PI / 2, { collide: { x0: W - 0.4, z0: 1.65, x1: W, z1: 2.35 }, plan: '#4e3d2c' }).scale.x = 0.5;
  add(cyl(0.07, 0.07, 0.22, MAT.black), W - 0.2, 0.94, 2.0); // kettle / Nespresso station
  ctx.downlight((bathW + W) / 2, 1.2);

  // Full-height window with sheers and curtains along the lounge and bedroom.
  ctx.windowX(W, winFrom, L, { facing: 1 });

  /* lounge: sofa bed under the window facing the TV unit on x = 0 */
  place(sofa(1.9, { colour: 0x9a9488 }), 4.3, 4.65, -Math.PI / 2, {
    collide: { x0: 3.88, z0: 3.7, x1: W - 0.08, z1: 5.6 },
    plan: '#9a9488',
  });
  ctx.skin('x', 0, 3.9, 5.4, 0, 2.45, 1, 'pullman_stone.jpg', 1.2);
  place(consoleTable(), 0.2, 4.65, Math.PI / 2, { collide: { x0: 0, z0: 3.95, x1: 0.4, z1: 5.35 }, plan: '#4e3d2c' });
  place(tv(1.1), 0.05, 4.65, Math.PI / 2).position.y = 1.4;
  add(box(0.5, 0.04, 0.7, MAT.darkWood), 3.1, 0.4, 4.65, { collide: { w: 0.5, d: 0.7 }, plan: '#5a4a40' });
  add(cyl(0.02, 0.02, 0.38, MAT.steel), 3.1, 0.19, 4.65, { shadow: false });
  ctx.light(3.4, 1.5, 4.65, 0.2, 1.4);
  ctx.downlight(2.0, 3.3);
  ctx.downlight(3.0, 4.65);
  ctx.downlight(2.0, 5.3);

  /* bedroom: king bed, headboard on z = L, nightstands, wall-mounted TV on x = 0 */
  const xb = 2.8;
  const bw = 1.93;
  const bl = 2.03;
  add(box(W - 0.1, 2.0, 0.02, std(0x6f6a62, { roughness: 0.9 })), W / 2, 1.2, L - 0.011, { shadow: false });
  add(box(2.6, 0.62, 0.05, std(0xcdbd9f, { roughness: 0.85 })), xb, 0.9, L - 0.045, { shadow: false });
  place(bed(bw, bl, { base: 0xf3f1ec, runner: 0xc9bda8 }), xb, L - 0.1 - bl / 2, Math.PI, {
    collide: { x0: xb - bw / 2, z0: L - bl - 0.1, x1: xb + bw / 2, z1: L },
    plan: '#ddd6ca',
  });
  for (const x of [xb - bw / 2 - 0.3, xb + bw / 2 + 0.3]) {
    place(nightstand(), x, L - 0.21, Math.PI, { collide: { x0: x - 0.25, z0: L - 0.42, x1: x + 0.25, z1: L }, plan: '#4e3d2c' });
    place(drumLamp(), x, L - 0.22, 0).position.y = 0.78;
    ctx.light(x, 1.5, L - 0.3, 0.3, 1.4);
  }
  ctx.skin('x', 0, 7.0, 8.2, 0, 2.45, 1, 'pullman_stone.jpg', 1.2);
  place(consoleTable(), 0.2, 7.6, Math.PI / 2, { collide: { x0: 0, z0: 6.9, x1: 0.4, z1: 8.3 }, plan: '#4e3d2c' });
  place(tv(1.05), 0.05, 7.6, Math.PI / 2).position.y = 1.4;
  ctx.downlight(xb, 7.3);
  ctx.downlight(1.0, 7.6);
  ctx.downlight(4.0, 7.0);
  ctx.downlight(xb, 6.3);

  ctx.labels = [
    ['BATH', 1.1, 1.3], ['WC', 0.7, 3.1], ['ENTRY', 3.6, 0.4],
    ['LOUNGE / TV', 0.55, 4.65], ['SOFA BED', 4.3, 4.65],
    ['KING BED', xb, L - 1.1], ['TV', 0.5, 7.6],
  ];
  ctx.start = { x: (doorX[0] + doorX[1]) / 2, z: 0.6, yaw: Math.PI };
  ctx.windowSide = 'x';
  ctx.spots = []; // no listing photos added yet — see public/assets/pullman_junior_suite_placeholder.jpg
  ctx.targets = {
    Bathroom: (x, z) => x < bathW - 0.05 && z < bathL - 0.05,
    Bedside: (x, z) => z > L - bl - 0.1 && (x < xb - bw / 2 - 0.5 || x > xb + bw / 2 + 0.5),
    Window: (x, z, c) => x > c.W - 1.2 && z > winFrom,
  };
  return ctx;
}
