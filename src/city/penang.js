// Penang · Gurney Drive city stage: seafront condos, Gurney Plaza & Paragon,
// Penang Hill far to the south, and G Hotel Gurney on the seafront. Reuses
// the KL city look: cityMat windows, same palette, fog, label tooltips.
//
// Coast: z = coastZ(x) = -120 + 0.28·x. SEA is north of the line (z < coastZ),
// LAND is south (z > coastZ). Everything built stands on land; the sand strip
// and Gurney Drive run along the coast.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTween, easeInOutCubic } from '../tween.js';
import { flyToObject, flyCamera } from './flyTo.js';
import { cityMat } from './cityMaterial.js';
import { hotels } from '../data/hotels.js';
import { onDayNight, isDayMode } from '../ui/dayNight.js';
import { createTraffic } from './traffic.js';

const PG_LAT0 = 5.437902;
const PG_LON0 = 100.310710;

export function pgToXZ(lat, lon) {
  const x = (lon - PG_LON0) * 111320 * Math.cos((PG_LAT0 * Math.PI) / 180);
  const z = -(lat - PG_LAT0) * 110574;
  return { x, z };
}

const GHOTEL = { x: 0, z: 80 }; // on the seafront, south of Gurney Drive

const coastZ = (x) => -120 + 0.28 * x;
const isLand = (x, z) => z > coastZ(x) + 40;

const GURNEY_DRIVE_OFFSET = 45; // road sits this far south of the coast line

export function createPenangStage({ renderer, toast, onSelectHotel }) {
  const scene = new THREE.Scene();
  const DAY_BG = new THREE.Color(0x9fd4ff);
  const NIGHT_BG = new THREE.Color(0x0a1226);
  scene.background = DAY_BG.clone();
  scene.fog = new THREE.Fog(DAY_BG.clone(), 900, 3000);

  const camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / window.innerHeight,
    1,
    6000
  );

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 90;
  controls.maxDistance = 3200;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.target.set(0, 60, 0);

  /* ------------------------------------------------------------- lights */

  const hemi = new THREE.HemisphereLight(0xeaf4ff, 0xb9b09a, 0.9);
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.9);
  sun.position.set(600, 900, 400);
  scene.add(hemi, sun);

  /* ------------------------------------------------------- ground & sea */

  const GROUND = 3600;
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xd4d6d4, roughness: 1 });
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x3f7ec4,
    roughness: 0.15,
    metalness: 0.25,
  });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xe4d9b8, roughness: 1 });
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x8e9096, roughness: 1 });
  const poolMat = new THREE.MeshStandardMaterial({
    color: 0x3f9ed8,
    roughness: 0.15,
    metalness: 0.2,
  });
  const nightMats = [
    { mat: groundMat, day: 0xd4d6d4, night: 0x1c2230 },
    { mat: seaMat, day: 0x3f7ec4, night: 0x060a14 },
    { mat: sandMat, day: 0xe4d9b8, night: 0x2a2c30 },
    { mat: roadMat, day: 0x8e9096, night: 0x141a26 },
    { mat: poolMat, day: 0x3f9ed8, night: 0x0c1a2a },
  ];

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GROUND, GROUND), groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Plane helper rotated to lie flat, positioned/rotated along the coast.
  function coastStrip(innerOffset, width, material, y) {
    // A long plane rotated to the coast angle; positioned at the given offset
    // south of the coast line at x=0. The plane's local X follows the line.
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5200, width), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = -Math.atan(0.28);
    // Centre of the strip: on the line at x=0, offset south.
    const cz = coastZ(0) + innerOffset;
    mesh.position.set(0, y, cz);
    return mesh;
  }

  // Sea: everything north of the coast line (z < coastZ(x)), built as a
  // polygon whose south edge follows the coast. ShapeGeometry lives in the XY
  // plane and rotateX(-PI/2) maps shape (x, y) to world (x, 0, -y), so every
  // shape Y here is the NEGATED world z.
  {
    const far = 2600;
    const shape = new THREE.Shape();
    // Coast edge (the sea's SOUTH boundary): world z = coastZ(x) -> shape y = -coastZ(x).
    shape.moveTo(-far, -coastZ(-far));
    for (let x = -far; x <= far; x += 100) {
      shape.lineTo(x, -coastZ(x));
    }
    // Far-north edge: world z = -far -> shape y = +far.
    shape.lineTo(far, far);
    shape.lineTo(-far, far);
    shape.lineTo(-far, -coastZ(-far));
    const seaGeo = new THREE.ShapeGeometry(shape, 1);
    seaGeo.rotateX(-Math.PI / 2);
    const sea = new THREE.Mesh(seaGeo, seaMat);
    sea.position.y = 0.1;
    scene.add(sea);
    // Debug check: log the sea's world-z span (must be north of the coast).
    seaGeo.computeBoundingBox();
    console.log(
      '[Penang] sea spans z', seaGeo.boundingBox.min.z.toFixed(0), 'to',
      seaGeo.boundingBox.max.z.toFixed(0), '(coast z at x=0:', coastZ(0), ')'
    );
  }

  // Sand strip between the road and the sea (on the sea side of the road).
  scene.add(coastStrip(14, 20, sandMat, 0.11));

  // Gurney Drive: the road running along the coast.
  scene.add(coastStrip(GURNEY_DRIVE_OFFSET, 22, roadMat, 0.12));

  /* ------------------------------------------------------- street lights */

  const streetLights = [];
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffd898,
    emissive: 0xffc766,
    emissiveIntensity: 0,
    roughness: 0.4,
  });
  {
    const poleGeo = new THREE.CylinderGeometry(0.35, 0.45, 9, 6);
    poleGeo.translate(0, 4.5, 0);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x555a60, roughness: 0.8 });
    const bulbGeo = new THREE.SphereGeometry(1.2, 8, 6);
    // Lamps spaced along Gurney Drive (on its south side).
    for (let t = -2400; t <= 2400; t += 120) {
      const x = t;
      const z = coastZ(t) + GURNEY_DRIVE_OFFSET + 16;
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(x, 0, z);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(x, 9.4, z);
      scene.add(pole, bulb);
      streetLights.push(bulb);
    }
  }

  /* ------------------------------------------------------ condo towers */

  const hoverables = [];

  // Dense Gurney: a wall of tall condos right behind Gurney Drive, then a
  // street grid (parallel to the coast) packed with terrace-house rows with
  // orange-red roofs, garden trees and the odd mid-rise condo, like the view
  // over Pulau Tikus. Frame: s = along the coast, n = metres inland from it.
  const KC = Math.hypot(1, 0.28);
  const A = { x: 1 / KC, z: 0.28 / KC }; // along the coast
  const N = { x: -0.28 / KC, z: 1 / KC }; // inland
  const O = { x: 0, z: coastZ(0) };
  const sn = (sv, nv) => ({ x: O.x + A.x * sv + N.x * nv, z: O.z + A.z * sv + N.z * nv });
  const COAST_YAW = -Math.atan(0.28);
  const reserved = (x, z, r) =>
    Math.hypot(x - GHOTEL.x, z - GHOTEL.z) < 95 + r ||
    Math.hypot(x - 300, z - (coastZ(300) + 100)) < 105 + r ||
    Math.hypot(x + 330, z - (coastZ(-330) + 100)) < 130 + r ||
    (z > 1100 && Math.abs(x) < 900); // Penang Hill side stays clear
  const S_REACH = 1700;
  const N_FROM = 150; // inland grid starts here
  const N_TO = 1500;
  const PS = 104; // street pitch along the coast
  const PN = 78; // street pitch inland
  let seedP = 5437902;
  const rand = () => ((seedP = (seedP * 1664525 + 1013904223) >>> 0) / 4294967296);
  {
    const COLORS = [
      0xd8dde2, 0xc3cbd4, 0xb4bfca, 0xcdd5da, 0xa9b4c0,
      0xe6e9ea, 0xbfc7c2, 0xc2cfc4, 0xa8b6a9, 0xd1d8d3,
    ];
    const HOUSE = [0xf2ede4, 0xe9e2d4, 0xf4f1ea, 0xe0d8c6, 0xece6da];
    const ROOF = [0xb65a3a, 0xa84e32, 0xc26a45, 0x9c4a30, 0xb86448];
    const MAX = 6000;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    geometry.translate(0, 0.5, 0);
    const mesh = new THREE.InstancedMesh(geometry, cityMat(0xffffff, { win: 1, roughness: 0.85 }), MAX);
    // Pitched terracotta roofs (a 3-sided prism along the terrace row).
    const roofGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1);
    roofGeo.rotateZ(Math.PI / 2);
    roofGeo.translate(0, 0.25, 0);
    roofGeo.scale(1, 1.2, 1);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
    const roofs = new THREE.InstancedMesh(roofGeo, roofMat, MAX);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), COAST_YAW);
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const color = new THREE.Color();
    let placed = 0;
    let nRoofs = 0;
    const put = (sv, nv, w, d, h, hex, roofHex) => {
      const { x, z } = sn(sv, nv);
      const r = Math.max(w, d) / 2;
      if (placed >= MAX || !isLand(x, z) || reserved(x, z, r)) return false;
      pos.set(x, 0, z);
      scale.set(w, h, d);
      m.compose(pos, q, scale);
      mesh.setMatrixAt(placed, m);
      color.setHex(hex);
      mesh.setColorAt(placed, color);
      placed++;
      if (roofHex) {
        pos.set(x, h, z);
        scale.set(w, 4, d);
        m.compose(pos, q, scale);
        roofs.setMatrixAt(nRoofs, m);
        color.setHex(roofHex);
        roofs.setColorAt(nRoofs, color);
        nRoofs++;
      }
      return true;
    };
    // 1) The seafront wall of condo towers behind Gurney Drive.
    for (let sv = -S_REACH; sv <= S_REACH; sv += 50 + rand() * 25) {
      if (Math.abs(sv - GHOTEL.x) < 120) continue; // G Hotel keeps its open sea frontage
      const w = 26 + rand() * 16;
      const d = 22 + rand() * 12;
      put(sv, 85 + rand() * 40, w, d, 75 + rand() * 110, COLORS[Math.floor(rand() * COLORS.length)]);
    }
    // 2) Inland grid: terrace rows (two back-to-back rows per block, split
    //    into 2–4 runs), ~12% mid/high-rise condos, more of them nearer the sea.
    for (let i = -Math.ceil(S_REACH / PS); i < Math.ceil(S_REACH / PS); i++) {
      for (let j = 0; N_FROM + j * PN < N_TO; j++) {
        const s0 = i * PS + 6;
        const n0 = N_FROM + j * PN + 6;
        const BS = PS - 12;
        const BN = PN - 12;
        const condoOdds = 0.06 + 0.14 * Math.max(0, 1 - (n0 - N_FROM) / 700);
        if (rand() < condoOdds) {
          put(s0 + BS / 2, n0 + BN / 2, 28 + rand() * 14, 26 + rand() * 10, 35 + rand() * 85, COLORS[Math.floor(rand() * COLORS.length)]);
          continue;
        }
        for (const row of [0, 1]) {
          const runs = 2 + Math.floor(rand() * 3);
          let sv = s0;
          for (let k = 0; k < runs; k++) {
            const w = k === runs - 1 ? s0 + BS - sv : (BS / runs) * (0.8 + rand() * 0.4);
            const dd = 13 + rand() * 3;
            const nv = row ? n0 + BN - dd / 2 - 4 : n0 + dd / 2 + 4; // front gardens on the street side
            put(sv + w / 2, nv, w - 1.5, dd, 8 + rand() * 4, HOUSE[Math.floor(rand() * HOUSE.length)], ROOF[Math.floor(rand() * ROOF.length)]);
            sv += w;
          }
        }
      }
    }
    mesh.count = placed;
    roofs.count = nRoofs;
    mesh.instanceMatrix.needsUpdate = true;
    roofs.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (roofs.instanceColor) roofs.instanceColor.needsUpdate = true;
    nightMats.push({ mat: roofMat, day: 0xffffff, night: 0x4a4f5a });
    scene.add(mesh, roofs);

    // Streets of the inland grid (under the sea / malls, which sit higher).
    for (let j = 0; N_FROM + j * PN <= N_TO; j++) {
      const c = sn(0, N_FROM + j * PN);
      const st = new THREE.Mesh(new THREE.PlaneGeometry(S_REACH * 2.2, 10), roadMat);
      st.rotation.x = -Math.PI / 2;
      st.rotation.z = -Math.atan(0.28);
      st.position.set(c.x, 0.05, c.z);
      scene.add(st);
    }
    for (let i = -Math.ceil(S_REACH / PS); i <= Math.ceil(S_REACH / PS); i++) {
      const c = sn(i * PS, (N_FROM + N_TO) / 2 - 30);
      const st = new THREE.Mesh(new THREE.PlaneGeometry(10, N_TO - N_FROM + 140), roadMat);
      st.rotation.x = -Math.PI / 2;
      st.rotation.z = -Math.atan(0.28);
      st.position.set(c.x, 0.05, c.z);
      scene.add(st);
    }

    // Garden and street trees (Penang's leafy residential streets).
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f8a45, roughness: 1 });
    nightMats.push({ mat: leafMat, day: 0x4f8a45, night: 0x15281a });
    const treeGeo = new THREE.SphereGeometry(4, 7, 5);
    treeGeo.translate(0, 6, 0);
    const pts = [];
    for (let j = 0; N_FROM + j * PN <= N_TO; j++) {
      for (let sv = -S_REACH; sv <= S_REACH; sv += 14 + rand() * 18) {
        const p = sn(sv, N_FROM + j * PN + (rand() < 0.5 ? -7.5 : 7.5));
        if (isLand(p.x, p.z) && !reserved(p.x, p.z, 4)) pts.push(p.x, p.z);
      }
    }
    const trees = new THREE.InstancedMesh(treeGeo, leafMat, pts.length / 2);
    const tm = new THREE.Matrix4();
    for (let k = 0; k < pts.length / 2; k++) {
      const sc = 0.8 + rand() * 0.5;
      tm.makeScale(sc, sc, sc).setPosition(pts[2 * k], 0, pts[2 * k + 1]);
      trees.setMatrixAt(k, tm);
    }
    scene.add(trees);
  }

  /* ------------------------------------------------------------ malls */

  const labelAnchors = [];
  function addLabel(x, y, z, name, className = 'city-label') {
    const el = document.createElement('div');
    el.className = className;
    el.innerHTML = `<span class="city-label-name">${name}</span>`;
    labelAnchors.push({ x, y, z, el });
    return el;
  }

  {
    // Gurney Plaza: big low mall 120 m EAST of the hotel, on land.
    const plazaX = GHOTEL.x + 120;
    const plazaZ = coastZ(plazaX) + GURNEY_DRIVE_OFFSET + 55;
    const plaza = new THREE.Mesh(
      new THREE.BoxGeometry(150, 46, 110),
      cityMat(0xe6e9ea, { win: 0, roughness: 0.85 })
    );
    plaza.position.set(plazaX, 23, plazaZ);
    plaza.rotation.y = -Math.atan(0.28);
    scene.add(plaza);
    addLabel(plazaX, 70, plazaZ, 'Gurney Plaza');

    // Gurney Paragon: mall + glass tower 330 m WEST, on land.
    const parX = GHOTEL.x - 330;
    const parZ = coastZ(parX) + GURNEY_DRIVE_OFFSET + 55;
    const paragonMall = new THREE.Mesh(
      new THREE.BoxGeometry(140, 42, 100),
      cityMat(0xdde2e6, { win: 0, roughness: 0.85 })
    );
    paragonMall.position.set(parX, 21, parZ);
    paragonMall.rotation.y = -Math.atan(0.28);
    const paragonTower = new THREE.Mesh(
      new THREE.BoxGeometry(34, 180, 30),
      cityMat(0x9fb8cc, { win: 1, roughness: 0.3, metalness: 0.4 })
    );
    paragonTower.position.set(parX - 30, 90, parZ + 60);
    paragonTower.rotation.y = -Math.atan(0.28);
    scene.add(paragonMall, paragonTower);
    addLabel(parX, 70, parZ, 'Gurney Paragon');
  }

  /* ------------------------------------------------------------- hills */

  {
    // Three low wide green mounds ~1.5–2 km SOUTH of the hotel (large +z),
    // on land behind the city.
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x5d7a52, roughness: 1 });
    nightMats.push({ mat: hillMat, day: 0x5d7a52, night: 0x1c2a20 });
    let hillsPlaced = 0;
    for (const [hx, hz, hw, hh] of [
      [-450, 1600, 900, 110],
      [80, 1850, 1100, 150],
      [600, 1600, 850, 100],
    ]) {
      if (!isLand(hx, hz)) {
        console.log(`[Penang] hill at (${hx}, ${hz}) skipped: not on land`);
        continue;
      }
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), hillMat);
      hill.scale.set(hw / 2, hh, hw / 2.6);
      hill.position.set(hx, -hh * 0.32, hz);
      scene.add(hill);
      hillsPlaced++;
    }
    addLabel(80, 200, 1850, 'Penang Hill');
    console.log(`[Penang] hills placed: ${hillsPlaced}/3`);
  }

  /* --------------------------------------------------------- G Hotel */

  const hotelPins = [];
  let gLogoMat;
  const hotelGroupParts = [];
  {
    const hotel = hotels.find((h) => h.key === 'ghotel');
    const g = new THREE.Group();
    const beige = 0xd9d2bd;

    // The hotel faces the sea (north, -z). Podium along the seafront.
    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(80, 16, 30),
      cityMat(beige, { win: 0, roughness: 0.8 })
    );
    podium.position.set(0, 8, 8);
    g.add(podium);
    hotelGroupParts.push(podium);

    // Two tall beige end towers (22 × 20 m): west ~74 m, east ~70 m.
    const westTower = new THREE.Mesh(
      new THREE.BoxGeometry(22, 74, 20),
      cityMat(beige, { win: 1, roughness: 0.7 })
    );
    westTower.position.set(-29, 16 + 37, 4);
    const eastTower = new THREE.Mesh(
      new THREE.BoxGeometry(22, 70, 20),
      cityMat(beige, { win: 1, roughness: 0.7 })
    );
    eastTower.position.set(29, 16 + 35, 4);
    g.add(westTower, eastTower);
    hotelGroupParts.push(westTower, eastTower);

    // Lower set-back middle block between the towers.
    const middle = new THREE.Mesh(
      new THREE.BoxGeometry(30, 50, 14),
      cityMat(0xd2cab2, { win: 1, roughness: 0.7 })
    );
    middle.position.set(0, 16 + 25, 12);
    g.add(middle);
    hotelGroupParts.push(middle);

    // Blue pool deck on the sea side (north of the podium).
    const pool = new THREE.Mesh(new THREE.BoxGeometry(42, 0.5, 16), poolMat);
    pool.position.set(0, 16.3, -12);
    g.add(pool);

    // Orange "g" logo near the top of the west tower, on the SEA face,
    // glowing at night.
    const logoCanvas = document.createElement('canvas');
    logoCanvas.width = 128;
    logoCanvas.height = 128;
    const ctx = logoCanvas.getContext('2d');
    ctx.fillStyle = '#e8722a';
    ctx.font = 'bold 110px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('g', 64, 70);
    const logoTex = new THREE.CanvasTexture(logoCanvas);
    logoTex.colorSpace = THREE.SRGBColorSpace;
    gLogoMat = new THREE.MeshBasicMaterial({
      map: logoTex,
      transparent: true,
      color: 0xe8722a,
    });
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), gLogoMat);
    // West tower front face is z = 4 - 10 = -6; face the sea (-z).
    logo.position.set(-29, 80, -6.1);
    logo.rotation.y = Math.PI; // plane's front faces -z after this flip
    g.add(logo);

    g.position.set(GHOTEL.x, 0, GHOTEL.z);
    scene.add(g);

    // Invisible bounding box for hover/click raycasting.
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(82, 95, 40),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(GHOTEL.x, 47, GHOTEL.z + 2);
    scene.add(hitBox);
    hoverables.push({ mesh: hitBox, parts: hotelGroupParts, hotel });

    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'city-hotel-pin';
    el.innerHTML = `<span class="city-label-name">${hotel.shortName}</span>
      <span class="city-label-sub">${hotel.roomTypes.length} room types in 3D</span>`;
    el.addEventListener('click', () => {
      if (onSelectHotel) onSelectHotel(hotel);
    });
    hotelPins.push({ pos: { x: GHOTEL.x, y: 112, z: GHOTEL.z }, el, hotel });
  }

  /* ------------------------------------------------------------ traffic */
  // Gurney Drive traffic (two lanes each way along the seafront) and boats in
  // the Strait: fishing boats near the shore, a ferry and ships further out.
  const traffic = (() => {
    const k = Math.hypot(1, 0.28);
    const along = { x: 1 / k, z: 0.28 / k }; // direction of the coast
    const at = (off) => ({ x: 0, z: coastZ(0) + off });
    const routes = [];
    for (const [lane, back] of [[-7, false], [-3, false], [3, true], [7, true]]) {
      routes.push({ o: at(GURNEY_DRIVE_OFFSET + lane), dir: along, len: 2400, back });
    }
    const boats = [];
    // Fishing boats close in (several per lane so a few are always in view).
    for (let i = 0; i < 12; i++) boats.push({ o: at(-90 - (i % 4) * 45), dir: along, len: 1600, speed: 4 + (i % 3), size: 0.7, back: i % 2 === 1 });
    boats.push({ o: at(-330), dir: along, len: 1800, speed: 8, size: 1.4 }); // ferry
    boats.push({ o: at(-360), dir: along, len: 1800, speed: 7, size: 1.4, back: true });
    boats.push({ o: at(-620), dir: along, len: 2200, speed: 7, size: 2.6 }); // ships further out
    boats.push({ o: at(-860), dir: along, len: 2200, speed: 6, size: 3, back: true });
    // Inland streets (one lane each way), lighter traffic than Gurney Drive.
    for (let j = 1; N_FROM + j * PN <= N_TO; j += 2) {
      const n0 = N_FROM + j * PN;
      routes.push({ o: sn(0, n0 - 2.5), dir: A, len: S_REACH, w: 0.4 }, { o: sn(0, n0 + 2.5), dir: A, len: S_REACH, w: 0.4, back: true });
    }
    for (let i = -Math.ceil(S_REACH / PS); i <= Math.ceil(S_REACH / PS); i += 3) {
      const c = sn(i * PS, (N_FROM + N_TO) / 2);
      routes.push({ o: { x: c.x - N.z * 2.5, z: c.z + N.x * 2.5 }, dir: N, len: (N_TO - N_FROM) / 2, w: 0.4 }, { o: { x: c.x + N.z * 2.5, z: c.z - N.x * 2.5 }, dir: N, len: (N_TO - N_FROM) / 2, w: 0.4, back: true });
    }
    const hide = (x, z) => z < coastZ(x) + 20 || reserved(x, z, 0);
    return createTraffic(scene, { routes, cars: 260, boats, hide, seed: 520 });
  })();

  /* ------------------------------------------------------- day/night */

  function applyDayNight(day) {
    scene.background.copy(day ? DAY_BG : NIGHT_BG);
    scene.fog.color.copy(day ? DAY_BG : NIGHT_BG);
    hemi.intensity = day ? 0.9 : 0.25;
    sun.intensity = day ? 1.9 : 0.3;
    sun.color.set(day ? 0xfff2d8 : 0x8fa8ff);
    for (const b of streetLights) b.material.emissiveIntensity = day ? 0 : 2.2;
    for (const entry of nightMats) entry.mat.color.set(day ? entry.day : entry.night);
    gLogoMat.color.set(day ? 0xe8722a : 0xff8c3a);
    traffic.setDay(day);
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

  function syncLabels() {
    if (!labelsVisible) return;
    for (const a of labelAnchors) {
      tmpV.set(a.x, a.y, a.z).project(camera);
      a.el.style.display = tmpV.z > 1 ? 'none' : '';
      const x = (tmpV.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-tmpV.y * 0.5 + 0.5) * window.innerHeight;
      a.el.style.left = `${x}px`;
      a.el.style.top = `${y}px`;
      a.el.style.transform = 'translate(-50%, -100%)';
    }
    for (const p of hotelPins) {
      tmpV.set(p.pos.x, p.pos.y, p.pos.z).project(camera);
      p.el.style.display = tmpV.z > 1 ? 'none' : '';
      const x = (tmpV.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-tmpV.y * 0.5 + 0.5) * window.innerHeight;
      p.el.style.left = `${x}px`;
      p.el.style.top = `${y}px`;
      p.el.style.transform = 'translate(-50%, -100%)';
    }
  }

  /* ---------------------------------------------------- opening flight */

  let introTween = null;
  let onCityReady = null;
  const lookTarget = new THREE.Vector3();

  function playIntro() {
    // From over the SEA (north of the hotel), looking south at the hotel:
    // sea in front, G Hotel mid-frame, city behind it, hills on the horizon.
    lookTarget.set(0, 40, 0); // the hotel middle
    controls.target.copy(lookTarget);

    // End position: over the sea north of the hotel.
    const endPos = new THREE.Vector3(0, 220, -700);
    const startPos = new THREE.Vector3(-140, 800, -2200);

    camera.position.copy(startPos);
    camera.lookAt(lookTarget);

    let readyFired = false;
    introTween = createTween({
      duration: 3.2,
      easing: easeInOutCubic,
      onUpdate: (k) => {
        camera.position.lerpVectors(startPos, endPos, k);
        camera.lookAt(lookTarget);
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
        if (!readyFired && onCityReady) {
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

  function pickAt(clientX, clientY) {
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(
      hoverables.map((h) => h.mesh),
      false
    );
    if (hits.length) return hoverables.find((h) => h.mesh === hits[0].object);
    return null;
  }

  function setHover(entry) {
    if (hovered === entry) return;
    hovered = entry;
    for (const h of hoverables) {
      for (const part of h.parts) {
        if (!part.material.emissive) part.material.emissive = new THREE.Color();
        part.material.emissive.set(h === entry ? 0xffc168 : 0x000000);
        part.material.emissiveIntensity = h === entry ? 0.5 : 0;
      }
    }
  }

  const canvas = renderer.domElement;
  const onMove = (e) => {
    if (labelsVisible) setHover(pickAt(e.clientX, e.clientY));
  };
  const onClick = (e) => {
    if (!labelsVisible) return;
    const hit = pickAt(e.clientX, e.clientY);
    if (hit && onSelectHotel) onSelectHotel(hit.hotel);
  };

  /* ------------------------------------------------------------ API */

  return {
    scene,
    camera,
    controls,
    cityReady,
    hoverables,
    // Click a hotel: frame it to the left of the hotel card.
    flyToHotel(hotelKey) {
      const target = hoverables.find((h) => h.hotel.key === hotelKey);
      if (!target) return;
      if (introTween) introTween.cancel();
      introTween = flyToObject({ camera, controls, object: target.mesh });
    },
    // Click the city crumb while already in the city: glide back to the overview.
    overview() {
      if (introTween) introTween.cancel();
      introTween = flyCamera({ camera, controls, endPos: new THREE.Vector3(0, 220, -700), endTarget: new THREE.Vector3(0, 40, 0), duration: 1.4 });
    },
    enter() {
      document.body.append(labelLayer, cityHint);
      labelsVisible = true;
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('click', onClick);
      // Catch up with the current global mode (the hook may have fired while
      // this stage was not mounted).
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
      traffic.update(Math.min(dt, 0.1));
      if (introTween) {
        // Clear finished flights so OrbitControls takes over again.
        if (introTween.update(dt)) introTween = null;
      } else controls.update();
      syncLabels();
    },
    resize() {},
  };
}
