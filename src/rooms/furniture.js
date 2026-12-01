// Furniture library for room builders. Every piece returns a THREE.Group
// with its origin at the FOOTPRINT CENTRE (ground level, y=0) and the front
// facing +z. Built from boxes, rounded boxes and cylinders.
//
// Lamp shades and LED strips use shared emissive materials that glow
// brighter at night (driven by the day/night hooks).

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { onDayNight, isDayMode } from '../ui/dayNight.js';

/* --------------------------------------------------------- materials -- */

// Shared glow materials so one day/night hook drives them all.
const glowShadeMat = new THREE.MeshStandardMaterial({
  color: 0xfff1d4,
  emissive: 0xffe3ae,
  emissiveIntensity: 0.5,
  roughness: 0.8,
});
const ledStripMat = new THREE.MeshStandardMaterial({
  color: 0xf8fbff,
  emissive: 0xe8f2ff,
  emissiveIntensity: 0.7,
  roughness: 0.4,
});

onDayNight((day) => {
  glowShadeMat.emissiveIntensity = day ? 0.5 : 1.6;
  ledStripMat.emissiveIntensity = day ? 0.7 : 1.9;
});
glowShadeMat.emissiveIntensity = isDayMode() ? 0.5 : 1.6;
ledStripMat.emissiveIntensity = isDayMode() ? 0.7 : 1.9;

const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.65 });
const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4e3d2c, roughness: 0.6 });
const fabricMat = new THREE.MeshStandardMaterial({ color: 0xb9b2a6, roughness: 1 });
const charcoalMat = new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.95 });
const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.4 });
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, roughness: 0.2, metalness: 0.9 });
const blackMat = new THREE.MeshStandardMaterial({ color: 0x1f2327, roughness: 0.5 });
const screenMat = new THREE.MeshStandardMaterial({ color: 0x0c0e11, roughness: 0.3, metalness: 0.2 });

function box(w, h, d, mat, { radius = 0.02 } = {}) {
  const geo =
    radius > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function cyl(rTop, rBottom, h, mat, { seg = 20 } = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function group(...children) {
  const g = new THREE.Group();
  const kids = children.filter(Boolean);
  if (kids.length) g.add(...kids); // add() with no arguments logs an error
  return g;
}

/* ------------------------------------------------------------- pieces -- */

// Bed: width (x) × length (z), headboard at the back (-z), front faces +z.
// {base: 0x hex, runner: 0x hex} for the duvet base colour + runner stripe.
export function bed(width, length, { base = 0xe9e4d8, runner = 0x7a4a52 } = {}) {
  const g = new THREE.Group();
  const mattressH = 0.28;
  const frameH = 0.22;

  // Frame.
  const frame = box(width, frameH, length, darkWoodMat, { radius: 0.03 });
  frame.position.set(0, frameH / 2, 0);
  g.add(frame);

  // Mattress + duvet.
  const duvetMat = new THREE.MeshStandardMaterial({ color: base, roughness: 1 });
  const mattress = box(width - 0.06, mattressH, length - 0.06, duvetMat, { radius: 0.05 });
  mattress.position.set(0, frameH + mattressH / 2, 0.01);
  g.add(mattress);

  // Runner stripe across the foot end.
  const runnerMat = new THREE.MeshStandardMaterial({ color: runner, roughness: 1 });
  const runnerMesh = box(width - 0.02, 0.03, length * 0.35, runnerMat, { radius: 0.01 });
  runnerMesh.position.set(0, frameH + mattressH + 0.015, length / 2 - length * 0.175);
  g.add(runnerMesh);

  // Pillows (2 for a king, 1 for a twin-width bed).
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf6f4f0, roughness: 0.9 });
  const nPillows = width > 1.4 ? 2 : 1;
  for (let i = 0; i < nPillows; i++) {
    const pw = (width - 0.16) / nPillows;
    const pillow = box(pw, 0.12, 0.5, pillowMat, { radius: 0.06 });
    pillow.position.set(
      nPillows === 1 ? 0 : (i - 0.5) * (pw + 0.08),
      frameH + mattressH + 0.06,
      -length / 2 + 0.35
    );
    pillow.rotation.x = -0.15;
    g.add(pillow);
  }

  // Headboard.
  const headboard = box(width, 0.9, 0.09, charcoalMat, { radius: 0.04 });
  headboard.position.set(0, 0.62, -length / 2 - 0.045);
  g.add(headboard);

  return g;
}

// Floating nightstand: wall-mounted drawer unit, front faces +z.
export function nightstand() {
  const g = group();
  const body = box(0.5, 0.35, 0.4, darkWoodMat, { radius: 0.02 });
  body.position.set(0, 0.6, 0);
  g.add(body);
  const drawer = box(0.42, 0.1, 0.02, blackMat, { radius: 0.01 });
  drawer.position.set(0, 0.6, 0.21);
  g.add(drawer);
  return g;
}

// Drum table lamp with a glowing shade (shared glow material).
export function drumLamp() {
  const g = group();
  const base = cyl(0.09, 0.11, 0.03, blackMat);
  base.position.set(0, 0.015, 0);
  const stem = cyl(0.02, 0.02, 0.3, blackMat);
  stem.position.set(0, 0.18, 0);
  const shade = cyl(0.14, 0.17, 0.16, glowShadeMat);
  shade.position.set(0, 0.4, 0);
  g.add(base, stem, shade);
  return g;
}

// Floor lamp with a glowing shade on a tall stem.
export function floorLamp() {
  const g = group();
  const base = cyl(0.14, 0.16, 0.03, blackMat);
  base.position.set(0, 0.015, 0);
  const stem = cyl(0.018, 0.018, 1.35, blackMat);
  stem.position.set(0, 0.7, 0);
  const shade = cyl(0.1, 0.13, 0.22, glowShadeMat);
  shade.position.set(0, 1.45, 0);
  g.add(base, stem, shade);
  return g;
}

// Armchair; seat faces +z.
export function armchair({ colour = 0xc96f3b } = {}) {
  const g = group();
  const mat = new THREE.MeshStandardMaterial({ color: colour, roughness: 1 });
  const seat = box(0.72, 0.32, 0.62, mat, { radius: 0.08 });
  seat.position.set(0, 0.36, 0.05);
  const back = box(0.72, 0.62, 0.16, mat, { radius: 0.08 });
  back.position.set(0, 0.67, -0.28);
  back.rotation.x = -0.12;
  for (const s of [-1, 1]) {
    const arm = box(0.14, 0.24, 0.58, mat, { radius: 0.05 });
    arm.position.set(s * 0.42, 0.55, 0.02);
    g.add(arm);
  }
  g.add(seat, back);
  return g;
}

export function ottoman({ colour = 0x9a5a49 } = {}) {
  const g = group();
  const mat = new THREE.MeshStandardMaterial({ color: colour, roughness: 1 });
  const top = box(0.55, 0.14, 0.55, mat, { radius: 0.05 });
  top.position.set(0, 0.32, 0);
  const leg1 = cyl(0.02, 0.03, 0.26, darkWoodMat);
  leg1.position.set(0, 0.13, 0);
  g.add(top, leg1);
  return g;
}

// Round desk with chrome X legs.
export function deskRound() {
  const g = group();
  const top = cyl(0.55, 0.55, 0.035, darkWoodMat);
  top.position.set(0, 0.74, 0);
  // X legs from two crossed boxes.
  for (const r of [Math.PI / 4, -Math.PI / 4]) {
    const leg = box(0.05, 0.72, 0.05, chromeMat, { radius: 0.01 });
    leg.position.set(0, 0.36, 0);
    leg.rotation.y = r;
    g.add(leg);
  }
  g.add(top);
  return g;
}

// Office chair (mesh seat, simple star base).
export function officeChair() {
  const g = group();
  const seat = box(0.45, 0.08, 0.45, charcoalMat, { radius: 0.04 });
  seat.position.set(0, 0.46, 0);
  const back = box(0.42, 0.55, 0.07, charcoalMat, { radius: 0.04 });
  back.position.set(0, 0.78, -0.22);
  back.rotation.x = -0.1;
  const post = cyl(0.03, 0.03, 0.3, chromeMat);
  post.position.set(0, 0.3, 0);
  for (let i = 0; i < 5; i++) {
    const arm = box(0.05, 0.04, 0.28, blackMat, { radius: 0.01 });
    const a = (i / 5) * Math.PI * 2;
    arm.position.set(Math.sin(a) * 0.15, 0.06, Math.cos(a) * 0.15);
    arm.rotation.y = a;
    g.add(arm);
    const wheel = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), blackMat);
    wheel.position.set(Math.sin(a) * 0.27, 0.03, Math.cos(a) * 0.27);
    g.add(wheel);
  }
  g.add(seat, back, post);
  return g;
}

// Sofa with seat cushions; front faces +z.
export function sofa(width = 1.8, { colour = 0xcfc6b4 } = {}) {
  const g = group();
  const mat = new THREE.MeshStandardMaterial({ color: colour, roughness: 1 });
  const base = box(width, 0.28, 0.8, mat, { radius: 0.06 });
  base.position.set(0, 0.26, 0);
  const back = box(width, 0.45, 0.18, mat, { radius: 0.06 });
  back.position.set(0, 0.6, -0.31);
  for (const s of [-1, 1]) {
    const arm = box(0.16, 0.3, 0.78, mat, { radius: 0.05 });
    arm.position.set(s * (width / 2 - 0.08), 0.5, 0);
    g.add(arm);
  }
  // Seat cushions.
  const n = width > 1.5 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const cw = (width - 0.36) / n;
    const cushion = box(cw, 0.12, 0.58, mat, { radius: 0.05 });
    cushion.position.set(n === 1 ? 0 : (i - 0.5) * (cw + 0.04), 0.44, 0.06);
    g.add(cushion);
  }
  g.add(base, back);
  return g;
}

// Round dining table with n chairs around it.
export function diningTable(chairCount = 2) {
  const g = group();
  const top = cyl(0.55, 0.55, 0.04, whiteMat);
  top.position.set(0, 0.73, 0);
  const post = cyl(0.05, 0.05, 0.7, chromeMat);
  post.position.set(0, 0.36, 0);
  const foot = cyl(0.28, 0.3, 0.03, chromeMat);
  foot.position.set(0, 0.02, 0);
  g.add(top, post, foot);
  const chairs = [];
  for (let i = 0; i < chairCount; i++) {
    const a = (i / chairCount) * Math.PI * 2 + Math.PI / chairCount;
    const c = diningChair();
    c.position.set(Math.sin(a) * 0.95, 0, Math.cos(a) * 0.95);
    c.rotation.y = a + Math.PI; // face the table
    g.add(c);
    chairs.push(c);
  }
  return g;
}

export function diningChair() {
  const g = group();
  const seat = box(0.42, 0.05, 0.42, darkWoodMat, { radius: 0.02 });
  seat.position.set(0, 0.45, 0);
  const back = box(0.42, 0.45, 0.04, darkWoodMat, { radius: 0.02 });
  back.position.set(0, 0.7, -0.19);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = cyl(0.02, 0.02, 0.43, darkWoodMat);
    leg.position.set(sx * 0.17, 0.22, sz * 0.17);
    g.add(leg);
  }
  g.add(seat, back);
  return g;
}

// Console with a backlit LED strip under the top.
export function consoleTable() {
  const g = group();
  const top = box(1.4, 0.05, 0.38, darkWoodMat, { radius: 0.01 });
  top.position.set(0, 0.8, 0);
  const led = box(1.3, 0.015, 0.3, ledStripMat);
  led.position.set(0, 0.775, 0);
  for (const sx of [-1, 1]) {
    const leg = box(0.05, 0.78, 0.3, blackMat, { radius: 0.01 });
    leg.position.set(sx * 0.62, 0.4, 0);
    g.add(leg);
  }
  g.add(top, led);
  return g;
}

// TV on a low stand (or wall): panel with a dark screen.
export function tv(diagonal = 1.4) {
  const g = group();
  const w = diagonal * 0.87;
  const h = diagonal * 0.5;
  const panel = box(w, h, 0.045, blackMat, { radius: 0.01 });
  panel.position.set(0, 0, 0);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), screenMat);
  screen.position.set(0, 0, 0.025);
  g.add(panel, screen);
  return g;
}

export function wardrobe() {
  const g = group();
  const body = box(1.3, 2.05, 0.6, darkWoodMat, { radius: 0.02 });
  body.position.set(0, 1.03, 0);
  const line = box(0.015, 1.9, 0.02, blackMat, { radius: 0 });
  line.position.set(0, 1.03, 0.31);
  g.add(body, line);
  return g;
}

// Built-in tub: box sunk into a surround, front faces +z.
export function tubBuiltIn() {
  const g = group();
  const surround = box(1.8, 0.55, 0.8, whiteMat, { radius: 0.03 });
  surround.position.set(0, 0.275, 0);
  const water = box(1.66, 0.04, 0.66, new THREE.MeshStandardMaterial({ color: 0xcfe4ec, roughness: 0.1, metalness: 0.2 }), { radius: 0.02 });
  water.position.set(0, 0.5, 0);
  g.add(surround, water);
  return g;
}

// Freestanding oval tub.
export function tubOval() {
  const g = group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), whiteMat);
  shell.scale.set(0.85, 0.32, 0.45);
  shell.position.y = 0.32;
  const rim = cyl(0.8, 0.8, 0.05, whiteMat, { seg: 32 });
  rim.scale.z = 0.5;
  rim.position.y = 0.58;
  g.add(shell, rim);
  return g;
}

// Vessel-sink vanity: counter + basin + tap; front faces +z.
export function vanity() {
  const g = group();
  const counter = box(1.2, 0.08, 0.5, darkWoodMat, { radius: 0.02 });
  counter.position.set(0, 0.85, 0);
  const basin = cyl(0.19, 0.14, 0.12, whiteMat, { seg: 24 });
  basin.position.set(0, 0.94, 0);
  const tap = cyl(0.015, 0.015, 0.22, chromeMat);
  tap.position.set(0, 1.0, -0.18);
  const spout = box(0.16, 0.02, 0.02, chromeMat, { radius: 0.005 });
  spout.position.set(0.07, 1.1, -0.18);
  for (const sx of [-1, 1]) {
    const leg = box(0.05, 0.82, 0.42, blackMat, { radius: 0.01 });
    leg.position.set(sx * 0.55, 0.41, 0);
    g.add(leg);
  }
  g.add(counter, basin, tap, spout);
  return g;
}

export function toilet() {
  const g = group();
  const tank = box(0.4, 0.5, 0.16, whiteMat, { radius: 0.04 });
  tank.position.set(0, 0.7, -0.24);
  const bowl = cyl(0.19, 0.16, 0.4, whiteMat, { seg: 24 });
  bowl.scale.z = 1.25;
  bowl.position.set(0, 0.25, 0.02);
  const lid = box(0.44, 0.05, 0.5, whiteMat, { radius: 0.03 });
  lid.position.set(0, 0.46, 0.03);
  g.add(tank, bowl, lid);
  return g;
}

export function stool() {
  const g = group();
  const top = cyl(0.17, 0.17, 0.04, darkWoodMat);
  top.position.set(0, 0.45, 0);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = cyl(0.018, 0.018, 0.44, darkWoodMat);
    leg.position.set(Math.sin(a) * 0.12, 0.22, Math.cos(a) * 0.12);
    leg.rotation.z = Math.sin(a) * 0.12;
    leg.rotation.x = -Math.cos(a) * 0.12;
    g.add(leg);
  }
  g.add(top);
  return g;
}

export const sharedMaterials = {
  glowShadeMat,
  ledStripMat,
  woodMat,
  darkWoodMat,
  fabricMat,
  charcoalMat,
  whiteMat,
  chromeMat,
  blackMat,
};
