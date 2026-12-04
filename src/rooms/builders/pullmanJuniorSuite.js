// Pullman Paris Tour Eiffel — Junior Suite, 1 King Bed with Sofa Bed.
// (Accor room code SLD, listed as "Junior Suite with One King-Size Bed and One
// Sofa Bed for Two People".)
// Hotel-published facts: 43 m² / 462 sq ft, two separate rooms with a lounge,
// maximum 4 guests, 1 king bed + 1 sofa bed for 2, 2 TVs, mini-fridge, Nespresso
// machine, bathroom with tub + rain shower, separate WC, bathrobes, slippers, safe.
// NOT published: the room's width × length, ceiling height, bed / sofa sizes or
// furniture positions. The 4.80 × 8.96 m footprint (= 43.01 m²), 2.6 m ceiling and
// 1.93 × 2.03 m king bed are modelled. The LAYOUT follows the six listing photos
// (pullman_junior_*.jpg): the bathroom opens off the BEDROOM (walk-in shower with
// green glass, double vanity, a frosted-blind glass panel into the bedroom), the
// bed has round side tables and a painting on a stone-effect wall, the bedroom has a
// wall TV and a light-blue armchair by the window, and the lounge has a desk + TV on
// one wall and a light-blue sofa bed against the stone-effect wall facing the bedroom.
// The entry hall, WC and wardrobe are not shown in any photo and stay estimates.
//
// Plan (x = 0..W width, z = 0..L length, y up, entry door on z = 0, window on x = W):
//   entry hall  z 0–2.55  : WC x 0–1.45 (z 0–1.5), wardrobe + minibar console on x = W,
//                           doorway to the lounge in the z = 2.55 wall at x 0.25–1.25
//   lounge      z 2.55–5.5: sofa bed against the z = 2.55 wall, coffee table, desk + TV on x = 0
//   bedroom     z 5.5–L, x 1.8–W: king bed headboard on z = L, round side tables,
//                           TV on the z = 5.5 wall, armchair by the window; door to the lounge at x 3.0–3.9
//   bathroom    x 0–1.8, z 5.5–L: doorway + glass blind panel in the x = 1.8 wall;
//                           double vanity on x = 0 facing the doorway, walk-in shower (green glass)
//                           from z = 7.15 to L behind the frosted panel; no tub (none in the photos)
//   window      x = W from z = 2.65 to L (floor-to-ceiling, sheers + curtains).

import { makeRoomContext } from '../context.js';
import { bed, armchair, officeChair, consoleTable, tv, wardrobe, toilet, sofa } from '../furniture.js';
import { T, tex, box, cyl, std, MAT, outerWalls, partitionX, partitionZ, entryDoor, overlay, glass } from './kit.js';

export function buildPullmanJuniorSuite() {
  const ctx = makeRoomContext({ key: 'pullmanJuniorSuite', name: 'Junior Suite · King + Sofa Bed', size3d: [4.8, 8.96, 2.6] });
  const { W, L, H, add, place } = ctx;

  const zlo = 2.55; // entry hall | lounge wall
  const zp = 5.5; // lounge | bedroom + bathroom wall
  const xT = 1.8; // bathroom | bedroom wall
  const hallDoor = [0.25, 1.25]; // doorway in the z = 2.55 wall
  const bedDoor = [3.0, 3.9]; // doorway in the z = 5.5 wall into the bedroom
  const bathDoor = [5.9, 6.8]; // doorway in the x = 1.8 wall into the bathroom
  const glassGap = [7.45, 8.35]; // frosted-blind glass panel in the x = 2.0 wall
  const wcW = 1.45;
  const wcL = 1.5;
  const wcDoor = [0.4, 1.2];
  const doorX = [3.2, 4.0];
  const winFrom = 2.65;

  ctx.materials.wallMat.color.set(0xc9c1b3); // same taupe finish as the other Pullman rooms

  // Carpeted suite, tiled bathroom + WC.
  ctx.floor({ texture: 'pullman_carpet.jpg', tileSize: 1.8 });
  overlay(ctx, 0, wcW, 0, wcL, tex('pullman_floor_tile.jpg', wcW / 1.2, wcL / 1.2), { roughness: 0.35 });
  overlay(ctx, 0, xT, zp, L, tex('pullman_floor_tile.jpg', xT / 1.2, (L - zp) / 1.2), { roughness: 0.35 });
  ctx.ceiling();

  // Outer shell + partitions + doors.
  outerWalls(ctx, { xWTo: winFrom, zL: true });
  partitionZ(ctx, zlo, 0, W, [hallDoor]); // entry hall | lounge
  partitionZ(ctx, zp, 0, W, [bedDoor]); // lounge | bathroom + bedroom
  partitionX(ctx, xT, zp, L, [bathDoor, glassGap]); // bathroom | bedroom
  partitionX(ctx, wcW, 0, wcL, [wcDoor]); // WC
  partitionZ(ctx, wcL, 0, wcW + T / 2);
  entryDoor(ctx, doorX[0], doorX[1]);
  ctx.doorAt('z', wcW, wcDoor[0], wcDoor[1], 1); // WC door swings into the hall

  // Brown wall tiles in the WC and the bathroom (wall faces).
  const bt = 'pullman_tile.jpg';
  ctx.skin('x', 0, 0, wcL - T / 2, 0, H, 1, bt, 1.2);
  ctx.skin('z', 0, 0, wcW - T / 2, 0, H, 1, bt, 1.2);
  ctx.skinRun('x', wcW - T / 2, 0, wcL - T / 2, 0, H, -1, bt, 1.2, [{ from: wcDoor[0], to: wcDoor[1] }]);
  ctx.skin('z', wcL - T / 2, 0, wcW - T / 2, 0, H, -1, bt, 1.2);
  const zsh = 7.15; // walk-in shower starts here (to L)
  ctx.skin('x', 0, zp + T / 2, zsh, 0, H, 1, bt, 1.2); // bathroom x = 0 wall (vanity side)
  ctx.skin('z', zp + T / 2, 0, xT - T / 2, 0, H, 1, bt, 1.2); // bathroom z = 5.5 wall (vanity wall)
  ctx.skinRun('x', xT - T / 2, zp + T / 2, L, 0, H, -1, bt, 1.2, [{ from: bathDoor[0], to: bathDoor[1] }, { from: glassGap[0], to: glassGap[1] }]);

  /* WC: toilet on x = 0 */
  place(toilet(), 0.33, 0.75, Math.PI / 2, { collide: { x0: 0, z0: 0.53, x1: 0.66, z1: 0.97 }, plan: '#eeeeee' });
  ctx.downlight(0.75, 0.75);

  /* entry hall: wardrobe and a compact coffee / minibar console on x = W */
  place(wardrobe(), W - 0.3, 0.95, -Math.PI / 2, { collide: { x0: W - 0.6, z0: 0.3, x1: W, z1: 1.6 }, plan: '#4e3d2c' });
  place(consoleTable(), W - 0.2, 2.0, -Math.PI / 2, { collide: { x0: W - 0.4, z0: 1.65, x1: W, z1: 2.35 }, plan: '#4e3d2c' }).scale.x = 0.5;
  add(cyl(0.07, 0.07, 0.22, MAT.black), W - 0.2, 0.94, 2.0); // kettle / Nespresso station
  ctx.downlight(3.4, 1.2);
  ctx.downlight(1.8, 1.9);

  // Full-height window with sheers and curtains along the lounge and bedroom.
  ctx.windowX(W, winFrom, L, { facing: 1 });

  /* lounge: light-blue sofa bed against the stone-effect wall (z = 2.55), coffee table, desk + TV on x = 0 */
  ctx.skin('z', zlo + T / 2, 2.3, 4.7, 0, 2.45, 1, 'pullman_stone.jpg', 1.2);
  add(box(2.5, 0.03, 0.05, MAT.glow), 3.5, 0.95, zlo + T / 2 + 0.03, { shadow: false }); // warm cove light behind the sofa
  place(sofa(1.9, { colour: 0x9fc0d4 }), 3.5, 3.05, 0, { collide: { x0: 2.55, z0: zlo + T / 2, x1: 4.45, z1: 3.5 }, plan: '#9fc0d4' });
  add(box(0.8, 0.04, 0.45, std(0xe8e6e0, { roughness: 0.3 })), 3.5, 0.4, 3.9, { collide: { w: 0.8, d: 0.45 }, plan: '#e8e6e0' }); // marble-top coffee table
  for (const [dx, dz] of [[-0.35, -0.18], [0.35, -0.18], [-0.35, 0.18], [0.35, 0.18]]) add(cyl(0.012, 0.012, 0.38, MAT.black), 3.5 + dx, 0.19, 3.9 + dz, { shadow: false });
  add(box(0.55, 0.04, 1.6, MAT.white), 0.275, 0.74, 4.3, { collide: { x0: 0, z0: 3.5, x1: 0.55, z1: 5.1 }, plan: '#e7e4dd' }); // white desk
  add(box(0.5, 0.006, 1.5, std(0x6b5a4e, { roughness: 0.15 })), 0.28, 0.763, 4.3, { shadow: false }); // glass desk top
  for (const dz of [-0.75, 0.75]) add(box(0.04, 0.72, 0.04, MAT.white), 0.05, 0.36, 4.3 + dz, { shadow: false });
  add(box(0.25, 0.04, 1.5, MAT.white), 0.125, 1.18, 4.3, { shadow: false }); // shelf under the TV
  place(tv(1.1), 0.05, 4.3, Math.PI / 2).position.y = 1.55;
  add(cyl(0.012, 0.012, 0.45, MAT.black), 0.25, 0.98, 4.85, { shadow: false }); // desk lamp
  add(cyl(0.05, 0.05, 0.02, MAT.black), 0.25, 0.76, 4.85, { shadow: false });
  place(officeChair(), 0.85, 4.3, -Math.PI / 2, { collide: { w: 0.55, d: 0.55 }, plan: '#c9bda8' });
  ctx.downlight(1.0, 3.2);
  ctx.downlight(3.5, 3.1);
  ctx.downlight(2.4, 4.7);
  ctx.downlight(3.8, 4.7);

  /* bedroom (x 2.0–W): king bed, headboard on z = L, round side tables, painting, sconces, TV on z = 5.5 */
  const xb = 3.3;
  const bw = 1.93;
  const bl = 2.03;
  ctx.skin('z', L, xT + T / 2, W, 0, 2.45, -1, 'pullman_stone.jpg', 1.2); // stone-effect wall behind the bed
  add(box(2.9, 0.75, 0.05, MAT.white), xb, 0.78, L - 0.03, { shadow: false }); // white padded headboard panel
  add(box(1.3, 0.8, 0.03, std(0x1c1d20, { roughness: 0.5 })), xb, 1.75, L - 0.02, { shadow: false }); // painting frame
  add(box(1.22, 0.4, 0.02, std(0xc9902a, { roughness: 0.6, emissive: 0x4a2c08 })), xb, 1.95, L - 0.04, { shadow: false }); // painting: golden dome
  add(box(1.22, 0.34, 0.02, std(0x7a1f1f, { roughness: 0.7, emissive: 0x2a0808 })), xb, 1.58, L - 0.04, { shadow: false }); // painting: dark red base
  place(bed(bw, bl, { base: 0xf3f1ec, runner: 0xf3f1ec }), xb, L - 0.1 - bl / 2, Math.PI, {
    collide: { x0: xb - bw / 2, z0: L - bl - 0.1, x1: xb + bw / 2, z1: L },
    plan: '#ddd6ca',
  });
  for (const x of [xT + 0.27, W - 0.18]) {
    add(cyl(0.17, 0.17, 0.035, MAT.darkWood), x, 0.5, L - 0.25, { collide: { w: 0.36, d: 0.36 }, plan: '#5a4a40' }); // round side table
    add(cyl(0.012, 0.012, 0.48, MAT.steel), x, 0.25, L - 0.25, { shadow: false });
    add(box(0.07, 0.26, 0.06, MAT.steel), x, 1.5, L - 0.05, { shadow: false }); // wall sconce
    ctx.light(x, 1.5, L - 0.3, 0.3, 1.4);
  }
  place(tv(1.07), xT + 0.62, zp + T / 2 + 0.03, 0).position.y = 1.45; // TV on the z = 5.5 wall, left of the doorway
  place(armchair({ colour: 0x9fc0d4 }), 4.4, 5.95, -Math.PI / 4, { collide: { x0: 4.03, z0: 5.6, x1: 4.77, z1: 6.3 }, plan: '#9fc0d4' });
  ctx.downlight(xb, 7.3);
  ctx.downlight(xb, 6.2);
  ctx.downlight(4.2, 8.0);

  /* bathroom (x 0–2.0, z 5.5–L), entered from the bedroom */
  const white = std(0xf1efea, { roughness: 0.35 });
  // Double vanity on the x = 0 wall, straight ahead through the bathroom door
  // (bedroom-to-bathroom photo): white top, two basins, two mirrors with LED strips.
  const zv = 6.35; // vanity centre
  add(box(0.48, 0.08, 1.2, white), 0.24, 0.85, zv, { collide: { x0: 0, z0: zv - 0.6, x1: 0.48, z1: zv + 0.6 }, plan: '#f1efea' });
  add(box(0.32, 0.5, 1.1, std(0x3a2b24, { roughness: 0.6 })), 0.17, 0.55, zv); // dark base under the top
  for (const z of [zv - 0.3, zv + 0.3]) {
    add(box(0.3, 0.012, 0.4, std(0xdedbd4, { roughness: 0.3 })), 0.26, 0.894, z, { shadow: false }); // basin
    add(cyl(0.015, 0.015, 0.2, MAT.steel), 0.08, 1.0, z); // tap
    add(box(0.02, 0.85, 0.45, MAT.mirror), 0.012, 1.5, z, { shadow: false });
    add(box(0.025, 0.7, 0.025, MAT.glow), 0.03, 1.5, z + 0.25, { shadow: false }); // LED strip beside each mirror
  }
  add(box(0.22, 0.02, 0.02, MAT.steel), 0.12, 1.4, zv - 0.62, { shadow: false }); // magnifying mirror arm
  add(cyl(0.08, 0.08, 0.015, MAT.mirror), 0.25, 1.4, zv - 0.62, { shadow: false });
  // Walk-in shower (z = zsh to L): green back-painted glass walls, a green
  // glass screen beside the vanity, grab bar, rain + hand shower. The opening
  // faces the bathroom door side, step-free like the photos suggest.
  const greenGlass = std(0x8fb3a6, { roughness: 0.12, transparent: true, opacity: 0.55 });
  const greenWall = std(0x9dbfb2, { roughness: 0.15, metalness: 0.05 });
  add(box(0.02, H, L - zsh), 0.011, H / 2, (zsh + L) / 2, { shadow: false }).material = greenWall;
  add(box(xT - T / 2, H, 0.02), (xT - T / 2) / 2, H / 2, L - 0.011, { shadow: false }).material = greenWall;
  const gg = add(box(1.05, 2.1, 0.012, greenGlass), 0.525, 1.05, zsh, { shadow: false, collide: { x0: 0, z0: zsh - 0.02, x1: 1.05, z1: zsh + 0.02 }, plan: '#8fb3a6' });
  gg.renderOrder = 1;
  add(cyl(0.12, 0.12, 0.012, MAT.steel), 0.6, 2.05, 8.3, { shadow: false }); // rain shower head
  add(box(0.02, 0.02, 0.5, MAT.steel), 0.1, 2.07, 8.3, { shadow: false });
  add(box(0.02, 0.7, 0.02, MAT.steel), 0.03, 1.3, 7.6, { shadow: false }); // hand-shower rail
  add(box(0.03, 0.03, 0.6, MAT.steel), 0.04, 0.9, 7.9, { shadow: false }); // grab bar
  ctx.downlight(0.9, 6.3);
  ctx.downlight(0.9, 8.0);

  // Frosted glass panel with built-in blinds between the bathroom and the bedroom (listing photo 2).
  const gz = (glassGap[0] + glassGap[1]) / 2;
  const gw = glassGap[1] - glassGap[0];
  add(box(0.05, 2.1, gw, std(0x23262b, { roughness: 0.4, metalness: 0.4 })), xT, 1.05, gz, { shadow: false, collide: { x0: xT - 0.03, z0: glassGap[0], x1: xT + 0.03, z1: glassGap[1] }, plan: '#cfd6d9' }); // dark frame
  const panel = box(0.02, 2.0, gw - 0.1, ctx.materials.glassMat);
  panel.renderOrder = 1;
  add(panel, xT, 1.05, gz, { shadow: false });
  for (let i = 0; i < 18; i++) add(box(0.012, 0.03, gw - 0.12, std(0xe6e3dc, { roughness: 0.6 })), xT + 0.015, 0.2 + i * 0.1, gz, { shadow: false }); // blind slats

  ctx.labels = [
    ['WC', 0.7, 1.7], ['ENTRY', 3.6, 0.4], ['LOUNGE', 2.4, 4.6], ['SOFA BED', 3.5, 3.05], ['DESK / TV', 0.5, 4.3],
    ['BATH', 1.0, 6.7], ['KING BED', xb, L - 1.1], ['TV', 2.4, 5.9],
  ];
  ctx.start = { x: (doorX[0] + doorX[1]) / 2, z: 0.6, yaw: Math.PI };
  ctx.windowSide = 'x';
  // Listing photos (940 x 705). Camera spots are estimates: no floor plan is published.
  ctx.spots = [
    { photo: 'pullman_junior_desk_bedroom.jpg', label: 'Lounge to bedroom', pos: [2.75, 1.35, 3.9], at: [3.45, 1.0, 8.9], hfov: 60, aspect: 940 / 705 },
    { photo: 'pullman_junior_bedroom_bath.jpg', label: 'Bedroom to bathroom', pos: [4.1, 1.4, 6.0], at: [1.8, 1.3, 7.2], hfov: 82, aspect: 940 / 705 },
    { photo: 'pullman_junior_bedroom_lounge.jpg', label: 'Bedroom to lounge', pos: [2.1, 1.4, 8.3], at: [3.35, 1.2, 5.5], hfov: 70, aspect: 940 / 705 },
    { photo: 'pullman_junior_bed_window.jpg', label: 'Bed & window', pos: [2.2, 1.3, 6.3], at: [4.1, 0.9, 8.6], hfov: 76, aspect: 940 / 705 },
    { photo: 'pullman_junior_bath.jpg', label: 'Bathroom', pos: [1.65, 1.5, 6.3], at: [0.0, 1.05, 7.1], hfov: 80, aspect: 940 / 705 },
    // pullman_junior_lounge_sofa.jpg (older decor, different furniture) stays in
    // the photo list without a 3D spot: it can't line up with today's layout.
  ];
  ctx.targets = {
    Bathroom: (x, z) => x < xT - 0.05 && z > zp + 0.1,
    Bedside: (x, z) => z > L - bl - 0.1 && x > xT && x < xb - bw / 2 + 0.05,
    Window: (x, z, c) => x > c.W - 1.2 && z > winFrom,
  };
  return ctx;
}
