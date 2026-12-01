// Test room builder: a 4 × 6 m room exercising the room engine — a hinged
// door, a floor-to-ceiling window with sheer + drapes, a bed, a floating
// nightstand with a drum lamp, an armchair, and a cove + downlights.
// Used to check the engine before the real room layouts land in this folder.

import * as THREE from 'three';
import { makeRoomContext } from '../context.js';
import { bed, nightstand, drumLamp, armchair, deskRound, officeChair } from '../furniture.js';

export function buildTestRoom() {
  const def = { key: 'test', name: 'Test Room', size3d: [4, 6, 2.6] };
  const ctx = makeRoomContext(def);
  const { W, L, H } = ctx;

  ctx.floor();
  ctx.ceiling();

  // Outer walls: door gap in the z = 0 wall (x 1.6–2.5); full-width window
  // in the z = L wall. The x = W wall is shortened near the window to hint
  // at a future side window.
  ctx.wallX(0, 0, L);
  ctx.wallX(W, 0, L);
  ctx.wallZ(0, 0, W, { gaps: [{ from: 1.6, to: 2.5 }] });
  ctx.wallZ(L, 0, W);

  // Hinged door in the z = 0 wall.
  ctx.doorAt('x', 0, 1.6, 2.5, 1);

  // Window across the z = L wall (facing into the room, -z side).
  ctx.windowZ(L, 0.3, W - 0.3, { facing: -1 });

  // Cove + lights.
  ctx.cove(0.15, W - 0.15, 0.15, L - 0.15);
  ctx.downlight(W / 2, 1.2);
  ctx.downlight(W / 2, L - 1.2);
  ctx.light(W / 2, 1.6, L / 2, 0.3, 1.0);

  // Furniture (origin = footprint centre, front facing +z).
  ctx.place(bed(1.93, 2.03), W / 2 + 0.2, L - 1.55, 0, {
    collide: { w: 1.93, d: 2.03 },
    plan: '#c9c2b4',
  });
  ctx.place(nightstand(), W / 2 - 1.2, L - 0.75, 0, {
    collide: { w: 0.5, d: 0.4 },
    plan: '#6b5842',
  });
  // Drum lamp on the nightstand.
  ctx.place(drumLamp(), W / 2 - 1.2, L - 0.75, 0, { collide: null });
  ctx.place(armchair(), 0.85, 1.7, Math.PI * 0.15, {
    collide: { w: 0.9, d: 0.9 },
    plan: '#c96f3b',
  });
  ctx.place(deskRound(), 1.0, 4.2, 0, { collide: { w: 1.1, d: 1.1 }, plan: '#6b5842' });
  ctx.place(officeChair(), 1.0, 3.3, Math.PI, { collide: { w: 0.5, d: 0.5 }, plan: '#3a3f45' });

  return ctx;
}
