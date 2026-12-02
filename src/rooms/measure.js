// Measuring tool: "📏 Measure" button and the M key. Click two points on any
// solid surface (glass and sheers are ignored); draws a white line with a
// white label in metres (cm under 1 m) that follows the 3D points on screen.
// Measurements are listed in the room panel with a "clear" button.

import * as THREE from 'three';

const RAY_IGNORE = new Set(['glass', 'sheer']); // material names we skip

export function createMeasure({ renderer, camera, walk, toast, onList }) {
  const dom = renderer.domElement;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let enabled = false;
  let clicks = [];
  let scene = null;

  // 3D overlay group: white lines + endpoint dots.
  const overlay = new THREE.Group();
  overlay.renderOrder = 5;

  // HTML labels follow the 3D points on screen.
  const labelLayer = document.createElement('div');
  labelLayer.className = 'measure-labels';

  const measurements = []; // {a: Vector3, b: Vector3, line, dotA, dotB, el}

  function setScene(s) {
    scene = s;
  }

  function toggle() {
    enabled = !enabled;
    clicks = [];
    if (enabled) {
      toast('Measure: click two points on any surface.');
      dom.style.cursor = 'crosshair';
    } else {
      dom.style.cursor = '';
    }
    return enabled;
  }

  function onClick(e) {
    if (!enabled || !scene) return;
    const rect = dom.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    // Solid surfaces only: skip glass and sheer materials by name flag.
    const targets = [];
    scene.traverse((o) => {
      if (o.isMesh && o.visible && o.geometry?.type !== 'Points') {
        const skip = o.userData.measureSkip || (o.material && o.material.userData && o.material.userData.measureSkip);
        if (!skip) targets.push(o);
      }
    });
    const hits = raycaster.intersectObjects(targets, false);
    if (!hits.length) return;
    const p = hits[0].point.clone();

    clicks.push(p);
    if (clicks.length === 2) {
      addMeasurement(clicks[0], clicks[1]);
      clicks = [];
    }
  }

  function addMeasurement(a, b) {
    const dist = a.distanceTo(b);
    const mat = new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true });
    const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    const line = new THREE.Line(geo, mat);
    line.renderOrder = 5;

    const dotGeo = new THREE.SphereGeometry(0.02, 8, 6);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false });
    const dotA = new THREE.Mesh(dotGeo, dotMat);
    const dotB = new THREE.Mesh(dotGeo, dotMat.clone());
    dotA.position.copy(a);
    dotB.position.copy(b);
    dotA.renderOrder = dotB.renderOrder = 6;

    overlay.add(line, dotA, dotB);

    const el = document.createElement('div');
    el.className = 'measure-label';
    el.textContent = fmt(dist);
    labelLayer.appendChild(el);

    measurements.push({ a, b, line, dotA, dotB, el, dist });
    if (onList) onList(measurements);
  }

  function fmt(d) {
    return d < 1 ? `${Math.round(d * 100)} cm` : `${d.toFixed(2)} m`;
  }

  function clear() {
    for (const m of measurements) {
      overlay.remove(m.line, m.dotA, m.dotB);
      m.line.geometry.dispose();
      m.el.remove();
    }
    measurements.length = 0;
    clicks = [];
    if (onList) onList(measurements);
  }

  const v = new THREE.Vector3();

  function update() {
    // Labels track the midpoint of each measurement in screen space.
    for (const m of measurements) {
      v.copy(m.a).add(m.b).multiplyScalar(0.5).project(camera);
      if (v.z > 1) {
        m.el.style.display = 'none';
      } else {
        m.el.style.display = '';
        m.el.style.left = `${(v.x * 0.5 + 0.5) * window.innerWidth}px`;
        m.el.style.top = `${(-v.y * 0.5 + 0.5) * window.innerHeight}px`;
      }
    }
  }

  const onKeyDown = (e) => {
    const t = e.target.tagName;
    if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    if (e.key === 'm' || e.key === 'M') toggle();
  };

  function attach() {
    dom.addEventListener('click', onClick);
    window.addEventListener('keydown', onKeyDown);
  }
  function detach() {
    dom.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKeyDown);
    dom.style.cursor = '';
  }

  return {
    overlay,
    labelLayer,
    setScene,
    toggle,
    get enabled() { return enabled; },
    clear,
    measurements,
    update,
    attach,
    detach,
  };
}
