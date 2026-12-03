// JW Marriott KL — Superior Twin (5.0 × 7.2 m, ceiling 2.75 m), from
// notes/room-layouts.md. Same corridor + bathroom as the King (door at
// x 3.4–4.3); two twin beds with their headboards on the far wall (z = L);
// the window runs along the right-hand wall (x = W) from z 3.4 to L.

import { makeRoomContext } from '../context.js';
import { bed, nightstand, drumLamp, deskRound, officeChair, consoleTable, tv } from '../furniture.js';
import { buildJwShell } from './jwShell.js';

export function buildJwTwin() {
  const ctx = makeRoomContext({ key: 'jwTwin', name: 'Superior Twin', size3d: [5.0, 7.2, 2.75] });
  const { W, L, place } = ctx;
  const winFrom = 3.4;
  const { doorX, bathL } = buildJwShell(ctx, { doorX: [3.4, 4.3], xWTo: winFrom, zL: true });

  ctx.windowX(W, winFrom, L, { facing: 1 });

  // Headboard wall (z = L): a fabric panel behind each bed, wood strip between.
  const x1 = 0.95;
  const x2 = 2.65;
  const xn = (x1 + x2) / 2;
  for (const x of [x1, x2]) ctx.skin('z', L, x - 0.72, x + 0.72, 0.45, 2.45, -1, 'jw_fabric.jpg', 1.1);
  ctx.skin('z', L, xn - 0.18, xn + 0.18, 0, 2.45, -1, 'jw_woodpanel.jpg', 0.5);

  // Two 1.2 × 2.0 m beds, headboards against z = L.
  for (const x of [x1, x2]) {
    place(bed(1.2, 2.0, { base: 0xe9e4d8, runner: 0x7a4a52 }), x, L - 0.1 - 1.0, Math.PI, {
      collide: { x0: x - 0.6, z0: L - 2.1, x1: x + 0.6, z1: L },
      plan: '#ddd6ca',
    });
    ctx.light(x, 2.4, L - 0.35, 0.35, 1.3);
  }
  place(nightstand(), xn, L - 0.21, Math.PI, { collide: { x0: xn - 0.25, z0: L - 0.42, x1: xn + 0.25, z1: L }, plan: '#4e3d2c' });
  place(drumLamp(), xn, L - 0.22, 0).position.y = 0.78;

  // TV console against the bathroom wall, facing the beds.
  place(consoleTable(), xn, bathL + 0.25, 0, { collide: { x0: xn - 0.95, z0: bathL + 0.05, x1: xn + 0.95, z1: bathL + 0.45 }, plan: '#4e3d2c' }).scale.x = 1.35;
  place(tv(1.15), xn, bathL + 0.08, 0).position.y = 1.45;

  // Round desk by the window like the listing photo (0.9 m top, kept clear
  // of the curtain), chair between the desk and the window. This leaves
  // ~0.65 m to the beds: fine on foot, too narrow for a 0.72 m wheelchair —
  // the wheelchair check reports that honestly (see notes/room-layouts.md).
  place(deskRound(), 4.35, 4.45, 0, { collide: { w: 0.9, d: 0.9 }, plan: '#5a4a40' }).scale.set(0.82, 1, 0.82);
  place(officeChair(), 4.5, 5.1, Math.PI, { collide: { w: 0.55, d: 0.55 }, plan: '#222222' });

  ctx.downlight(1.2, 4.4);
  ctx.downlight(3.4, 5.6);

  ctx.labels = [['BEDS', xn, L - 1.1], ['BATH', 1.3, 1.6], ['DESK', 4.35, 4.45], ['TV', xn, bathL + 0.3], ['ENTRY', 3.85, 0.4]];
  ctx.start = { x: (doorX[0] + doorX[1]) / 2, z: 0.6, yaw: Math.PI };
  ctx.windowSide = 'x';
  ctx.spots = [
    { photo: 'jw_twin_bed.jpg', label: 'Bedroom', pos: [3.95, 1.3, 3.75], at: [1.2, 1.0, 7.2], hfov: 82, aspect: 1.5 },
    { photo: 'jw_king_bath.jpg', label: 'Bathroom', pos: [2.25, 1.35, 3.05], at: [1.1, 1.05, 0], hfov: 84, aspect: 1.5 },
  ];
  ctx.targets = {
    Bathroom: (x, z) => x < 2.65 && z < 3.25,
    Bedside: (x, z) => z > 5.2 && z < 7.0 && (x > x2 + 0.6 || x < x1 - 0.6 || (x > x1 + 0.6 && x < x2 - 0.6)),
    Window: (x, z, c) => x > c.W - 1.2 && z > winFrom,
  };
  return ctx;
}
