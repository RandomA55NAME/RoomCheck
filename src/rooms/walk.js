// First-person walking for room stages. Camera at 1.60 m eye height, YXZ
// rotation order. Drag to look (pitch clamped to ±69° so the camera can
// never flip), W A S D to walk (Shift = run), Up/Down arrows pitch the
// camera only (they never move the player), Left/Right arrows turn.
// Collision: the body is a 0.22 m circle tested against the room bounds and
// every obstacle rectangle, moving X and Z separately so the player slides
// along walls. Double-clicking the floor walks there smoothly. Frame time is
// capped at 0.1 s.

import * as THREE from 'three';

const EYE = 1.6;
const WALK = 1.3; // m/s
const RUN = 2.6;
const TURN = 1.8; // rad/s (arrow keys)
const PITCH_SPEED = 1.2; // rad/s (Up/Down arrows)
const PITCH_MAX = 1.2; // rad ≈ ±69° — clamp so the camera can't flip
const BODY = 0.22; // body radius (m)

export function createWalk({ camera, dom, obstacles, W, L, start = { x: 3.2, z: 0.6, yaw: Math.PI } }) {
  const keys = new Set();
  // "View as": eye height + body radius (standing adult by default).
  let eye = EYE;
  let body = BODY;
  let yaw = start.yaw;
  let pitch = 0;
  const pos = new THREE.Vector2(start.x, start.z);
  const goal = new THREE.Vector2(start.x, start.z); // double-click target
  let hasGoal = false;

  camera.rotation.order = 'YXZ';
  camera.position.set(pos.x, eye, pos.y);
  camera.rotation.set(0, yaw, 0);

  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  // While paused (photo spot view) the camera is left alone; the first user
  // input calls onUserMove so the stage can exit the photo view.
  let paused = false;
  let onUserMove = null;
  let onTight = null; // called when the body is blocked where a standing person would fit
  const userInput = () => {
    if (paused && onUserMove) onUserMove();
  };

  const onStart = (e) => {
    dragging = true;
    userInput();
    lastX = e.clientX;
    lastY = e.clientY;
    // Blurring focused inputs keeps the keys working for walking.
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
  };
  const onEnd = () => {
    dragging = false;
  };
  const onMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    yaw -= dx * 0.004;
    pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, -1.2, 1.2);
    e.preventDefault();
  };
  const onDblClick = (e) => {
    // Raycast the floor; walk there.
    const rect = dom.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObject(floorMesh, false);
    if (hits.length) {
      goal.set(hits[0].point.x, hits[0].point.z);
      hasGoal = true;
    }
  };

  // The floor mesh is supplied later by the stage (it lives in the room group).
  let floorMesh = null;
  function setFloor(mesh) {
    floorMesh = mesh;
  }

  const onKeyDown = (e) => {
    // Don't hijack typing in inputs.
    const t = e.target.tagName;
    if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    keys.add(k);
    // Arrow keys navigate the room — keep them from scrolling the page.
    if (k.startsWith('arrow')) e.preventDefault();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) userInput();
  };
  const onKeyUp = (e) => {
    keys.delete(e.key.toLowerCase());
  };

  function collides(x, z, r = body) {
    // Room bounds.
    if (x < r || x > W - r || z < r || z > L - r) return true;
    // Obstacle rectangles (inflated by the body radius).
    for (const o of obstacles) {
      if (
        x > o.x0 - r &&
        x < o.x1 + r &&
        z > o.z0 - r &&
        z < o.z1 + r
      ) {
        return true;
      }
    }
    return false;
  }

  // Virtual key state also fed by the on-screen pad.
  const padKeys = { fwd: false, back: false, left: false, right: false, turnL: false, turnR: false };

  function moveIntent(dt) {
    const run = keys.has('shift');
    const speed = (run ? RUN : WALK) * dt;
    let dx = 0;
    let dz = 0;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);

    const fwd = keys.has('w') || padKeys.fwd;
    const back = keys.has('s') || padKeys.back;
    const strafeL = keys.has('a') || padKeys.left;
    const strafeR = keys.has('d') || padKeys.right;

    if (fwd) {
      dx -= sin * speed;
      dz -= cos * speed;
    }
    if (back) {
      dx += sin * speed;
      dz += cos * speed;
    }
    if (strafeL) {
      dx -= cos * speed;
      dz += sin * speed;
    }
    if (strafeR) {
      dx += cos * speed;
      dz -= sin * speed;
    }

    // Arrow left/right turn; Up/Down pitch the camera only (never walking).
    if (keys.has('arrowleft')) yaw += TURN * dt;
    if (keys.has('arrowright')) yaw -= TURN * dt;
    if (keys.has('arrowup')) pitch = Math.min(PITCH_MAX, pitch + PITCH_SPEED * dt);
    if (keys.has('arrowdown')) pitch = Math.max(-PITCH_MAX, pitch - PITCH_SPEED * dt);
    if (padKeys.turnL) yaw += TURN * dt;
    if (padKeys.turnR) yaw -= TURN * dt;

    // Double-click goal walk-in.
    if (hasGoal) {
      const gdx = goal.x - pos.x;
      const gdz = goal.y - pos.y;
      const d = Math.hypot(gdx, gdz);
      if (d < 0.08) {
        hasGoal = false;
      } else {
        // Face the goal and glide toward it.
        yaw = Math.atan2(-gdx, -gdz);
        const step = Math.min(d, WALK * dt);
        dx = (gdx / d) * step;
        dz = (gdz / d) * step;
      }
    }

    return { dx, dz };
  }

  function update(dt) {
    if (paused) return; // photo view owns the camera
    // dt is already capped by the caller at 0.1 s.
    const { dx, dz } = moveIntent(dt);

    // Slide along walls: test each axis separately.
    const bx = dx !== 0 && collides(pos.x + dx, pos.y);
    const bz = dz !== 0 && collides(pos.x, pos.y + dz);
    if (dx !== 0 && !bx) pos.x += dx;
    if (dz !== 0 && !bz) pos.y += dz;
    // Blocked as a wider viewer (wheelchair) where a standing adult would fit?
    if ((bx || bz) && body > BODY && onTight && !collides(pos.x + dx, pos.y + dz, BODY)) onTight();

    camera.position.set(pos.x, eye, pos.y);
    camera.rotation.set(pitch, yaw, 0);
  }

  // Jump to a spot and face a direction (used by "Go to window").
  function setPose(x, z, newYaw, newPitch = 0) {
    pos.set(x, z);
    goal.set(x, z);
    hasGoal = false;
    yaw = newYaw;
    pitch = newPitch;
  }

  // Switch viewer: { eye: metres, r: body radius }.
  function setViewer({ eye: e = EYE, r = BODY } = {}) {
    eye = e;
    body = r;
  }

  function reset() {
    pos.set(start.x, start.z);
    goal.set(start.x, start.z);
    hasGoal = false;
    yaw = start.yaw;
    pitch = 0;
  }

  function attach() {
    dom.addEventListener('pointerdown', onStart);
    window.addEventListener('pointerup', onEnd);
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('dblclick', onDblClick);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  }

  function detach() {
    dom.removeEventListener('pointerdown', onStart);
    window.removeEventListener('pointerup', onEnd);
    dom.removeEventListener('pointermove', onMove);
    dom.removeEventListener('dblclick', onDblClick);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  }

  return {
    pos,
    get yaw() { return yaw; },
    update,
    reset,
    setPose,
    setViewer,
    collides,
    get pitch() { return pitch; },
    get eye() { return eye; },
    get radius() { return body; },
    setPaused(v) { paused = v; },
    set onUserMove(fn) { onUserMove = fn; },
    set onTight(fn) { onTight = fn; },
    attach,
    detach,
    setFloor,
    padKeys,
    playerPos: { get x() { return pos.x; }, get z() { return pos.y; } },
  };
}

// On-screen walk pad (▲ ▼ ↶ ↷), bottom right next to the minimap.
export function createWalkPad({ onReset, keys }) {
  const pad = document.createElement('div');
  pad.className = 'walk-pad';

  const buttons = [
    { icon: '↶', key: 'turnL', title: 'Turn left' },
    { icon: '▲', key: 'fwd', title: 'Walk forward' },
    { icon: '↷', key: 'turnR', title: 'Turn right' },
    { icon: '◀', key: 'left', title: 'Step left' },
    { icon: '▼', key: 'back', title: 'Walk back' },
    { icon: '▶', key: 'right', title: 'Step right' },
  ];

  // Writes straight into the walker's padKeys so the buttons really move you.
  const state = keys || { turnL: false, turnR: false, fwd: false, back: false, left: false, right: false };

  for (const b of buttons) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'walk-pad-btn';
    el.textContent = b.icon;
    el.title = b.title;
    const set = (v) => {
      state[b.key] = v;
      el.classList.toggle('active', v);
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      set(true);
    });
    el.addEventListener('pointerup', () => set(false));
    el.addEventListener('pointerleave', () => set(false));
    pad.appendChild(el);
  }

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'walk-pad-reset';
  resetBtn.textContent = 'Back to door';
  resetBtn.addEventListener('click', () => {
    if (onReset) onReset();
  });
  pad.appendChild(resetBtn);

  return { el: pad, state };
}
