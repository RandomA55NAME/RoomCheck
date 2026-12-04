// Pullman Paris Tour Eiffel — Superior Room, 2 Single Beds, Eiffel Tower View,
// High Floor. Listed 26 m² / 279 sq ft, max 2 guests (all.accor.com, hotel 7229).
// The listing gives the area but not the width × length, so the 3.70 × 7.03 m
// footprint (= 26.01 m²) is modelled from the listing photos. Ceiling height is
// not published either (2.6 m assumed).
//
// Layout read from the listing photos (pullman_sup_twin_*.jpg):
//   - the window is the END wall, floor to ceiling, with sheers + grey curtains
//   - the twin beds stand side by side with their headboards on a long SIDE
//     wall (dark taupe panel, tan padded headboard, slim sconces), feet toward
//     the room, so the window is beside the beds: to the left when you face
//     the headboards (bed photo)
//   - the white wall-hung desk, shelf and TV are on the OPPOSITE long wall,
//     stone-effect cladding behind; the window is to the right of the desk,
//     with the blue armchair, a C-table and a floor lamp in that corner
//   - bathroom: long white sink on one wall, bath with a glass screen + rain
//     shower across the back wall, brown wood-look tiles
// One listing photo (beds + the Eiffel Tower in the window) shows a
// mirror-image room, so it is shown flipped.
//
// Plan (x = 0..W across, z = 0..L from the door to the window, y up):
//   bathroom    x 0–1.9, z 0–2.4 — door in the x = 1.9 wall; bath along x = 0,
//               sink on the z = 2.4 wall, WC on the z = 0 wall
//   corridor    x 1.9–W, z 0–2.4 — entry door on z = 0, wardrobe + minibar on x = W
//   bedroom     z 2.4–L — headboards on x = 0, desk + TV on x = W, window on z = L
//
// The Classic Twin (Garden View) shares this plan and the same photos:
// buildPullmanClassicTwin() calls buildPullmanTwin() with its own name.

import { makeRoomContext } from '../context.js';
import { bed, nightstand, armchair, officeChair, consoleTable, tv, wardrobe, toilet, tubBuiltIn, floorLamp } from '../furniture.js';
import { T, tex, box, cyl, std, MAT, outerWalls, partitionX, partitionZ, entryDoor, overlay, glass } from './kit.js';

export function buildPullmanTwin({ key, name, spotLabel = 'Bedroom', eiffelPhotos = true }) {
  const ctx = makeRoomContext({ key, name, size3d: [3.7, 7.03, 2.6] });
  const { W, L, H, add, place } = ctx;
  const bathW = 1.9;
  const bathL = 2.4;
  const bathDoor = [0.95, 1.8]; // in the x = bathW wall, between WC and sink (clear turning space inside)
  const doorX = [2.05, 2.9]; // entry door in the z = 0 wall

  ctx.materials.wallMat.color.set(0xc9c1b3); // warm taupe walls (listing photos)

  // Floors: dark grey-green carpet, dark tile in the bathroom.
  ctx.floor({ texture: 'pullman_carpet.jpg', tileSize: 1.8 });
  overlay(ctx, 0, bathW, 0, bathL, tex('pullman_floor_tile.jpg', bathW / 1.2, bathL / 1.2), { roughness: 0.35 });
  ctx.ceiling();

  // Shell: the window is the whole end wall (z = L).
  outerWalls(ctx);
  partitionX(ctx, bathW, 0, bathL, [bathDoor]);
  partitionZ(ctx, bathL, 0, bathW + T / 2);
  entryDoor(ctx, doorX[0], doorX[1]);
  ctx.doorAt('z', bathW, bathDoor[0], bathDoor[1], 1, { reverse: true }); // swings into the bathroom, clear of the corridor

  /* ---------------------------------------------------------- bathroom */
  // Brown wood-look wall tiles on every bathroom wall face.
  const bt = 'pullman_tile.jpg';
  ctx.skin('x', 0, 0, bathL - T / 2, 0, H, 1, bt, 1.2);
  ctx.skin('z', 0, 0, bathW - T / 2, 0, H, 1, bt, 1.2);
  ctx.skinRun('x', bathW - T / 2, 0, bathL - T / 2, 0, H, -1, bt, 1.2, [{ from: bathDoor[0], to: bathDoor[1] }]);
  ctx.skin('z', bathL - T / 2, 0, bathW - T / 2, 0, H, -1, bt, 1.2);

  // Bath across the back wall (x = 0) with a half glass screen + rain shower.
  place(tubBuiltIn(), 0.42, 1.15, Math.PI / 2, { collide: { x0: 0, z0: 0.25, x1: 0.84, z1: 2.05 }, plan: '#e8e8e8' });
  glass(ctx, 0.012, 1.45, 0.85, 0.83, 1.28, 0.7);
  add(cyl(0.12, 0.12, 0.012, MAT.steel), 0.4, 2.05, 0.55, { shadow: false }); // rain shower head
  add(box(0.25, 0.02, 0.02, MAT.steel), 0.15, 2.07, 0.55, { shadow: false });
  add(box(0.02, 0.6, 0.02, MAT.steel), 0.02, 1.3, 0.45, { shadow: false }); // hand-shower rail

  // Long white sink on the z = bathL wall, backlit mirror above.
  const white = std(0xf1efea, { roughness: 0.35 });
  const zs = bathL - T / 2;
  add(box(1.0, 0.1, 0.48, white), 1.36, 0.85, zs - 0.24, { collide: { x0: 0.86, z0: bathL - 0.53, x1: 1.86, z1: bathL }, plan: '#f1efea' });
  add(box(0.6, 0.012, 0.3, std(0xdedbd4, { roughness: 0.3 })), 1.36, 0.906, zs - 0.25, { shadow: false });
  add(cyl(0.015, 0.015, 0.24, MAT.steel), 1.36, 1.0, zs - 0.08);
  add(box(0.02, 0.02, 0.16, MAT.steel), 1.36, 1.11, zs - 0.15, { shadow: false });
  add(box(0.95, 0.75, 0.02, MAT.mirror), 1.36, 1.58, zs - 0.012, { shadow: false });
  add(box(0.95, 0.03, 0.025, MAT.glow), 1.36, 1.98, zs - 0.016, { shadow: false });
  // WC on the z = 0 wall.
  place(toilet(), 1.35, 0.33, 0, { collide: { x0: 1.13, z0: 0, x1: 1.57, z1: 0.66 }, plan: '#eeeeee' });
  ctx.downlight(0.9, 1.1);
  ctx.downlight(1.4, 1.9);

  /* ---------------------------------------------------------- corridor */
  place(wardrobe(), W - 0.3, 0.95, -Math.PI / 2, { collide: { x0: W - 0.6, z0: 0.3, x1: W, z1: 1.6 }, plan: '#4e3d2c' });
  place(consoleTable(), W - 0.2, 2.0, -Math.PI / 2, { collide: { x0: W - 0.4, z0: 1.65, x1: W, z1: 2.35 }, plan: '#4e3d2c' }).scale.x = 0.5;
  add(cyl(0.07, 0.07, 0.22, MAT.black), W - 0.2, 0.94, 2.0); // kettle / coffee
  ctx.downlight((bathW + W) / 2, 1.2);

  /* ------------------------------------------------------------ window */
  ctx.windowZ(L, 0, W, { facing: 1 });

  /* --------------------------------------------- beds on the x = 0 wall */
  const zA = 4.45; // bed nearer the door
  const zB = 5.95; // bed nearer the window
  const zn = (zA + zB) / 2; // nightstand between them
  add(box(0.02, 2.0, 3.4, std(0x6f6a62, { roughness: 0.9 })), 0.011, 1.2, zn, { shadow: false }); // dark taupe panel
  add(box(0.05, 0.62, 2.7, std(0xcdbd9f, { roughness: 0.85 })), 0.045, 0.9, zn, { shadow: false }); // padded headboard
  for (const z of [zA, zB]) {
    // Single beds (size not published, modelled 1.0 × 2.0 m), headboard at x = 0.
    place(bed(1.0, 2.0, { base: 0xf3f1ec, runner: 0xe2ded5 }), 0.07 + 1.0, z, Math.PI / 2, {
      collide: { x0: 0, z0: z - 0.5, x1: 2.07, z1: z + 0.5 },
      plan: '#ddd6ca',
    });
    add(box(0.06, 0.26, 0.07, MAT.steel), 0.05, 1.55, z + 0.42, { shadow: false }); // slim wall sconce
    ctx.light(0.3, 1.5, z + 0.4, 0.3, 1.4);
  }
  place(nightstand(), 0.21, zn, Math.PI / 2, { collide: { x0: 0, z0: zn - 0.25, x1: 0.42, z1: zn + 0.25 }, plan: '#4e3d2c' });
  ctx.bedZones = [[2.5, zA - 0.55], [zB + 0.55, L - 0.2]];

  /* ------------------------------------- desk + TV on the x = W wall */
  const zd = 4.75; // desk centre
  ctx.skin('x', W, 3.3, 6.3, 0, 2.45, -1, 'pullman_stone.jpg', 1.2);
  add(box(0.55, 0.04, 1.75, MAT.white), W - 0.275, 0.74, zd, { collide: { x0: W - 0.55, z0: zd - 0.88, x1: W, z1: zd + 0.88 }, plan: '#e7e4dd' });
  add(box(0.45, 0.22, 0.5, MAT.white), W - 0.25, 0.6, zd - 0.5, { shadow: false }); // drawer unit
  add(box(0.22, 0.035, 2.0, MAT.white), W - 0.11, 1.25, zd, { shadow: false }); // shelf
  place(tv(1.05), W - 0.05, zd, -Math.PI / 2).position.y = 1.6;
  place(officeChair(), W - 0.5, zd + 0.15, Math.PI / 2, { collide: { w: 0.55, d: 0.55 }, plan: '#222222' });
  // Luggage rack beside the desk, toward the door (desk photo, left).
  add(box(0.5, 0.03, 0.6, std(0x3a3a3c, { roughness: 0.8 })), W - 0.27, 0.45, 3.45, { collide: { x0: W - 0.52, z0: 3.15, x1: W - 0.02, z1: 3.75 }, plan: '#555555' });
  for (const [dx, dz] of [[-0.22, -0.27], [0.22, -0.27], [-0.22, 0.27], [0.22, 0.27]]) add(box(0.025, 0.44, 0.025, MAT.steel), W - 0.27 + dx, 0.225, 3.45 + dz, { shadow: false });

  // Window corner by the desk: blue armchair, C-table, floor lamp.
  place(armchair({ colour: 0x8fb0c8 }), W - 0.44, L - 0.62, -2.4, { collide: { x0: W - 0.8, z0: L - 1.05, x1: W, z1: L - 0.2 }, plan: '#8fb0c8' });
  // C-table on the desk side of the armchair and the lamp tucked in the window
  // corner, so the 0.75 m gap between bed B and the armchair stays clear.
  const ct = L - 1.22;
  add(box(0.34, 0.03, 0.34, MAT.darkWood), W - 0.25, 0.5, ct, { collide: { x0: W - 0.42, z0: ct - 0.17, x1: W - 0.08, z1: ct + 0.17 }, plan: '#5a4a40' });
  add(cyl(0.015, 0.015, 0.48, MAT.steel), W - 0.25, 0.25, ct, { shadow: false });
  place(floorLamp(), W - 0.16, L - 0.16, 0, { plan: '#222222' });

  ctx.downlight(1.0, 3.2);
  ctx.downlight(2.6, 4.2);
  ctx.downlight(1.8, 5.9);

  ctx.labels = [['BEDS', 1.0, zn], ['BATH', 0.95, 1.3], ['DESK / TV', W - 0.5, zd], ['ENTRY', (doorX[0] + doorX[1]) / 2, 0.4]];
  ctx.start = { x: (doorX[0] + doorX[1]) / 2, z: 0.6, yaw: Math.PI };

  // Listing photos (940 × 705); camera spots estimated from the photos.
  ctx.spots = [
    { photo: 'pullman_sup_twin_bed.jpg', label: spotLabel, pos: [2.75, 1.45, 3.0], at: [0.3, 0.95, 6.2], hfov: 80, aspect: 940 / 705 },
    // The two desk photos show different views: desk2 has the Eiffel Tower in
    // the window (Eiffel-view room only), desk shows the garden-side buildings
    // (garden-view room only).
    eiffelPhotos
      ? { photo: 'pullman_sup_twin_desk2.jpg', label: 'Desk & Eiffel window', pos: [1.0, 1.4, 2.8], at: [W, 1.2, 4.8], hfov: 82, aspect: 940 / 705 }
      : { photo: 'pullman_sup_twin_desk.jpg', label: 'Desk & TV', pos: [1.15, 1.35, 3.0], at: [W, 1.15, 5.6], hfov: 74, aspect: 940 / 705 },
    { photo: 'pullman_sup_twin_bath.jpg', label: 'Bathroom', pos: [1.82, 1.5, 1.3], at: [0.0, 0.95, 1.95], hfov: 88, aspect: 940 / 705 },
  ];
  if (eiffelPhotos) {
    ctx.spots.push({ photo: 'pullman_sup_twin_view.jpg', label: 'Beds & Eiffel window (mirror-image room)', mirror: true, pos: [3.0, 1.45, 3.4], at: [0.9, 1.0, 6.9], hfov: 80, aspect: 940 / 705 });
  }

  ctx.targets = {
    Bathroom: (x, z) => x < bathW - 0.05 && z < bathL - 0.05,
    Bedside: (x, z, c) => x < 2.1 && c.bedZones.some(([a, b]) => z > a && z < b),
    Window: (x, z, c) => z > c.L - 1.0,
  };
  return ctx;
}

export function buildPullmanSupTwin() {
  return buildPullmanTwin({ key: 'pullmanSupTwin', name: 'Superior Twin', spotLabel: 'Bedroom' });
}
