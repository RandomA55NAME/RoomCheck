// RoomCheck entry point: the stage manager.
// Three stages — globe, city, room — each with its own scene + camera,
// sharing one WebGLRenderer. A black fade covers stage switches, a breadcrumb
// bar allows jumping back, a toast shows short tips, and a badge top-right
// carries a per-stage source note. Placeholders stand in for each stage.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './ui/dayNight.js'; // self-initializes: buttons + N key
import { createGlobeStage } from './globe.js';
import { createKLStage } from './city/kl.js';
import { createPenangStage } from './city/penang.js';
import { createParisStage } from './city/paris.js';
import { createRoomStage } from './roomStage.js';
import { createHotelCard } from './ui/hotelCard.js';
import { places } from './data/places.js';
import { hotels } from './data/hotels.js';
import { rooms } from './data/rooms.js';
import { ROOM_HASH } from './rooms/builders/index.js';
import { openPlans, closePlans } from './ui/floorPlans.js';
import { setExploreNavigation } from './ui/savedStays.js';
import './style.css';
import './ui/mobile.css';
import { initMobileLayout } from './ui/mobileLayout.js';
import { initRoomCheckExperience } from './ui/roomcheckExperience.js';

/* ---------------------------------------------------------- renderer --- */

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12; // slightly brighter, filmic rolloff
renderer.outputColorSpace = THREE.SRGBColorSpace;

/* -------------------------------------------------------------- HUD --- */

const fadeEl = document.createElement('div');
fadeEl.className = 'fade';
document.body.appendChild(fadeEl);

const toastEl = document.createElement('div');
toastEl.className = 'toast';
toastEl.setAttribute('role', 'status');
document.body.appendChild(toastEl);

const badgeEl = document.createElement('div');
badgeEl.className = 'badge';
document.body.appendChild(badgeEl);

let toastTimer = null;
export function toast(text, ms = 3200) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}

const STAGE_NOTES = {
  globe: 'Earth imagery: NASA Blue Marble',
  city: 'Stylised neighbourhood · positions approximate',
  penang: 'Stylised neighbourhood · positions approximate',
  paris: 'Stylised neighbourhood · positions approximate',
  room: 'Layout estimated from listing photos + listed size · not an official floor plan',
};

/* -------------------------------------------------------- breadcrumb --- */

// Crumbs reflect the real app state: "🌏 Earth" always, then the current city
// once one is chosen. Hotel and room crumbs get appended by later stages.
const crumbBar = document.createElement('nav');
crumbBar.className = 'breadcrumb';
document.body.appendChild(crumbBar);
let roomMatchController = null;

function setBreadcrumb(entries) {
  // entries: [{ label, stage?, flyHotel? }] — the last one is the current location.
  crumbBar.replaceChildren();
  entries.forEach((entry, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'crumb';
    el.textContent = entry.label;
    const isLast = i === entries.length - 1;
    if (isLast || !entry.stage) {
      el.disabled = isLast;
      el.classList.toggle('current', isLast);
    } else {
      el.classList.add('clickable');
      el.addEventListener('click', () => goToStage(entry.stage, { flyHotel: entry.flyHotel }));
    }
    crumbBar.appendChild(el);
  });
  // Keep RoomMatch as a permanent action in the navigation on every stage.
  if (roomMatchController?.launcher) crumbBar.appendChild(roomMatchController.launcher);
}

/* --------------------------------------------------------- the fade --- */

const FADE_S = 0.55; // ~0.5 s out, ~0.5 s in

function fadeOut() {
  return animateFade(1);
}

function fadeIn() {
  return animateFade(0);
}

function animateFade(target) {
  const start = parseFloat(fadeEl.dataset.opacity || '0');
  return new Promise((resolve) => {
    const from = start;
    const t0 = performance.now();
    fadeEl.dataset.animating = '1';
    function step(now) {
      const k = Math.min((now - t0) / (FADE_S * 1000), 1);
      const v = from + (target - from) * k;
      fadeEl.dataset.opacity = String(v);
      fadeEl.style.opacity = v;
      if (k < 1) requestAnimationFrame(step);
      else resolve();
    }
    requestAnimationFrame(step);
  });
}

/* ---------------------------------------------------------- stages ---- */

function makePlaceholderStage(name, bg, camY) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  const camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / window.innerHeight,
    0.1,
    5000
  );
  camera.position.set(0, camY, 6);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;

  const label = new THREE.Mesh(
    new THREE.BoxGeometry(2, 2, 2),
    new THREE.MeshStandardMaterial({ color: 0x6ea8ff, roughness: 0.5 })
  );
  scene.add(label);

  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(3, 5, 2);
  scene.add(light, new THREE.AmbientLight(0x404a66, 1));

  return {
    name,
    scene,
    camera,
    controls,
    update(dt) {
      label.rotation.y += dt * 0.6;
      label.material.color.setHSL((performance.now() * 0.00005) % 1, 0.5, 0.55);
    },
    enter() {},
    leave() {},
    resize() {},
  };
}

let roomcheckExperience = null;

const hotelCard = createHotelCard({
  onCompareRooms: () => roomcheckExperience?.openCompare(),
  toast,
  onComparePlans: (hotel) => openPlans(hotel, (room) => enterRoom(hotel, room)),
  onSelectRoom: (hotel, room) => {
    state.hotel = hotel;
    state.room = room;
    hotelCard.close();
    goToStage('room');
    toast(`${hotel.shortName} · ${room.name} — drag to look, WASD to walk.`);
  },
});

// One "Find my room" everywhere: the top-bar launcher opens the same room
// decision assistant as the homepage (ui/roomDecision.js via
// roomcheckExperience). The launcher is kept in the breadcrumb bar by setBreadcrumb().
{
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'roommatch-launcher';
  launcher.innerHTML = '<span aria-hidden="true">✦</span> Find my room';
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-label', 'Find a hotel room that matches your needs');
  launcher.addEventListener('click', () => roomcheckExperience?.openDecision());
  roomMatchController = { launcher };
  crumbBar.appendChild(launcher);
}

// Walk into a room type (from the floor-plan comparison or a room link).
function enterRoom(hotel, room) {
  state.place = places.find((p) => p.hotels.includes(hotel.key)) || state.place;
  state.hotel = hotel;
  state.room = room;
  hotelCard.close();
  if (currentStageKey === 'room') {
    setBreadcrumb(crumbsFor('room'));
    stages.room.enter();
    setRoomHash();
  } else {
    goToStage('room');
  }
  toast(`${hotel.shortName} · ${room.name}`);
}

// "Explore" from Saved stays: a saved room walks straight into the room; a
// saved hotel flies to its city and opens the hotel card — both reuse the
// existing navigation, no duplicate pages.
setExploreNavigation(({ hotel, room }) => {
  if (room) {
    enterRoom(hotel, room);
    return;
  }
  state.place = places.find((p) => p.hotels.includes(hotel.key)) || state.place;
  state.hotel = hotel;
  state.room = null;
  hotelCard.open(hotel);
  const cityStageKey = stageForPlace(state.place);
  goToStage(cityStageKey, { flyHotel: true });
});

// #jw-king etc. in the address bar while you're in a room.
// Browser history: every stage change is its own step, so the browser's
// back / forward buttons walk room → city → Earth → homepage and back again.
let historyLive = false; // off during boot
let navFromHistory = false; // true while replaying a back / forward step
let navSilent = false; // true while passing through the Earth on the way home (no history entry)
function navState(key = currentStageKey) {
  return { rc: key, hotel: state.hotel?.key || null, room: state.room?.key || null };
}
function setRoomHash() {
  const h = currentStageKey === 'room' && state.room ? ROOM_HASH[state.room.key] : '';
  const url = h ? `#${h}` : window.location.pathname + window.location.search;
  if (navSilent) return;
  try {
    if (historyLive && !navFromHistory) history.pushState(navState(), '', url);
    else history.replaceState(navState(), '', url);
  } catch (e) {
    /* history not available */
  }
}

function selectHotel(hotel, cityStage) {
  state.hotel = hotel;
  state.room = null;
  hotelCard.open(hotel);
  setBreadcrumb(crumbsFor(currentStageKey));
  if (cityStage && cityStage.flyToHotel) cityStage.flyToHotel(hotel.key);
}

const klStage = createKLStage({
  renderer,
  toast,
  onSelectHotel: (hotel) => selectHotel(hotel, klStage),
});

const penangStage = createPenangStage({
  renderer,
  toast,
  onSelectHotel: (hotel) => selectHotel(hotel, penangStage),
});

const parisStage = createParisStage({
  renderer,
  toast,
  onSelectHotel: (hotel) => selectHotel(hotel, parisStage),
});

// Which city stage a place opens in.
function stageForPlace(place) {
  return { kl: 'city', penang: 'penang', paris: 'paris' }[place?.key] || 'penang';
}

const stages = {
  globe: createGlobeStage({
    renderer,
    toast,
    onArrive: (place) => {
      state.place = place;
      state.hotel = null;
      state.room = null;
      goToStage(stageForPlace(place));
    },
  }),
  city: klStage,
  penang: penangStage,
  paris: parisStage,
  room: createRoomStage({
    renderer,
    toast,
    getRoomKey: () => state.room?.key,
    getHotel: () => state.hotel,
    getRoom: () => state.room,
    onOpenPlans: (hotel) => openPlans(hotel, (room) => enterRoom(hotel, room)),
    // KL rooms look out on the 3D KL city itself (see city/kl.js).
    // KL rooms look out on the 3D KL city; the Pullman's Eiffel-view room on the 3D Paris.
    getCityView: (hotelKey) => {
      if (hotelKey === 'jw' || hotelKey === 'mea') return klStage.renderWindowView(hotelKey, { height: hotelKey === 'mea' ? 85 : 70 });
      if (hotelKey === 'pullman') return parisStage.renderWindowView(hotelKey, { height: 34 });
      return null;
    },
    // "Compare other rooms here": switch room type without leaving the room stage.
    onSwitchRoom: (room) => {
      state.room = room;
      setBreadcrumb(crumbsFor('room'));
      stages.room.enter();
      setRoomHash();
      toast(`${state.hotel.shortName} · ${room.name}`);
    },
  }),
};

let currentStage = null;
let currentStageKey = null;

// Where the user currently is: place/hotel/room get filled in as they go.
const state = { place: null, hotel: null, room: null };

function crumbsFor(key) {
  const entries = [{ label: '🌏 Earth', stage: 'globe' }];
  const cityStageKey = stageForPlace(state.place);
  if (key !== 'globe' && state.place) {
    entries.push({ label: state.place.name, stage: cityStageKey });
  }
  if (key !== 'globe' && state.hotel && key !== 'room') {
    entries.push({ label: state.hotel.shortName, stage: cityStageKey });
  }
  if (key === 'room') {
    if (state.hotel) entries.push({ label: state.hotel.shortName, stage: cityStageKey, flyHotel: true });
    if (state.room) entries.push({ label: state.room.name, stage: 'room' });
  }
  return entries;
}

async function goToStage(key, opts = {}) {
  const next = stages[key];
  if (!next) return;
  if (next === currentStage) {
    // Already here (e.g. clicked "Kuala Lumpur" while a hotel is open):
    // close the card and glide back to the city overview — no fade.
    if (state.hotel || state.room) {
      hotelCard.close();
      state.hotel = null;
      state.room = null;
      setBreadcrumb(crumbsFor(key));
      if (next.overview) next.overview();
    }
    return;
  }

  // Leaving the room stage via the hotel crumb: keep the hotel selected,
  // reopen its card and fly straight to the building (skip the intro glide).
  const hotelToReopen =
    currentStageKey === 'room' && state.hotel && opts.flyHotel ? state.hotel : null;
  if (key !== 'room') state.room = null;

  // Start the fade-out AND prepare the next stage in parallel: enter() runs
  // behind the dark cover, so the first frames render while still black and
  // the fade-in can start as soon as the fade-out completes.
  hotelCard.close();
  closePlans();
  if (currentStage) currentStage.leave();
  currentStage = next;
  currentStageKey = key;
  document.body.dataset.stage = key; // lets the CSS place floating buttons per stage
  setRoomHash();

  // City stages resolve cityReady() a little into their intro glide — but the
  // glide itself starts on enter(), so we race it against the fade-out.
  const ready = next.cityReady ? next.cityReady() : Promise.resolve();
  next.enter();
  badgeEl.textContent = STAGE_NOTES[key] || '';
  setBreadcrumb(crumbsFor(key));
  hintEl.style.display = 'none';

  const fadeDone = fadeOut();
  // The intro glide keeps the camera moving while the screen is dark; the
  // city is "in view" (ready) typically before the fade-out even finishes.
  await Promise.all([fadeDone, ready]);
  await fadeIn();

  // Coming back from a room via the hotel crumb: skip the intro glide and
  // frame the hotel with its card open.
  if (hotelToReopen && next.flyToHotel) {
    next.flyToHotel(hotelToReopen.key);
    hotelCard.open(hotelToReopen);
    setBreadcrumb(crumbsFor(key));
  }
}

/* ------------------------------------------------------------ boot ---- */

const hintEl = document.getElementById('hint');
hintEl.textContent = 'RoomCheck — click the breadcrumb to switch stages.';

hintEl.style.display = 'none';

// Phone layout helpers (StayFit sheet switch, hide clutter while panels are open).
initMobileLayout();

// Opened with a room link (#g-suite …)? Go straight into that room.
function roomFromHash() {
  const key = Object.keys(ROOM_HASH).find((k) => `#${ROOM_HASH[k]}` === window.location.hash);
  const room = key && rooms.find((r) => r.key === key);
  const hotel = room && hotels.find((h) => h.roomTypes.includes(room.key));
  return hotel ? { hotel, room } : null;
}
const linked = roomFromHash();
if (linked) {
  state.place = places.find((p) => p.hotels.includes(linked.hotel.key)) || null;
  state.hotel = linked.hotel;
  state.room = linked.room;
  goToStage('room');
} else {
  goToStage('globe');
}

let lastT = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now();
  const dt = Math.min((now - lastT) / 1000, 0.1);
  lastT = now;
  if (currentStage) {
    currentStage.update(dt);
    renderer.render(currentStage.scene, currentStage.camera);
  }
});

// On a tall phone screen the globe and city views would crop the sides (and
// the hotel pins with them), so zoom those cameras out a little. The room
// stage keeps zoom 1: its photo spots work out their own field of view.
function fitCamera(key) {
  const cam = stages[key].camera;
  const aspect = window.innerWidth / window.innerHeight;
  cam.aspect = aspect;
  cam.zoom = key !== 'room' && aspect < 1 ? Math.sqrt(aspect) : 1;
  cam.updateProjectionMatrix();
}

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  for (const key of Object.keys(stages)) {
    fitCamera(key);
    stages[key].resize();
  }
});
for (const key of Object.keys(stages)) fitCamera(key);


// Easy access from the devtools console while testing.
window.__roomcheck = { goToStage, toast, stages, enterRoom, state };

// Additive luxury homepage + room comparison UI. The original globe/city/room
// stages continue to run underneath; the new interface only overlays navigation.
roomcheckExperience = initRoomCheckExperience({
  onOpenRoom: (hotel, room) => {
    if (hotel && room) enterRoom(hotel, room);
  },
  // A shared room link (#jw-king …) opens straight into the room.
  skipHome: !!linked,
  // The homepage shows the live globe in its window and glides it out on Explore.
  onHomeFrame: (rect, k) => stages.globe.setHomeFrame?.(rect, k),
  // Explore from the homepage is a history step (back returns home).
  onLeaveHome: ({ quick }) => {
    if (!quick && !navFromHistory) {
      try { history.pushState(navState('globe'), '', window.location.pathname + window.location.search); } catch (e) { /* ignore */ }
    }
  },
});

// The homepage is the first history entry (unless opened from a room link).
try {
  history.replaceState(linked ? navState() : { rc: 'home' }, '', window.location.href);
} catch (e) {
  /* ignore */
}
historyLive = true;

// Back to the homepage: fade to the Earth first if we're in a city or room,
// then the full-screen Earth shrinks back into the homepage frame.
async function goHome({ fromHistory = false } = {}) {
  if (roomcheckExperience.isHome()) return;
  closePlans();
  hotelCard.close();
  if (currentStageKey !== 'globe') {
    navSilent = true;
    const going = goToStage('globe');
    navSilent = false;
    await going;
  }
  if (!fromHistory) {
    try { history.pushState({ rc: 'home' }, '', window.location.pathname + window.location.search); } catch (e) { /* ignore */ }
  }
  roomcheckExperience.showHome();
}

// The RoomCheck logo in the top bar takes you home.
const logoEl = document.querySelector('.topbar .logo');
if (logoEl) {
  logoEl.classList.add('rc-home-link');
  logoEl.setAttribute('role', 'link');
  logoEl.setAttribute('tabindex', '0');
  logoEl.title = 'Back to the RoomCheck homepage';
  logoEl.addEventListener('click', () => goHome());
  logoEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') goHome(); });
}

// Browser back / forward.
window.addEventListener('popstate', (e) => {
  const st = e.state;
  if (!st || st.rc === 'home') {
    goHome({ fromHistory: true });
    return;
  }
  navFromHistory = true;
  try {
    if (roomcheckExperience.isHome()) roomcheckExperience.closeHome({ quick: st.rc !== 'globe' });
    const room = st.room && rooms.find((r) => r.key === st.room);
    const hotel = st.hotel && hotels.find((h) => h.key === st.hotel);
    if (st.rc === 'room' && room && hotel) enterRoom(hotel, room);
    else if (stages[st.rc]) goToStage(st.rc);
  } finally {
    navFromHistory = false;
  }
});
