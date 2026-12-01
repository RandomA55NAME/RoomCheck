// Room stage: shows the 3D room for the selected room type (currently the
// engine's test room) with an orbit camera. The near plane is 0.06 m and
// soft shadows are on, per the anti-flicker rules in notes/room-layouts.md.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildTestRoom } from './rooms/builders/test.js';
import { isDayMode, onDayNight } from './ui/dayNight.js';

export function createRoomStage({ renderer }) {
  const scene = new THREE.Scene();
  const DAY_BG = new THREE.Color(0x9fd4ff);
  const NIGHT_BG = new THREE.Color(0x0a1226);
  scene.background = DAY_BG.clone();

  // Build the room through the engine (test room for now).
  const ctx = buildTestRoom();
  scene.add(ctx.group);

  // Sun through the window + soft fill.
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.2);
  sun.position.set(2, 6, 12); // from beyond the window wall (z = L)
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -6;
  sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 6;
  sun.shadow.camera.bottom = -6;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 25;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(0xeaf4ff, 0xb9b09a, 0.55);
  scene.add(hemi);

  function applyDayNight(day) {
    scene.background.copy(day ? DAY_BG : NIGHT_BG);
    sun.intensity = day ? 2.2 : 0.12;
    hemi.intensity = day ? 0.55 : 0.14;
  }
  applyDayNight(isDayMode());
  onDayNight(applyDayNight);

  // Camera: near plane 0.06 per the anti-flicker rules.
  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.06,
    60
  );
  const { W, L } = ctx;
  camera.position.set(W / 2, 2.4, L + 3.5);
  camera.lookAt(W / 2, 1, L / 2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(W / 2, 1, L / 2);
  controls.enableDamping = true;
  controls.minDistance = 0.8;
  controls.maxDistance = 14;

  // A movable "player" position for the door proximity test (the walk mode
  // replaces this later; for now it follows the camera target).
  const playerPos = new THREE.Vector3(W / 2, 0, L / 2);

  return {
    scene,
    camera,
    controls,
    ctx,
    enter() {},
    leave() {},
    update(dt) {
      // Door swings react to the (camera-target) player position.
      playerPos.copy(controls.target);
      ctx.updateDoors(playerPos, dt);
      controls.update();
    },
    resize() {},
  };
}
