// Photo spots: each listing photo was taken from a known spot in the room
// (ctx.spots: pos [x, y, z] + look-at point or yaw/pitch, horizontal FOV,
// photo aspect). Gold labels with the photo thumbnail float at those spots.
// Clicking one flies the camera there, sets the field of view so the 3D
// matches the photo's framing, and lays the real photo on top. A bar at the
// bottom fades between 3D and photo, flips mirror-image photos, and closes.

import * as THREE from 'three';
import { createTween, easeInOutCubic } from '../tween.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createPhotoSpots({ camera, walk: getWalk, toast, normalFov, onBeforeGo }) {
  let ctx = null;
  let markers = [];
  let visible = true;
  let active = null;
  let tween = null;
  let flipped = false;

  // Photo overlay + bottom bar.
  const overlay = document.createElement('img');
  overlay.className = 'photo-overlay';
  overlay.alt = 'Listing photo';
  const bar = document.createElement('div');
  bar.className = 'photo-bar';
  bar.innerHTML = `<span>3D</span><input type="range" min="0" max="100" value="100" aria-label="Photo opacity"><span>Photo</span>
    <button type="button" data-a="flip">Flip</button><button type="button" data-a="close">✕</button>`;
  const slider = bar.querySelector('input');
  slider.addEventListener('input', () => (overlay.style.opacity = slider.value / 100));
  bar.querySelector('[data-a="flip"]').addEventListener('click', () => {
    flipped = !flipped;
    layout();
  });
  bar.querySelector('[data-a="close"]').addEventListener('click', () => exit());

  // Photo box: fits the screen at the photo's aspect ratio.
  function box(aspect) {
    const w = Math.min(window.innerWidth, window.innerHeight * aspect);
    return { w, h: w / aspect };
  }
  // Vertical FOV so the photo's horizontal FOV spans exactly the photo box.
  function fovFor(s) {
    const { w } = box(s.aspect);
    return THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(s.hfov / 2)) * (window.innerHeight / w)));
  }
  function layout() {
    if (!active) return;
    const { w, h } = box(active.aspect);
    Object.assign(overlay.style, { width: `${w}px`, height: `${h}px`, transform: `translate(-50%,-50%)${flipped ? ' scaleX(-1)' : ''}` });
    camera.fov = fovFor(active);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', layout);

  function targetQuat(s) {
    // A camera (not a plain Object3D): camera.lookAt points -z at the target.
    const o = new THREE.PerspectiveCamera();
    o.position.set(...s.pos);
    o.rotation.order = 'YXZ';
    if (s.at) o.lookAt(new THREE.Vector3(...s.at));
    else o.rotation.set(s.pitch || 0, s.yaw || 0, 0);
    return o.quaternion.clone();
  }

  function go(s) {
    if (!s) return;
    if (onBeforeGo) onBeforeGo(); // e.g. stop the auto tour
    exit(true);
    const walk = getWalk();
    walk.setPaused(true);
    walk.onUserMove = () => exit();
    active = s;
    flipped = !!s.mirror;
    const p0 = camera.position.clone();
    const q0 = camera.quaternion.clone();
    const p1 = new THREE.Vector3(...s.pos);
    const q1 = targetQuat(s);
    const fov0 = camera.fov;
    const fov1 = fovFor(s);
    tween = createTween({
      duration: 1.1,
      easing: easeInOutCubic,
      onUpdate: (k) => {
        camera.position.lerpVectors(p0, p1, k);
        camera.quaternion.slerpQuaternions(q0, q1, k);
        camera.fov = fov0 + (fov1 - fov0) * k;
        camera.updateProjectionMatrix();
      },
      onComplete: () => {
        overlay.src = `assets/${s.photo}`;
        slider.value = 100;
        overlay.style.opacity = 1;
        document.body.append(overlay, bar);
        layout();
        toast(s.mirror
          ? 'Real listing photo of a mirror-image room, flipped to line up. Drag the slider to compare.'
          : 'Real listing photo, taken from about here. Drag the slider to see the 3D model behind it.');
      },
    });
  }

  function exit(silent) {
    tween = null;
    if (!active) return;
    const s = active;
    active = null;
    overlay.remove();
    bar.remove();
    camera.fov = normalFov;
    camera.updateProjectionMatrix();
    const walk = getWalk();
    // Carry on walking from the photo spot (or from where you were if the spot is inside furniture).
    const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    if (!walk.collides(s.pos[0], s.pos[2])) walk.setPose(s.pos[0], s.pos[2], e.y, e.x);
    walk.setPaused(false);
    if (!silent) toast('Back to walking.');
  }

  // Floating gold labels at each spot.
  function build(newCtx) {
    for (const m of markers) m.el.remove();
    ctx = newCtx;
    markers = (ctx.spots || []).map((s) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'spot-marker';
      el.innerHTML = `<img src="assets/${esc(s.photo)}" alt=""${s.mirror ? ' style="transform:scaleX(-1)"' : ''}><span>📷 ${esc(s.label)}</span>`;
      el.addEventListener('click', () => go(s));
      document.body.appendChild(el);
      return { el, s, p: new THREE.Vector3(s.pos[0], s.pos[1] + 0.1, s.pos[2]) };
    });
  }

  const v = new THREE.Vector3();
  function update(dt) {
    if (tween && tween.update(dt)) tween = null;
    for (const m of markers) {
      const show = visible && !active && !tween;
      v.copy(m.p).project(camera);
      const near = camera.position.distanceTo(m.p);
      const onScreen = show && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && near > 0.6;
      m.el.style.display = onScreen ? 'flex' : 'none';
      if (onScreen) {
        m.el.style.left = `${((v.x + 1) / 2) * window.innerWidth}px`;
        m.el.style.top = `${((1 - v.y) / 2) * window.innerHeight}px`;
      }
    }
  }

  return {
    build,
    update,
    go: (i) => go(ctx?.spots?.[i]),
    goPhoto: (file) => go(ctx?.spots?.find((s) => s.photo === file)),
    exit,
    toggle() {
      visible = !visible;
      return visible;
    },
    clear() {
      exit(true);
      for (const m of markers) m.el.remove();
      markers = [];
    },
    get active() { return !!active || !!tween; },
  };
}
