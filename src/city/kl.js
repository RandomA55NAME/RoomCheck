// Kuala Lumpur city stage: stylised street grid with ~800 instanced buildings,
// KLCC Park with a lake and trees, the landmarks (Twin Towers, KL Tower,
// Convention Centre, Pavilion), and the two Marriott hotels with pin labels.
// Positions come from notes/data.md: x = (lon-lon0)*111320*cos(lat0),
// z = -(lat-lat0)*110574, measured from the KL city centre.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTween, easeInOutCubic } from '../tween.js';
import { cityMat } from './cityMaterial.js';
import { flyToObject, flyCamera } from './flyTo.js';
import { hotels } from '../data/hotels.js';
import { onDayNight, isDayMode } from '../ui/dayNight.js';
import { createTraffic } from './traffic.js';

const KL_LAT0 = 3.1491;
const KL_LON0 = 101.7142;

export function klToXZ(lat, lon) {
  const x = (lon - KL_LON0) * 111320 * Math.cos((KL_LAT0 * Math.PI) / 180);
  const z = -(lat - KL_LAT0) * 110574;
  return { x, z };
}

const ROAD_GRID = 140;
const ROAD_WIDTH = 20;

export function createKLStage({ renderer, toast, onSelectHotel }) {
  const scene = new THREE.Scene();
  const DAY_BG = new THREE.Color(0x9fd4ff);
  const NIGHT_BG = new THREE.Color(0x0a1226);
  scene.background = DAY_BG.clone();
  // Towers stay clear; the far edge of the map melts into the sky.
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
  controls.maxPolarAngle = Math.PI / 2 - 0.02; // can't go below the ground
  controls.target.set(0, 0, 0);

  /* ------------------------------------------------------------- lights */

  const hemi = new THREE.HemisphereLight(0xeaf4ff, 0xb9b09a, 0.9);
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.9);
  sun.position.set(600, 900, 400);
  scene.add(hemi, sun);

  // Road and ground colours swap darker at night (see day/night hook).
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xd4d6d4, roughness: 1 });
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x8e9096, roughness: 1 });
  const bbMat = new THREE.MeshStandardMaterial({ color: 0x96989e, roughness: 1 });
  const parkMat = new THREE.MeshStandardMaterial({ color: 0x69a05a, roughness: 1 });
  const nightMats = [
    { mat: groundMat, day: 0xd4d6d4, night: 0x1c2230 },
    { mat: roadMat, day: 0x8e9096, night: 0x141a26 },
    { mat: bbMat, day: 0x96989e, night: 0x161c28 },
    { mat: parkMat, day: 0x69a05a, night: 0x24402a },
  ];

  /* ------------------------------------------------------------- ground */

  const GROUND = 3600;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GROUND, GROUND), groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Road grid: darker strips along the 140 m grid lines.
  {
    const n = Math.floor(GROUND / ROAD_GRID);
    for (let i = -n; i <= n; i++) {
      const c = i * ROAD_GRID;
      const h = new THREE.Mesh(new THREE.PlaneGeometry(GROUND, ROAD_WIDTH), roadMat);
      h.rotation.x = -Math.PI / 2;
      h.position.set(0, 0.05, c);
      scene.add(h);
      const v = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, GROUND), roadMat);
      v.rotation.x = -Math.PI / 2;
      v.position.set(c, 0.05, 0);
      scene.add(v);
    }
  }

  // Jalan Bukit Bintang: a diagonal road running through JW Marriott.
  const JW = klToXZ(3.14795, 101.71382);
  const bbAngle = Math.PI * 0.18; // diagonal across the grid
  {
    const bb = new THREE.Mesh(new THREE.PlaneGeometry(1900, 26), bbMat);
    bb.rotation.x = -Math.PI / 2;
    bb.rotation.z = -bbAngle;
    bb.position.set(JW.x, 0.08, JW.z + 60);
    scene.add(bb);
  }

  /* ------------------------------------------------- clear-zone helpers */

  // Places buildings must avoid: hotels, landmarks, park, Bukit Bintang road.
  // Hotel positions are declared up front because the building generator below
  // runs at creation time and reads them.
  const MEA = klToXZ(3.1503, 101.7145);

  const parkCentre = klToXZ(3.1545, 101.7140);
  const PARK = { x: parkCentre.x, z: parkCentre.z, w: 460, d: 430 };

  const landmarksPos = {
    towers: klToXZ(3.1579, 101.7116),
    klTower: klToXZ(3.1528, 101.7038),
    conv: klToXZ(3.1522, 101.7101),
    pavilion: klToXZ(3.1490, 101.7134),
  };

  function distToBBRoad(x, z) {
    const dx = x - JW.x;
    const dz = z - (JW.z + 60);
    // Perpendicular distance to a line through (JW.x, JW.z+60) at angle bbAngle.
    return Math.abs(-Math.sin(bbAngle) * dx + Math.cos(bbAngle) * dz);
  }

  function inClearZone(x, z, r) {
    // Park rectangle.
    if (
      Math.abs(x - PARK.x) < PARK.w / 2 + r &&
      Math.abs(z - PARK.z) < PARK.d / 2 + r
    ) {
      return true;
    }
    // Hotels, landmarks: keep buildings off them.
    const keepClear = [
      { x: JW.x, z: JW.z, r: 85 }, // JW Marriott + Starhill block
      { x: MEA.x, z: MEA.z, r: 70 },
      { x: landmarksPos.towers.x, z: landmarksPos.towers.z, r: 150 },
      { x: landmarksPos.klTower.x, z: landmarksPos.klTower.z, r: 110 },
      { x: landmarksPos.conv.x, z: landmarksPos.conv.z, r: 130 },
      { x: landmarksPos.pavilion.x, z: landmarksPos.pavilion.z, r: 95 },
    ];
    for (const c of keepClear) {
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < c.r + r) return true;
    }
    return false;
  }

  // Road-grid and Bukit Bintang clearance test for building placement.
  function onRoad(x, z, r) {
    const mx = Math.abs(mod(x + ROAD_GRID / 2, ROAD_GRID) - ROAD_GRID / 2);
    const mz = Math.abs(mod(z + ROAD_GRID / 2, ROAD_GRID) - ROAD_GRID / 2);
    const nearRoadX = mx < ROAD_WIDTH / 2 + r;
    const nearRoadZ = mz < ROAD_WIDTH / 2 + r;
    const nearBB = distToBBRoad(x, z) < ROAD_WIDTH / 2 + r + 6;
    return nearRoadX || nearRoadZ || nearBB;
  }

  function mod(a, n) {
    return ((a % n) + n) % n;
  }

  /* --------------------------------------------------------- buildings */

  // Dense city: every 120 m block between the grid roads is split into 4–9
  // plots, each with a tower or mid-rise (taller toward KLCC), low shophouse
  // rows near Bukit Bintang and the odd open car park. Seeded, so the city
  // (and the KL room window views) look the same every visit.
  let seedK = 3149101;
  const rand = () => ((seedK = (seedK * 1664525 + 1013904223) >>> 0) / 4294967296);
  const CITY_REACH = 1650;
  const buildingsMesh = (() => {
    // Cool blue-greys, off-whites, a few pale sage greens.
    const COLORS = [
      0xd8dde2, 0xc3cbd4, 0xb4bfca, 0xcdd5da, 0xa9b4c0,
      0xe6e9ea, 0xbfc7c2, 0xc2cfc4, 0xa8b6a9, 0xd1d8d3,
    ];
    const SHOP = [0xe9dcc4, 0xf0e2c8, 0xe3cfa8, 0xd9c7b0, 0xeeeae0];
    const MAX = 5200;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    geometry.translate(0, 0.5, 0); // grow from the ground up
    const material = cityMat(0xffffff, { win: 1, roughness: 0.85 });
    const mesh = new THREE.InstancedMesh(geometry, material, MAX);
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const color = new THREE.Color();
    const towersXZ = landmarksPos.towers;
    let placed = 0;
    const put = (x, z, w, d, h, hex) => {
      if (placed >= MAX) return;
      const r = Math.max(w, d) / 2;
      if (inClearZone(x, z, r) || onRoad(x, z, r)) return;
      pos.set(x, 0, z);
      scale.set(w, h, d);
      m.compose(pos, q, scale);
      mesh.setMatrixAt(placed, m);
      color.setHex(hex);
      mesh.setColorAt(placed, color);
      placed++;
    };
    const BLOCK = ROAD_GRID - ROAD_WIDTH; // 120 m between road edges
    const nB = Math.ceil(CITY_REACH / ROAD_GRID);
    for (let i = -nB; i < nB; i++) {
      for (let j = -nB; j < nB; j++) {
        const x0 = i * ROAD_GRID + ROAD_WIDTH / 2;
        const z0 = j * ROAD_GRID + ROAD_WIDTH / 2;
        if (Math.hypot(x0 + BLOCK / 2, z0 + BLOCK / 2) > CITY_REACH) continue;
        const cols = 2 + Math.floor(rand() * 2);
        const rows = 2 + Math.floor(rand() * 2);
        const lw = BLOCK / cols;
        const ld = BLOCK / rows;
        for (let a = 0; a < cols; a++) {
          for (let b = 0; b < rows; b++) {
            if (rand() < 0.06) continue; // open car park / plaza
            const cx = x0 + (a + 0.5) * lw;
            const cz = z0 + (b + 0.5) * ld;
            // Low shophouse rows along Jalan Bukit Bintang.
            if (distToBBRoad(cx, cz) < 170 && rand() < 0.35) {
              put(cx, cz, lw - 4, ld - 4, 9 + rand() * 6, SHOP[Math.floor(rand() * SHOP.length)]);
              continue;
            }
            const w = lw * (0.55 + rand() * 0.3);
            const d = ld * (0.55 + rand() * 0.3);
            const ox = (rand() - 0.5) * (lw - w);
            const oz = (rand() - 0.5) * (ld - d);
            const distToTowers = Math.hypot(cx - towersXZ.x, cz - towersXZ.z);
            const closeness = Math.max(0, 1 - distToTowers / 1400);
            const h = 16 + rand() * 50 + (rand() < 0.25 ? 40 + rand() * 60 : 0) + closeness * closeness * 230 * rand();
            put(cx + ox, cz + oz, w, d, h, COLORS[Math.floor(rand() * COLORS.length)]);
          }
        }
      }
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  })();
  scene.add(buildingsMesh);

  // Roadside trees along every third road (KL's tree-lined jalans).
  {
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x5f9a52, roughness: 1 });
    nightMats.push({ mat: leafMat, day: 0x5f9a52, night: 0x18301c });
    const treeGeo = new THREE.SphereGeometry(4.5, 7, 5);
    treeGeo.scale(1, 1.1, 1);
    treeGeo.translate(0, 7, 0);
    const pts = [];
    const nR = Math.floor(CITY_REACH / ROAD_GRID);
    for (let i = -nR; i <= nR; i += 3) {
      const c = i * ROAD_GRID;
      for (let t = -CITY_REACH; t <= CITY_REACH; t += 16) {
        for (const side of [-1, 1]) {
          const off = c + side * (ROAD_WIDTH / 2 + 2);
          for (const [x, z] of [[off, t], [t, off]]) {
            if (Math.hypot(x, z) > CITY_REACH || inClearZone(x, z, 3)) continue;
            pts.push(x, z);
          }
        }
      }
    }
    const trees = new THREE.InstancedMesh(treeGeo, leafMat, pts.length / 2);
    const tm = new THREE.Matrix4();
    for (let k = 0; k < pts.length / 2; k++) {
      const sc = 0.8 + rand() * 0.4;
      tm.makeScale(sc, sc, sc).setPosition(pts[2 * k], 0, pts[2 * k + 1]);
      trees.setMatrixAt(k, tm);
    }
    scene.add(trees);
  }

  /* ------------------------------------------------------ KLCC Park */

  {
    const park = new THREE.Mesh(
      new THREE.PlaneGeometry(PARK.w, PARK.d),
      parkMat
    );
    park.rotation.x = -Math.PI / 2;
    park.position.set(PARK.x, 0.12, PARK.z);
    scene.add(park);

    // Oval lake.
    const lake = new THREE.Mesh(
      new THREE.CircleGeometry(1, 48),
      new THREE.MeshStandardMaterial({ color: 0x4a86c8, roughness: 0.25, metalness: 0.1 })
    );
    lake.scale.set(150, 90, 1);
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(PARK.x - 30, 0.16, PARK.z + 20);
    scene.add(lake);

    // ~450 instanced trees: trunk cylinder + blobby crown.
    const treeGeo = new THREE.CylinderGeometry(0.8, 1.1, 1, 6);
    treeGeo.translate(0, 0.5, 0);
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x5d8a4f, roughness: 1 });
    const trees = new THREE.InstancedMesh(treeGeo, treeMat, 450);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    let n = 0;
    let guard = 0;
    while (n < 450 && guard < 4000) {
      guard++;
      const x = PARK.x + (Math.random() - 0.5) * (PARK.w - 30);
      const z = PARK.z + (Math.random() - 0.5) * (PARK.d - 30);
      // Keep trees off the lake.
      const dx = ((x - (PARK.x - 30)) / 155) ** 2 + ((z - (PARK.z + 20)) / 95) ** 2;
      if (dx < 1) continue;
      const s = 4 + Math.random() * 7;
      m.compose(
        new THREE.Vector3(x, 0.2, z),
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI),
        new THREE.Vector3(s, s * (1.6 + Math.random()), s)
      );
      trees.setMatrixAt(n, m);
      n++;
    }
    trees.count = n;
    trees.instanceMatrix.needsUpdate = true;
    scene.add(trees);
  }

  /* -------------------------------------------------------- landmarks */

  const labelAnchors = []; // {x, y, z, name, el}
  const towerGlows = []; // materials that glow at night

  function addLabel(x, y, z, name, sub, className = 'city-label') {
    const el = document.createElement('div');
    el.className = className;
    el.innerHTML = `<span class="city-label-name">${name}</span>` +
      (sub ? `<span class="city-label-sub">${sub}</span>` : '');
    labelAnchors.push({ x, y, z, el });
    return el;
  }

  {
    // Petronas Twin Towers: smooth silver towers tapering in a few clean
    // setbacks, thin spires, skybridge at ~170 m, softly glowing at night.
    const T = landmarksPos.towers;
    const towerMat = cityMat(0xcfd7de, { win: 1, roughness: 0.35, metalness: 0.5 });
    // Soft silver-white emissive at night so the towers stand out.
    towerMat.emissive = new THREE.Color(0x9fb6c8);
    towerMat.emissiveIntensity = 0;
    towerGlows.push(towerMat);
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xb8c2cc,
      roughness: 0.5,
      metalness: 0.6,
      emissive: 0xc7d4e8,
      emissiveIntensity: 0,
    });
    towerGlows.push(glowMat);
    const group = new THREE.Group();
    for (const side of [-1, 1]) {
      const tx = T.x + side * 30;
      const tower = new THREE.Group();
      // Smooth taper: a lathe profile with two gentle setbacks, 430 m total.
      const profile = [];
      profile.push(new THREE.Vector2(21, 0));
      profile.push(new THREE.Vector2(21, 150));
      profile.push(new THREE.Vector2(19, 178)); // setback 1 (skybridge level)
      profile.push(new THREE.Vector2(19, 280));
      profile.push(new THREE.Vector2(15.5, 310)); // setback 2
      profile.push(new THREE.Vector2(15.5, 400));
      profile.push(new THREE.Vector2(8, 430)); // shoulder into the spire
      const body = new THREE.Mesh(
        new THREE.LatheGeometry(profile, 40),
        towerMat
      );
      tower.add(body);
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 1.8, 44, 10),
        glowMat
      );
      spire.position.set(0, 430 + 22, 0);
      tower.add(spire);
      tower.position.set(tx, 0, T.z);
      group.add(tower);
    }
    const skybridge = new THREE.Mesh(
      new THREE.BoxGeometry(62, 6, 12),
      cityMat(0x9fb3c8, { win: 1, roughness: 0.45, metalness: 0.4 })
    );
    skybridge.position.set(T.x, 170, T.z);
    group.add(skybridge);
    scene.add(group);
    addLabel(T.x, 480, T.z, 'Petronas Twin Towers', null, 'city-label landmark');

    // KL Tower: a cone-ish tower on a hill, with an observation pod.
    const K = landmarksPos.klTower;
    {
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(9, 14, 330, 12),
        cityMat(0xd8cfc0, { win: 1, roughness: 0.8 })
      );
      shaft.position.set(K.x, 165, K.z);
      const pod = new THREE.Mesh(
        new THREE.SphereGeometry(16, 16, 12),
        cityMat(0xc6b9a5, { win: 0, roughness: 0.7 })
      );
      pod.position.set(K.x, 320, K.z);
      pod.scale.y = 0.6;
      const antenna = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.8, 60, 6),
        new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.7, roughness: 0.4 })
      );
      antenna.position.set(K.x, 360, K.z);
      scene.add(shaft, pod, antenna);
      addLabel(K.x, 400, K.z, 'KL Tower', null, 'city-label landmark');
    }

    // Convention Centre: low wide hall (windows off).
    const C = landmarksPos.conv;
    {
      const hall = new THREE.Mesh(
        new THREE.BoxGeometry(200, 34, 110),
        cityMat(0xbfc4c9, { win: 0, roughness: 0.9 })
      );
      hall.position.set(C.x, 17, C.z);
      hall.rotation.y = 0.4;
      scene.add(hall);
      addLabel(C.x, 60, C.z, 'Convention Centre', null, 'city-label landmark');
    }

    // Pavilion KL: big mall block (windows off, mall).
    const P = landmarksPos.pavilion;
    {
      const mall = new THREE.Mesh(
        new THREE.BoxGeometry(150, 46, 120),
        cityMat(0xe6e9ea, { win: 0, roughness: 0.85 })
      );
      mall.position.set(P.x, 23, P.z);
      mall.rotation.y = 0.35;
      scene.add(mall);
      addLabel(P.x, 70, P.z, 'Pavilion KL', null, 'city-label landmark');
    }

    // Grey area labels: park, the Bukit Bintang road, The Starhill.
    addLabel(PARK.x, 30, PARK.z, 'KLCC Park', null, 'city-label area');
    // A point on Jalan Bukit Bintang south-east of JW.
    const bbLabelX = JW.x - Math.sin(bbAngle) * 320;
    const bbLabelZ = JW.z + 60 + Math.cos(bbAngle) * 320;
    addLabel(bbLabelX, 12, bbLabelZ, 'Jalan Bukit Bintang', null, 'city-label area');
    // The Starhill sits beside JW (offset in JW's rotated frame).
    const sh = { x: JW.x - 52 * Math.cos(bbAngle), z: JW.z + 52 * Math.sin(bbAngle) };
    addLabel(sh.x, 60, sh.z, 'The Starhill', null, 'city-label area');
  }

  /* ---------------------------------------------------------- hotels */

  const hotelPins = [];
  const hotelObjects = {}; // hotel key -> 3D object, used to frame the camera
  const hoverables = []; // hotel hit boxes for hover/click

  // JW Marriott: cream podium + tower with a green pyramid roof, facing
  // Bukit Bintang; the gold "The Starhill" block beside it.
  {
    const group = new THREE.Group();
    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(70, 22, 55),
      cityMat(0xe8e0cc, { win: 0, roughness: 0.9 })
    );
    podium.position.set(0, 11, 0);
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(46, 110, 40),
      cityMat(0xece2c8, { win: 1, roughness: 0.75 })
    );
    tower.position.set(0, 22 + 55, 0);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(30, 22, 4),
      new THREE.MeshStandardMaterial({ color: 0x3f7a4d, roughness: 0.7 })
    );
    roof.position.set(0, 132 + 11, 0);
    roof.rotation.y = Math.PI / 4;
    group.add(podium, tower, roof);

    // The Starhill: gold-toned retail block beside JW.
    const starhill = new THREE.Mesh(
      new THREE.BoxGeometry(34, 46, 44),
      cityMat(0xd9b562, { win: 1, roughness: 0.6, metalness: 0.2 })
    );
    starhill.position.set(-52, 23, -6);

    group.add(starhill);
    group.position.set(JW.x, 0, JW.z);
    group.rotation.y = bbAngle; // face Bukit Bintang
    scene.add(group);
    hotelObjects.jw = group;

    const jwHotel = hotels.find((h) => h.key === 'jw');
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(95, 150, 70),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(JW.x, 60, JW.z);
    hitBox.rotation.y = bbAngle;
    scene.add(hitBox);
    hoverables.push({ mesh: hitBox, parts: [tower, podium], hotel: jwHotel });
  }

  // Marriott Executive Apartments: slim bronze-glass rounded tower + gold crown.
  let meaCrown;
  {
    const towerShape = new THREE.Shape();
    const W = 20, D = 15; // half-extents -> ~40 × 30 m
    const r = 8;
    towerShape.moveTo(-W + r, -D);
    towerShape.lineTo(W - r, -D);
    towerShape.quadraticCurveTo(W, -D, W, -D + r);
    towerShape.lineTo(W, D - r);
    towerShape.quadraticCurveTo(W, D, W - r, D);
    towerShape.lineTo(-W + r, D);
    towerShape.quadraticCurveTo(-W, D, -W, D - r);
    towerShape.lineTo(-W, -D + r);
    towerShape.quadraticCurveTo(-W, -D, -W + r, -D);
    // Extrude runs along +Z; rotate -90° about X so it runs up +Y, sitting on
    // the ground (extrusion starts at z=0 which becomes y=0).
    const extrude = new THREE.ExtrudeGeometry(towerShape, { depth: 140, bevelEnabled: false });
    extrude.rotateX(-Math.PI / 2);
    const tower = new THREE.Mesh(
      extrude,
      // Warm brown glass like the reference's MEA tower, windows lit at night.
      cityMat(0x9c7248, { win: 1, roughness: 0.4, metalness: 0.3 })
    );
    tower.position.set(MEA.x, 0, MEA.z);

    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(14, 18, 4),
      new THREE.MeshStandardMaterial({
        color: 0xd9b562,
        roughness: 0.3,
        metalness: 0.6,
        emissive: 0x604810,
        emissiveIntensity: 0,
      })
    );
    crown.position.set(MEA.x, 149, MEA.z);
    crown.rotation.y = Math.PI / 4;
    scene.add(tower, crown);
    meaCrown = crown;
    hotelObjects.mea = tower;

    const meaHotel = hotels.find((h) => h.key === 'mea');
    const meaHit = new THREE.Mesh(
      new THREE.BoxGeometry(50, 160, 40),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    meaHit.position.set(MEA.x, 70, MEA.z);
    scene.add(meaHit);
    hoverables.push({ mesh: meaHit, parts: [tower], hotel: meaHotel });
  }

  /* ------------------------------------------------------ street lights */

  const streetLights = [];
  {
    const poleGeo = new THREE.CylinderGeometry(0.35, 0.45, 9, 6);
    poleGeo.translate(0, 4.5, 0);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x555a60, roughness: 0.8 });
    const bulbGeo = new THREE.SphereGeometry(1.2, 8, 6);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffd898,
      emissive: 0xffc766,
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    const n = Math.floor(GROUND / ROAD_GRID);
    for (let i = -n; i <= n; i++) {
      for (const s of [-1, 1]) {
        // Lamps along the grid roads every 140 m, offset to the roadside.
        const x = i * ROAD_GRID + s * (ROAD_WIDTH / 2 + 4);
        for (let j = -n; j <= n; j += 2) {
          const poleA = new THREE.Mesh(poleGeo, poleMat);
          poleA.position.set(x, 0, j * ROAD_GRID);
          const bulbA = new THREE.Mesh(bulbGeo, bulbMat);
          bulbA.position.set(x, 9.4, j * ROAD_GRID);
          scene.add(poleA, bulbA);
          streetLights.push(bulbA);

          const z = j * ROAD_GRID + s * (ROAD_WIDTH / 2 + 4);
          const poleB = new THREE.Mesh(poleGeo, poleMat);
          poleB.position.set(i * ROAD_GRID, 0, z);
          const bulbB = new THREE.Mesh(bulbGeo, bulbMat);
          bulbB.position.set(i * ROAD_GRID, 9.4, z);
          scene.add(poleB, bulbB);
          streetLights.push(bulbB);
        }
      }
    }
    // Share one material instance for all bulbs so one flag toggles them all.
    for (const b of streetLights) b.material = bulbMat;
  }

  /* ------------------------------------------------------------ traffic */
  // Cars on every grid road (two lanes, both directions) and busy Jalan
  // Bukit Bintang; they dip out of sight under KLCC Park and the landmarks.
  const traffic = (() => {
    const REACH = 1750;
    const routes = [];
    const n = Math.floor(REACH / ROAD_GRID);
    for (let i = -n; i <= n; i++) {
      const c = i * ROAD_GRID;
      for (const [lane, back] of [[-4, false], [4, true]]) {
        routes.push({ o: { x: c + lane, z: 0 }, dir: { x: 0, z: 1 }, len: REACH, back });
        routes.push({ o: { x: 0, z: c + lane }, dir: { x: 1, z: 0 }, len: REACH, back });
      }
    }
    const bbDir = { x: Math.cos(bbAngle), z: Math.sin(bbAngle) };
    for (const [lane, back] of [[-5, false], [5, true]]) {
      routes.push({ o: { x: JW.x - Math.sin(bbAngle) * lane, z: JW.z + 60 + Math.cos(bbAngle) * lane }, dir: bbDir, len: 950, back, w: 7 });
    }
    const spots = [
      { x: landmarksPos.towers.x, z: landmarksPos.towers.z, r: 110 },
      { x: landmarksPos.klTower.x, z: landmarksPos.klTower.z, r: 80 },
      { x: landmarksPos.conv.x, z: landmarksPos.conv.z, r: 100 },
      { x: JW.x, z: JW.z, r: 40 },
      { x: MEA.x, z: MEA.z, r: 30 },
    ];
    const hide = (x, z) =>
      Math.abs(x) > REACH || Math.abs(z) > REACH ||
      (Math.abs(x - PARK.x) < PARK.w / 2 && Math.abs(z - PARK.z) < PARK.d / 2) ||
      spots.some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
    return createTraffic(scene, { routes, cars: 300, hide, seed: 314 });
  })();

  /* --------------------------------------------------------- day/night */

  function applyDayNight(day) {
    scene.background.copy(day ? DAY_BG : NIGHT_BG);
    scene.fog.color.copy(day ? DAY_BG : NIGHT_BG);
    hemi.intensity = day ? 0.9 : 0.25;
    sun.intensity = day ? 1.9 : 0.3;
    sun.color.set(day ? 0xfff2d8 : 0x8fa8ff);
    for (const b of streetLights) b.material.emissiveIntensity = day ? 0 : 2.2;
    meaCrown.material.emissiveIntensity = day ? 0 : 1.4;
    // Twin Towers: soft silver-white body glow + brighter spires at night.
    for (const g of towerGlows) g.emissiveIntensity = day ? 0 : (g === towerGlows[0] ? 0.55 : 1.2);
    for (const entry of nightMats) entry.mat.color.set(day ? entry.day : entry.night);
    traffic.setDay(day);
  }
  onDayNight(applyDayNight);

  /* ------------------------------------------------------- hotel pins */

  const labelLayer = document.createElement('div');
  labelLayer.className = 'city-labels';

  // Bottom-left hint, like the reference ("Drag to orbit · click a hotel").
  const cityHint = document.createElement('div');
  cityHint.className = 'hint city-hint';
  cityHint.textContent = window.matchMedia('(pointer: coarse)').matches
    ? 'Drag to orbit · pinch to zoom · tap a hotel'
    : 'Drag to orbit · right-drag to pan · scroll to zoom · click a hotel';

  const pinDots = []; // hidden while a room's window view is captured
  for (const key of ['jw', 'mea']) {
    const hotel = hotels.find((h) => h.key === key);
    const pos = key === 'jw' ? { x: JW.x, z: JW.z, y: 165 } : { x: MEA.x, z: MEA.z, y: 175 };
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'city-hotel-pin';
    el.innerHTML = `<span class="city-label-name">${hotel.shortName}</span>
      <span class="city-label-sub">${hotel.roomTypes.length} room type${hotel.roomTypes.length > 1 ? 's' : ''} in 3D</span>`;
    el.addEventListener('click', () => {
      if (onSelectHotel) onSelectHotel(hotel);
    });
    labelLayer.appendChild(el);
    hotelPins.push({ pos, el, hotel });
    // plain white pin dot above each hotel:
    const pin = new THREE.Mesh(
      new THREE.SphereGeometry(5, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    pin.position.set(pos.x, pos.y + 14, pos.z);
    scene.add(pin);
    pinDots.push(pin);
  }

  // Landmark labels join the same layer.
  for (const a of labelAnchors) labelLayer.appendChild(a.el);

  const tmpV = new THREE.Vector3();

  function syncLabels() {
    if (!labelsVisible) return;
    for (const a of labelAnchors) {
      tmpV.set(a.x, a.y, a.z).project(camera);
      if (tmpV.z > 1) {
        a.el.style.display = 'none';
        continue;
      }
      a.el.style.display = '';
      const x = (tmpV.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-tmpV.y * 0.5 + 0.5) * window.innerHeight;
      a.el.style.left = `${x}px`;
      a.el.style.top = `${y}px`;
      a.el.style.transform = 'translate(-50%, -100%)';
    }
    for (const p of hotelPins) {
      tmpV.set(p.pos.x, p.pos.y, p.pos.z).project(camera);
      if (tmpV.z > 1) {
        p.el.style.display = 'none';
        continue;
      }
      p.el.style.display = '';
      const x = (tmpV.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-tmpV.y * 0.5 + 0.5) * window.innerHeight;
      p.el.style.left = `${x}px`;
      p.el.style.top = `${y}px`;
      p.el.style.transform = 'translate(-50%, -100%)';
    }
  }

  let labelsVisible = false;

  /* ----------------------------------------------------- opening flight */

  let introTween = null;
  let readyFired = false;
  const lookTarget = new THREE.Vector3();

  function playIntro() {
    // Final view: high and wide, looking down at the KLCC area from the south,
    // so the hotels sit mid-frame, the park spreads below them and the Twin
    // Towers + KL Tower frame up behind — matching the reference layout.
    const towers = landmarksPos.towers;
    // Direction from the towers towards JW (pointing "south" down Bukit Bintang).
    const dx = JW.x - towers.x;
    const dz = JW.z - towers.z;
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;

    // Aim at the middle of everything: hotels + park + towers.
    const hotelsMid = { x: (JW.x + MEA.x) / 2, z: (JW.z + MEA.z) / 2 };
    lookTarget.set(
      (hotelsMid.x + towers.x + landmarksPos.klTower.x) / 3,
      90,
      (hotelsMid.z + towers.z + landmarksPos.klTower.z) / 3
    );
    controls.target.copy(lookTarget);

    // Camera due south of the target (north = -z in this conversion), high
    // up, angled down — keeps the hotel/tower line roughly vertical in frame
    // like the reference instead of skewing diagonally.
    const SOUTH = 1; // z grows southwards (lat decreases -> z increases)
    // A wider view (FOV bump) keeps the right-hand labels on screen.
    camera.fov = 55;
    camera.updateProjectionMatrix();
    const endPos = new THREE.Vector3(lookTarget.x - 140, 780, lookTarget.z + SOUTH * 1600);
    const startPos = new THREE.Vector3(lookTarget.x - 280, 1500, lookTarget.z + SOUTH * 2700);

    camera.position.copy(startPos);
    camera.lookAt(lookTarget);
    introEnd = { pos: endPos.clone(), target: lookTarget.clone() };

    readyFired = false;
    introTween = createTween({
      duration: 3.2,
      easing: easeInOutCubic,
      onUpdate: (k) => {
        camera.position.lerpVectors(startPos, endPos, k);
        // Keep the city in frame for the whole glide.
        camera.lookAt(lookTarget);
        // Signal "city in view" a moment into the glide so the fade-in
        // reveals the city, not empty sky.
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
        if (!readyFired) {
          readyFired = true;
          if (onCityReady) {
            onCityReady();
            onCityReady = null;
          }
        }
      },
    });
    controls.enabled = false;
  }

  let onCityReady = null;
  let introEnd = null; // the overview camera pose at the end of the opening glide

  /* ------------------------------------------------------------ API */

  function cityReady() {
    // Resolves once the intro glide has the city in view, so the stage
    // manager can fade in over the city instead of empty sky.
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

  const klCanvas = renderer.domElement;
  const onMove = (e) => {
    if (labelsVisible) setHover(pickAt(e.clientX, e.clientY));
  };
  const onClick = (e) => {
    if (!labelsVisible) return;
    const hit = pickAt(e.clientX, e.clientY);
    if (hit && onSelectHotel) onSelectHotel(hit.hotel);
  };

  /* ------------------------------------------------------------ API */

  function cityReady() {
    // Resolves once the intro glide has the city in view, so the stage
    // manager can fade in over the city instead of empty sky.
    return new Promise((resolve) => {
      onCityReady = resolve;
    });
  }

  /* ---------------------------------------------------- room window view */
  // KL rooms look out on THIS 3D city: a 360° cube snapshot taken from the
  // hotel's own position, at a room's floor height, just outside the facade
  // that faces the Petronas Twin Towers. No photo or HDRI needed, and it
  // follows day / night because the scene is always in the current mode.
  const viewRT = new THREE.WebGLCubeRenderTarget(1024);
  viewRT.texture.colorSpace = THREE.SRGBColorSpace;
  const viewCam = new THREE.CubeCamera(1, 6000, viewRT);
  function renderWindowView(hotelKey, { height = 75 } = {}) {
    const base = hotelKey === 'mea' ? MEA : JW;
    const T = landmarksPos.towers;
    const dx = T.x - base.x;
    const dz = T.z - base.z;
    const d = Math.hypot(dx, dz) || 1;
    const off = hotelKey === 'mea' ? 22 : 26; // half the tower depth + a little
    viewCam.position.set(base.x + (dx / d) * off, height, base.z + (dz / d) * off);
    for (const p of pinDots) p.visible = false;
    viewCam.update(renderer, scene);
    for (const p of pinDots) p.visible = true;
    return { texture: viewRT.texture, dir: { x: dx / d, z: dz / d } };
  }

  return {
    renderWindowView,
    scene,
    camera,
    controls,
    cityReady,
    hoverables,
    // Click a hotel: frame it to the left of the hotel card.
    flyToHotel(hotelKey) {
      const obj = hotelObjects[hotelKey];
      if (!obj) return;
      if (introTween) introTween.cancel();
      introTween = flyToObject({ camera, controls, object: obj });
    },
    // Click the city crumb while already in the city: glide back to the overview.
    overview() {
      if (!introEnd) return;
      if (introTween) introTween.cancel();
      introTween = flyCamera({ camera, controls, endPos: introEnd.pos, endTarget: introEnd.target, duration: 1.4 });
    },
    enter() {
      document.body.appendChild(labelLayer);
      document.body.appendChild(cityHint);
      labelsVisible = true;
      klCanvas.addEventListener('pointermove', onMove);
      klCanvas.addEventListener('click', onClick);
      // Catch up with the current global mode (the hook may have fired while
      // this stage was not mounted).
      applyDayNight(isDayMode());
      playIntro();
    },
    leave() {
      labelLayer.remove();
      cityHint.remove();
      labelsVisible = false;
      klCanvas.removeEventListener('pointermove', onMove);
      klCanvas.removeEventListener('click', onClick);
      setHover(null);
      if (introTween) {
        introTween.cancel();
        introTween = null;
      }
      controls.enabled = true;
      // Don't leave the stage manager waiting if we exit mid-glide.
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
