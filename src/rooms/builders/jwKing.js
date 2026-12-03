// JW Marriott KL — Superior King (4.3 × 8.6 m, ceiling 2.75 m), from
// notes/room-layouts.md. Corridor + marble bathroom come from jwShell; the
// bedroom has the king bed against the fabric headboard wall (x = W), the TV
// console opposite (x = 0), and the desk, armchair and ottoman by the
// full-width window at z = L.

import * as THREE from 'three';
import { makeRoomContext } from '../context.js';
import { bed, nightstand, drumLamp, armchair, ottoman, deskRound, officeChair, consoleTable, tv } from '../furniture.js';
import { buildJwShell } from './jwShell.js';
import { box } from './kit.js';

export function buildJwKing() {
  const ctx = makeRoomContext({ key: 'jwKing', name: 'Superior King', size3d: [4.3, 8.6, 2.75] });
  const { W, L, place } = ctx;
  const { doorX } = buildJwShell(ctx, { doorX: [2.85, 3.75] });

  ctx.windowZ(L, 0, W, { facing: 1 });

  const zc = 5.95; // bed centre line
  // Headboard wall: woven fabric panel with dark wood strips either side.
  ctx.skin('x', W, zc - 1.1, zc + 1.1, 0.45, 2.45, -1, 'jw_fabric.jpg', 1.1);
  ctx.skin('x', W, zc - 1.6, zc - 1.1, 0, 2.45, -1, 'jw_woodpanel.jpg', 0.5);
  ctx.skin('x', W, zc + 1.1, zc + 1.6, 0, 2.45, -1, 'jw_woodpanel.jpg', 0.5);

  // King bed (1.93 × 2.03 m), headboard against x = W. Linen + neutral
  // runner match the listing photo (crisp white, brown-tan accents).
  place(bed(1.93, 2.03, { base: 0xf1eee6, runner: 0x8a6a4a }), W - 0.1 - 1.015, zc, -Math.PI / 2, {
    collide: { x0: W - 2.15, z0: zc - 0.98, x1: W, z1: zc + 0.98 },
    plan: '#ddd6ca',
  });
  for (const z of [zc - 1.35, zc + 1.35]) {
    place(nightstand(), W - 0.21, z, -Math.PI / 2, { collide: { x0: W - 0.42, z0: z - 0.25, x1: W, z1: z + 0.25 }, plan: '#4e3d2c' });
    place(drumLamp(), W - 0.22, z, 0).position.y = 0.78;
    ctx.light(W - 0.35, 2.4, z, 0.35, 1.3);
  }

  // Console + 1.25 m TV opposite the bed.
  place(consoleTable(), 0.2, zc, Math.PI / 2, { collide: { x0: 0, z0: zc - 1.2, x1: 0.4, z1: zc + 1.2 }, plan: '#4e3d2c' }).scale.x = 1.7;
  place(tv(1.25), 0.03, zc, Math.PI / 2).position.y = 1.45;

  // By the window: round desk + chair, black armchair with gold cushion, ottoman.
  // (A clear path to the window is kept between the desk and the ottoman.)
  place(deskRound(), 0.75, L - 0.75, 0, { collide: { w: 1.1, d: 1.1 }, plan: '#5a4a40' });
  place(officeChair(), 0.75, L - 1.55, 0, { collide: { w: 0.55, d: 0.55 }, plan: '#222222' });
  const chair = place(armchair({ colour: 0x1f2327 }), 3.6, L - 0.6, Math.PI * 0.85, { collide: { w: 0.9, d: 0.9 }, plan: '#1f2327' });
  const cushion = box(0.42, 0.12, 0.3, new THREE.MeshStandardMaterial({ color: 0xb98a5a, roughness: 1 })); // tan throw pillow per the photo
  cushion.position.set(0, 0.62, -0.12);
  cushion.rotation.x = -0.2;
  chair.add(cushion);
  place(ottoman({ colour: 0x1f2327 }), 2.65, L - 0.95, 0, { collide: { w: 0.6, d: 0.6 }, plan: '#1f2327' });

  ctx.downlight(1.6, 4.4);
  ctx.downlight(1.6, 7.4);
  ctx.light(0.75, 1.4, L - 0.75, 0.3, 1.6); // desk lamp glow

  ctx.labels = [['BED', W - 1.1, zc], ['BATH', 1.3, 1.6], ['DESK', 0.75, L - 0.75], ['TV', 0.3, zc], ['ENTRY', 3.3, 0.4]];
  ctx.start = { x: (doorX[0] + doorX[1]) / 2, z: 0.6, yaw: Math.PI };
  // Where each listing photo was taken from (position, look-at, horizontal FOV, aspect).
  ctx.spots = [
    { photo: 'jw_king_bed.jpg', label: 'Bedroom', pos: [0.3, 1.3, 4.4], at: [4.3, 1.0, 6.7], hfov: 80, aspect: 1.5 },
    { photo: 'jw_king_bath.jpg', label: 'Bathroom', pos: [2.25, 1.35, 3.05], at: [1.1, 1.05, 0], hfov: 84, aspect: 1.5 },
  ];
  // Wheelchair route targets.
  ctx.targets = {
    Bathroom: (x, z) => x < 2.65 && z < 3.25,
    Bedside: (x, z) => x > 2.2 && x < 3.85 && ((z > 4.3 && z < 4.95) || (z > 6.95 && z < 7.6)),
    Window: (x, z, c) => z > c.L - 1.0,
  };
  return ctx;
}
