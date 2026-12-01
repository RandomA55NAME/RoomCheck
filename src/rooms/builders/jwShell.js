// Shared entry corridor + marble bathroom of the JW Superior King and Twin
// (notes/room-layouts.md). Bathroom x 0–2.7, z 0–3.3; corridor beside it with
// the wardrobe and minibar on the x = W wall; entry door in the z = 0 wall.

import * as THREE from 'three';
import { stool, toilet, tubBuiltIn, vanity, wardrobe, consoleTable } from '../furniture.js';
import { T, tex, box, cyl, MAT, outerWalls, partitionX, partitionZ, entryDoor, overlay, glass } from './kit.js';

export function buildJwShell(ctx, { doorX = [2.85, 3.75], xWTo, zL = false } = {}) {
  const { W, H, add, place } = ctx;
  const bathW = 2.7;
  const bathL = 3.3;
  const bathDoor = [bathL - 1.1, bathL - 0.25];

  ctx.materials.wallMat.color.set(0xe3d8c6); // warm beige
  const marble = () => new THREE.MeshStandardMaterial({ map: tex('jw_marble.jpg', 1, 1), roughness: 0.25 });

  // Floors: carpet everywhere, marble over the bathroom.
  ctx.floor({ texture: 'jw_carpet.jpg', tileSize: 1.8 });
  overlay(ctx, 0, bathW, 0, bathL, tex('jw_marble.jpg', bathW / 1.2, bathL / 1.2), { roughness: 0.25 });
  ctx.ceiling();

  // Walls.
  outerWalls(ctx, { xWTo, zL });
  partitionX(ctx, bathW, 0, bathL, [bathDoor]);
  partitionZ(ctx, bathL, 0, bathW + T / 2);
  entryDoor(ctx, doorX[0], doorX[1]);
  ctx.doorAt('z', bathW, bathDoor[0], bathDoor[1], 1); // swings into the corridor

  // Marble on every bathroom wall face.
  ctx.skin('x', 0, 0, bathL - T / 2, 0, H, 1, 'jw_marble.jpg', 1.2);
  ctx.skin('z', 0, 0, bathW - T / 2, 0, H, 1, 'jw_marble.jpg', 1.2);
  ctx.skinRun('x', bathW - T / 2, 0, bathL - T / 2, 0, H, -1, 'jw_marble.jpg', 1.2, [{ from: bathDoor[0], to: bathDoor[1] }]);
  ctx.skin('z', bathL - T / 2, 0, bathW - T / 2, 0, H, -1, 'jw_marble.jpg', 1.2);

  // Bathroom: built-in tub + glass screen, walk-in shower, lit vanity niche + stool, vessel sink, WC.
  place(tubBuiltIn(), 0.4, 0.92, Math.PI / 2, { collide: { x0: 0, z0: 0.02, x1: 0.8, z1: 1.82 }, plan: '#e8e8e8' });
  glass(ctx, 0.012, 1.35, 0.8, 0.8, 1.25, 1.35);
  add(box(1.0, 0.04, 1.0, marble()), 0.5, 0.02, 2.3);
  glass(ctx, 0.012, 2.0, 1.0, 1.0, 1.0, 2.3, { x0: 0.98, z0: 1.8, x1: 1.02, z1: 2.8 });
  glass(ctx, 1.0, 2.0, 0.012, 0.5, 1.0, 1.8);
  add(cyl(0.11, 0.11, 0.01, MAT.gold), 0.5, 2.12, 2.3, { shadow: false });
  add(box(0.7, 0.05, 0.4, MAT.darkWood), 1.5, 0.78, 0.2, { collide: { x0: 1.15, z0: 0, x1: 1.85, z1: 0.4 }, plan: '#5a4a40' });
  add(box(0.5, 0.9, 0.02, MAT.mirror), 1.5, 1.45, 0.012, { shadow: false });
  for (const dx of [-0.3, 0.3]) add(box(0.04, 0.9, 0.02, MAT.glow), 1.5 + dx, 1.45, 0.014, { shadow: false });
  place(stool(), 1.5, 0.68, 0, { collide: { w: 0.35, d: 0.35 }, plan: '#8a6a45' });
  place(vanity(), bathW - T / 2 - 0.26, 0.95, -Math.PI / 2, {
    collide: { x0: bathW - T / 2 - 0.52, z0: 0.35, x1: bathW - T / 2, z1: 1.55 },
    plan: '#5a4a40',
  });
  add(box(0.02, 0.85, 1.15, MAT.mirror), bathW - T / 2 - 0.012, 1.6, 0.95, { shadow: false });
  place(toilet(), 1.3, bathL - T / 2 - 0.33, Math.PI, {
    collide: { x0: 1.08, z0: bathL - T / 2 - 0.65, x1: 1.52, z1: bathL - T / 2 },
    plan: '#eeeeee',
  });
  ctx.downlight(0.9, 1.0);
  ctx.downlight(1.8, 2.3);

  // Corridor: wardrobe + minibar console on the x = W wall.
  place(wardrobe(), W - 0.3, 0.95, -Math.PI / 2, { collide: { x0: W - 0.6, z0: 0.3, x1: W, z1: 1.6 }, plan: '#4e3d2c' });
  place(consoleTable(), W - 0.2, 2.45, -Math.PI / 2, { collide: { x0: W - 0.4, z0: 1.75, x1: W, z1: 3.15 }, plan: '#4e3d2c' });
  add(cyl(0.07, 0.07, 0.22, MAT.black), W - 0.2, 0.94, 2.2); // kettle
  ctx.downlight((bathW + W) / 2, 1.2);

  return { bathW, bathL, doorX };
}
