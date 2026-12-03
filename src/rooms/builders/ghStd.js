// G Hotel Gurney — Deluxe King or Twin and Executive Double or Twin
// (both 38 m², 4.2 × 9.0 m, ceiling 2.7 m). Layout estimated from the
// listing photos + listed size. One shared plan: bathroom + wardrobe by the
// door, the bed(s) against the wallpaper wall (x = W), TV bench opposite
// (x = 0), desk + orange armchair by the full-width window (z = L).
// The Executive uses oak instead of dark ash, a geometric wallpaper and a
// coffee machine, and its photos show the MIRROR image of the Deluxe plan,
// so the finished Executive room is flipped left↔right.
//
// opts.bed: 'king' (1 × 1.93 m) or 'twin' (2 × 1.2 m) — the room panel
// switches between them.

import { makeRoomContext } from '../context.js';
import { bed } from '../furniture.js';
import { T, tex, box, outerWalls, partitionX, partitionZ, overlay, glass } from './kit.js';
import {
  GM, nightstandFloat, wallLamp, bench, xDesk, meshChair, deskLamp, floorLampTall, cageLamp, roundTable,
  chairBox, wardrobeTall, consoleBar, tvPanel, wc, mirrorRoom,
} from './ghKit.js';

function buildGhStd({ exec, bed: bedType = 'king' }) {
  const twin = bedType === 'twin';
  const ctx = makeRoomContext(
    exec
      ? { key: 'ghExec', name: 'Executive Double or Twin', size3d: [4.2, 9.0, 2.7] }
      : { key: 'ghDeluxe', name: 'Deluxe King or Twin', size3d: [4.2, 9.0, 2.7] }
  );
  const { W, L, H, add, place } = ctx;
  const bathW = 2.2;
  const bathL = 3.0;
  const bathDoor = [1.35, 2.15]; // in the x = bathW wall
  const wood = exec ? GM.oak : GM.ash;
  ctx.bed = bedType;

  ctx.materials.wallMat.color.set(0xe7e3dc);
  ctx.floor({ texture: 'gh_carpet.jpg', tileSize: 1.4 });
  overlay(ctx, 0, bathW, 0, bathL, tex('gh_tile_grey.jpg', bathW / 0.6, bathL / 0.6), { roughness: 0.4 });
  ctx.ceiling();

  /* walls + entry door */
  outerWalls(ctx);
  partitionX(ctx, bathW, 0, bathL, [bathDoor]);
  partitionZ(ctx, bathL, 0, bathW);
  ctx.doorAt('z', bathW, bathDoor[0], bathDoor[1], 1);
  add(box(0.9, 2.15, 0.05, wood), 2.95, 1.075, 0.03);
  add(box(0.03, 0.3, 0.05, GM.chrome), 3.33, 1.0, 0.07);

  /* bathroom: grey mosaic, long white counter, glass shower, WC */
  ctx.skin('x', 0, 0, bathL, 0, H, 1, 'gh_tile_grey.jpg', 0.6);
  ctx.skin('z', 0, 0, bathW, 0, H, 1, 'gh_tile_grey.jpg', 0.6);
  ctx.skinRun('x', bathW - T / 2, 0, bathL - T / 2, 0, H, -1, 'gh_tile_grey.jpg', 0.6, [{ from: bathDoor[0], to: bathDoor[1] }]);
  ctx.skin('z', bathL - T / 2, 0, bathW - T / 2, 0, H, -1, 'gh_tile_grey.jpg', 0.6);
  add(box(0.55, 0.1, 2.3, GM.white), 0.275, 0.85, 1.55, { collide: { x0: 0, z0: 0.4, x1: 0.55, z1: 2.7 }, plan: '#e8e8e8' });
  add(box(0.38, 0.14, 0.5, GM.white), 0.3, 0.95, 1.75);
  add(box(0.02, 0.85, 2.0, GM.mirror), 0.012, 1.55, 1.6, { shadow: false });
  const sx0 = 0.9;
  const sx1 = bathW - T / 2;
  add(box(sx1 - sx0, 0.04, 1.2, GM.stone), (sx0 + sx1) / 2, 0.02, 0.6);
  glass(ctx, 0.012, 2.0, 0.4, sx0, 1.0, 1.0);
  glass(ctx, 0.6, 2.0, 0.012, sx0 + 0.3, 1.0, 1.2, { x0: sx0, z0: 0, x1: sx0 + 0.62, z1: 1.22 });
  add(box(0.1, 2.6, 0.1, GM.black), sx0 - 0.05, 1.3, 0.05);
  place(wc(), 1.75, bathL - T / 2 - 0.32, Math.PI, { collide: { x0: 1.53, z0: bathL - 0.7, x1: 1.97, z1: bathL }, plan: '#eeeeee' });
  ctx.downlight(1.1, 1.8);

  /* entry corridor: wardrobe + minibar (+ coffee machine in the Executive) */
  place(wardrobeTall(1.3, 2.3, 0.6, wood), W - 0.3, 0.9, -Math.PI / 2, { collide: { x0: W - 0.6, z0: 0.25, x1: W, z1: 1.55 }, plan: '#6a605a' });
  place(consoleBar(0.8, 0.5, 0.85, GM.stone, wood), W - 0.26, 2.15, -Math.PI / 2, { collide: { x0: W - 0.52, z0: 1.75, x1: W, z1: 2.55 }, plan: '#6a605a' });
  if (exec) add(box(0.24, 0.34, 0.3, GM.black), W - 0.26, 1.04, 2.0);
  ctx.downlight(3.25, 1.3);

  /* bed wall (x = W): wallpaper + upholstered charcoal headboard */
  const zc = 5.75;
  ctx.skin('x', W, bathL, L, 0, H, -1, exec ? 'gh_geo.jpg' : 'gh_birch.jpg', exec ? 0.7 : 1.0);
  add(box(0.08, 1.2, twin ? 3.2 : 3.4, GM.head), W - 0.04, 1.05, zc, { shadow: false });
  if (exec) for (const z of [zc - 2.05, zc + 2.05]) add(box(0.04, H, 0.7, GM.oak), W - 0.02, H / 2, z, { shadow: false });
  const beds = twin ? [[zc - 0.9, 1.2, 2.0], [zc + 0.9, 1.2, 2.0]] : [[zc, 1.93, 2.03]];
  for (const [z, w, l] of beds) {
    place(bed(w, l, { base: 0xf1efea, runner: 0x3b3c40 }), W - 0.08 - l / 2, z, -Math.PI / 2, {
      collide: { x0: W - 0.08 - l, z0: z - w / 2, x1: W, z1: z + w / 2 },
      plan: '#ddd6ca',
    });
  }
  const stands = twin ? [zc] : [zc - 1.3, zc + 1.3];
  for (const z of stands) {
    place(nightstandFloat(0.5, 0.42, 0.55, wood), W - 0.26, z, -Math.PI / 2, { collide: { x0: W - 0.47, z0: z - 0.25, x1: W, z1: z + 0.25 }, plan: '#4b4542' });
    const lampZ = z + (twin ? 0 : z < zc ? 0.1 : -0.1);
    place(wallLamp(), W - 0.02, lampZ, -Math.PI / 2).position.y = 1.45;
  }
  ctx.bedZones = twin ? [[3.2, zc - 1.5], [zc + 1.5, 8.2]] : [[3.4, zc - 1.0], [zc + 1.0, 7.7]];

  /* TV wall (x = 0): ash (Deluxe) or oak (Executive) panel, long bench */
  ctx.skin('x', 0, zc - 1.6, zc + 1.6, 0, H, 1, exec ? 'gh_oak.jpg' : 'gh_ash.jpg', 1.2);
  add(box(0.03, 1.1, 1.9, GM.black), 0.015, 1.35, zc, { shadow: false });
  place(tvPanel(1.4), 0.07, zc, Math.PI / 2).position.y = 1.35;
  place(bench(2.2, 0.45, 0.45, exec ? GM.oak : GM.base), 0.24, zc, Math.PI / 2, { collide: { x0: 0, z0: zc - 1.1, x1: 0.47, z1: zc + 1.1 }, plan: '#4b4542' });

  /* by the window: desk + mesh chair; orange armchair, side table, lamp */
  place(xDesk(1.2, 0.55, wood), 0.3, 7.75, Math.PI / 2, { collide: { x0: 0, z0: 7.15, x1: 0.58, z1: 8.35 }, plan: '#5a4f48' });
  place(meshChair(), 0.95, 7.75, -Math.PI / 2, { collide: { w: 0.5, d: 0.5 }, plan: '#222222' });
  place(deskLamp(0.5, 0.12), 0.25, 8.2, 0).position.y = 0.76;
  place(chairBox(GM.orange), W - 0.7, L - 0.75, -2.55, { collide: { w: 0.8, d: 0.8 }, plan: '#d8743a' });
  place(roundTable(0.45, 0.5), W - 1.45, L - 0.45, 0, { collide: { w: 0.45, d: 0.45 }, plan: '#333333' });
  place(exec ? cageLamp(1.6) : floorLampTall(1.5), W - 0.3, L - 0.3, 0, { collide: { w: 0.35, d: 0.35 }, plan: '#15161a' });
  // Photo details: red fruit bowl on the side table, white flowers on the desk.
  add(box(0.18, 0.07, 0.13, GM.orange), W - 1.45, 0.565, L - 0.45, { shadow: false });
  add(box(0.05, 0.22, 0.05, GM.white, ), 0.32, 0.86, 7.5, { shadow: false });
  add(box(0.09, 0.09, 0.09, GM.white, ), 0.32, 0.99, 7.5, { shadow: false });
  ctx.windowZ(L, 0, W, { facing: 1 });

  for (const [x, z] of [[2.0, 4.0], [2.0, 7.5], [3.25, 3.4]]) ctx.downlight(x, z);
  ctx.light(2.1, 1.9, 6.2, 0.3, 2.2);

  // Minimap labels, start pose and wheelchair targets in the Deluxe plan;
  // mirrorRoom() flips them for the Executive.
  ctx.labels = [['BED', 3.1, zc], ['BATH', 1.0, 1.9], ['TV', 0.4, zc], ['DESK', 0.4, 7.75], ['CHAIR', 3.5, 8.3], ['ENTRY', 2.95, 0.4]];
  ctx.start = { x: 2.95, z: 0.6, yaw: Math.PI };
  ctx.targets = {
    Bathroom: (x, z) => x < 2.1 && z < 2.9,
    Bedside: (x, z, c) => x > 1.9 && x < 3.9 && c.bedZones.some(([a, b]) => z > a && z < b),
    Window: (x, z, c) => z > c.L - 1.1,
  };

  // Listing photos: where each was taken from, in this room's final layout.
  // bed: the photo shows that bed setup (the room switches to it first).
  // mirror: the photo is of a mirror-image room, so it's shown flipped.
  ctx.spots = exec
    ? [
        { photo: 'g_exec_sea.jpg', label: 'Toward the sea window', bed: 'king', pos: [3.1, 1.45, 3.2], at: [1.6, 0.85, 9.0], hfov: 86, aspect: 1.5 },
        { photo: 'g_exec_king.jpg', label: 'Bed from the window corner', bed: 'king', pos: [2.5, 1.5, 8.95], at: [1.0, 0.75, 3.3], hfov: 86, aspect: 1.5 },
        { photo: 'g_exec_desk.jpg', label: 'Desk (mirror-image room)', mirror: true, pos: [1.4, 1.3, 6.3], at: [4.2, 1.0, 7.5], hfov: 72, aspect: 1.5 },
      ]
    : [
        { photo: 'g_deluxe_twin2.jpg', label: 'Toward the window', bed: 'twin', pos: [1.05, 1.45, 3.3], at: [2.7, 0.85, 9.0], hfov: 84, aspect: 1.5 },
        { photo: 'g_deluxe_bath.jpg', label: 'Bathroom', pos: [1.15, 1.45, 2.8], at: [1.25, 0.95, 0], hfov: 80, aspect: 1.5 },
        { photo: 'g_deluxe_twin.jpg', label: 'Toward the door (mirror-image room)', bed: 'twin', mirror: true, pos: [0.8, 1.45, 8.7], at: [2.6, 0.8, 2.6], hfov: 84, aspect: 1.5 },
      ];
  ctx.allSpots = ctx.spots;
  ctx.spots = ctx.spots.filter((s) => !s.bed || s.bed === bedType);

  if (exec) mirrorRoom(ctx);
  return ctx;
}

export const buildGhDeluxe = (opts = {}) => buildGhStd({ ...opts, exec: false });
export const buildGhExec = (opts = {}) => buildGhStd({ ...opts, exec: true });
