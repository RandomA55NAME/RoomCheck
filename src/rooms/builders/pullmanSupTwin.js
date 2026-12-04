// Pullman Paris Tour Eiffel — Superior Room, 2 Single Beds, Eiffel Tower View,
// High Floor. Listed 26 m² / 279 sq ft, max 2 guests (all.accor.com, hotel 7229).
// The listing gives the area but not the width × length, so the 3.70 × 7.03 m
// footprint (= 26.01 m²) is modelled from the listing photos and the other
// rooms' conventions. Ceiling height is also not published (2.6 m assumed).
//
// Plan (x = 0..W width, z = 0..L length, door wall at z = 0, y up):
//   bathroom x 0–2.0, z 0–2.4 (tub along z = 0, WC on x = 0, vanity on z = 2.4)
//   entry corridor x 2.0–3.7 beside it: wardrobe + minibar on the x = W wall
//   desk + TV wall on x = 0 (z 2.6–4.3), luggage rack beside it
//   two single beds, headboards on z = L; window along x = W from z = 3.3 to L
//   with the blue armchair by the window (as in the listing photos).

import { makeRoomContext } from '../context.js';
import { bed, nightstand, armchair, officeChair, consoleTable, tv, wardrobe, toilet, tubBuiltIn } from '../furniture.js';
import { T, tex, box, cyl, std, MAT, outerWalls, partitionX, partitionZ, entryDoor, overlay, glass } from './kit.js';

export function buildPullmanSupTwin() {
  const ctx = makeRoomContext({ key: 'pullmanSupTwin', name: 'Superior Twin', size3d: [3.7, 7.03, 2.6] });
  const { W, L, H, add, place } = ctx;
  const bathW = 2.0;
  const bathL = 2.4;
  const bathDoor = [0.8, 1.65];
  const doorX = [2.1, 3.0];
  const winFrom = 3.3;

  ctx.materials.wallMat.color.set(0xc9c1b3); // warm taupe walls (listing photos)

  // Floors: dark grey-green carpet, dark tile in the bathroom.
  ctx.floor({ texture: 'pullman_carpet.jpg', tileSize: 1.8 });
  overlay(ctx, 0, bathW, 0, bathL, tex('pullman_floor_tile.jpg', bathW / 1.2, bathL / 1.2), { roughness: 0.35 });
  ctx.ceiling();

  // Walls: outer shell (window side open from z = winFrom), bathroom partitions, entry door.
  outerWalls(ctx, { xWTo: winFrom, zL: true });
  partitionX(ctx, bathW, 0, bathL, [bathDoor]);
  partitionZ(ctx, bathL, 0, bathW + T / 2);
  entryDoor(ctx, doorX[0], doorX[1]);
  ctx.doorAt('z', bathW, bathDoor[0], bathDoor[1], 1); // swings into the corridor

  // Brown wall tiles on every bathroom wall face.
  const bt = 'pullman_tile.jpg';
  ctx.skin('x', 0, 0, bathL - T / 2, 0, H, 1, bt, 1.2);
  ctx.skin('z', 0, 0, bathW - T / 2, 0, H, 1, bt, 1.2);
  ctx.skinRun('x', bathW - T / 2, 0, bathL - T / 2, 0, H, -1, bt, 1.2, [{ from: bathDoor[0], to: bathDoor[1] }]);
  ctx.skin('z', bathL - T / 2, 0, bathW - T / 2, 0, H, -1, bt, 1.2);

  // Bathroom: bath along z = 0 with a glass screen + rain shower, WC on x = 0,
  // white solid-surface vanity with a backlit mirror on z = 2.4.
  const white = std(0xf1efea, { roughness: 0.35 });
  const tub = place(tubBuiltIn(), 1.0, 0.45, 0, { collide: { x0: 0.15, z0: 0.05, x1: 1.85, z1: 0.85 }, plan: '#e8e8e8' });
  tub.scale.x = 0.94;
  glass(ctx, 0.9, 1.45, 0.012, 1.4, 1.28, 0.85);
  add(cyl(0.12, 0.12, 0.012, MAT.steel), 0.5, 2.05, 0.22, { shadow: false }); // rain shower head
  add(box(0.02, 0.02, 0.2, MAT.steel), 0.5, 2.07, 0.1, { shadow: false });
  place(toilet(), 0.33, 1.3, Math.PI / 2, { collide: { x0: 0, z0: 1.08, x1: 0.66, z1: 1.52 }, plan: '#eeeeee' });
  add(box(1.2, 0.08, 0.5, white), 1.3, 0.85, 2.1, { collide: { x0: 0.7, z0: 1.85, x1: 1.9, z1: 2.35 }, plan: '#f1efea' });
  add(box(0.6, 0.012, 0.34, std(0xdedbd4, { roughness: 0.3 })), 1.3, 0.894, 2.08, { shadow: false });
  add(box(1.1, 0.74, 0.3, white), 1.3, 0.43, 2.2); // vanity body below the counter (no extra collision: inside the rectangle above)
  add(cyl(0.015, 0.015, 0.22, MAT.steel), 1.3, 1.0, 2.28);
  add(box(0.02, 0.02, 0.16, MAT.steel), 1.3, 1.1, 2.2, { shadow: false });
  add(box(1.0, 0.8, 0.02, MAT.mirror), 1.3, 1.55, bathL - T / 2 - 0.012, { shadow: false });
  add(box(1.0, 0.03, 0.025, MAT.glow), 1.3, 1.13, bathL - T / 2 - 0.016, { shadow: false });
  ctx.downlight(0.9, 1.0);
  ctx.downlight(1.5, 1.7);

  // Corridor: wardrobe + minibar/coffee console on the x = W wall.
  place(wardrobe(), W - 0.3, 0.95, -Math.PI / 2, { collide: { x0: W - 0.6, z0: 0.3, x1: W, z1: 1.6 }, plan: '#4e3d2c' });
  place(consoleTable(), W - 0.2, 2.0, -Math.PI / 2, { collide: { x0: W - 0.4, z0: 1.65, x1: W, z1: 2.35 }, plan: '#4e3d2c' }).scale.x = 0.5;
  add(cyl(0.07, 0.07, 0.22, MAT.black), W - 0.2, 0.94, 2.0); // kettle / coffee
  ctx.downlight((bathW + W) / 2, 1.2);

  // Window along the x = W wall, floor-to-ceiling with sheers and curtains.
  ctx.windowX(W, winFrom, L, { facing: 1 });

  // Headboard wall (z = L): dark taupe panel, one continuous tan padded headboard.
  const x1 = 0.7;
  const x2 = 2.2;
  const xn = (x1 + x2) / 2;
  add(box(W - 0.1, 2.0, 0.02, std(0x6f6a62, { roughness: 0.9 })), W / 2, 1.2, L - 0.011, { shadow: false });
  add(box(2.6, 0.62, 0.05, std(0xcdbd9f, { roughness: 0.85 })), 1.45, 0.9, L - 0.045, { shadow: false });

  // Two single beds (width not published — modelled 1.0 × 2.0 m), headboards on z = L.
  for (const x of [x1, x2]) {
    place(bed(1.0, 2.0, { base: 0xf3f1ec, runner: 0xe2ded5 }), x, L - 0.1 - 1.0, Math.PI, {
      collide: { x0: x - 0.5, z0: L - 2.1, x1: x + 0.5, z1: L },
      plan: '#ddd6ca',
    });
    add(box(0.07, 0.26, 0.06, MAT.steel), x, 1.55, L - 0.05, { shadow: false }); // slim wall sconce
    ctx.light(x, 1.5, L - 0.3, 0.3, 1.4);
  }
  place(nightstand(), xn, L - 0.21, Math.PI, { collide: { x0: xn - 0.25, z0: L - 0.42, x1: xn + 0.25, z1: L }, plan: '#4e3d2c' });

  // Desk + TV wall (x = 0): wall-mounted white desk, shelf, TV, stone cladding.
  ctx.skin('x', 0, 2.5, 4.45, 0, 2.45, 1, 'pullman_stone.jpg', 1.2);
  add(box(0.55, 0.04, 1.7, MAT.white), 0.275, 0.74, 3.45, { collide: { x0: 0, z0: 2.6, x1: 0.55, z1: 4.3 }, plan: '#e7e4dd' });
  add(box(0.45, 0.22, 0.5, MAT.white), 0.25, 0.6, 3.95, { shadow: false }); // drawer unit under the desk
  add(box(0.35, 0.006, 0.45, std(0x8a8479, { roughness: 0.9 })), 0.3, 0.763, 3.3, { shadow: false }); // desk pad
  add(box(0.22, 0.035, 1.9, MAT.white), 0.11, 1.25, 3.45, { shadow: false }); // shelf
  place(tv(1.05), 0.05, 3.45, Math.PI / 2).position.y = 1.6;
  place(officeChair(), 0.9, 3.45, -Math.PI / 2, { collide: { w: 0.55, d: 0.55 }, plan: '#222222' });
  // Luggage rack beside the desk (listing photo).
  add(box(0.5, 0.03, 0.6, std(0x3a3a3c, { roughness: 0.8 })), 0.27, 0.45, 4.62, { collide: { x0: 0.02, z0: 4.32, x1: 0.52, z1: 4.92 }, plan: '#555555' });
  for (const [dx, dz] of [[-0.22, -0.27], [0.22, -0.27], [-0.22, 0.27], [0.22, 0.27]]) add(box(0.025, 0.44, 0.025, MAT.steel), 0.27 + dx, 0.225, 4.62 + dz, { shadow: false });

  // Armchair by the window (blue, like the photos) + low side table.
  place(armchair({ colour: 0x8fb0c8 }), 3.15, 4.15, -Math.PI / 2, { collide: { x0: 2.8, z0: 3.78, x1: 3.5, z1: 4.52 }, plan: '#8fb0c8' });
  add(box(0.45, 0.03, 0.45, MAT.darkWood), 3.2, 0.5, 3.4, { collide: { w: 0.46, d: 0.46 }, plan: '#5a4a40' });
  add(cyl(0.015, 0.015, 0.48, MAT.steel), 3.2, 0.25, 3.4, { shadow: false });

  ctx.downlight(0.9, 3.2);
  ctx.downlight(2.0, 3.6);
  ctx.downlight(1.5, 5.6);

  ctx.labels = [['BEDS', xn, L - 1.1], ['BATH', 1.0, 1.4], ['DESK / TV', 0.5, 3.45], ['ENTRY', 3.05, 0.4]];
  ctx.start = { x: (doorX[0] + doorX[1]) / 2, z: 0.6, yaw: Math.PI };
  ctx.windowSide = 'x';
  ctx.spots = [
    { photo: 'pullman_sup_twin_bed.jpg', label: 'Bedroom', pos: [2.45, 1.35, 2.6], at: [1.5, 0.9, L], hfov: 82, aspect: 940 / 705 },
    { photo: 'pullman_sup_twin_desk.jpg', label: 'Desk & TV', pos: [2.9, 1.3, 4.9], at: [0.05, 1.25, 3.3], hfov: 76, aspect: 940 / 705 },
    { photo: 'pullman_sup_twin_bath.jpg', label: 'Bathroom', pos: [1.95, 1.4, 1.2], at: [0.0, 1.05, 1.35], hfov: 84, aspect: 940 / 705 },
  ];
  ctx.targets = {
    Bathroom: (x, z) => x < bathW - 0.05 && z < bathL - 0.05,
    Bedside: (x, z) => z > 5.0 && z < 7.0 && (x > x2 + 0.55 || (x > x1 + 0.55 && x < x2 - 0.55)),
    Window: (x, z, c) => x > c.W - 1.2 && z > winFrom,
  };
  return ctx;
}
