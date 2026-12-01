// JW Marriott KL — Superior King (4.3 × 8.6 m, ceiling 2.75 m), built from
// notes/room-layouts.md. Entry corridor with wardrobe + minibar along the
// x = W wall, grey-marble bathroom behind a hinged door, bedroom with woven
// fabric headboard wall, king bed, floating nightstands, console + TV, and
// the full-width window with sheer + drapes.

import * as THREE from 'three';
import { makeRoomContext } from '../context.js';
import {
  bed, nightstand, drumLamp, armchair, ottoman, deskRound, officeChair,
  wardrobe, vanity, toilet, tubBuiltIn, stool, consoleTable, tv,
} from '../furniture.js';

export function buildJwKing() {
  const def = { key: 'jwKing', name: 'Superior King', size3d: [4.3, 8.6, 2.75] };
  const ctx = makeRoomContext(def);
  const { W, L, H } = ctx;

  /* ------------------------------------------------------------- shell */

  // Warm beige walls, jw carpet in the bedroom + corridor.
  ctx.materials.wallMat.color.set(0xd9cfc0);
  ctx.floor();
  ctx.ceiling();

  // Walls: door in z = 0 (x 2.85–3.75); bathroom door in x = 2.7
  // (z 2.2–3.05). The x = 2.7 partition runs z 0–3.3 (bathroom wall).
  ctx.wallZ(0, 0, W, { gaps: [{ from: 2.85, to: 3.75 }] });
  ctx.wallZ(L, 0, W); // window wall (glass replaces most of it visually)
  ctx.wallX(0, 0, L);
  ctx.wallX(W, 0, L);
  // Bathroom partition at x = 2.7 with its door gap.
  ctx.wallX(2.7, 0, 3.3, { gaps: [{ from: 2.2, to: 3.05 }] });
  // Bathroom back wall along z = 3.3 from x 0 to 2.7.
  ctx.wallZ(3.3, 0, 2.7);

  // Entry door (swings into the corridor) and bathroom door (swings into
  // the bathroom, hinged on the partition).
  ctx.doorAt('x', 0, 2.85, 3.75, 1);
  ctx.doorAt('z', 2.7, 2.2, 3.05, -1);

  // Full-width window on z = L with greenish sheer + dark drapes.
  ctx.windowZ(L, 0.15, W - 0.15, { facing: -1 });

  /* --------------------------------------------------------- skins */

  // Carpet across the whole floor (bedroom + corridor): an 8 mm floor
  // overlay with polygonOffset, per the anti-flicker rules.
  {
    const carpetTex = ctx.materials.floorMat;
    const map = new THREE.TextureLoader().load('assets/jw_carpet.jpg');
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(W / 2, L / 2);
    map.colorSpace = THREE.SRGBColorSpace;
    const overlay = new THREE.Mesh(
      new THREE.PlaneGeometry(W, L),
      new THREE.MeshStandardMaterial({
        map,
        roughness: 1,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
      })
    );
    overlay.rotation.x = -Math.PI / 2;
    overlay.position.set(W / 2, 0.008, L / 2);
    overlay.receiveShadow = true;
    ctx.group.add(overlay);
  }

  /* ------------------------------------------------------- entry side */

  // Wardrobe 1.4 × 0.6 along x = W, z 0.25–1.65.
  ctx.place(wardrobe(), W - 0.31, 0.95, 0, {
    collide: { x0: W - 0.62, z0: 0.25, x1: W, z1: 1.65 },
    plan: '#4e3d2c',
  });
  // Minibar console centred z 2.35 (dark stone top, wood body).
  ctx.place(consoleTable(), W - 0.3, 2.35, 0, {
    collide: { x0: W - 0.6, z0: 1.9, x1: W, z1: 2.8 },
    plan: '#6b5842',
  });

  /* --------------------------------------------------------- bathroom */

  // Grey marble floor + wall skins (jw_marble, 0.8 m tiles).
  ctx.skin('x', 2.695, 0, 3.3, 0, 2.4, -1, 'jw_marble.jpg', 0.8); // bathroom side of partition
  ctx.skin('z', 3.295, 0, 2.7, 0, 2.4, -1, 'jw_marble.jpg', 0.8); // z=3.3 wall bathroom side
  ctx.skin('x', 0.005, 0, 3.3, 0, 2.4, 1, 'jw_marble.jpg', 0.8); // x=0 wall
  ctx.skin('z', 0.005, 0, 2.7, 0, 2.4, 1, 'jw_marble.jpg', 0.8); // z=0 wall in the bathroom

  // Built-in tub 0.8 × 1.72 along x = 0 with a glass screen.
  ctx.place(tubBuiltIn(), 0.45, 1.0, Math.PI / 2, {
    collide: { x0: 0, z0: 0.14, x1: 0.86, z1: 1.86 },
    plan: '#e8e8e8',
  });
  // Glass shower 1.0 × 1.0 at z 1.8–2.8 (glass panel on two sides).
  {
    const glassMat = ctx.materials.glassMat;
    const panelA = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), glassMat);
    panelA.position.set(1.1, 1.0, 1.8);
    panelA.rotation.y = Math.PI / 2;
    panelA.renderOrder = 1;
    ctx.group.add(panelA);
    const panelB = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), glassMat);
    panelB.position.set(1.6, 1.0, 2.8);
    panelB.renderOrder = 1;
    ctx.group.add(panelB);
  }
  // Vessel sink on floating wood shelving against x = 2.7 (z 0.35–1.55).
  ctx.place(vanity(), 2.45, 0.95, -Math.PI / 2, {
    collide: { x0: 2.2, z0: 0.35, x1: 2.7, z1: 1.55 },
    plan: '#6b5842',
  });
  // Lit vanity niche + round stool on the z = 0 wall at x 1.5.
  ctx.light(1.5, 1.9, 0.25, 0.4, 1.2);
  ctx.place(stool(), 1.5, 0.55, 0, { collide: { w: 0.35, d: 0.35 }, plan: '#8a6a45' });
  // WC at (1.3, 2.94), back to the z = 3.3 wall.
  ctx.place(toilet(), 1.3, 2.94, Math.PI, {
    collide: { w: 0.45, d: 0.6 },
    plan: '#e8e8e8',
  });

  /* --------------------------------------------------------- bedroom */

  // Ceiling cove inset 0.45 m over the bedroom.
  ctx.cove(0.45, W - 0.45, 3.75, L - 0.45);

  // Headboard wall (x = W): woven fabric panel 2.2 m centred z 5.95, wood
  // panels 0.5 m on both sides.
  ctx.skin('x', W - 0.004, 4.85, 7.05, 0.45, 2.45, -1, 'jw_fabric.jpg', 1.1);
  ctx.skin('x', W - 0.004, 4.35, 4.85, 0.45, 2.45, -1, 'jw_woodpanel.jpg', 0.5);
  ctx.skin('x', W - 0.004, 7.05, 7.55, 0.45, 2.45, -1, 'jw_woodpanel.jpg', 0.5);

  // King bed, dark grey base, centred z 5.95 against the headboard.
  ctx.place(bed(1.93, 2.03, { base: 0xd8d2c4, runner: 0x7a4a52 }), W - 1.05, 5.95, 0, {
    collide: { x0: W - 2.0, z0: 4.93, x1: W - 0.05, z1: 6.97 },
    plan: '#b9b2a6',
  });
  // Dark grey bed base: swap the bed frame material tint.
  // (bed() builds a dark wood frame; override via traverse below.)
  {
    const bedGroup = ctx.group.children[ctx.group.children.length - 1];
    // The last placed child is the bed group; recolour its frame to dark grey.
    bedGroup.traverse((o) => {
      if (o.isMesh && o.material && o.material.color && o.geometry.type.includes('Box')) {
        const c = o.material.color;
        if (c.getHex() === 0x4e3d2c) o.material = o.material.clone(), o.material.color.set(0x3a3d42);
      }
    });
  }

  // Floating nightstands at z 4.6 and 7.3 with white drum lamps.
  ctx.place(nightstand(), W - 0.35, 4.6, 0, { collide: { x0: W - 0.6, z0: 4.4, x1: W - 0.1, z1: 4.8 }, plan: '#4e3d2c' });
  ctx.place(drumLamp(), W - 0.35, 4.6, 0);
  ctx.place(nightstand(), W - 0.35, 7.3, 0, { collide: { x0: W - 0.6, z0: 7.1, x1: W - 0.1, z1: 7.5 }, plan: '#4e3d2c' });
  ctx.place(drumLamp(), W - 0.35, 7.3, 0);
  // Two wall-wash lights above the bed.
  ctx.light(W - 0.5, 2.35, 5.2, 0.5, 1.4);
  ctx.light(W - 0.5, 2.35, 6.7, 0.5, 1.4);

  // Near-window furniture: black armchair with gold cushion (3.2, 7.85);
  // ottoman (2.35, 7.9); round desk (0.9, 7.6); office chair (1.45, 7.05).
  ctx.place(armchair({ colour: 0x1f2327 }), 3.2, 7.85, Math.PI, {
    collide: { w: 0.9, d: 0.9 },
    plan: '#1f2327',
  });
  {
    // Gold cushion on the armchair.
    const cushion = ctx.group.children[ctx.group.children.length - 1];
    const gold = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.1, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xd9b562, roughness: 1 })
    );
    gold.position.set(0, 0.45, 0.1);
    gold.castShadow = true;
    cushion.add(gold);
  }
  ctx.place(ottoman(), 2.35, 7.9, 0, { collide: { w: 0.6, d: 0.6 }, plan: '#9a5a49' });
  ctx.place(deskRound(), 0.9, 7.6, 0, { collide: { w: 1.1, d: 1.1 }, plan: '#e0e0e0' });
  ctx.place(officeChair(), 1.45, 7.05, Math.PI * 0.9, { collide: { w: 0.5, d: 0.5 }, plan: '#3a3f45' });

  // Opposite the bed (x = 0): 2.4 m floating console + 1.25 m TV, centred z 5.95.
  ctx.place(consoleTable(), 0.35, 5.95, Math.PI / 2, {
    collide: { x0: 0, z0: 4.75, x1: 0.6, z1: 7.15 },
    plan: '#6b5842',
  });
  ctx.place(tv(1.25), 0.12, 5.95, Math.PI / 2, {});
  ctx.light(0.4, 1.6, 5.95, 0.25, 0.8);

  // Downlights in the bedroom + corridor.
  ctx.downlight(1.2, 4.2);
  ctx.downlight(3.1, 4.2);
  ctx.downlight(1.2, 6.9);
  ctx.downlight(3.1, 6.9);
  ctx.downlight(3.2, 1.6);

  // Start position (from the notes): (3.2, 0.6) facing +z.
  ctx.start = { x: 3.2, z: 0.6, yaw: 0 };

  return ctx;
}
