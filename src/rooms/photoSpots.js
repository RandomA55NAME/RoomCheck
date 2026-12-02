// Photo spots: each listing photo has the camera position it was taken from
// (notes/room-layouts.md: position + look-at point, horizontal FOV, photo
// aspect). Gold round labels with the photo thumbnail float in 3D at those
// spots; the panel thumbnails do the same. Clicking one flies the camera
// there over 1.1 s, sets the FOV so the 3D matches the photo's framing, and
// lays the real photo on top (centred, at the photo's aspect ratio). A bar
// at the bottom fades the photo ("3D [slider] Photo") with Flip and ✕.
// Walking or dragging exits.

import * as THREE from 'three';
import { createTween, easeInOutCubic } from '../tween.js';

export function createPhotoSpots({ renderer, camera, walk, toast, onExit }) {
  const dom = renderer.domElement;
  let active = false;
  let spots = [];
  let currentSpot = null;
  let tween = null;

  // The photo overlay + bottom bar.
  const layer = document.createElement('div');
  layer.className = 'photo-spot-layer';

  const photoBox = document.createElement('div');
  photoBox.className = 'photo-spot-photo';

  const note = document.createElement('div');
  note.className = 'photo-spot-note';
  note.textContent = 'Real listing photo, taken from about here. Drag the slider to see the 3D model behind it.';

  const bar = document.createElement('div');
  bar.className = 'photo-spot-bar';
  const bar3d = document.createElement('span');
  bar3d.textContent = '3D';
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '100';
  slider.value = '100';
  slider.setAttribute('aria-label', 'Photo opacity');
  const barPhoto = document.createElement('span');
  barPhoto.textContent = 'Photo';
  const flipBtn = document.createElement('button');
  flipBtn.type = 'button';
  flipBtn.textContent = 'Flip';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '✕';
  bar.append(bar3d, slider, barPhoto, flipBtn, closeBtn);

  const photoImg = document.createElement('img');
  photoBox.appendChild(photoImg);

  layer.append(photoBox, note, bar);
  layer.style.display = 'none';

  slider.addEventListener('input', () => {
    photoImg.style.opacity = String(slider.value / 100);
  });
  flipBtn.addEventListener('click', () => {
    photoImg.style.transform = photoImg.style.transform.includes('scaleX')
      ? ''
      : 'scaleX(-1)';
  });
  closeBtn.addEventListener('click', exit);

  // Exit when the player walks or drags. The walk module exposes a motion
  // hook; we also watch pointerdown as a fallback drag detector.
  function motionDetected() {
    if (active) exit();
  }
  dom.addEventListener('pointerdown', () => {
    if (active) setTimeout(motionDetected, 250); // a drag, not the click itself
  });

  /* --------------------------------------------------------- 3D labels */

  const labelLayer = document.createElement('div');
  labelLayer.className = 'photo-spot-labels';

  function goldLabel(spot, index) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'photo-spot-dot';
    el.innerHTML = `<img src="assets/${spot.photo}" alt=""><span>📷 ${esc(spot.label || `Photo ${index + 1}`)}</span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      flyTo(spot);
    });
    labelLayer.appendChild(el);
    return el;
  }

  const v = new THREE.Vector3();

  function syncLabels() {
    if (!active && !labelsVisible) return;
    for (const s of spots) {
      v.set(s.pos[0], s.pos[1], s.pos[2]).project(camera);
      const off = v.z > 1;
      s.el.style.display = off ? 'none' : '';
      if (!off) {
        s.el.style.left = `${(v.x * 0.5 + 0.5) * window.innerWidth}px`;
        s.el.style.top = `${(-v.y * 0.5 + 0.5) * window.innerHeight}px`;
      }
    }
  }

  /* ------------------------------------------------------------- fly-in */

  function flyTo(spot) {
    if (tween) return;
    currentSpot = spot;

    // Save the walking pose to restore on exit.
    savedPose = { x: walk.playerPos.x, z: walk.playerPos.z, yaw: walk.yaw, pitch: walk.pitch };

    const [px, py, pz] = spot.pos;
    const [lx, ly, lz] = spot.look;
    const startPos = camera.position.clone();
    const startQuat = camera.quaternion.clone();

    // Target orientation: look from the photo position at the look point.
    const lookDir = new THREE.Vector3(lx - px, ly - py, lz - pz).normalize();
    const dummy = new THREE.Object3D();
    dummy.position.set(px, py, pz);
    dummy.lookAt(lx, ly, lz);

    // Match the photo's horizontal FOV.
    const aspect = spot.aspect || 1.5;
    const targetFov = spot.fov || 80;
    const startFov = camera.fov;

    active = true;
    walk.detach(); // freeze walking during the comparison view
    tween = createTween({
      duration: 1.1,
      easing: easeInOutCubic,
      onUpdate: (k) => {
        camera.position.lerpVectors(startPos, new THREE.Vector3(px, py, pz), k);
        camera.quaternion.slerpQuaternions(startQuat, dummy.quaternion, k);
        camera.fov = startFov + (targetFov - startFov) * k;
        camera.updateProjectionMatrix();
      },
      onComplete: () => {
        tween = null;
        // Show the photo overlay.
        photoImg.src = `assets/${currentSpot.photo}`;
        photoImg.style.opacity = '1';
        photoImg.style.transform = currentSpot.flip ? 'scaleX(-1)' : '';
        slider.value = '100';
        sizePhoto();
        layer.style.display = '';
        document.body.appendChild(layer);
      },
    });
  }

  // Centre the photo, sized to the photo's aspect ratio.
  function sizePhoto() {
    if (!currentSpot) return;
    const aspect = currentSpot.aspect || 1.5;
    const maxW = window.innerWidth * 0.72;
    const maxH = window.innerHeight * 0.66;
    let w = maxW;
    let h = w / aspect;
    if (h > maxH) {
      h = maxH;
      w = h * aspect;
    }
    photoBox.style.width = `${w}px`;
    photoBox.style.height = `${h}px`;
  }

  function exit() {
    if (!active) return;
    active = false;
    layer.remove();
    layer.style.display = 'none';
    // Restore walking and the room FOV.
    walk.attach();
    camera.fov = 62;
    camera.updateProjectionMatrix();
    if (savedPose) {
      walk.setPose(savedPose.x, savedPose.z, savedPose.yaw, savedPose.pitch);
      savedPose = null;
    }
    currentSpot = null;
    if (onExit) onExit();
  }

  let savedPose = null;

  /* --------------------------------------------------------------- API */

  let labelsVisible = false;

  return {
    el: layer,
    setSpots(list) {
      // list: [{ photo, label, pos: [x,y,z], look: [x,y,z], fov, aspect, flip }]
      labelLayer.replaceChildren();
      spots = list.map((s, i) => ({ ...s, el: goldLabel(s, i) }));
    },
    showLabels(show) {
      labelsVisible = show;
      if (show) {
        document.body.appendChild(labelLayer);
      } else {
        labelLayer.remove();
      }
    },
    flyTo,
    exit,
    update(dt) {
      if (tween) tween.update(dt);
      syncLabels();
    },
    resize() {
      sizePhoto();
    },
    get active() {
      return active;
    },
  };
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '<', '>': '&gt;', '"': '&quot;' })[c]);
}
