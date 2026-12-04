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
  paris: { day: 'assets/view_paris_day.jpg', night: 'assets/view_paris_night.jpg' },
  garden: { day: 'assets/view_garden_day.jpg', night: 'assets/view_garden_night.jpg' },
};

// Photo window views: an ordinary (non-360°) photo shown on a wide curved
// screen outside the window. hfov = the photo's horizontal field of view,
// horizon = where the horizon sits (fraction from the top of the photo), so
// it lines up with the viewer's eye level.
const PHOTO_VIEWS = {
  gurneyCity: { src: 'assets/view_gurney_city.jpg', hfov: 70, horizon: 0.32, sky: [0xc9d1d9, 0x0b1220] },
};

export function createRoomStage({ renderer, toast = () => {}, getRoomKey, getHotel, getRoom, onSwitchRoom, onOpenPlans, getCityView }) {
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
  // windowView 'kl': the window shows the live 3D KL city (a cube snapshot
  // from the hotel's position, see city/kl.js) instead of a photo. The city
  // photo still provides the soft reflections / lighting (environment).
  let liveCity = false;
  let windowOut = { x: 0, z: 1 }; // room-space direction out of the window
  let viewTurn = 0; // extra turn (radians) so a landmark sits where the listing photos show it
  function applyView() {
    const v = views[currentView];
    if (!v || !v.tex) return;
    if (!liveCity && !photoView) scene.background = v.tex;
    scene.environment = v.env;
  }

  // Photo window view (see PHOTO_VIEWS): a cylinder strip around the window
  // centre, radius R, with the photo in the middle and mirrored copies either
  // side so glancing sideways never shows an edge.
  let photoView = null; // { mesh, cfg }
  const photoLoader = new THREE.TextureLoader();
  function setPhotoView(kind) {
    if (photoView) {
      scene.remove(photoView.mesh);
      photoView.mesh.geometry.dispose();
      photoView.mesh.material.dispose();
      photoView = null;
    }
    const cfg = PHOTO_VIEWS[kind];
    if (!cfg || !ctx) return;
    const w = ctx.winLines[0];
    const cx = w ? (w[0] + w[2]) / 2 : ctx.W / 2;
    const cz = w ? (w[1] + w[3]) / 2 : ctx.L;
    const out = windowOut;
    const right = { x: -out.z, z: out.x }; // screen-right when looking out
    const R = 80;
    const eye = 1.5;
    const ar = 1.5; // the photo's width / height
    const hf = (cfg.hfov * Math.PI) / 180;
    const span = hf * 3; // photo in the middle third, mirrored copies at the sides
    const N = 96;
    const tanV = Math.tan(hf / 2) / ar; // half-height tan of the photo
    const EXT = 0.7; // extra canvas above and below the photo (× photo height), filled from its edges
    const topT = 2 * tanV * (cfg.horizon + EXT); // horizon → top edge (as a tan)
    const botT = 2 * tanV * (1 - cfg.horizon + EXT); // horizon → bottom edge
    const pos = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i <= N; i++) {
      const a = -span / 2 + (span * i) / N;
      const dx = Math.cos(a) * out.x + Math.sin(a) * right.x;
      const dz = Math.cos(a) * out.z + Math.sin(a) * right.z;
      const x = cx + dx * R;
      const z = cz + dz * R;
      pos.push(x, eye - botT * R, z, x, eye + topT * R, z);
      const u = i / N;
      uv.push(u, 0, u, 1);
      if (i < N) {
        const k = i * 2;
        idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false, toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = -1;
    photoView = { mesh, cfg };
    scene.add(mesh);
    photoLoader.load(cfg.src, (t) => {
      if (!photoView || photoView.mesh !== mesh) return;
      // [mirrored | photo | mirrored] on one canvas, with the top row of sky
      // stretched up and the bottom row stretched down so no edge shows.
      const img = t.image;
      const c = document.createElement('canvas');
      const ext = Math.round(img.height * EXT);
      c.width = img.width * 3;
      c.height = img.height + ext * 2;
      const g = c.getContext('2d');
      g.drawImage(img, img.width, ext);
      g.save();
      g.scale(-1, 1);
      g.drawImage(img, -img.width, ext);
      g.drawImage(img, -img.width * 3, ext);
      g.restore();
      // Average colour of a band of rows (the photo's sky / ground).
      const avg = (y0, rows) => {
        const d = g.getImageData(0, y0, c.width, rows).data;
        let r = 0, gr = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; gr += d[i + 1]; b += d[i + 2]; }
        const k = d.length / 4;
        return `rgb(${Math.round(r / k)}, ${Math.round(gr / k)}, ${Math.round(b / k)})`;
      };
      const skyCss = avg(ext, 12);
      const groundCss = avg(ext + img.height - 12, 12);
      const fade = (y0, y1, css) => {
        const grd = g.createLinearGradient(0, y0, 0, y1);
        grd.addColorStop(0, css);
        grd.addColorStop(1, css.replace('rgb', 'rgba').replace(')', ', 0)'));
        g.fillStyle = grd;
        g.fillRect(0, Math.min(y0, y1), c.width, Math.abs(y1 - y0));
      };
      g.fillStyle = skyCss;
      g.fillRect(0, 0, c.width, ext);
      fade(ext, ext + img.height * 0.22, skyCss); // clouds melt into plain sky
      g.fillStyle = groundCss;
      g.fillRect(0, ext + img.height, c.width, ext);
      fade(ext + img.height, ext + img.height * 0.9, groundCss);
      // The background sky takes the photo's own sky colour.
      photoView.skyDay = new THREE.Color(skyCss);
      applyPhotoDayNight(isDayMode());
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      mat.map = tex;
      mat.needsUpdate = true;
      t.dispose();
    });
    applyPhotoDayNight(isDayMode());
  }
  function applyPhotoDayNight(day) {
    if (!photoView) return;
    photoView.mesh.material.color.set(day ? 0xffffff : 0x3a4252); // dimmed at night (the photo is a daytime shot)
    scene.background = day && photoView.skyDay ? photoView.skyDay.clone() : new THREE.Color(photoView.cfg.sky[day ? 0 : 1]);
    if (!day) scene.background.lerp(new THREE.Color(0x3a4252).multiply(photoView.skyDay || new THREE.Color(0xc9d1d9)), 1);
  }
  function showLiveCity() {
    const hotel = getHotel && getHotel();
    const view = getCityView && hotel ? getCityView(hotel.key) : null;
    if (!view) {
      liveCity = false;
      return;
    }
    scene.background = view.texture;
    // Turn the snapshot so looking out of this room's window = looking from
    // the hotel toward the Twin Towers.
    const angOut = Math.atan2(windowOut.x, windowOut.z);
    const angCity = Math.atan2(view.dir.x, view.dir.z);
    // (+12° by default so a landmark sits in a glass pane, not behind a
    // centre mullion; rooms can set their own turn with viewTurn)
    scene.backgroundRotation.set(0, angOut - angCity + (viewTurn || 0.21), 0);
  }
  // Preload both city views so day/night switches are instant.
  getView('city', 'day');
  getView('city', 'night');

  /* ---------------------------------------------------------- lights */

  // Sun through the window + soft sky fill. Night: sun off, lamps take over.
  // Higher shadow resolution + wider frustum = crisper, less edge-clipped
  // shadows; a warm accent bounce lifts the room's fill.
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.5, far: 40 });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4; // PCF soft edge
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xeaf4ff, 0xb9b09a, 0.7);
  scene.add(hemi);
  const bounce = new THREE.DirectionalLight(0xffe9c8, 0.35); // warm room bounce
  bounce.position.set(-4, 6, -6);
  scene.add(bounce);

  function applyDayNight(day) {
    currentView = `${viewKind}-${day ? 'day' : 'night'}`;
    getView(viewKind, day ? 'day' : 'night');
    if (liveCity) showLiveCity();
    applyView();
    applyPhotoDayNight(day);
    sun.intensity = day ? 2.6 : 0;
    hemi.intensity = day ? 0.7 : 0.18;
    hemi.color.set(day ? 0xeaf4ff : 0x2a3448); // cool moonlight tint at night
    bounce.intensity = day ? 0.35 : 0;
    scene.environmentIntensity = day ? 0.6 : 0.3;
    if (ctx) ctx.materials.curtainMat.color.set(day ? 0xd8d2c4 : 0x8f8a80); // sheers slightly darker at night
  }

  /* ---------------------------------------------------- room + UI */

  let ctx = null;
  let walk = null;
  let spawnAt = null; // where the player appeared in this room
  let doorsLive = false; // doors react once the player has moved off the spawn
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
  stayfit = createStayFit({ scene, camera, dom: renderer.domElement, getRoomKey, getRoomDef: getRoom });
  const stayfitUI = createStayFitUI({
    lab: stayfit,
    getRoom,
    getRoomKey,
    toast,
    photoAction: {
      // "Real Photos" tab: open the room's existing photo comparison.
      openPhoto: (i) => panelActionPhoto(i),
    },
  });
  function panelActionPhoto(i) {
    const file = getRoom && getRoom()?.photos?.[i];
    if (!file) return;
    const spot = (ctx.allSpots || ctx.spots)?.find((s) => s.photo === file);
    if (spot) spots.goPhoto(file);
    else window.open(`assets/${file}`, '_blank');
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

  // Registered AFTER the panel exists: the lab's open/close events drive the
  // toolbar button, the floating tools, and the room info panel. The emit
  // passes the lab's public API — `on` is the boolean open-state getter.
  stayfit.onChange((lab) => {
    const isOpen = lab.on;
    toolbar.syncStayFit(isOpen);
    if (isOpen) {
      toolbar.closeOthersForLab(); // lab takes over the screen
      panel.hideForLab(); // room info panel steps aside too
    } else {
      panel.unhideFromLab(); // restored to its exact pre-Lab visibility
    }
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

    viewKind = room?.windowView === 'sea' ? 'sea' : room?.windowView === 'paris' ? 'paris' : room?.windowView === 'garden' ? 'garden' : 'city';
    liveCity = (room?.windowView === 'kl' || room?.windowView === 'eiffel') && !!getCityView;
    viewTurn = room?.viewTurn || 0;
    scene.backgroundRotation.set(0, 0, 0);
    {
      const w = ctx.winLines[0];
      if (!w) windowOut = { x: 0, z: 1 };
      else if (w[1] === w[3]) windowOut = { x: 0, z: w[1] > ctx.L / 2 ? 1 : -1 };
      else windowOut = { x: w[0] > ctx.W / 2 ? 1 : -1, z: 0 };
    }
    setPhotoView(PHOTO_VIEWS[room?.windowView] ? room.windowView : null);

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
    spawnAt = { x: walk.playerPos.x, z: walk.playerPos.z };
    doorsLive = false;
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
    stayfit.attach();
    stayfit.build(ctx, walk); // restores this room's saved layout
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

  // Room-stage keys: R rotates the preview or the selected StayFit object
  // while the Lab is open; Esc first cancels any unplaced preview, then
  // falls through to the existing behaviour. Both skip typing in form fields.
  function onKey(e) {
    const t = e.target.tagName;
    if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    if (e.key === 'r' || e.key === 'R') {
      if (stayfit && stayfit.on) {
        if (stayfit.preview) stayfit.rotatePreview();
        else stayfit.rotateSelected?.();
      }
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
      stayfit.cancelPreview();
      stayfit.close();
      stayfit.detach();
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
      stayfit.update();
      if (sheerK !== sheerTarget) {
        sheerK = sheerTarget > sheerK ? Math.min(1, sheerK + capped / 0.9) : Math.max(0, sheerK - capped / 0.9);
        applySheers();
      }
      spots.update(capped);
      measure.update();
      if (ctx && walk) {
        // Doors stay shut until the player starts walking, so nothing swings
        // open by itself right in front of you when you arrive in a room.
        if (!doorsLive && spawnAt && Math.hypot(walk.playerPos.x - spawnAt.x, walk.playerPos.z - spawnAt.z) > 0.3) doorsLive = true;
        ctx.updateDoors(doorsLive ? { x: walk.playerPos.x, z: walk.playerPos.z } : { x: 1e4, z: 1e4 }, capped);
        minimap.draw(ctx, { x: walk.playerPos.x, z: walk.playerPos.z, yaw: walk.yaw });
      }
    },
    resize() {},
  };
}
