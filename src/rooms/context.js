// Room context: helpers bound to one room (W × L × H from src/data/rooms.js)
// that add meshes to a THREE.Group, record collision rectangles, minimap
// items and day/night-reactive lights. Walls, floors, doors, windows,
// dropped-ceiling coves and wall skins are all built through this.
//
// Anti-flicker rules (notes/room-layouts.md): floor overlays sit 8 mm up
// with polygonOffset; wall skins 4 mm off the wall with polygonOffset; glass
// renderOrder 1; sheers renderOrder 2; the camera using the room uses a
// 0.06 m near plane.

import * as THREE from 'three';
import { onDayNight, isDayMode } from '../ui/dayNight.js';

const WALL_T = 0.1; // wall thickness (m)
const DOOR_H = 2.15; // door opening height
const NIGHT_LIGHTS = []; // shared: every light reacts to day/night

onDayNight((day) => {
  for (const l of NIGHT_LIGHTS) {
    l.light.intensity = day ? l.day : l.night;
  }
});

function applyLightModeNow(entry) {
  entry.light.intensity = isDayMode() ? entry.day : entry.night;
}

export function makeRoomContext(def) {
  const W = def.size3d[0];
  const L = def.size3d[1];
  const H = def.size3d[2];

  const group = new THREE.Group();
  const obstacles = []; // {x0, z0, x1, z1} collision rectangles
  const minimapItems = []; // {x0, z0, x1, z1, colour, kind}
  const doors = []; // hinged doors that react to the player
  const sheers = []; // curtain meshes that can be hidden
  const lights = []; // day/night-reactive entries
  const winLines = []; // [x0, z0, x1, z1] per window, for the minimap

  /* ------------------------------------------------------- materials --- */

  // Softer, warmer PBR: paint walls with a hint of sheen, satin floors,
  // clearer glass, and slightly emissive LED strips for night glow.
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xeae5db, roughness: 0.82, metalness: 0.02 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xd2cabd, roughness: 0.55, metalness: 0.05 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.92 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfd9e8,
    transparent: true,
    opacity: 0.16,
    roughness: 0.03,
    metalness: 0.1,
    envMapIntensity: 1.2,
  });
  glassMat.userData.measureSkip = true; // the measure tool ignores glass
  const curtainMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8d2c4,
    transparent: true,
    opacity: 0.45,
    roughness: 0.95,
    transmission: 0.35,
    side: THREE.DoubleSide,
  });
  curtainMat.userData.measureSkip = true; // and sheers
  const drapeMat = new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.95, side: THREE.DoubleSide });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2e3238, roughness: 0.35, metalness: 0.55 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfff4dd,
    emissive: 0xffedc2,
    emissiveIntensity: 0.9,
    roughness: 0.6,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x555a60, roughness: 1 });

  const texLoader = new THREE.TextureLoader();
  const texCache = new Map();
  function texture(name) {
    if (!texCache.has(name)) {
      const t = texLoader.load(`assets/${name}`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 16; // sharper floor/wall textures at glancing angles
      texCache.set(name, t);
    }
    return texCache.get(name);
  }

  /* ------------------------------------------------------------ add --- */

  function add(mesh, x, y, z, { collide = null, plan = null, kind = null, shadow = true } = {}) {
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (collide) {
      // collide: footprint half-extents around (x, z) OR explicit rect.
      const rect =
        collide.x0 !== undefined
          ? collide
          : { x0: x - collide.w / 2, z0: z - collide.d / 2, x1: x + collide.w / 2, z1: z + collide.d / 2 };
      obstacles.push(rect);
      minimapItems.push({ ...rect, colour: plan || '#8a8f96', kind: kind || 'furniture' });
    }
    return mesh;
  }

  function place(sub, x, z, rotationY = 0, { collide = null, plan = null, kind = null } = {}) {
    sub.position.set(x, 0, z);
    sub.rotation.y = rotationY;
    group.add(sub);
    if (collide) {
      const rect =
        collide.x0 !== undefined
          ? collide
          : { x0: x - collide.w / 2, z0: z - collide.d / 2, x1: x + collide.w / 2, z1: z + collide.d / 2 };
      obstacles.push(rect);
      minimapItems.push({ ...rect, colour: plan || '#8a8f96', kind: kind || 'furniture' });
    }
    return sub;
  }

  /* ----------------------------------------------- floor / ceiling ---- */

  function floor({ texture: texName = null, tileSize = 1 } = {}) {
    const mat = texName
      ? new THREE.MeshStandardMaterial({ map: texture(texName).clone(), roughness: 0.85 })
      : floorMat;
    if (texName) {
      mat.map.repeat.set(W / tileSize, L / tileSize);
      mat.map.needsUpdate = true;
    }
    const f = new THREE.Mesh(new THREE.PlaneGeometry(W, L), mat);
    f.rotation.x = -Math.PI / 2;
    f.position.set(W / 2, 0, L / 2);
    f.receiveShadow = true;
    f.castShadow = false;
    group.add(f);
    return f;
  }

  function ceiling() {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ceilMat);
    c.rotation.x = Math.PI / 2;
    c.position.set(W / 2, H, L / 2);
    c.receiveShadow = true;
    group.add(c);
    // Solid roof above the ceiling: casts shadow so sunlight only enters
    // through the window openings.
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.3, L + 0.6), roofMat);
    roof.position.set(W / 2, H + 0.16, L / 2);
    roof.castShadow = true;
    roof.receiveShadow = false;
    group.add(roof);
    return c;
  }

  /* ------------------------------------------------------------ walls -- */

  function outerWalls({ windowWall = 'zMax', shorten = 0 } = {}) {
    // x = 0 (west), x = W (east), z = 0 (south), z = L (north).
    // One wall may be shortened by `shorten` metres to leave room for a side
    // window (usually the wall meeting the window wall).
    const walls = [
      wallX(0, 0, L), // x = 0
      wallX(W, 0, L), // x = W
      wallZ(0, 0, W), // z = 0
      wallZ(L, 0, W, { skipWindow: windowWall === 'zMax' ? 0 : shorten, windowWall: windowWall === 'zMax' }), // z = L
    ];
    return walls;
  }

  // Wall running along Z at fixed x (an "X wall"). gaps: [{from, to}]
  function wallX(x, from, to, { gaps = [] } = {}) {
    return buildWall('z', x, from, to, gaps);
  }

  // Wall running along X at fixed z (a "Z wall").
  function wallZ(z, from, to, { gaps = [] } = {}) {
    return buildWall('x', z, from, to, gaps);
  }

  function buildWall(axis, at, from, to, gaps = []) {
    // Sort gaps; build wall segments between them; each gap above DOOR_H
    // gets a header.
    const segs = [];
    const sorted = [...gaps].sort((a, b) => a.from - b.from);
    let cursor = from;
    for (const g of sorted) {
      if (g.from > cursor) segs.push({ from: cursor, to: g.from });
      cursor = g.to;
    }
    if (cursor < to) segs.push({ from: cursor, to: to });

    const wallParts = new THREE.Group();
    for (const seg of segs) {
      const len = seg.to - seg.from;
      if (len <= 0.01) continue;
      const geo =
        axis === 'z' ? new THREE.BoxGeometry(WALL_T, H, len) : new THREE.BoxGeometry(len, H, WALL_T);
      const m = new THREE.Mesh(geo, wallMat);
      const mid = (seg.from + seg.to) / 2;
      if (axis === 'z') m.position.set(at, H / 2, mid);
      else m.position.set(mid, H / 2, at);
      m.castShadow = true;
      m.receiveShadow = true;
      wallParts.add(m);
    }
    // Headers above door-height gaps.
    for (const g of sorted) {
      const len = g.to - g.from;
      if (len <= 0.01) continue;
      const h = H - DOOR_H;
      if (h <= 0.01) continue;
      const geo =
        axis === 'z' ? new THREE.BoxGeometry(WALL_T, h, len) : new THREE.BoxGeometry(len, h, WALL_T);
      const m = new THREE.Mesh(geo, wallMat);
      const mid = (g.from + g.to) / 2;
      if (axis === 'z') m.position.set(at, DOOR_H + h / 2, mid);
      else m.position.set(mid, DOOR_H + h / 2, at);
      m.castShadow = true;
      wallParts.add(m);
    }
    group.add(wallParts);
    return wallParts;
  }

  /* ------------------------------------------------------------ doors -- */

  // Hinged door in a wall. axis 'z' = door in an X wall (panel runs along Z);
  // wallAt = the wall's x; from/to = the gap extent along the wall; swingSide
  // -1/+1 chooses which way the panel swings.
  // opts.reverse: swing the other way (e.g. into a bathroom on the −x side
  // instead of out into the corridor).
  function doorAt(axis, wallAt, from, to, swingSide = 1, { reverse = false } = {}) {
    const width = to - from;
    const hinge = new THREE.Group();
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x7a5c3a, roughness: 0.6 });
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'z' ? 0.05 : width, DOOR_H - 0.02, axis === 'z' ? width : 0.05),
      panelMat
    );
    // Panel hangs from the hinge edge, extending along +swingSide.
    if (axis === 'z') panel.position.set(0, DOOR_H / 2, (width / 2) * swingSide);
    else panel.position.set((width / 2) * swingSide, DOOR_H / 2, 0);
    panel.castShadow = true;
    hinge.add(panel);

    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9b562, roughness: 0.25, metalness: 0.8 })
    );
    if (axis === 'z') knob.position.set(0.04, 1.05, width * swingSide - 0.09 * swingSide);
    else knob.position.set(width * swingSide - 0.09 * swingSide, 1.05, 0.04);
    hinge.add(knob);

    // Hinge stands at the gap start, on the wall line.
    if (axis === 'z') hinge.position.set(wallAt, 0, from);
    else hinge.position.set(from, 0, wallAt);

    const entry = {
      hinge,
      angle: 0,
      target: 0,
      axis,
      wallAt,
      from,
      to,
      swingSide,
      openDir: reverse ? -1 : 1,
    };
    doors.push(entry);
    group.add(hinge);
    return entry;
  }

  function updateDoors(playerPos, dt) {
    for (const d of doors) {
      // Distance from the player to the door centre.
      // d.cx: set when the room is mirrored (the hinge position is local).
      const cx = d.cx ?? (d.axis === 'z' ? d.hinge.position.x : (d.from + d.to) / 2);
      const cz = d.axis === 'z' ? (d.from + d.to) / 2 : d.hinge.position.z;
      const dist = Math.hypot(playerPos.x - cx, playerPos.z - cz);
      d.target = dist < 1.5 ? (Math.PI / 2.2) * d.swingSide * (d.openDir ?? 1) : 0;
      // Smooth swing.
      d.angle += (d.target - d.angle) * Math.min(dt * 6, 1);
      d.hinge.rotation.y = d.angle;
    }
  }

  /* ---------------------------------------------------------- windows -- */

  // Floor-to-ceiling window in a Z wall (runs along X) at z.
  function windowZ(z, from, to, { facing = 1 } = {}) {
    winLines.push([from, z, to, z]);
    const width = to - from;
    const cx = (from + to) / 2;

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, H - 0.12), glassMat);
    glass.position.set(cx, H / 2, z - facing * (WALL_T / 2 + 0.005));
    glass.renderOrder = 1;
    group.add(glass);

    // Mullions: outer frame + verticals every ~1.2 m.
    const frame = new THREE.Group();
    const t = 0.06;
    const top = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, t, t), frameMat);
    top.position.set(cx, H - 0.09, z);
    const bottom = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, t, t), frameMat);
    bottom.position.set(cx, 0.05, z);
    frame.add(top, bottom);
    const nDiv = Math.max(1, Math.round(width / 1.2));
    for (let i = 0; i <= nDiv; i++) {
      // Skip the outer edges when the neighbouring window provides one —
      // a simple guard: no duplicate mullions at from/to if flagged shared.
      const x = from + (width * i) / nDiv;
      if ((i === 0 && windowZ._skipLeft) || (i === nDiv && windowZ._skipRight)) continue;
      const mull = new THREE.Mesh(new THREE.BoxGeometry(t, H, t), frameMat);
      mull.position.set(x, H / 2, z);
      frame.add(mull);
    }
    group.add(frame);

    curtains(z, from, to, facing, 'z');
  }

  // Window in an X wall (runs along Z) at x.
  function windowX(x, from, to, { facing = 1 } = {}) {
    winLines.push([x, from, x, to]);
    const width = to - from;
    const cz = (from + to) / 2;

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, H - 0.12), glassMat);
    glass.rotation.y = Math.PI / 2;
    glass.position.set(x - facing * (WALL_T / 2 + 0.005), H / 2, cz);
    glass.renderOrder = 1;
    group.add(glass);

    const frame = new THREE.Group();
    const t = 0.06;
    const top = new THREE.Mesh(new THREE.BoxGeometry(t, t, width + 0.1), frameMat);
    top.position.set(x, H - 0.09, cz);
    const bottom = new THREE.Mesh(new THREE.BoxGeometry(t, t, width + 0.1), frameMat);
    bottom.position.set(x, 0.05, cz);
    frame.add(top, bottom);
    const nDiv = Math.max(1, Math.round(width / 1.2));
    for (let i = 0; i <= nDiv; i++) {
      const z = from + (width * i) / nDiv;
      if ((i === 0 && windowX._skipLeft) || (i === nDiv && windowX._skipRight)) continue;
      const mull = new THREE.Mesh(new THREE.BoxGeometry(t, H, t), frameMat);
      mull.position.set(x, H / 2, z);
      frame.add(mull);
    }
    group.add(frame);

    curtains(x, from, to, facing, 'x');
  }

  function curtains(at, from, to, facing, axis) {
    const width = to - from;
    const c = (from + to) / 2;

    // Sheer: semi-transparent, hides with a setting, renderOrder 2.
    const sheer = new THREE.Mesh(new THREE.PlaneGeometry(width, H - 0.15), curtainMat);
    sheer.renderOrder = 2;
    if (axis === 'z') sheer.position.set(c, H / 2, at - facing * 0.16);
    else {
      sheer.rotation.y = Math.PI / 2;
      sheer.position.set(at - facing * 0.16, H / 2, c);
    }
    group.add(sheer);
    sheers.push(sheer);

    // Two dark drapes at the ends (they collide).
    const drapeW = Math.min(0.6, width / 3);
    for (const s of [-1, 1]) {
      const drape = new THREE.Mesh(new THREE.BoxGeometry(axis === 'z' ? drapeW : 0.05, H - 0.1, axis === 'z' ? 0.05 : drapeW), drapeMat);
      const off = (width / 2 - drapeW / 2) * s;
      if (axis === 'z') drape.position.set(c + off, H / 2, at - facing * 0.24);
      else drape.position.set(at - facing * 0.24, H / 2, c + off);
      drape.castShadow = true;
      group.add(drape);
      const rect =
        axis === 'z'
          ? { x0: c + off - drapeW / 2, z0: at - 0.15, x1: c + off + drapeW / 2, z1: at + 0.05 }
          : { x0: at - 0.15, z0: c + off - drapeW / 2, x1: at + 0.05, z1: c + off + drapeW / 2 };
      obstacles.push(rect);
      minimapItems.push({ ...rect, colour: '#4a4f56', kind: 'curtain' });
    }
  }

  /* ------------------------------------------------------------- cove -- */

  // Dropped ceiling border with a glowing LED strip.
  function cove(x0, x1, z0, z1) {
    const dropMat = new THREE.MeshStandardMaterial({ color: 0xeceae4, roughness: 0.9 });
    const drop = 0.18;
    const border = 0.25;
    // Border ring under the main ceiling.
    const ring = new THREE.Group();
    const w = x1 - x0;
    const d = z1 - z0;
    const strips = [
      new THREE.Mesh(new THREE.BoxGeometry(w, drop, border), dropMat),
      new THREE.Mesh(new THREE.BoxGeometry(w, drop, border), dropMat),
      new THREE.Mesh(new THREE.BoxGeometry(border, drop, d), dropMat),
      new THREE.Mesh(new THREE.BoxGeometry(border, drop, d), dropMat),
    ];
    strips[0].position.set((x0 + x1) / 2, H - drop / 2, z0 + border / 2);
    strips[1].position.set((x0 + x1) / 2, H - drop / 2, z1 - border / 2);
    strips[2].position.set(x0 + border / 2, H - drop / 2, (z0 + z1) / 2);
    strips[3].position.set(x1 - border / 2, H - drop / 2, (z0 + z1) / 2);
    ring.add(...strips);
    group.add(ring);

    // LED strip just inside the ring, facing down, emissive.
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.1, 0.02, d - 0.1),
      glowMat
    );
    led.position.set((x0 + x1) / 2, H - drop + 0.01, (z0 + z1) / 2);
    group.add(led);
    return led;
  }

  /* ----------------------------------------------------------- lights -- */

  function light(x, y, z, dayIntensity = 0.6, nightIntensity = 1.6, color = 0xffe6bf) {
    const l = new THREE.PointLight(color, dayIntensity, 9, 2);
    l.position.set(x, y, z);
    l.castShadow = false;
    group.add(l);
    const entry = { light: l, day: dayIntensity, night: nightIntensity };
    NIGHT_LIGHTS.push(entry);
    lights.push(entry);
    applyLightModeNow(entry);
    return l;
  }

  function downlight(x, z) {
    return light(x, H - 0.25, z, 0.35, 1.1, 0xfff2d8);
  }

  /* ------------------------------------------------------------ skins -- */

  // Textured plane 4 mm in front of a wall face, repeat = size / tileSize.
  // axis: which wall the skin is on; facing: +1 or -1 (which side is room-side).
  function skin(axis, position, from, to, yBottom = 0, yTop = H, facing = 1, textureName = 'jw_carpet.jpg', tileSizeMetres = 1) {
    const w = to - from;
    const h = yTop - yBottom;
    const map = texture(textureName).clone();
    map.repeat.set(w / tileSizeMetres, h / tileSizeMetres);
    map.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({
      map,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    const cy = (yBottom + yTop) / 2;
    if (axis === 'z') {
      // skin on a Z wall (runs along X), room side offset by facing.
      plane.position.set((from + to) / 2, cy, position + facing * 0.004);
      // PlaneGeometry faces +z: turn it round when the room side is -z.
      if (facing < 0) plane.rotation.y = Math.PI;
    } else {
      // skin on an X wall (runs along Z).
      plane.rotation.y = (Math.PI / 2) * facing;
      plane.position.set(position + facing * 0.004, cy, (from + to) / 2);
    }
    plane.receiveShadow = true;
    plane.castShadow = false;
    group.add(plane);
    return plane;
  }

  // Same as skin, but stops for door gaps (list of {from, to}).
  function skinRun(axis, position, from, to, yBottom, yTop, facing, textureName, tileSizeMetres, gaps = []) {
    const sorted = [...gaps].sort((a, b) => a.from - b.from);
    let cursor = from;
    const planes = [];
    for (const g of sorted) {
      if (g.from > cursor) {
        planes.push(skin(axis, position, cursor, g.from, yBottom, yTop, facing, textureName, tileSizeMetres));
      }
      cursor = g.to;
    }
    if (cursor < to) {
      planes.push(skin(axis, position, cursor, to, yBottom, yTop, facing, textureName, tileSizeMetres));
    }
    return planes;
  }

  /* ------------------------------------------------------------- API --- */

  return {
    W,
    L,
    H,
    group,
    obstacles,
    minimapItems,
    sheers,
    lights,
    winLines,
    doors,
    add,
    place,
    floor,
    ceiling,
    outerWalls,
    wallX,
    wallZ,
    doorAt,
    updateDoors,
    windowZ,
    windowX,
    cove,
    light,
    downlight,
    skin,
    skinRun,
    materials: { wallMat, floorMat, ceilMat, glassMat, curtainMat, drapeMat, frameMat, glowMat },
  };
}
