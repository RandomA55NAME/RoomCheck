// Stylised traffic for the city stages (KL, Penang): cars flowing along
// straight routes and boats on the water. Cars are scaled up a little so they
// read from the city camera, all instanced (two draw calls for every car).
// At night each car and boat carries a warm light.
//
// routes: [{ o: {x, z}, dir: {x, z} (unit), len (half length, m), w (weight), back }]
// boats:  [{ o, dir, len, back, speed, size (1 = river boat, 2.5 = ship) }]
// hide(x, z): true where a car should dip out of sight (parks, landmarks)

import * as THREE from 'three';

export function createTraffic(scene, { routes, cars = 220, boats = [], hide = () => false, seed = 7 }) {
  let rnd = seed >>> 0;
  const rand = () => ((rnd = (rnd * 1664525 + 1013904223) >>> 0) / 4294967296);

  const carGeo = new THREE.BoxGeometry(8, 3.2, 3.8);
  carGeo.translate(0, 1.8, 0);
  const carMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.3 });
  const carMesh = new THREE.InstancedMesh(carGeo, carMat, cars);
  const lampGeo = new THREE.BoxGeometry(9, 1.2, 4.2);
  lampGeo.translate(0, 2.2, 0);
  const lampMesh = new THREE.InstancedMesh(lampGeo, new THREE.MeshBasicMaterial({ color: 0xffd27a }), cars);
  lampMesh.visible = false;

  const hullGeo = new THREE.BoxGeometry(34, 3, 8);
  hullGeo.translate(0, 1.6, 0);
  const cabinGeo = new THREE.BoxGeometry(24, 2.6, 6.4);
  cabinGeo.translate(0, 4.4, 0);
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.5 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x9fb8c8, roughness: 0.15, metalness: 0.4, emissive: 0xffd27a, emissiveIntensity: 0 });
  const nb = Math.max(1, boats.length);
  const hullMesh = new THREE.InstancedMesh(hullGeo, hullMat, nb);
  const cabinMesh = new THREE.InstancedMesh(cabinGeo, cabinMat, nb);
  hullMesh.count = cabinMesh.count = boats.length;
  scene.add(carMesh, lampMesh, hullMesh, cabinMesh);

  const COLS = [0xf2f2f2, 0x1d1f24, 0x8a9099, 0xb8bec6, 0x2f4f7f, 0x8c1d22, 0xd8c9a8, 0x3c5a45];
  const col = new THREE.Color();
  const movers = [];
  const wsum = routes.reduce((s, r) => s + (r.w ?? 1), 0);
  for (let k = 0; k < cars; k++) {
    let pick = rand() * wsum;
    let r = routes[routes.length - 1];
    for (const x of routes) if ((pick -= x.w ?? 1) < 0) { r = x; break; }
    movers.push({ car: true, k, o: r.o, dir: r.dir, len: r.len, sgn: r.back ? -1 : 1, t: (rand() * 2 - 1) * r.len, speed: 14 + rand() * 10, size: 1 });
    col.setHex(COLS[Math.floor(rand() * COLS.length)]);
    carMesh.setColorAt(k, col);
  }
  if (carMesh.instanceColor) carMesh.instanceColor.needsUpdate = true;
  boats.forEach((b, k) => movers.push({ car: false, k, o: b.o, dir: b.dir, len: b.len, sgn: b.back ? -1 : 1, t: (rand() * 2 - 1) * b.len, speed: b.speed ?? 6, size: b.size ?? 1 }));

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);
  function update(dt) {
    for (const v of movers) {
      v.t += v.sgn * v.speed * dt;
      if (v.t > v.len) v.t -= 2 * v.len;
      if (v.t < -v.len) v.t += 2 * v.len;
      const x = v.o.x + v.dir.x * v.t;
      const z = v.o.z + v.dir.z * v.t;
      p.set(x, v.car ? 0 : 0.1, z);
      q.setFromAxisAngle(Y, Math.atan2(-v.dir.z * v.sgn, v.dir.x * v.sgn));
      s.setScalar(v.car && hide(x, z) ? 0 : v.size);
      m.compose(p, q, s);
      if (v.car) {
        carMesh.setMatrixAt(v.k, m);
        lampMesh.setMatrixAt(v.k, m);
      } else {
        hullMesh.setMatrixAt(v.k, m);
        cabinMesh.setMatrixAt(v.k, m);
      }
    }
    carMesh.instanceMatrix.needsUpdate = true;
    lampMesh.instanceMatrix.needsUpdate = true;
    hullMesh.instanceMatrix.needsUpdate = true;
    cabinMesh.instanceMatrix.needsUpdate = true;
  }
  update(0);

  function setDay(day) {
    lampMesh.visible = !day;
    carMat.color.set(day ? 0xffffff : 0x55595f);
    cabinMat.emissiveIntensity = day ? 0 : 0.9;
  }

  return { update, setDay };
}
