// Room stage: builds the 3D room for the selected room type with first-person
// walking (drag to look, WASD to move, collision + wall slide), the window
// view (equirectangular photo as background + reflections), day/night
// lighting, the room panel and the minimap. Near plane 0.06 m per the
// anti-flicker rules. Rooms with a builder in BUILDERS get their real layout;
// any other room key shows the test room.

import * as THREE from 'three';
import { buildTestRoom } from './rooms/builders/test.js';
import { BUILDERS } from './rooms/builders/index.js';
import { createWalk, createWalkPad } from './rooms/walk.js';
import { createMinimap } from './rooms/minimap.js';
import { createPhotoSpots } from './rooms/photoSpots.js';
import { createMeasure } from './rooms/measure.js';
import { wheelchairRoutes } from './rooms/wheelchair.js';
import { createTour } from './rooms/tour.js';
import { createExtras } from './rooms/extras.js';
import { createRoomPanel } from './ui/roomPanel.js';
import { createRoomToolbar } from './ui/roomToolbar.js';
import { createStayFit } from './rooms/stayfit.js';
import { createStayFitUI } from './ui/stayfitUI.js';
import { isDayMode, onDayNight } from './ui/dayNight.js';

// Chosen bed setup per room type that has bedOptions (King / Twin).
const bedChoice = {};

// Window views: equirectangular photos per view type (city / sea).
const VIEW_FILES = {
  city: { day: 'assets/view_day.jpg', night: 'assets/view_night.jpg' },
  sea: { day: 'assets/view_sea_day.jpg', night: 'assets/view_sea_night.jpg' },
};

export function createRoomStage({ renderer, toast = () => {}, getRoomKey, getHotel, getRoom, onSwitchRoom, onOpenPlans }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd4ff); // until the view photo loads

  const NORMAL_FOV = 66;
  const camera = new THREE.PerspectiveCamera(NORMAL_FOV, window.innerWidth / window.innerHeight, 0.06, 300);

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
  let padShown = true; // walk pad visibility, kept across room rebuilds
  // StayFit Lab layer: created below, registered in this slot so the R/Esc
  // keyboard hooks can reach it.
  let stayfit = null;
  const minimap = createMinimap();
  // Bottom-right HUD: walk pad next to the minimap.
  const hud = document.createElement('div');
  hud.className = 'room-hud';

  // Upper-left toolbar: Instructions / Controls / StayFit Lab.
  const toolbar = createRoomToolbar({
    padVisible: () => padShown,
    onTogglePad: (on) => {
      padShown = on;
      if (walkPad) walkPad.el.style.display = on ? '' : 'none';
    },
    onStayFit: (on) => {
      // Only usable once a room is entered (the room stage is the room).
      if (!ctx) {
        toast('Enter a hotel room first — StayFit works on the real 3D room.');
        return false;
      }
      if (on) stayfit.open();
      else stayfit.close();
      return stayfit.on;
    },
  });

  // Sheers slide open to one side (and back) over ~0.9 s.
  let sheerK = 0; // 0 closed … 1 open
  let sheerTarget = 0;
  function setSheers(open) {
    sheerTarget = open ? 1 : 0;
  }
  const sheerDir = new THREE.Vector3();
  function applySheers() {
    if (!ctx) return;
    const e = sheerK * sheerK * (3 - 2 * sheerK); // smoothstep
    const sx = 1 - 0.86 * e;
    for (const m of ctx.sheers) {
      if (!m.userData.base) m.userData.base = m.position.clone();
      const w = m.geometry.parameters.width;
      sheerDir.set(1, 0, 0).applyEuler(m.rotation); // the sheer's own width direction
      m.scale.x = sx;
      m.position.copy(m.userData.base).addScaledVector(sheerDir, (-w / 2) * (1 - sx));
    }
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

  // Photo spots + tape measure.
  const spots = createPhotoSpots({ camera, walk: () => walk, toast, normalFov: NORMAL_FOV, onBeforeGo: () => tour.stop() });
  const measure = createMeasure({
    scene,
    camera,
    dom: renderer.domElement,
    getGroup: () => ctx.group,
    toast,
    onChange: (list) => panel.setMeasures(list, measure.on),
  });
  let lastTight = 0;

  // Auto tour + floor extras (1 m grid, vs my room).
  const tour = createTour({
    camera,
    getWalk: () => walk,
    getCtx: () => ctx,
    toast,
    onChange: (on) => panel.setTour(on),
  });
  const extras = createExtras({ scene, camera });

  // StayFit Lab: simulation layer + overlay UI. Opens from the toolbar.
  stayfit = createStayFit({ scene });
  stayfit.onChange((state) => {
    toolbar.syncStayFit(state.open);
    if (state.open) {
      toolbar.closeOthersForLab(); // lab takes over the screen
      panel.hideForLab(); // room info panel steps aside too
    } else {
      panel.unhideFromLab(); // restored to its exact pre-Lab visibility
    }
  });
  const stayfitUI = createStayFitUI({
    lab: stayfit,
    getRoom,
    toast,
    photoAction: {
      // "Real Photos" tab: open the room's existing photo comparison.
      openPhoto: (i) => panelActionPhoto(i),
      drawPlan: (host) => drawPlanInto(host),
    },
  });
  function panelActionPhoto(i) {
    const file = getRoom && getRoom()?.photos?.[i];
    if (!file) return;
    const spot = (ctx.allSpots || ctx.spots)?.find((s) => s.photo === file);
    if (spot) spots.goPhoto(file);
    else window.open(`assets/${file}`, '_blank');
  }
  // Large floor plan for the Lab's "Floor Plan" tab, drawn from the same
  // minimap data at a larger size (its own canvas; the minimap is untouched).
  function drawPlanInto(host) {
    if (!ctx) return;
    host.replaceChildren();
    const canvas = document.createElement('canvas');
    host.appendChild(canvas);
    const g = canvas.getContext('2d');
    const MAXP = Math.min(window.innerWidth - 640, 520);
    const s = Math.min(MAXP / ctx.W, 420 / ctx.L);
    const pad = 12;
    const w = Math.round(ctx.W * s + pad * 2);
    const h = Math.round(ctx.L * s + pad * 2);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const X = (x) => pad + x * s;
    const Z = (z) => pad + (ctx.L - z) * s;
    g.fillStyle = '#20242d';
    g.fillRect(X(0), Z(ctx.L), ctx.W * s, ctx.L * s);
    for (const it of ctx.minimapItems) {
      g.fillStyle = it.colour || '#8a8f96';
      g.fillRect(X(it.x0), Z(it.z1), Math.max(1, (it.x1 - it.x0) * s), Math.max(1, (it.z1 - it.z0) * s));
    }
    g.strokeStyle = '#cfd5e0';
    g.lineWidth = 2.5;
    g.strokeRect(X(0), Z(ctx.L), ctx.W * s, ctx.L * s);
    g.strokeStyle = '#6fb6ff';
    g.lineWidth = 5;
    g.beginPath();
    for (const [x0, z0, x1, z1] of ctx.winLines || []) {
      g.moveTo(X(x0), Z(z0));
      g.lineTo(X(x1), Z(z1));
    }
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.font = '600 11px Inter, sans-serif';
    g.textAlign = 'center';
    for (const [text, x, z] of ctx.labels || []) g.fillText(text, X(x), Z(z) + 4);
    // StayFit items as purple outlines.
    g.strokeStyle = '#a78bfa';
    g.lineWidth = 2;
    for (const it of stayfit.state.items) {
      const m = it.mesh;
      g.strokeRect(X(m.position.x - it.def.w / 2), Z(m.position.z + it.def.d / 2), it.def.w * s, it.def.d * s);
    }
  }

  function copyLink() {
    const url = window.location.href;
    const ok = () => toast('Room link copied — it opens straight into this room.');
    const bad = () => toast(`Copy this link: ${url}`);
    try {
      navigator.clipboard.writeText(url).then(ok, bad);
    } catch (e) {
      bad();
    }
  }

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
      measure: () => measure.toggle(),
      tour: () => {
        spots.exit(true);
        return tour.toggle();
      },
      grid: () => extras.toggleGrid(),
      mine: () => extras.toggleMine(),
      mineSize: (w, l) => extras.setMine(w, l),
      getMine: () => extras.mine,
      link: copyLink,
      plans: () => onOpenPlans && getHotel && onOpenPlans(getHotel()),
      clearMeasures: () => measure.clear(),
      spots: () => spots.toggle(),
      photo: (i) => {
        tour.stop();
        const file = getRoom && getRoom()?.photos?.[i];
        const spot = (ctx.allSpots || ctx.spots)?.find((s) => s.photo === file);
        // A photo of the other bed setup: switch the beds first.
        if (spot?.bed && spot.bed !== ctx.bed) {
          switchBeds(spot.bed, { silent: true });
          toast(spot.bed === 'twin' ? 'This photo shows the twin-bed setup, so the room now has 2 twin beds.' : 'This photo shows the king-bed setup, so the room now has 1 king bed.');
        }
        if (spot) spots.goPhoto(file);
        else if (file) window.open(`assets/${file}`, '_blank');
      },
      bed: (b) => switchBeds(b),
    },
  });

  // King ↔ Twin: rebuild the room with the other beds, keeping your spot.
  function switchBeds(b, { silent = false } = {}) {
    const key = getRoomKey ? getRoomKey() : '';
    if (!ctx || ctx.bed === b) return;
    tour.stop();
    const pose = walk ? { x: walk.pos.x, z: walk.pos.y, yaw: walk.yaw, pitch: walk.pitch } : null;
    bedChoice[key] = b;
    buildRoom();
    if (pose && !walk.collides(pose.x, pose.z)) walk.setPose(pose.x, pose.z, pose.yaw, pose.pitch);
    if (!silent) toast(b === 'twin' ? 'Now showing 2 twin beds (1.2 × 2.0 m each).' : 'Now showing 1 king bed (1.93 × 2.03 m).');
  }

  function buildRoom() {
    // Tear down any previous room.
    tour.stop();
    extras.clear();
    spots.clear();
    measure.detach();
    if (walk) walk.detach();
    if (ctx) scene.remove(ctx.group);
    if (walkPad) walkPad.el.remove();
    // The StayFit overlay persists across room switches (its items are
    // cleared with stayfit.clear() below); re-add it after any accidental
    // teardown so panels never vanish mid-session.
    if (!stayfitUI.root.isConnected) document.body.appendChild(stayfitUI.root);

    const key = getRoomKey ? getRoomKey() : 'test';
    const room = getRoom && getRoom();
    const bedType = room?.bedOptions ? bedChoice[key] || room.bedOptions[0] : undefined;
    ctx = (BUILDERS[key] || buildTestRoom)({ bed: bedType });
    scene.add(ctx.group);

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
    walk.onTight = () => {
      const now = performance.now();
      if (now - lastTight < 4000) return;
      lastTight = now;
      toast("Blocked: a person could walk through here, but it's too narrow for a 0.72 m wheelchair.");
    };
    measure.attach();
    spots.build(ctx);
    extras.build(ctx);
    stayfit.clear();
    stayfit.build(ctx, walk);
    sheerK = 0;
    sheerTarget = 0;

    walkPad = createWalkPad({ onReset: () => walk.reset(), keys: walk.padKeys });
    walkPad.el.style.display = padShown ? '' : 'none';
    toolbar.syncPad(padShown);
    hud.replaceChildren(walkPad.el, minimap.el);
    document.body.appendChild(hud);
    document.body.append(toolbar.el, toolbar.helpEl);

    const hotel = getHotel && getHotel();
    if (hotel && room) {
      panel.show(hotel, room, ctx);
      panel.setRoutes(ctx.targets ? wheelchairRoutes(ctx) : null);
    }
  }

  onDayNight(applyDayNight);

  // Room-stage keys: R rotates the selected StayFit object while the StayFit
  // Lab is open (no-op until that layer exists); Esc first cancels any
  // unplaced StayFit preview, then falls through to the existing behaviour.
  // Both ignore typing in form fields.
  function onKey(e) {
    const t = e.target.tagName;
    if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    if (e.key === 'r' || e.key === 'R') {
      if (stayfit && stayfit.on) stayfit.rotateSelected?.();
    } else if (e.key === 'Escape') {
      if (stayfit && stayfit.on && stayfit.cancelPreview?.()) e.preventDefault();
    }
  }
  window.addEventListener('keydown', onKey);

  return {
    scene,
    camera,
    controls: { enabled: true, update() {} }, // walk replaces OrbitControls
    get ctx() { return ctx; },
    get walk() { return walk; },
    goToWindow,
    enter() {
      buildRoom();
      // Room entered: StayFit is usable now. Re-attach the overlay root.
      if (!stayfitUI.root.isConnected) document.body.appendChild(stayfitUI.root);
    },
    leave() {
      tour.stop();
      extras.clear();
      stayfit.clear();
      stayfitUI.root.remove();
      if (walk) walk.detach();
      hud.remove();
      toolbar.remove();
      window.removeEventListener('keydown', onKey);
      spots.clear();
      measure.detach();
      panel.hide();
    },
    update(dt) {
      const capped = Math.min(dt, 0.1); // steady walking speed on slow computers
      // Pressing the pad while looking at a photo goes back to walking.
      if (spots.active && walk && Object.values(walk.padKeys).some(Boolean)) spots.exit();
      if (tour.on && walk && Object.values(walk.padKeys).some(Boolean)) tour.stop();
      if (walk) walk.update(capped);
      tour.update(capped);
      extras.update();
      if (sheerK !== sheerTarget) {
        sheerK = sheerTarget > sheerK ? Math.min(1, sheerK + capped / 0.9) : Math.max(0, sheerK - capped / 0.9);
        applySheers();
      }
      spots.update(capped);
      measure.update();
      if (ctx && walk) {
        ctx.updateDoors({ x: walk.playerPos.x, z: walk.playerPos.z }, capped);
        minimap.draw(ctx, { x: walk.playerPos.x, z: walk.playerPos.z, yaw: walk.yaw });
      }
    },
    resize() {},
  };
}
