// Globe stage: a textured 3D Earth you can spin, with a blue rim glow,
// stars, and one pin per place from src/data/places.js. Clicking a pin (or
// searching / using a quick button) flies the camera to that point over 2.1 s
// and hands off to the city stage via onArrive(place).

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTween, easeInOutCubic } from './tween.js';
import { places } from './data/places.js';
import { hotels } from './data/hotels.js';
import { onDayNight } from './ui/dayNight.js';
import { createSavedEntry } from './ui/savedStays.js';

const EARTH_RADIUS = 1;
const FLY_SECONDS = 2.1;

export function createGlobeStage({ renderer, onArrive, toast }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000208);

  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minDistance = 1.12;
  controls.maxDistance = 6;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.35;
  controls.rotateSpeed = 0.45;
  controls.target.set(0, 0, 0);

  // Aims the camera so the given lat/lon faces us, viewed slightly from above.
  function aimCameraAt(lat, lon, distance) {
    const dir = latLonToVec3(lat, lon, 1).normalize();
    dir.y += 0.55; // tilt the view down onto the point
    dir.normalize();
    camera.position.copy(dir.multiplyScalar(distance));
    camera.lookAt(0, 0, 0);
  }

  // Start facing Malaysia (about lat 4, lon 101) far enough out that the whole
  // globe plus its blue glow fits in frame.
  const START_DISTANCE = 2.6;
  aimCameraAt(4, 101, START_DISTANCE);

  // Auto-rotate only starts after a 3 s pause, and never if the user grabs
  // the globe first.
  let userGrabbed = false;
  let rotateTimer = null;
  controls.addEventListener('start', () => {
    userGrabbed = true;
    controls.autoRotate = false;
    clearTimeout(rotateTimer);
  });
  function scheduleAutoRotate() {
    controls.autoRotate = false;
    clearTimeout(rotateTimer);
    rotateTimer = setTimeout(() => {
      if (!userGrabbed) controls.autoRotate = true;
    }, 3000);
  }

  // Homepage frame: the landing page shows this Earth inside a window
  // (rect in CSS px). k = 1 → framed in that window, 0 → the normal
  // full-screen globe. "Explore" animates k from 1 to 0, so the Earth glides
  // out of the window to the centre of the screen and grows as it goes.
  let homeFrame = null; // { rect, k }
  function setHomeFrame(rect, k = 1) {
    homeFrame = rect && k > 0 ? { rect, k } : null;
    if (homeFrame) controls.autoRotate = true;
    else camera.clearViewOffset();
  }
  function applyHomeFrame() {
    const { rect, k } = homeFrame;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const fit = Math.max(60, Math.min(rect.width, rect.height) * 0.84);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dHome = (vh * 2.3 * camera.zoom) / (fit * 2 * tanH); // globe + glow ≈ 2.3 units across
    camera.position.setLength(START_DISTANCE + (dHome - START_DISTANCE) * k);
    camera.setViewOffset(vw, vh, -(cx - vw / 2) * k, -(cy - vh / 2) * k, vw, vh);
  }

  /* ------------------------------------------------------ earth mesh --- */

  const texLoader = new THREE.TextureLoader();
  // Satellite-style Blue Marble texture: deep blue oceans, natural terrain
  // colours, deserts, polar ice — replaces the flat Natural Earth map.
  const earthTex = texLoader.load('assets/earth_satellite.jpg');
  earthTex.colorSpace = THREE.SRGBColorSpace;
  earthTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS, 128, 96),
    // Slightly specular oceans (a touch below mirror-like), matte land.
    new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.92, metalness: 0 })
  );
  scene.add(earth);

  /* ------------------------------------------------------ rim glow ----- */

  // Back-side additive shell: fresnel-ish term is strongest at the rim.
  const glowMat = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(0x4d8fe0) },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        // view direction aligned with the surface normal -> facing us;
        // the rim is where the dot approaches zero, so glow = 1 - dot.
        float rim = 1.0 - abs(dot(vNormal, vViewDir));
        float intensity = pow(rim, 2.2);
        gl_FragColor = vec4(uColor * intensity, intensity);
      }
    `,
  });
  const glow = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS * 1.12, 64, 48), glowMat);
  scene.add(glow);

  /* ------------------------------------------------------ stars ------- */

  {
    const N = 2500;
    const positions = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      // Uniform-ish distribution on a big sphere (r = 40).
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 40;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.05,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    scene.add(new THREE.Points(starGeo, starMat));
  }

  /* ------------------------------------------------------ lights ------ */

  const hemi = new THREE.HemisphereLight(0xbfd6ff, 0x0a0a12, 1.1);
  const sun = new THREE.DirectionalLight(0xfff3e0, 1.6);
  sun.position.set(5, 2, 4);
  scene.add(hemi, sun);

  onDayNight((day) => {
    hemi.intensity = day ? 1.1 : 0.45;
    sun.intensity = day ? 1.6 : 0.35;
    sun.color.set(day ? 0xfff3e0 : 0xaac6ff);
  });

  /* ------------------------------------------------------ pins -------- */

  function latLonToVec3(lat, lon, r = EARTH_RADIUS) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    return new THREE.Vector3(
      -r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta)
    );
  }

  // Because the earth mesh is rotated, pin positions must be rotated too.
  const pins = [];
  const labelLayer = document.createElement('div');
  labelLayer.className = 'globe-labels';

  for (const place of places) {
    const world = latLonToVec3(place.lat, place.lon, EARTH_RADIUS * 1.002);

    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.0045, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffc84d })
    );
    dot.position.copy(world);
    scene.add(dot);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.015, 0.018, 40),
      new THREE.MeshBasicMaterial({
        color: 0xffc84d,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.position.copy(world);
    ring.lookAt(world.clone().multiplyScalar(2));
    scene.add(ring);

    // Penang's label sits above-left of its pin, KL's below-right, so the two
    // never overlap at the opening view. Each label gets a thin line to its pin.
    const labelOffset = place.key === 'kl' ? { x: 18, y: 26 } : { x: -18, y: -26 };
    const line = document.createElement('div');
    line.className = 'globe-label-line';

    const hotelCount = place.hotels.length;
    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'globe-label';
    label.innerHTML = `<span class="globe-label-name">${place.name}</span>
      <span class="globe-label-sub">${hotelCount} hotel${hotelCount > 1 ? 's' : ''} · click to fly in</span>`;
    label.addEventListener('click', () => flyToPlace(place));
    labelLayer.append(line, label);

    pins.push({ place, dot, ring, label, line, labelOffset, world });
  }

  let labelLayerVisible = true;

  function syncLabels() {
    if (!labelLayerVisible) return;
    const camPos = camera.position;
    const flying = !!flyTween;
    const tmp = new THREE.Vector3();
    for (const pin of pins) {
      // Always re-project the pin's live world position with the current camera.
      pin.dot.getWorldPosition(tmp);
      const facing = tmp.dot(camPos) / (tmp.length() * camPos.length());
      const onFarSide = facing < 0.06;
      const hidden = flying || onFarSide;
      pin.label.classList.toggle('hidden', hidden);
      pin.line.classList.toggle('hidden', hidden);
      if (hidden) continue;

      const projected = tmp.project(camera);
      const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;

      // Label anchor point, offset from the pin. KL's label hangs below-right
      // (anchored by its top-left corner); Penang's floats above-left
      // (anchored by its bottom-right corner).
      const lx = x + pin.labelOffset.x;
      const ly = y + pin.labelOffset.y;
      pin.label.style.left = `${lx}px`;
      pin.label.style.top = `${ly}px`;
      pin.label.style.transform =
        pin.labelOffset.x < 0 ? 'translate(-100%, -100%)' : 'none';

      // Thin connector line from the pin to the label's anchor corner.
      const dx = lx - x;
      const dy = ly - y;
      const len = Math.hypot(dx, dy);
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      pin.line.style.left = `${x}px`;
      pin.line.style.top = `${y}px`;
      pin.line.style.width = `${len}px`;
      pin.line.style.transform = `rotate(${angle}deg)`;
    }
  }

  /* --------------------------------------------------- fly-in tween --- */

  let flyTween = null;

  function flyToPlace(place) {
    const target = pins.find((p) => p.place.key === place.key);
    if (!target || flyTween) return;

    // Kill all control input and damping updates during the flight so
    // nothing fights the tween.
    controls.enabled = false;
    controls.autoRotate = false;

    const startDir = camera.position.clone().normalize();
    const startDist = camera.position.length();
    const endDir = target.world.clone().normalize();
    const endDist = 1.25;
    // Small outward bump mid-flight so the arc feels like a swoop.
    const bump = 0.25;
    const quatStart = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      startDir
    );
    const quatEnd = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      endDir
    );
    const quat = new THREE.Quaternion();
    const dir = new THREE.Vector3();

    flyTween = createTween({
      duration: FLY_SECONDS,
      easing: easeInOutCubic,
      onUpdate: (k) => {
        // Shortest arc: slerp the direction, ease the distance with a bump.
        quat.slerpQuaternions(quatStart, quatEnd, k);
        dir.set(0, 0, 1).applyQuaternion(quat);
        const dist =
          startDist + (endDist - startDist) * k + Math.sin(k * Math.PI) * bump;
        camera.position.copy(dir.multiplyScalar(dist));
        camera.lookAt(0, 0, 0);
      },
      onComplete: () => {
        flyTween = null;
        onArrive(place);
      },
    });
  }

  /* ------------------------------------------------------ left panel -- */

  const panel = document.createElement('div');
  panel.className = 'globe-panel';

  const SEARCH_RULES = [
    { keys: ['jw', 'bukit bintang', 'starhill'], hotel: 'jw' },
    { keys: ['apartment', 'kia peng', 'executive', 'klcc'], hotel: 'mea' },
    { keys: ['gurney', 'g hotel', 'penang', 'george town'], hotel: 'ghotel' },
    { keys: ['pullman', 'eiffel', 'paris', 'france', 'suffren'], hotel: 'pullman' },
    { keys: ['marriott', 'kuala', 'kl', 'malaysia'], place: 'kl' },
  ];

  const datalist = document.createElement('datalist');
  datalist.id = 'roomcheck-search-list';
  for (const h of hotels) {
    const opt = document.createElement('option');
    opt.value = h.name;
    datalist.appendChild(opt);
  }
  for (const p of places) {
    const opt = document.createElement('option');
    opt.value = p.name;
    datalist.appendChild(opt);
  }

  const title = document.createElement('h1');
  title.textContent = 'RoomCheck 1.0';

  const desc = document.createElement('p');
  desc.textContent = 'See the real size of a hotel room before you book. Spin the Earth, pick a hotel, walk inside.';

  const searchWrap = document.createElement('div');
  searchWrap.className = 'globe-search';
  const input = document.createElement('input');
  input.type = 'search';
  input.placeholder = 'Search a hotel or city...';
  input.setAttribute('list', 'roomcheck-search-list');
  input.setAttribute('aria-label', 'Search a hotel or city');
  const goBtn = document.createElement('button');
  goBtn.type = 'button';
  goBtn.className = 'go';
  goBtn.textContent = 'Go';
  searchWrap.append(input, goBtn);

  function runSearch() {
    const q = input.value.trim().toLowerCase();
    if (!q) return;
    for (const rule of SEARCH_RULES) {
      if (rule.keys.some((k) => q.includes(k))) {
        if (rule.hotel) {
          const hotel = hotels.find((h) => h.key === rule.hotel);
          const place = places.find((p) => p.hotels.includes(hotel.key));
          flyToPlace(place);
          toast(`${hotel.shortName} · ${place.name}`);
        } else {
          const place = places.find((p) => p.key === rule.place);
          flyToPlace(place);
        }
        return;
      }
    }
    toast(`"${input.value.trim()}" isn't scanned yet. In the full version RoomCheck would build it from its listing photos.`);
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') runSearch();
  });
  goBtn.addEventListener('click', runSearch);

  const quickWrap = document.createElement('div');
  quickWrap.className = 'globe-quick';
  for (const h of hotels) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = h.shortName;
    btn.addEventListener('click', () => {
      const place = places.find((p) => p.hotels.includes(h.key));
      flyToPlace(place);
    });
    quickWrap.appendChild(btn);
  }

  const instructions = document.createElement('p');
  instructions.className = 'globe-instructions';
  instructions.textContent = 'Drag to spin · scroll to zoom · click a pin.';

  const savedEntry = createSavedEntry();

  const proto = document.createElement('p');
  proto.className = 'globe-proto';
  proto.textContent = 'Prototype: 3 hotels in 2 cities.';

  panel.append(title, desc, searchWrap, quickWrap, savedEntry, instructions, proto);
  const panelHost = document.createElement('div');
  panelHost.append(panel, datalist);

  /* ------------------------------------------------------ stage API --- */

  return {
    scene,
    camera,
    controls,
    setHomeFrame,
    enter() {
      document.body.append(labelLayer, panelHost);
      // Camera reset for revisits from later stages: back to Malaysia.
      controls.enabled = true;
      aimCameraAt(4, 101, START_DISTANCE);
      userGrabbed = false;
      scheduleAutoRotate();
      labelLayerVisible = true;
    },
    leave() {
      labelLayer.remove();
      panelHost.remove();
      labelLayerVisible = false;
    },
    update(dt) {
      if (flyTween) {
        flyTween.update(dt);
      } else {
        controls.update();
        if (homeFrame) applyHomeFrame();
      }

      // Pin pulse: rings breathe in and out on the surface.
      const t = performance.now() / 1000;
      for (const pin of pins) {
        const s = 1 + Math.sin(t * 2.4) * 0.22;
        pin.ring.scale.setScalar(s);
        pin.ring.material.opacity = 0.55 + Math.sin(t * 2.4) * 0.25;
      }
      syncLabels();
    },
    resize() {
      syncLabels();
    },
  };
}
