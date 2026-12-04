// Pullman Paris Tour Eiffel — Junior Suite, 1 King Bed with Sofa Bed.
// (Accor room code SLD, listed as "Junior Suite with One King-Size Bed and One
// Sofa Bed for Two People".)
// Hotel-published facts: 43 m² / 462 sq ft, two separate rooms with a lounge,
// maximum 4 guests, 1 king bed + 1 sofa bed for 2, 2 TVs, mini-fridge, Nespresso
// machine, bathroom with tub + rain shower, separate WC, bathrobes, slippers, safe.
// NOT published: the room's width × length, ceiling height, bed / sofa sizes or
// furniture positions. The 5.40 × 7.97 m footprint (= 43.04 m²), 2.6 m ceiling and
// 1.93 × 2.03 m king bed are modelled. The LAYOUT follows the six listing photos
// (pullman_junior_*.jpg): the bathroom opens off the BEDROOM (walk-in shower with
// green glass, double vanity, a frosted-blind glass panel into the bedroom), the
// bed has round side tables and a painting on a stone-effect wall, about a metre
// of carpet between the bed and the window (bed & window photo), a wall TV and a
// light-blue armchair by the window, and the lounge has a desk + TV on one wall
// and a light-blue sofa bed against the stone-effect wall facing the bedroom.
// The entry hall, WC and wardrobe are not shown in any photo and stay estimates
// (kept compact so the lounge and bedroom get the space the photos show).
//
// Plan (x = 0..W width, z = 0..L length, y up, entry door on z = 0, window on x = W):
//   entry hall  z 0–1.6   : WC x 0–1.45 (z 0–1.5), wardrobe on x = W,
//                           doorway to the lounge in the z = 1.6 wall at x 1.9–2.9
//   lounge      z 1.6–4.2 : sofa bed against the z = 1.6 wall, coffee table, desk + TV on x = 0
//   bedroom     z 4.2–L, x 1.8–W: king bed headboard on z = L, round side tables,
//                           TV on the z = 4.5 wall, armchair by the window; door from the lounge at x 3.0–3.9
//   bathroom    x 0–1.8, z 4.2–L: doorway + glass blind panel in the x = 1.8 wall;
//                           double vanity on x = 0 facing the doorway, walk-in shower (green glass)
//                           at the far end behind the frosted panel; no tub (none in the photos)
//   window      x = W from the lounge to L (floor-to-ceiling, sheers + curtains).

import { makeRoomContext } from '../context.js';
import { bed, armchair, officeChair, tv, wardrobe, toilet, sofa } from '../furniture.js';
import { T, tex, box, cyl, std, MAT, outerWalls, partitionX, partitionZ, entryDoor, overlay, glass } from './kit.js';

export function buildPullmanJuniorSuite() {
  const ctx = makeRoomContext({ key: 'pullmanJuniorSuite', name: 'Junior Suite · King + Sofa Bed', size3d: [5.4, 7.97, 2.6] });
  const { W, L, H, add, place } = ctx;

  const zlo = 1.6; // entry hall | lounge wall
  const zp = 4.2; // lounge | bedroom + bathroom wall
  const xT = 1.8; // bathroom | bedroom wall
  const hallDoor = [1.9, 2.9]; // doorway in the z = zlo wall, just past the WC
  const bedDoor = [3.0, 3.9]; // doorway in the z = zp wall into the bedroom
  const bathDoor = [zp + 0.4, zp + 1.3]; // doorway in the x = xT wall into the bathroom
  const glassGap = [zp + 1.95, zp + 2.85]; // frosted-blind glass panel in the x = xT wall
  const wcW = 1.45;
  const wcL = 1.5;
  const wcDoor = [0.4, 1.2];
  const doorX = [3.3, 4.1];
  const winFrom = zlo + 0.1;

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
  ctx.doorAt('z', wcW, wcDoor[0], wcDoor[1], 1); // WC door swings into the hall (away from the entry)

  // Brown wall tiles in the WC and the bathroom (wall faces).
  const bt = 'pullman_tile.jpg';
  ctx.skin('x', 0, 0, wcL - T / 2, 0, H, 1, bt, 1.2);
  ctx.skin('z', 0, 0, wcW - T / 2, 0, H, 1, bt, 1.2);
  ctx.skinRun('x', wcW - T / 2, 0, wcL - T / 2, 0, H, -1, bt, 1.2, [{ from: wcDoor[0], to: wcDoor[1] }]);
  ctx.skin('z', wcL - T / 2, 0, wcW - T / 2, 0, H, -1, bt, 1.2);
  const zsh = zp + 1.65; // walk-in shower starts here (to L)
  ctx.skin('x', 0, zp + T / 2, zsh, 0, H, 1, bt, 1.2); // bathroom x = 0 wall (vanity side)
  ctx.skin('z', zp + T / 2, 0, xT - T / 2, 0, H, 1, bt, 1.2); // bathroom z = zp wall (vanity wall)
  ctx.skinRun('x', xT - T / 2, zp + T / 2, L, 0, H, -1, bt, 1.2, [{ from: bathDoor[0], to: bathDoor[1] }, { from: glassGap[0], to: glassGap[1] }]);

  /* WC: toilet on x = 0 */
  place(toilet(), 0.33, 0.75, Math.PI / 2, { collide: { x0: 0, z0: 0.53, x1: 0.66, z1: 0.97 }, plan: '#eeeeee' });
  ctx.downlight(0.75, 0.75);

  /* entry hall: wardrobe on x = W */
  place(wardrobe(), W - 0.3, 0.8, -Math.PI / 2, { collide: { x0: W - 0.6, z0: 0.15, x1: W, z1: 1.45 }, plan: '#4e3d2c' });
  ctx.downlight(3.4, 0.8);
  ctx.downlight(2.1, 0.8);

  // Full-height window with sheers and curtains along the lounge and bedroom.
  ctx.windowX(W, winFrom, L, { facing: 1 });

  /* lounge: light-blue sofa bed against the stone-effect wall (z = 2.55), coffee table, desk + TV on x = 0 */
  const xs = 3.9; // sofa centre
  const zs = zlo + 0.5; // sofa centre
  const zd = zlo + 1.75; // desk centre
  ctx.skin('z', zlo + T / 2, 2.7, 5.1, 0, 2.45, 1, 'pullman_stone.jpg', 1.2);
  add(box(2.5, 0.03, 0.05, MAT.glow), xs, 0.95, zlo + T / 2 + 0.03, { shadow: false }); // warm cove light behind the sofa
  place(sofa(1.9, { colour: 0x9fc0d4 }), xs, zs, 0, { collide: { x0: xs - 0.95, z0: zlo + T / 2, x1: xs + 0.95, z1: zlo + 0.95 }, plan: '#9fc0d4' });
  add(box(0.8, 0.04, 0.45, std(0xe8e6e0, { roughness: 0.3 })), xs, 0.4, zlo + 1.4, { collide: { w: 0.8, d: 0.45 }, plan: '#e8e6e0' }); // marble-top coffee table
  for (const [dx, dz] of [[-0.35, -0.18], [0.35, -0.18], [-0.35, 0.18], [0.35, 0.18]]) add(cyl(0.012, 0.012, 0.38, MAT.black), xs + dx, 0.19, zlo + 1.4 + dz, { shadow: false });
  add(box(0.55, 0.04, 1.6, MAT.white), 0.275, 0.74, zd, { collide: { x0: 0, z0: zd - 0.8, x1: 0.55, z1: zd + 0.8 }, plan: '#e7e4dd' }); // white desk
  add(box(0.5, 0.006, 1.5, std(0x6b5a4e, { roughness: 0.15 })), 0.28, 0.763, zd, { shadow: false }); // glass desk top
  for (const dz of [-0.75, 0.75]) add(box(0.04, 0.72, 0.04, MAT.white), 0.05, 0.36, zd + dz, { shadow: false });
  add(box(0.25, 0.04, 1.5, MAT.white), 0.125, 1.18, zd, { shadow: false }); // shelf under the TV
  place(tv(1.1), 0.05, zd, Math.PI / 2).position.y = 1.55;
  add(cyl(0.012, 0.012, 0.45, MAT.black), 0.25, 0.98, zd + 0.55, { shadow: false }); // desk lamp
  add(cyl(0.05, 0.05, 0.02, MAT.black), 0.25, 0.76, zd + 0.55, { shadow: false });
  add(cyl(0.07, 0.07, 0.22, MAT.black), 0.25, 0.87, zd - 0.6); // Nespresso machine on the desk end
  // Office chair pulled out from the desk (seat clear of the desk edge).
  place(officeChair(), 0.95, zd, -Math.PI / 2, { collide: { x0: 0.67, z0: zd - 0.28, x1: 1.23, z1: zd + 0.28 }, plan: '#c9bda8' });
  ctx.downlight(1.0, zlo + 0.7);
  ctx.downlight(xs, zlo + 0.6);
  ctx.downlight(2.4, zp - 0.8);
  ctx.downlight(4.2, zp - 0.8);

  /* bedroom (x xT–W): king bed, headboard on z = L, round side tables, painting, sconces, TV on z = zp */
  const xb = 3.44; // ~0.6 m to the bathroom glass, ~1.0 m to the window (photos)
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
  for (const x of [xT + 0.31, xb + bw / 2 + 0.3]) {
    add(cyl(0.17, 0.17, 0.035, MAT.darkWood), x, 0.5, L - 0.25, { collide: { w: 0.36, d: 0.36 }, plan: '#5a4a40' }); // round side table
    add(cyl(0.012, 0.012, 0.48, MAT.steel), x, 0.25, L - 0.25, { shadow: false });
    add(box(0.07, 0.26, 0.06, MAT.steel), x, 1.5, L - 0.05, { shadow: false }); // wall sconce
    ctx.light(x, 1.5, L - 0.3, 0.3, 1.4);
  }
  place(tv(1.07), xT + 0.62, zp + T / 2 + 0.03, 0).position.y = 1.45; // TV on the z = zp wall, left of the doorway
  // Light-blue armchair in the window corner by the lounge wall, turned toward
  // the bed, with its C-table (bedroom-to-lounge photo). Kept 0.15 m off the
  // window and the wall so it never pokes through the glass or sheers.
  // Back to the window, facing the bed side of the room, leaving a 0.77 m
  // way past the bed foot to the window side of the bed.
  const xa = W - 0.5;
  const za = zp + 0.51;
  place(armchair({ colour: 0x9fc0d4 }), xa, za, -Math.PI / 2, { collide: { x0: xa - 0.36, z0: za - 0.37, x1: xa + 0.36, z1: za + 0.37 }, plan: '#9fc0d4' });
  // C-table between the doorway and the armchair, clear of the doorway.
  add(box(0.32, 0.03, 0.32, MAT.darkWood), 4.12, 0.55, zp + 0.3, { collide: { w: 0.32, d: 0.32 }, plan: '#5a4a40' });
  add(cyl(0.012, 0.012, 0.54, MAT.steel), 4.12, 0.27, zp + 0.3, { shadow: false });
  ctx.downlight(xb, L - 0.9);
  ctx.downlight(xb, zp + 1.0);
  ctx.downlight(W - 0.6, L - 1.0);

  /* bathroom (x 0–xT, z zp–L), entered from the bedroom */
  const white = std(0xf1efea, { roughness: 0.35 });
  // Double vanity on the x = 0 wall, straight ahead through the bathroom door
  // (bedroom-to-bathroom photo): white top, two basins, two mirrors with LED strips.
  const zv = zp + 0.85; // vanity centre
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
  add(cyl(0.12, 0.12, 0.012, MAT.steel), 0.6, 2.05, L - 0.66, { shadow: false }); // rain shower head
  add(box(0.02, 0.02, 0.5, MAT.steel), 0.1, 2.07, L - 0.66, { shadow: false });
  add(box(0.02, 0.7, 0.02, MAT.steel), 0.03, 1.3, zsh + 0.45, { shadow: false }); // hand-shower rail
  add(box(0.03, 0.03, 0.6, MAT.steel), 0.04, 0.9, zsh + 0.75, { shadow: false }); // grab bar
  ctx.downlight(0.9, zv - 0.05);
  ctx.downlight(0.9, L - 0.95);

  // Frosted glass panel with built-in blinds between the bathroom and the bedroom (listing photo 2).
  const gz = (glassGap[0] + glassGap[1]) / 2;
  const gw = glassGap[1] - glassGap[0];
  add(box(0.05, 2.1, gw, std(0x23262b, { roughness: 0.4, metalness: 0.4 })), xT, 1.05, gz, { shadow: false, collide: { x0: xT - 0.03, z0: glassGap[0], x1: xT + 0.03, z1: glassGap[1] }, plan: '#cfd6d9' }); // dark frame
  const panel = box(0.02, 2.0, gw - 0.1, ctx.materials.glassMat);
  panel.renderOrder = 1;
  add(panel, xT, 1.05, gz, { shadow: false });
  for (let i = 0; i < 18; i++) add(box(0.012, 0.03, gw - 0.12, std(0xe6e3dc, { roughness: 0.6 })), xT + 0.015, 0.2 + i * 0.1, gz, { shadow: false }); // blind slats

  ctx.labels = [
    ['WC', 0.7, 0.75], ['ENTRY', 3.7, 0.4], ['LOUNGE', 2.6, zlo + 1.6], ['SOFA BED', xs, zs], ['DESK / TV', 0.5, zd],
    ['BATH', 1.0, zp + 1.2], ['KING BED', xb, L - 1.1], ['TV', 2.4, zp + 0.4],
  ];
  // Arrive facing the hall doorway into the lounge, not the blank hall wall.
  ctx.start = { x: (doorX[0] + doorX[1]) / 2, z: 0.6, yaw: 2.3 };
  ctx.windowSide = 'x';
  // Listing photos (940 x 705). Camera spots are estimates: no floor plan is published.
  ctx.spots = [
    { photo: 'pullman_junior_desk_bedroom.jpg', label: 'Lounge to bedroom', pos: [3.0, 1.35, zlo + 0.95], at: [3.45, 1.1, L], hfov: 60, aspect: 940 / 705 },
    { photo: 'pullman_junior_bedroom_bath.jpg', label: 'Bedroom to bathroom', pos: [4.4, 1.4, zp + 0.5], at: [xT, 1.3, zp + 1.7], hfov: 82, aspect: 940 / 705 },
    { photo: 'pullman_junior_bedroom_lounge.jpg', label: 'Bedroom to lounge', pos: [2.2, 1.4, L - 0.65], at: [3.6, 1.2, zp], hfov: 70, aspect: 940 / 705 },
    { photo: 'pullman_junior_bed_window.jpg', label: 'Bed & window', pos: [2.25, 1.3, zp + 0.8], at: [4.6, 0.9, L - 0.35], hfov: 76, aspect: 940 / 705 },
    { photo: 'pullman_junior_bath.jpg', label: 'Bathroom', pos: [1.65, 1.5, zp + 0.8], at: [0.0, 1.05, zp + 1.6], hfov: 80, aspect: 940 / 705 },
    // pullman_junior_lounge_sofa.jpg (older decor, different furniture) stays in
    // the photo list without a 3D spot: it can't line up with today's layout.
  ];
  ctx.targets = {
    Bathroom: (x, z) => x < xT - 0.05 && z > zp + 0.1,
    // Either side of the king bed counts (the window side is the roomy one).
    Bedside: (x, z) => z > L - bl - 0.1 && ((x > xT && x < xb - bw / 2 + 0.05) || x > xb + bw / 2 - 0.05),
    Window: (x, z, c) => x > c.W - 1.2 && z > winFrom,
  };
  return ctx;
}
