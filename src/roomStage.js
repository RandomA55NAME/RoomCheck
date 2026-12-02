// Room stage: builds the 3D room for the selected room type with first-person
// walking (drag to look, WASD to move, collision + wall slide), the window
// view (equirectangular photo as background + reflections), day/night
// lighting, the room panel and the minimap. Near plane 0.06 m per the
// anti-flicker rules. Rooms with a builder in BUILDERS get their real layout;
// any other room key shows the test room.

import * as THREE from 'three';
import { buildTestRoom } from './rooms/builders/test.js';
import { buildJwKing } from './rooms/builders/jwKing.js';
import { buildJwTwin } from './rooms/builders/jwTwin.js';
import { buildJwStudio } from './rooms/builders/jwStudio.js';
import { buildMea1br } from './rooms/builders/mea1br.js';
import { createWalk, createWalkPad } from './rooms/walk.js';
import { createMinimap } from './rooms/minimap.js';
import { createPhotoSpots } from './rooms/photoSpots.js';
import { createMeasure } from './rooms/measure.js';
import { createRoomPanel } from './ui/roomPanel.js';
import { isDayMode, onDayNight } from './ui/dayNight.js';

// Photo spot definitions from notes/room-layouts.md: photo, label, camera
// position, look-at point, horizontal FOV, photo aspect, flip flag.
const PHOTO_SPOTS = {
  jwKing: [
    { photo: 'jw_king_bed.jpg', label: 'Bedroom', pos: [0.3, 1.3, 4.4], look: [4.3, 1.0, 6.7], fov: 80, aspect: 1.5 },
    { photo: 'jw_king_bath.jpg', label: 'Bathroom', pos: [2.25, 1.35, 3.05], look: [1.1, 1.05, 0], fov: 84, aspect: 1.5 },
  ],
  jwTwin: [
    { photo: 'jw_twin_bed.jpg', label: 'Bedroom', pos: [3.95, 1.3, 3.75], look: [1.2, 1.0, 7.2], fov: 82, aspect: 1.5 },
    { photo: 'jw_king_bath.jpg', label: 'Bathroom', pos: [2.25, 1.35, 3.05], look: [1.1, 1.05, 0], fov: 84, aspect: 1.5 },
  ],
  jwStudio: [
    { photo: 'jw_studio.jpg', label: 'Studio', pos: [5.2, 1.2, 6.55], look: [0, 1.0, 7.3], fov: 78, aspect: 1.5 },
  ],
};

// Room key → builder. Rooms without a builder yet show the test room.
const BUILDERS = { jwKing: buildJwKing, jwTwin: buildJwTwin, jwStudio: buildJwStudio, mea1br: buildMea1br };

// Window views: equirectangular photos per view type (city / sea).
const VIEW_FILES = {
  city: { day: 'assets/view_day.jpg', night: 'assets/view_night.jpg' },
  sea: { day: 'assets/view_sea_day.jpg', night: 'assets/view_sea_night.jpg' },
};

export function createRoomStage({ renderer, toast = () => {}, getRoomKey, getHotel, getRoom, onSwitchRoom }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd4ff); // until the view photo loads

  const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.06, 300);

  /* ------------------------------------------------------ window view */

  const loader = new THREE.TextureLoader();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const views = {}; // 'city-day' → { tex, env }
  function getView(kind, mode) {
    const k = `${kind}-${mode}`;
    if (!views[k]) {
      const entry = { tex: null, env: null };
      views[k] = entry;
      loader.load(VIEW_FILES[kind][mode], (t) => {
        t.mapping = THREE.EquirectangularReflectionMapping;
        t.colorSpace = THREE.SRGBColorSpace;
        entry.tex = t;
        entry.env = pmrem.fromEquirectangular(t).texture;
        if (currentView === k) applyView();
      });
    }
    return views[k];
  }
  let viewKind = 'city';
  let currentView = '';
  function applyView() {
    const v = views[currentView];
    if (!v || !v.tex) return;
    scene.background = v.tex;
    scene.environment = v.env;
  }
  // Preload both city views so day/night switches are instant.
  getView('city', 'day');
  getView('city', 'night');

  /* ---------------------------------------------------------- lights */

  // Sun through the window + soft sky fill. Night: sun off, lamps take over.
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.5, far: 40 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xeaf4ff, 0xb9b09a, 0.6);
  scene.add(hemi);

  function applyDayNight(day) {
    currentView = `${viewKind}-${day ? 'day' : 'night'}`;
    getView(viewKind, day ? 'day' : 'night');
    applyView();
    sun.intensity = day ? 2.4 : 0;
    hemi.intensity = day ? 0.6 : 0.12;
    scene.environmentIntensity = day ? 0.55 : 0.25;
    if (ctx) ctx.materials.curtainMat.color.set(day ? 0xd8d2c4 : 0x8f8a80); // sheers slightly darker at night
  }

  /* ---------------------------------------------------- room + UI */

  let ctx = null;
  let walk = null;
  let walkPad = null;
  const minimap = createMinimap();
  // Bottom-right HUD: walk pad next to the minimap.
  const hud = document.createElement('div');
  hud.className = 'room-hud';

  function setSheers(open) {
    for (const s of ctx.sheers) s.visible = !open;
  }

  // Nearest free spot in front of a window, facing it.
  function goToWindow() {
    if (!ctx || !ctx.winLines.length) return;
    let best = null;
    for (const [x0, z0, x1, z1] of ctx.winLines) {
      const alongX = z0 === z1;
      const mid = alongX ? { x: (x0 + x1) / 2, z: z0 } : { x: x0, z: (z0 + z1) / 2 };
      for (let z = 0.3; z < ctx.L; z += 0.1) {
        for (let x = 0.3; x < ctx.W; x += 0.1) {
          const dWin = alongX ? Math.abs(z - z0) : Math.abs(x - x0);
          if (dWin > 1.3 || walk.collides(x, z)) continue;
          const d = Math.hypot(x - mid.x, z - mid.z);
          if (!best || d < best.d) best = { x, z, d, yaw: alongX ? (z0 > ctx.L / 2 ? Math.PI : 0) : (x0 > ctx.W / 2 ? -Math.PI / 2 : Math.PI / 2) };
        }
      }
    }
    if (!best) return toast("Can't reach a window from here.");
    walk.setPose(best.x, best.z, best.yaw, -0.05);
    setSheers(true);
  }

  /* ---------------------------------------------- photo spots & measure */

  const photoSpots = createPhotoSpots({
    renderer,
    camera,
    walk,
    toast,
    onExit: () => panel.refresh?.(),
  });

  const measure = createMeasure({
    renderer,
    camera,
    walk,
    toast,
    onList: (list) => panel.showMeasurements?.(list),
  });
  measure.attach();

  const panel = createRoomPanel({
    toast,
    actions: {
      door: () => walk.reset(),
      window: goToWindow,
      sheers: (open) => setSheers(open),
      viewer: (v) => {
        walk.setViewer(v);
        if (walk.collides(walk.pos.x, walk.pos.y)) {
          walk.reset();
          toast('Moved you back to the door — the wheelchair needs more space here.');
        }
      },
      switchRoom: (room) => onSwitchRoom && onSwitchRoom(room),
      measure: () => {
        const on = measure.toggle();
        toast(on ? 'Measure on — click two points. (M)' : 'Measure off.');
      },
      spots: () => {
        photoSpots.showLabels(true);
        toast('Click a gold photo label to compare with the listing photo.');
      },
      photo: (i) => {
        const spots = PHOTO_SPOTS[getRoomKey ? getRoomKey() : ''] || [];
        if (spots[i]) photoSpots.flyTo(spots[i]);
      },
      clearMeasure: () => measure.clear(),
    },
  });

  function buildRoom() {
    // Tear down any previous room.
    if (walk) walk.detach();
    if (ctx) scene.remove(ctx.group);
    if (walkPad) walkPad.el.remove();

    const key = getRoomKey ? getRoomKey() : 'test';
    ctx = (BUILDERS[key] || buildTestRoom)();
    scene.add(ctx.group);

    const room = getRoom && getRoom();
    viewKind = room?.windowView === 'sea' ? 'sea' : 'city';

    // Aim the sun through the window side.
    const sideWindow = ctx.winLines.length && ctx.winLines[0][1] !== ctx.winLines[0][3];
    if (sideWindow) sun.position.set(ctx.W + 10, 9, ctx.L * 0.65);
    else sun.position.set(ctx.W / 2 + 2, 9, ctx.L + 10);
    sun.target.position.set(ctx.W / 2, 0, ctx.L / 2);
    applyDayNight(isDayMode());

    walk = createWalk({
      camera,
      dom: renderer.domElement,
      obstacles: ctx.obstacles,
      W: ctx.W,
      L: ctx.L,
      start: ctx.start || { x: ctx.W / 2, z: 0.6, yaw: Math.PI }, // yaw π = facing +z, into the room
    });
    walk.setViewer(panel.viewer);
    walk.setFloor(ctx.group.children.find((c) => c.isMesh && c.geometry?.type === 'PlaneGeometry'));
    walk.attach();

    walkPad = createWalkPad({ onReset: () => walk.reset() });
    hud.replaceChildren(walkPad.el, minimap.el);
    document.body.appendChild(hud);

    // Photo spots + measuring are (re)bound to this room.
    photoSpots.setSpots(PHOTO_SPOTS[key] || []);
    photoSpots.showLabels(false);
    photoSpots.exit();
    measure.clear();
    measure.setScene(ctx.group);
    scene.add(measure.overlay);
    document.body.appendChild(measure.labelLayer);

    const hotel = getHotel && getHotel();
    if (hotel && room) panel.show(hotel, room, ctx);
  }

  onDayNight(applyDayNight);

  return {
    scene,
    camera,
    controls: { enabled: true, update() {} }, // walk replaces OrbitControls
    get ctx() { return ctx; },
    get walk() { return walk; },
    goToWindow,
    enter() {
      buildRoom();
    },
    leave() {
      if (walk) walk.detach();
      hud.remove();
      panel.hide();
      photoSpots.exit();
      photoSpots.showLabels(false);
      measure.labelLayer.remove();
      scene.remove(measure.overlay);
      measure.clear();
    },
    update(dt) {
      const capped = Math.min(dt, 0.1); // steady walking speed on slow computers
      if (photoSpots.active) {
        // The comparison view is showing: animate its flight, nothing else.
        photoSpots.update(capped);
        return;
      }
      if (walk) walk.update(capped);
      if (ctx && walk) {
        ctx.updateDoors({ x: walk.playerPos.x, z: walk.playerPos.z }, capped);
        minimap.draw(ctx, { x: walk.playerPos.x, z: walk.playerPos.z, yaw: walk.yaw });
      }
      photoSpots.update(capped);
      measure.update();
    },
    resize() {
      photoSpots.resize();
    },
  };
}
