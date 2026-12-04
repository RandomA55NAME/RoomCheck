// Paris · Eiffel Tower city stage: the Seine with Pont d'Iéna, the Eiffel
// Tower (gold-lit at night), the Champ de Mars, the Trocadéro across the
// river, cream Haussmann blocks with zinc roofs, and Pullman Paris Tour
// Eiffel by the river. Same look and API as the Penang stage.
//
// Positions come from real GPS (metres from the hotel, x = east, z = south)
// and are approximate; the Seine is drawn as one straight reach.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTween, easeInOutCubic } from '../tween.js';
import { flyToObject, flyCamera } from './flyTo.js';
import { cityMat } from './cityMaterial.js';
import { hotels } from '../data/hotels.js';
import { onDayNight, isDayMode } from '../ui/dayNight.js';

const LAT0 = 48.855976; // Pullman Paris Tour Eiffel (official GPS)
const LON0 = 2.293221;
export function parisToXZ(lat, lon) {
  return {
    x: (lon - LON0) * 111320 * Math.cos((LAT0 * Math.PI) / 180),
    z: -(lat - LAT0) * 110574,
  };
}

const TOWER = parisToXZ(48.85837, 2.29448); // Eiffel Tower ≈ (92, -265)
const TROCA = parisToXZ(48.8616, 2.2893); // Trocadéro gardens

// The Seine as a straight reach from Pont de Bir-Hakeim toward Pont de
// l'Alma. U = flow direction; riverDist < 0 on the hotel / tower bank.
const RIV_A = parisToXZ(48.8556, 2.2876);
const RIV_B = parisToXZ(48.8638, 2.3017);
const U = new THREE.Vector2(RIV_B.x - RIV_A.x, RIV_B.z - RIV_A.z).normalize();
const RIVER_SHIFT = 68; // centre line nudged off the tower so its legs stay dry
const RIVER_W = 130;
const riverDist = (x, z) => (x - RIV_A.x) * U.y - (z - RIV_A.z) * U.x - RIVER_SHIFT;
const RIVER_YAW = Math.atan2(-U.y, U.x); // rotateY that lays local +x along U

// Champ de Mars axis: from the tower toward the École Militaire.
const ECOLE = parisToXZ(48.8505, 2.3054);
const V = new THREE.Vector2(ECOLE.x - TOWER.x, ECOLE.z - TOWER.z).normalize();
const CHAMP_YAW = Math.atan2(-V.y, V.x);

const HOTEL = { x: 0, z: 0 };

export function createParisStage({ renderer, toast, onSelectHotel }) {
  const scene = new THREE.Scene();
  const DAY_BG = new THREE.Color(0xa9cdf0);
  const NIGHT_BG = new THREE.Color(0x0a1022);
  scene.background = DAY_BG.clone();
  scene.fog = new THREE.Fog(DAY_BG.clone(), 900, 3200);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 1, 6000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 90;
  controls.maxDistance = 3200;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;

  /* ------------------------------------------------------------- lights */
  const hemi = new THREE.HemisphereLight(0xeaf2ff, 0xb8b09c, 0.9);
  const sun = new THREE.DirectionalLight(0xfff0d6, 1.9);
  sun.position.set(-500, 900, 600);
  scene.add(hemi, sun);

  /* ------------------------------------------------ ground, river, park */
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 1 });
  const riverMat = new THREE.MeshStandardMaterial({ color: 0x4f7f9c, roughness: 0.2, metalness: 0.25 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x7fa35f, roughness: 1 });
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x8f9096, roughness: 1 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcfc6b0, roughness: 0.9 });
  const nightMats = [
    { mat: groundMat, day: 0xd8d4cc, night: 0x1c2130 },
    { mat: riverMat, day: 0x4f7f9c, night: 0x070c18 },
    { mat: grassMat, day: 0x7fa35f, night: 0x16241a },
    { mat: roadMat, day: 0x8f9096, night: 0x141a26 },
    { mat: stoneMat, day: 0xcfc6b0, night: 0x3a3830 },
  ];

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // A flat strip lying along direction yaw, centred at (cx, cz).
  function strip(len, wid, mat, cx, cz, yaw, y) {
    const geo = new THREE.PlaneGeometry(len, wid);
    geo.rotateX(-Math.PI / 2);
    geo.rotateY(yaw);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(cx, y, cz);
    scene.add(m);
    return m;
  }
  // Point on the river centre line nearest the hotel, then the strips.
  const n = new THREE.Vector2(U.y, -U.x); // direction in which riverDist grows
  const d0 = riverDist(0, 0);
  const rc = { x: -n.x * d0, z: -n.y * d0 };
  strip(5000, RIVER_W, riverMat, rc.x, rc.z, RIVER_YAW, 0.1);
  for (const side of [-1, 1]) {
    // Quais (riverside roads) on both banks.
    const off = side * (RIVER_W / 2 + 14);
    strip(5000, 18, roadMat, rc.x + n.x * off, rc.z + n.y * off, RIVER_YAW, 0.12);
  }

  // Champ de Mars: long lawn from the tower to the École Militaire.
  const CHAMP_LEN = 900;
  const CHAMP_W = 230;
  const champC = { x: TOWER.x + V.x * (CHAMP_LEN / 2 + 70), z: TOWER.z + V.y * (CHAMP_LEN / 2 + 70) };
  strip(CHAMP_LEN, CHAMP_W, grassMat, champC.x, champC.z, CHAMP_YAW, 0.13);
  // Trocadéro gardens across the river.
  strip(260, 200, grassMat, TROCA.x + 60, TROCA.z + 60, CHAMP_YAW, 0.13);

  // Pont d'Iéna: from the tower straight across the river to the Trocadéro.
  {
    const dE = riverDist(TOWER.x, TOWER.z);
    const dT = riverDist(TROCA.x, TROCA.z);
    const t = dE / (dE - dT);
    const bx = TOWER.x + (TROCA.x - TOWER.x) * t;
    const bz = TOWER.z + (TROCA.z - TOWER.z) * t;
    const yaw = Math.atan2(-(TROCA.z - TOWER.z), TROCA.x - TOWER.x);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(RIVER_W + 60, 4, 35), stoneMat);
    bridge.position.set(bx, 3, bz);
    bridge.rotation.y = yaw;
    scene.add(bridge);
  }

  /* ------------------------------------------------------ street lights */
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffd898, emissive: 0xffc766, emissiveIntensity: 0, roughness: 0.4 });
  {
    const poleGeo = new THREE.CylinderGeometry(0.35, 0.45, 9, 6);
    poleGeo.translate(0, 4.5, 0);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3e4246, roughness: 0.8 });
    const bulbGeo = new THREE.SphereGeometry(1.2, 8, 6);
    for (const side of [-1, 1]) {
      const off = side * (RIVER_W / 2 + 26);
      for (let t = -2200; t <= 2200; t += 90) {
        const x = rc.x + U.x * t + n.x * off;
        const z = rc.z + U.y * t + n.y * off;
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.set(x, 0, z);
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.set(x, 9.4, z);
        scene.add(pole, bulb);
      }
    }
  }

  /* --------------------------------------------------- Haussmann blocks */
  // A dense street grid aligned with the Champ de Mars, like the real 7th and
  // 16th arrondissements: every block is packed with 6–8 storey stone
  // buildings (varied widths + cornice heights, zinc mansard roofs), cut by
  // streets, with tree-lined boulevards. Grid coords: a = along the Champ de
  // Mars axis (V), b = across it.
  const champAlong = (x, z) => (x - champC.x) * V.x + (z - champC.z) * V.y;
  const champAcross = (x, z) => (x - champC.x) * V.y - (z - champC.z) * V.x;
  const abToXZ = (a, b) => ({ x: a * V.x + b * V.y, z: a * V.y - b * V.x });
  const PA = 118; // grid pitch along V (block + street)
  const PB = 92; // grid pitch across V
  const STREET = 16;
  const REACH = 1650; // blocks out to here; the fog takes over beyond
  // Ground kept free of buildings: river + quais, Champ de Mars, tower, Trocadéro, hotel.
  const freeAt = (x, z, r) =>
    Math.abs(riverDist(x, z)) < RIVER_W / 2 + 34 + r ||
    (Math.abs(champAlong(x, z)) < CHAMP_LEN / 2 + 30 && Math.abs(champAcross(x, z)) < CHAMP_W / 2 + 22 + r) ||
    Math.hypot(x - TOWER.x, z - TOWER.z) < 140 + r ||
    Math.hypot(x - TROCA.x - 60, z - TROCA.z - 60) < 220 + r ||
    Math.hypot(x - HOTEL.x, z - HOTEL.z) < 62 + r;
  let rnd = 20251204; // seeded, so the city looks the same on every visit
  const rand = () => ((rnd = (rnd * 1664525 + 1013904223) >>> 0) / 4294967296);
  {
    const MAX = 4200;
    const STONE = [0xe8dcc4, 0xe2d5bb, 0xede3cf, 0xd9cdb3, 0xe5dac6, 0xdcd2bf, 0xf0e6d2, 0xd3c6ab];
    const bodyGeo = new THREE.BoxGeometry(1, 1, 1);
    bodyGeo.translate(0, 0.5, 0);
    const bodies = new THREE.InstancedMesh(bodyGeo, cityMat(0xffffff, { win: 1, roughness: 0.85 }), MAX);
    // Grey-blue zinc mansard roofs on top of each building.
    const roofGeo = new THREE.CylinderGeometry(0.42, 0.62, 1, 4, 1);
    roofGeo.rotateY(Math.PI / 4);
    roofGeo.translate(0, 0.5, 0);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x6f7a86, roughness: 0.6, metalness: 0.2 });
    nightMats.push({ mat: roofMat, day: 0x6f7a86, night: 0x242a34 });
    const roofs = new THREE.InstancedMesh(roofGeo, roofMat, MAX);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), CHAMP_YAW);
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const color = new THREE.Color();
    let placed = 0;
    const put = (a, b, w, d, h) => {
      const { x, z } = abToXZ(a, b);
      if (placed >= MAX || freeAt(x, z, Math.max(w, d) * 0.5)) return;
      pos.set(x, 0, z);
      scale.set(w, h, d);
      m.compose(pos, q, scale);
      bodies.setMatrixAt(placed, m);
      color.setHex(STONE[Math.floor(rand() * STONE.length)]);
      bodies.setColorAt(placed, color);
      pos.set(x, h, z);
      scale.set(w * 0.98, 4 + rand() * 3, d * 0.98);
      m.compose(pos, q, scale);
      roofs.setMatrixAt(placed, m);
      placed++;
    };
    const nA = Math.ceil(REACH / PA);
    const nB = Math.ceil(REACH / PB);
    for (let i = -nA; i < nA; i++) {
      for (let j = -nB; j < nB; j++) {
        const a0 = i * PA + STREET / 2;
        const b0 = j * PB + STREET / 2;
        const ca = a0 + (PA - STREET) / 2;
        const cb = b0 + (PB - STREET) / 2;
        const c = abToXZ(ca, cb);
        if (Math.hypot(c.x, c.z) > REACH) continue;
        if (rand() < 0.04) continue; // the odd square / courtyard garden
        // Two rows of buildings back to back (front + back of the block),
        // each row split into 2–4 frontages of different widths and heights.
        const BA = PA - STREET;
        const BB = PB - STREET;
        for (const row of [0, 1]) {
          const n = 2 + Math.floor(rand() * 3);
          let a = a0;
          for (let k = 0; k < n; k++) {
            const w = k === n - 1 ? a0 + BA - a : (BA / n) * (0.75 + rand() * 0.5);
            const d = BB / 2 - rand() * 4;
            const h = 19 + rand() * 7 + (rand() < 0.06 ? 8 : 0); // cornice line, a few taller
            put(a + w / 2, b0 + (row ? BB - d / 2 : d / 2), w - 0.6, d, h);
            a += w;
          }
        }
      }
    }
    bodies.count = placed;
    roofs.count = placed;
    bodies.instanceMatrix.needsUpdate = true;
    roofs.instanceMatrix.needsUpdate = true;
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
    scene.add(bodies, roofs);
  }

  /* ----------------------------------------- streets + boulevard trees */
  // Asphalt streets on the grid lines (under the river / lawns, which sit
  // slightly higher), and plane trees along every third street.
  const streetLines = []; // { o: {x,z}, dir: {x,z} } — also the car routes
  {
    const nA = Math.ceil(REACH / PA) + 1;
    const nB = Math.ceil(REACH / PB) + 1;
    const yawB = CHAMP_YAW + Math.PI / 2;
    for (let i = -nA; i <= nA; i++) {
      const o = abToXZ(i * PA, 0);
      strip(REACH * 2.2, STREET, roadMat, o.x, o.z, yawB, 0.05);
      streetLines.push({ o, dir: abToXZ(0, 1), major: i % 3 === 0 });
    }
    for (let j = -nB; j <= nB; j++) {
      const o = abToXZ(0, j * PB);
      strip(REACH * 2.2, STREET, roadMat, o.x, o.z, CHAMP_YAW, 0.05);
      streetLines.push({ o, dir: abToXZ(1, 0), major: j % 3 === 0 });
    }
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x5e8a4a, roughness: 1 });
    nightMats.push({ mat: leafMat, day: 0x5e8a4a, night: 0x15241a });
    const treeGeo = new THREE.SphereGeometry(4.2, 7, 5);
    treeGeo.scale(1, 1.15, 1);
    treeGeo.translate(0, 7, 0);
    const pts = [];
    for (const L of streetLines) {
      if (!L.major) continue;
      for (let t = -REACH; t <= REACH; t += 15) {
        for (const side of [-1, 1]) {
          const x = L.o.x + L.dir.x * t + L.dir.z * side * (STREET / 2 + 1.5);
          const z = L.o.z + L.dir.z * t - L.dir.x * side * (STREET / 2 + 1.5);
          if (Math.hypot(x, z) > REACH || freeAt(x, z, 2)) continue;
          pts.push(x, z);
        }
      }
    }
    // Rows of trees along both long sides of the Champ de Mars, too.
    for (let t = -CHAMP_LEN / 2; t <= CHAMP_LEN / 2; t += 14) {
      for (const side of [-1, 1]) {
        const p = { a: t, b: side * (CHAMP_W / 2 + 8) };
        pts.push(champC.x + p.a * V.x + p.b * V.y, champC.z + p.a * V.y - p.b * V.x);
      }
    }
    const trees = new THREE.InstancedMesh(treeGeo, leafMat, pts.length / 2);
    const tm = new THREE.Matrix4();
    for (let k = 0; k < pts.length / 2; k++) {
      const s = 0.85 + rand() * 0.35;
      tm.makeScale(s, s, s).setPosition(pts[2 * k], 0, pts[2 * k + 1]);
      trees.setMatrixAt(k, tm);
    }
    scene.add(trees);
  }

  /* -------------------------------------------------- traffic + boats */
  // Stylised cars (scaled up so they read from the city view) flowing along
  // both quais and the boulevards, and bateaux-mouches on the Seine. At
  // night every car and boat carries a warm light.
  const movers = []; // { mesh index, o, dir, t, speed, len, hideOff }
  const CARS = 260;
  const carGeo = new THREE.BoxGeometry(8, 3.2, 3.8);
  carGeo.translate(0, 1.8, 0);
  const carMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.3 });
  const cars = new THREE.InstancedMesh(carGeo, carMat, CARS);
  const lampGeo = new THREE.BoxGeometry(9, 1.2, 4.2);
  lampGeo.translate(0, 2.2, 0);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const carLamps = new THREE.InstancedMesh(lampGeo, lampMat, CARS);
  carLamps.visible = false;
  const BOATS = 7;
  const boatGeo = new THREE.BoxGeometry(34, 3, 8);
  boatGeo.translate(0, 1.6, 0);
  const deckGeo = new THREE.BoxGeometry(24, 2.6, 6.4);
  deckGeo.translate(0, 4.4, 0);
  const boatMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.5 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x9fb8c8, roughness: 0.15, metalness: 0.4, emissive: 0xffd27a, emissiveIntensity: 0 });
  const boats = new THREE.InstancedMesh(boatGeo, boatMat, BOATS);
  const decks = new THREE.InstancedMesh(deckGeo, deckMat, BOATS);
  scene.add(cars, carLamps, boats, decks);
  {
    const CAR_COLS = [0xf2f2f2, 0x1d1f24, 0x8a9099, 0xb8bec6, 0x2f4f7f, 0x8c1d22, 0xd8c9a8, 0x3c5a45];
    const col = new THREE.Color();
    const quai = (off) => ({ o: { x: rc.x + n.x * off, z: rc.z + n.y * off }, dir: { x: U.x, z: U.y }, len: 2200, road: true });
    const routes = [];
    for (const side of [-1, 1]) {
      // two lanes per quai, opposite directions
      routes.push({ ...quai(side * (RIVER_W / 2 + 11)), w: 3 }, { ...quai(side * (RIVER_W / 2 + 17)), w: 3, back: true });
    }
    for (const L of streetLines) if (L.major) routes.push({ o: L.o, dir: L.dir, len: REACH, road: false, w: 1 }, { o: { x: L.o.x + L.dir.z * 4, z: L.o.z - L.dir.x * 4 }, dir: L.dir, len: REACH, road: false, w: 1, back: true });
    const wsum = routes.reduce((s, r) => s + r.w, 0);
    for (let k = 0; k < CARS; k++) {
      let pick = rand() * wsum;
      let r = routes[0];
      for (const x of routes) if ((pick -= x.w) < 0) { r = x; break; }
      movers.push({ kind: 'car', k, o: r.o, dir: r.dir, len: r.len, check: !r.road, sgn: r.back ? -1 : 1, t: (rand() * 2 - 1) * r.len, speed: 14 + rand() * 10 });
      col.setHex(CAR_COLS[Math.floor(rand() * CAR_COLS.length)]);
      cars.setColorAt(k, col);
    }
    for (let k = 0; k < BOATS; k++) {
      const off = (k % 2 ? 1 : -1) * 22;
      movers.push({ kind: 'boat', k, o: { x: rc.x + n.x * off, z: rc.z + n.y * off }, dir: { x: U.x, z: U.y }, len: 2000, check: false, sgn: k % 2 ? -1 : 1, t: (rand() * 2 - 1) * 2000, speed: 5 + rand() * 2 });
    }
    cars.instanceColor.needsUpdate = true;
  }
  const mvM = new THREE.Matrix4();
  const mvQ = new THREE.Quaternion();
  const mvP = new THREE.Vector3();
  const mvS = new THREE.Vector3();
  const Y_AXIS = new THREE.Vector3(0, 1, 0);
  function moveTraffic(dt) {
    for (const v of movers) {
      v.t += v.sgn * v.speed * dt;
      if (v.t > v.len) v.t -= 2 * v.len;
      if (v.t < -v.len) v.t += 2 * v.len;
      const x = v.o.x + v.dir.x * v.t;
      const z = v.o.z + v.dir.z * v.t;
      // Boulevard cars dip out of sight where the street meets the river,
      // the Champ de Mars or the tower (as if turning off).
      const hide = v.check && (Math.hypot(x, z) > REACH || freeAt(x, z, 0));
      mvP.set(x, 0, z);
      mvQ.setFromAxisAngle(Y_AXIS, Math.atan2(-v.dir.z * v.sgn, v.dir.x * v.sgn));
      mvS.setScalar(hide ? 0 : 1);
      mvM.compose(mvP, mvQ, mvS);
      if (v.kind === 'car') {
        cars.setMatrixAt(v.k, mvM);
        carLamps.setMatrixAt(v.k, mvM);
      } else {
        boats.setMatrixAt(v.k, mvM);
        decks.setMatrixAt(v.k, mvM);
      }
    }
    cars.instanceMatrix.needsUpdate = true;
    carLamps.instanceMatrix.needsUpdate = true;
    boats.instanceMatrix.needsUpdate = true;
    decks.instanceMatrix.needsUpdate = true;
  }
  moveTraffic(0);

  /* ------------------------------------------------------------- labels */
  const labelAnchors = [];
  function addLabel(x, y, z, name) {
    const el = document.createElement('div');
    el.className = 'city-label';
    const span = document.createElement('span');
    span.className = 'city-label-name';
    span.textContent = name;
    el.appendChild(span);
    labelAnchors.push({ x, y, z, el });
  }

  /* ---------------------------------------------------- Eiffel Tower */
  // 330 m wrought-iron tower: four splayed legs with arches, platforms at
  // 57, 115 and 276 m, tapering to the antenna. Gold-lit at night.
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x6d5841, roughness: 0.75, metalness: 0.35, emissive: 0xffb347, emissiveIntensity: 0 });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x3e3226, transparent: true, opacity: 0.55 });
  {
    const tower = new THREE.Group();
    const add = (geo, x, y, z) => {
      const mesh = new THREE.Mesh(geo, ironMat);
      mesh.position.set(x, y, z);
      tower.add(mesh);
      const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat);
      lines.position.copy(mesh.position);
      lines.quaternion.copy(mesh.quaternion);
      tower.add(lines);
      return mesh;
    };
    // Square frustum (4-sided cylinder turned 45°) between two heights.
    const frustum = (y0, y1, w0, w1) => {
      const g = new THREE.CylinderGeometry((w1 / 2) * Math.SQRT2, (w0 / 2) * Math.SQRT2, y1 - y0, 4, 3, true);
      g.rotateY(Math.PI / 4);
      add(g, 0, (y0 + y1) / 2, 0);
    };
    // Legs: from the ground corners up to the first platform.
    const up = new THREE.Vector3(0, 1, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const a = new THREE.Vector3(sx * 52, 0, sz * 52);
        const b = new THREE.Vector3(sx * 25, 57, sz * 25);
        const dir = b.clone().sub(a);
        const g = new THREE.CylinderGeometry(7, 11, dir.length(), 4, 3, false);
        g.rotateY(Math.PI / 4);
        const leg = add(g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        leg.quaternion.setFromUnitVectors(up, dir.normalize());
        tower.children[tower.children.length - 1].quaternion.copy(leg.quaternion);
      }
    }
    // The four arches between the legs.
    for (let i = 0; i < 4; i++) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(40, 2.2, 6, 24, Math.PI), ironMat);
      const ang = (i * Math.PI) / 2;
      arch.position.set(Math.sin(ang) * 40, 17, Math.cos(ang) * 40);
      arch.rotation.y = ang;
      tower.add(arch);
    }
    add(new THREE.BoxGeometry(72, 5, 72), 0, 57, 0); // 1st floor
    frustum(59, 115, 52, 34);
    add(new THREE.BoxGeometry(42, 4, 42), 0, 115, 0); // 2nd floor
    frustum(117, 276, 30, 8);
    add(new THREE.BoxGeometry(14, 5, 14), 0, 276, 0); // top
    add(new THREE.CylinderGeometry(0.8, 2.2, 52, 6), 0, 304, 0); // antenna
    tower.position.set(TOWER.x, 0, TOWER.z);
    tower.rotation.y = CHAMP_YAW;
    scene.add(tower);
    addLabel(TOWER.x, 345, TOWER.z, 'Eiffel Tower');
  }

  // Trocadéro: the two curved wings of the Palais de Chaillot.
  {
    const wingMat = cityMat(0xe9e0cc, { win: 0, roughness: 0.85 });
    const yawT = Math.atan2(-(TOWER.z - TROCA.z), TOWER.x - TROCA.x);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(190, 26, 28), wingMat);
      const side = new THREE.Vector2(Math.sin(yawT), Math.cos(yawT)).multiplyScalar(s * 115);
      wing.position.set(TROCA.x - 40 * Math.cos(yawT) + side.x, 13, TROCA.z + 40 * Math.sin(yawT) + side.y);
      wing.rotation.y = yawT + Math.PI / 2 + s * 0.35;
      scene.add(wing);
    }
    addLabel(TROCA.x, 60, TROCA.z, 'Trocadéro');
  }
  addLabel(champC.x, 30, champC.z, 'Champ de Mars');
  addLabel(rc.x + U.x * 600, 20, rc.z + U.y * 600, 'Seine');

  let hotelGroup = null; // hidden while a room's window view is captured
  /* ------------------------------------------- Pullman Paris Tour Eiffel */
  const hotelPins = [];
  const hoverables = [];
  {
    const hotel = hotels.find((h) => h.key === 'pullman');
    const g = new THREE.Group();
    const parts = [];
    // 11 floors (~38 m), long modern block facing the river, with a
    // lighter top floor (the 10th-floor event lounge).
    const main = new THREE.Mesh(new THREE.BoxGeometry(95, 35, 30), cityMat(0xc9ccd0, { win: 1, roughness: 0.6, metalness: 0.1 }));
    main.position.set(0, 17.5, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(80, 4.5, 24), cityMat(0xa9c4d8, { win: 1, roughness: 0.25, metalness: 0.4 }));
    top.position.set(0, 37.25, 1);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(30, 28, 45), cityMat(0xc4c7cb, { win: 1, roughness: 0.6, metalness: 0.1 }));
    wing.position.set(-40, 14, 28);
    g.add(main, top, wing);
    parts.push(main, top, wing);
    // Balcony rails along the river face.
    const railMat = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.6 });
    for (let f = 1; f < 10; f++) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(93, 0.5, 1.6), railMat);
      rail.position.set(0, f * 3.4 + 1, -15.8);
      g.add(rail);
    }
    g.position.set(HOTEL.x, 0, HOTEL.z);
    g.rotation.y = RIVER_YAW; // long side parallel to the Seine, balconies toward it
    scene.add(g);
    hotelGroup = g;

    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(100, 42, 60), new THREE.MeshBasicMaterial({ visible: false }));
    hitBox.position.set(HOTEL.x, 21, HOTEL.z);
    hitBox.rotation.y = RIVER_YAW;
    scene.add(hitBox);
    hoverables.push({ mesh: hitBox, parts, hotel });

    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'city-hotel-pin';
    const nm = document.createElement('span');
    nm.className = 'city-label-name';
    nm.textContent = hotel.shortName;
    const sub = document.createElement('span');
    sub.className = 'city-label-sub';
    sub.textContent = hotel.roomTypes.length ? `${hotel.roomTypes.length} room types in 3D` : 'rooms in 3D coming next';
    el.append(nm, sub);
    el.addEventListener('click', () => onSelectHotel && onSelectHotel(hotel));
    hotelPins.push({ pos: { x: HOTEL.x, y: 62, z: HOTEL.z }, el });
  }

  /* --------------------------------------------------------- day/night */
  function applyDayNight(day) {
    scene.background.copy(day ? DAY_BG : NIGHT_BG);
    scene.fog.color.copy(day ? DAY_BG : NIGHT_BG);
    hemi.intensity = day ? 0.9 : 0.22;
    sun.intensity = day ? 1.9 : 0.25;
    sun.color.set(day ? 0xfff0d6 : 0x8fa8ff);
    bulbMat.emissiveIntensity = day ? 0 : 2.2;
    carLamps.visible = !day;
    deckMat.emissiveIntensity = day ? 0 : 0.9;
    carMat.color.set(day ? 0xffffff : 0x55595f);
    ironMat.emissiveIntensity = day ? 0 : 0.85; // the tower's golden night lighting
    edgeMat.color.set(day ? 0x3e3226 : 0xffd27a);
    for (const e of nightMats) e.mat.color.set(day ? e.day : e.night);
  }
  onDayNight(applyDayNight);

  /* ------------------------------------------------------------ labels */
  const labelLayer = document.createElement('div');
  labelLayer.className = 'city-labels';
  for (const a of labelAnchors) labelLayer.appendChild(a.el);
  for (const p of hotelPins) labelLayer.appendChild(p.el);
  const cityHint = document.createElement('div');
  cityHint.className = 'hint city-hint';
  cityHint.textContent = window.matchMedia('(pointer: coarse)').matches
    ? 'Drag to orbit · pinch to zoom · tap a hotel'
    : 'Drag to orbit · right-drag to pan · scroll to zoom · click a hotel';

  let labelsVisible = false;
  const tmpV = new THREE.Vector3();
  function place(el, x, y, z) {
    tmpV.set(x, y, z).project(camera);
    el.style.display = tmpV.z > 1 ? 'none' : '';
    el.style.left = `${(tmpV.x * 0.5 + 0.5) * window.innerWidth}px`;
    el.style.top = `${(-tmpV.y * 0.5 + 0.5) * window.innerHeight}px`;
    el.style.transform = 'translate(-50%, -100%)';
  }
  function syncLabels() {
    if (!labelsVisible) return;
    for (const a of labelAnchors) place(a.el, a.x, a.y, a.z);
    for (const p of hotelPins) place(p.el, p.pos.x, p.pos.y, p.pos.z);
  }

  /* ---------------------------------------------------- opening flight */
  // From over the Trocadéro side of the river, looking across the Seine
  // at the tower with the Pullman beside it.
  const LOOK = new THREE.Vector3((TOWER.x + HOTEL.x) / 2, 70, (TOWER.z + HOTEL.z) / 2);
  const END = new THREE.Vector3(LOOK.x - 520, 300, LOOK.z - 560);
  let introTween = null;
  let onCityReady = null;
  function playIntro() {
    controls.target.copy(LOOK);
    const startPos = new THREE.Vector3(LOOK.x - 1500, 900, LOOK.z - 1700);
    camera.position.copy(startPos);
    camera.lookAt(LOOK);
    let readyFired = false;
    introTween = createTween({
      duration: 3.2,
      easing: easeInOutCubic,
      onUpdate: (k) => {
        camera.position.lerpVectors(startPos, END, k);
        camera.lookAt(LOOK);
        if (!readyFired && k > 0.25) {
          readyFired = true;
          if (onCityReady) {
            onCityReady();
            onCityReady = null;
          }
        }
      },
      onComplete: () => {
        introTween = null;
        controls.enabled = true;
        if (onCityReady) {
          onCityReady();
          onCityReady = null;
        }
      },
    });
    controls.enabled = false;
  }
  function cityReady() {
    return new Promise((resolve) => {
      onCityReady = resolve;
    });
  }

  /* ------------------------------------------------- hover/click hooks */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = null;
  function pickAt(cx, cy) {
    pointer.x = (cx / window.innerWidth) * 2 - 1;
    pointer.y = -(cy / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(hoverables.map((h) => h.mesh), false);
    return hits.length ? hoverables.find((h) => h.mesh === hits[0].object) : null;
  }
  function setHover(entry) {
    if (hovered === entry) return;
    hovered = entry;
    for (const h of hoverables) {
      for (const part of h.parts) {
        part.material.emissive = part.material.emissive || new THREE.Color();
        part.material.emissive.set(h === entry ? 0xffc168 : 0x000000);
        part.material.emissiveIntensity = h === entry ? 0.5 : 0;
      }
    }
  }
  const canvas = renderer.domElement;
  const onMove = (e) => labelsVisible && setHover(pickAt(e.clientX, e.clientY));
  const onClick = (e) => {
    if (!labelsVisible) return;
    const hit = pickAt(e.clientX, e.clientY);
    if (hit && onSelectHotel) onSelectHotel(hit.hotel);
  };

  /* ---------------------------------------------------- room window view */
  // The Eiffel-view room looks out on THIS 3D Paris: a 360° cube snapshot
  // from the Pullman's position at a high floor, just in front of the hotel
  // on the tower side. The hotel itself is hidden for the shot.
  const viewRT = new THREE.WebGLCubeRenderTarget(1024);
  viewRT.texture.colorSpace = THREE.SRGBColorSpace;
  const viewCam = new THREE.CubeCamera(1, 6000, viewRT);
  function renderWindowView(hotelKey, { height = 30 } = {}) {
    const dx = TOWER.x - HOTEL.x;
    const dz = TOWER.z - HOTEL.z;
    const d = Math.hypot(dx, dz) || 1;
    viewCam.position.set(HOTEL.x + (dx / d) * 16, height, HOTEL.z + (dz / d) * 16);
    if (hotelGroup) hotelGroup.visible = false;
    viewCam.update(renderer, scene);
    if (hotelGroup) hotelGroup.visible = true;
    return { texture: viewRT.texture, dir: { x: dx / d, z: dz / d } };
  }

  return {
    renderWindowView,
    scene,
    camera,
    controls,
    cityReady,
    hoverables,
    flyToHotel(hotelKey) {
      const target = hoverables.find((h) => h.hotel.key === hotelKey);
      if (!target) return;
      if (introTween) introTween.cancel();
      introTween = flyToObject({ camera, controls, object: target.mesh });
    },
    overview() {
      if (introTween) introTween.cancel();
      introTween = flyCamera({ camera, controls, endPos: END.clone(), endTarget: LOOK.clone(), duration: 1.4 });
    },
    enter() {
      document.body.append(labelLayer, cityHint);
      labelsVisible = true;
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('click', onClick);
      applyDayNight(isDayMode());
      playIntro();
    },
    leave() {
      labelLayer.remove();
      cityHint.remove();
      labelsVisible = false;
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('click', onClick);
      setHover(null);
      if (introTween) {
        introTween.cancel();
        introTween = null;
      }
      controls.enabled = true;
      if (onCityReady) {
        onCityReady();
        onCityReady = null;
      }
    },
    update(dt) {
      moveTraffic(Math.min(dt, 0.1));
      if (introTween) {
        if (introTween.update(dt)) introTween = null;
      } else controls.update();
      syncLabels();
    },
    resize() {},
  };
}
