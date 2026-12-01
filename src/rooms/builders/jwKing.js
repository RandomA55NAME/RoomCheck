// JW Marriott KL — Superior King (4.3 × 8.6 m, ceiling 2.75 m), from
// notes/room-layouts.md.
//
// Coordinates: x 0 → W (width), z 0 → L (length), y up. Entry door in the
// z = 0 wall, full-width window at z = L. Outer walls sit OUTSIDE the room
// box (their inner face is exactly on x = 0, x = W, z = 0) so the room keeps
// its real listed size; partitions are centred on their line.
//
// Bathroom x 0–2.7, z 0–3.3 (grey marble) · corridor x 2.7–W with wardrobe +
// minibar on the x = W wall · bedroom z 3.3–L: king bed against the fabric
// headboard wall (x = W), console + TV opposite (x = 0), desk, armchair and
// ottoman by the window.

import * as THREE from 'three';
import { makeRoomContext } from '../context.js';
import {
  bed, nightstand, drumLamp, armchair, ottoman, deskRound, officeChair,
  wardrobe, vanity, toilet, tubBuiltIn, stool, consoleTable, tv,
} from '../furniture.js';

const T = 0.1; // wall thickness (same as the engine)
const loader = new THREE.TextureLoader();

function tex(name, repeatX, repeatY) {
  const t = loader.load(`assets/${name}`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function buildJwKing() {
  const def = { key: 'jwKing', name: 'Superior King', size3d: [4.3, 8.6, 2.75] };
  const ctx = makeRoomContext(def);
  const { W, L, H, add, place } = ctx;

  const bathW = 2.7; // bathroom width (x)
  const bathL = 3.3; // bathroom length (z)
  const doorX = [2.85, 3.75]; // entry door in the z = 0 wall
  const bathDoor = [bathL - 1.1, bathL - 0.25]; // bathroom door in the x = 2.7 partition

  /* ---------------------------------------------------------- materials */

  ctx.materials.wallMat.color.set(0xe3d8c6); // warm beige
  const marbleMat = new THREE.MeshStandardMaterial({ map: tex('jw_marble.jpg', 1, 1), roughness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x3b3129, roughness: 0.55 }); // dark wood / entry door
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b562, roughness: 0.3, metalness: 0.7 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xc9d3d9, roughness: 0.15, metalness: 0.2 }); // reads as a mirror without an environment map
  const glassMat = ctx.materials.glassMat;
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

  /* -------------------------------------------------------------- floor */

  // Carpet everywhere, then marble over the bathroom (8 mm up + polygonOffset).
  ctx.floor({ texture: 'jw_carpet.jpg', tileSize: 1.8 });
  {
    const m = new THREE.MeshStandardMaterial({
      map: tex('jw_marble.jpg', bathW / 1.2, bathL / 1.2),
      roughness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(bathW, bathL), m);
    p.rotation.x = -Math.PI / 2;
    add(p, bathW / 2, 0.008, bathL / 2, { shadow: false });
  }
  ctx.ceiling();

  /* -------------------------------------------------------------- walls */

  // Outer walls just outside the room box. No wall at z = L: the window is there.
  ctx.wallX(-T / 2, -T, L);
  ctx.wallX(W + T / 2, -T, L);
  ctx.wallZ(-T / 2, -T, W + T);
  // Bathroom partitions (centred on their lines).
  ctx.wallX(bathW, 0, bathL, { gaps: [{ from: bathDoor[0], to: bathDoor[1] }] });
  ctx.wallZ(bathL, 0, bathW + T / 2);

  // Collision for the partitions (room edges are handled by the walker).
  const partitions = [
    { x0: bathW - T / 2, z0: 0, x1: bathW + T / 2, z1: bathDoor[0] },
    { x0: bathW - T / 2, z0: bathDoor[1], x1: bathW + T / 2, z1: bathL + T / 2 },
    { x0: 0, z0: bathL - T / 2, x1: bathW + T / 2, z1: bathL + T / 2 },
  ];
  for (const r of partitions) {
    ctx.obstacles.push(r);
    ctx.minimapItems.push({ ...r, colour: '#9a9187', kind: 'wall' });
  }

  // Entry door: a closed dark-wood panel on the inside of the z = 0 wall.
  add(box(doorX[1] - doorX[0], 2.15, 0.04, darkMat), (doorX[0] + doorX[1]) / 2, 1.075, 0.02);
  add(box(0.14, 0.025, 0.04, goldMat), doorX[1] - 0.14, 1.02, 0.05, { shadow: false });

  // Bathroom door: hinged, swings into the corridor when you walk up to it.
  ctx.doorAt('z', bathW, bathDoor[0], bathDoor[1], 1);

  // Full-width window at z = L (glass, mullions, sheer + two drapes).
  ctx.windowZ(L, 0, W, { facing: 1 });

  /* ----------------------------------------------------------- bathroom */

  // Grey marble on every bathroom wall face.
  ctx.skin('x', 0, 0, bathL - T / 2, 0, H, 1, 'jw_marble.jpg', 1.2); // x = 0 wall
  ctx.skin('z', 0, 0, bathW - T / 2, 0, H, 1, 'jw_marble.jpg', 1.2); // z = 0 wall
  ctx.skinRun('x', bathW - T / 2, 0, bathL - T / 2, 0, H, -1, 'jw_marble.jpg', 1.2, [{ from: bathDoor[0], to: bathDoor[1] }]);
  ctx.skin('z', bathL - T / 2, 0, bathW - T / 2, 0, H, -1, 'jw_marble.jpg', 1.2);

  // Built-in tub along the x = 0 wall with a short glass screen.
  place(tubBuiltIn(), 0.4, 0.92, Math.PI / 2, { collide: { x0: 0, z0: 0.02, x1: 0.8, z1: 1.82 }, plan: '#e8e8e8' });
  add(box(0.012, 1.35, 0.8, glassMat), 0.8, 1.25, 1.35, { shadow: false }).renderOrder = 1;
  // Walk-in shower: marble base + two glass panels.
  add(box(1.0, 0.04, 1.0, marbleMat), 0.5, 0.02, 2.3);
  add(box(0.012, 2.0, 1.0, glassMat), 1.0, 1.0, 2.3, {
    shadow: false,
    collide: { x0: 0.98, z0: 1.8, x1: 1.02, z1: 2.8 },
    plan: '#9bc2d8',
  }).renderOrder = 1;
  add(box(1.0, 2.0, 0.012, glassMat), 0.5, 1.0, 1.8, { shadow: false }).renderOrder = 1;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 24), goldMat), 0.5, 2.12, 2.3, { shadow: false });
  // Lit vanity niche + stool on the z = 0 wall.
  add(box(0.7, 0.05, 0.4, darkMat), 1.5, 0.78, 0.2, { collide: { x0: 1.15, z0: 0, x1: 1.85, z1: 0.4 }, plan: '#5a4a40' });
  add(box(0.5, 0.9, 0.02, mirrorMat), 1.5, 1.45, 0.012, { shadow: false });
  place(stool(), 1.5, 0.68, 0, { collide: { w: 0.35, d: 0.35 }, plan: '#8a6a45' });
  // Vessel-sink vanity on the partition, mirror above.
  place(vanity(), bathW - T / 2 - 0.26, 0.95, -Math.PI / 2, {
    collide: { x0: bathW - T / 2 - 0.52, z0: 0.35, x1: bathW - T / 2, z1: 1.55 },
    plan: '#5a4a40',
  });
  add(box(0.02, 0.85, 1.15, mirrorMat), bathW - T / 2 - 0.012, 1.6, 0.95, { shadow: false });
  // WC, back to the z = 3.3 wall.
  place(toilet(), 1.3, bathL - T / 2 - 0.33, Math.PI, {
    collide: { x0: 1.08, z0: bathL - T / 2 - 0.65, x1: 1.52, z1: bathL - T / 2 },
    plan: '#eeeeee',
  });
  ctx.downlight(0.9, 1.0);
  ctx.downlight(1.8, 2.3);

  /* ----------------------------------------------------------- corridor */

  // Wardrobe on the x = W wall, doors facing the corridor.
  place(wardrobe(), W - 0.3, 0.95, -Math.PI / 2, { collide: { x0: W - 0.6, z0: 0.3, x1: W, z1: 1.6 }, plan: '#4e3d2c' });
  // Minibar / coffee console.
  place(consoleTable(), W - 0.2, 2.45, -Math.PI / 2, { collide: { x0: W - 0.4, z0: 1.75, x1: W, z1: 3.15 }, plan: '#4e3d2c' });
  ctx.downlight((bathW + W) / 2, 1.2);

  /* ------------------------------------------------------------ bedroom */

  const zc = 5.95; // bed centre line

  // Headboard wall (x = W): woven fabric panel with dark wood strips either side.
  ctx.skin('x', W, zc - 1.1, zc + 1.1, 0.45, 2.45, -1, 'jw_fabric.jpg', 1.1);
  ctx.skin('x', W, zc - 1.6, zc - 1.1, 0, 2.45, -1, 'jw_woodpanel.jpg', 0.5);
  ctx.skin('x', W, zc + 1.1, zc + 1.6, 0, 2.45, -1, 'jw_woodpanel.jpg', 0.5);

  // King bed (1.93 × 2.03 m), headboard against x = W (bed's -z side turned to +x).
  place(bed(1.93, 2.03, { base: 0xe9e4d8, runner: 0x7a4a52 }), W - 0.1 - 1.015, zc, -Math.PI / 2, {
    collide: { x0: W - 2.15, z0: zc - 0.98, x1: W, z1: zc + 0.98 },
    plan: '#ddd6ca',
  });

  // Floating nightstands with drum lamps on both sides.
  for (const z of [zc - 1.35, zc + 1.35]) {
    place(nightstand(), W - 0.21, z, -Math.PI / 2, { collide: { x0: W - 0.42, z0: z - 0.25, x1: W, z1: z + 0.25 }, plan: '#4e3d2c' });
    const lamp = place(drumLamp(), W - 0.22, z, 0);
    lamp.position.y = 0.78; // on top of the nightstand
    ctx.light(W - 0.35, 2.4, z, 0.35, 1.3);
  }

  // Console + 1.25 m TV opposite the bed, on the x = 0 wall.
  const con = place(consoleTable(), 0.2, zc, Math.PI / 2, { collide: { x0: 0, z0: zc - 1.2, x1: 0.4, z1: zc + 1.2 }, plan: '#4e3d2c' });
  con.scale.x = 1.7; // 2.4 m long
  const set = place(tv(1.25), 0.03, zc, Math.PI / 2);
  set.position.y = 1.45;

  // By the window: round desk + chair, black armchair with gold cushion, ottoman.
  place(deskRound(), 0.9, L - 1.0, 0, { collide: { w: 1.1, d: 1.1 }, plan: '#5a4a40' });
  place(officeChair(), 1.5, L - 1.6, -Math.PI * 0.75, { collide: { w: 0.55, d: 0.55 }, plan: '#222222' });
  const chair = place(armchair({ colour: 0x1f2327 }), 3.25, L - 0.8, Math.PI * 0.9, { collide: { w: 0.9, d: 0.9 }, plan: '#1f2327' });
  {
    const cushion = box(0.42, 0.12, 0.3, new THREE.MeshStandardMaterial({ color: 0xd9b562, roughness: 1 }));
    cushion.position.set(0, 0.62, -0.12);
    cushion.rotation.x = -0.2;
    chair.add(cushion);
  }
  place(ottoman({ colour: 0x1f2327 }), 2.35, L - 0.75, 0, { collide: { w: 0.6, d: 0.6 }, plan: '#1f2327' });

  // Ceiling lights.
  ctx.downlight(1.6, 4.4);
  ctx.downlight(1.6, 7.4);
  ctx.light(0.9, 1.4, L - 1.0, 0.3, 1.6); // desk lamp glow

  // Start just inside the door, facing into the room (+z).
  ctx.start = { x: (doorX[0] + doorX[1]) / 2, z: 0.6, yaw: Math.PI };
  return ctx;
}
