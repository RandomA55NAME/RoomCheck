// Room stage: builds the 3D room for the selected room type with first-person
// walking (drag to look, WASD to move, collision + wall slide). The near
// plane is 0.06 m per the anti-flicker rules. Rooms with a builder in
// BUILDERS get their real layout; any other room key shows the test room.

import * as THREE from 'three';
import { buildTestRoom } from './rooms/builders/test.js';
import { buildJwKing } from './rooms/builders/jwKing.js';
import { buildJwTwin } from './rooms/builders/jwTwin.js';
import { buildJwStudio } from './rooms/builders/jwStudio.js';
import { buildMea1br } from './rooms/builders/mea1br.js';
import { createWalk, createWalkPad } from './rooms/walk.js';
import { isDayMode, onDayNight } from './ui/dayNight.js';

// Room key → builder. Rooms without a builder yet show the test room.
const BUILDERS = { jwKing: buildJwKing, jwTwin: buildJwTwin, jwStudio: buildJwStudio, mea1br: buildMea1br };

export function createRoomStage({ renderer, getRoomKey }) {
  const scene = new THREE.Scene();
  const DAY_BG = new THREE.Color(0x9fd4ff);
  const NIGHT_BG = new THREE.Color(0x0a1226);
  scene.background = DAY_BG.clone();

  // Camera: near plane 0.06 per the anti-flicker rules; rotation order YXZ
  // is set by the walk module.
  const camera = new THREE.PerspectiveCamera(
    62,
    window.innerWidth / window.innerHeight,
    0.06,
    60
  );

  // Sun through the window + soft fill.
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.2);
  sun.position.set(2, 6, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -8;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 25;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(0xeaf4ff, 0xb9b09a, 0.9);
  scene.add(hemi);

  function applyDayNight(day) {
    scene.background.copy(day ? DAY_BG : NIGHT_BG);
    sun.intensity = day ? 2.2 : 0.12;
    hemi.intensity = day ? 0.9 : 0.18;
  }
  applyDayNight(isDayMode());
  onDayNight(applyDayNight);

  // Build the current room (rebuilt on enter so switching rooms works).
  let ctx = null;
  let walk = null;
  let walkPad = null;

  function buildRoom() {
    // Tear down any previous room.
    if (walk) walk.detach();
    if (ctx) {
      scene.remove(ctx.group);
    }
    if (walkPad) {
      walkPad.el.remove();
    }

    const key = getRoomKey ? getRoomKey() : 'test';
    ctx = (BUILDERS[key] || buildTestRoom)();
    scene.add(ctx.group);

    // Aim the sun through the room's window wall (z = L for these rooms).
    sun.position.set(ctx.W / 2 + 1, 6, ctx.L + 6);
    sun.target.position.set(ctx.W / 2, 0.5, ctx.L / 2);
    sun.target.updateMatrixWorld();
    scene.add(sun.target);

    // Walking: camera, collision obstacles, room bounds, start position.
    walk = createWalk({
      camera,
      dom: renderer.domElement,
      obstacles: ctx.obstacles,
      W: ctx.W,
      L: ctx.L,
      start: ctx.start || { x: ctx.W / 2, z: 0.6, yaw: Math.PI }, // yaw π = facing +z, into the room
    });
    // The floor for double-click walk-to: the first mesh in the group is the
    // floor plane built by ctx.floor().
    walk.setFloor(ctx.group.children.find((c) => c.isMesh && c.geometry?.type === 'PlaneGeometry'));

    walkPad = createWalkPad({
      onReset: () => walk.reset(),
    });
    document.body.appendChild(walkPad.el);
    walk.attach();
  }

  return {
    scene,
    camera,
    controls: { enabled: true, update() {} }, // walk replaces OrbitControls
    get ctx() { return ctx; },
    enter() {
      buildRoom();
    },
    leave() {
      if (walk) walk.detach();
      if (walkPad) walkPad.el.remove();
    },
    update(dt) {
      // Cap the frame time so walking speed stays steady on slow computers.
      const capped = Math.min(dt, 0.1);
      if (walk) walk.update(capped);
      if (ctx) {
        // Doors react to the player position.
        ctx.updateDoors({ x: walk.playerPos.x, z: walk.playerPos.z }, capped);
      }
    },
    resize() {},
  };
}
