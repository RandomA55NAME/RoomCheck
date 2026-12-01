// Smooth city-camera flights shared by the KL and Penang stages.
import * as THREE from 'three';
import { createTween, easeInOutCubic } from '../tween.js';

const UP = new THREE.Vector3(0, 1, 0);

// Tween the camera + OrbitControls target from where they are now to
// (endPos, endTarget). Controls are off during the flight and come back on,
// synced, at the end.
export function flyCamera({ camera, controls, endPos, endTarget, duration = 1.6 }) {
  const startPos = camera.position.clone();
  const startTarget = controls.target.clone();
  const target = new THREE.Vector3();
  controls.enabled = false;
  return createTween({
    duration,
    easing: easeInOutCubic,
    onUpdate: (k) => {
      camera.position.lerpVectors(startPos, endPos, k);
      target.lerpVectors(startTarget, endTarget, k);
      camera.lookAt(target);
    },
    onComplete: () => {
      controls.target.copy(endTarget);
      controls.enabled = true;
      controls.update();
    },
  });
}

// Fly so `object` (a hotel group or mesh) is framed in the LEFT part of the
// screen — the hotel card covers the right side.
export function flyToObject({ camera, controls, object, duration = 1.6 }) {
  object.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(object);
  const centre = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const dist = Math.max(Math.max(size.x, size.y, size.z) * 2.6, 260);

  // Approach from the side the camera is already on (horizontal only).
  const dir = camera.position.clone().sub(centre);
  dir.y = 0;
  if (dir.lengthSq() < 1) dir.set(0, 0, 1);
  dir.normalize();

  const endPos = centre.clone().addScaledVector(dir, dist);
  endPos.y = centre.y + dist * Math.tan(THREE.MathUtils.degToRad(38));

  // Pan the view to the right so the hotel sits left of centre.
  const forward = dir.clone().negate();
  const right = new THREE.Vector3().crossVectors(forward, UP).normalize();
  const offset = right.multiplyScalar(dist * 0.22);
  endPos.add(offset);
  const endTarget = centre.clone().add(offset);

  return flyCamera({ camera, controls, endPos, endTarget, duration });
}
