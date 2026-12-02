// Tape measure: click two points on any solid surface (glass and sheers are
// ignored) and get a white line with a label in metres (cm under 1 m) that
// follows the 3D point on screen. Toggle with the 📏 button or the M key.

import * as THREE from 'three';

export function createMeasure({ scene, camera, dom, getGroup, toast, onChange }) {
  let on = false;
  let first = null; // first clicked point
  const items = []; // { a, b, line, dots, el, d }
  const ray = new THREE.Raycaster();
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false });
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false });
  let downAt = null;

  const fmt = (d) => (d < 1 ? `${Math.round(d * 100)} cm` : `${d.toFixed(2)} m`);

  function dot(p) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), dotMat);
    m.position.copy(p);
    m.renderOrder = 10;
    scene.add(m);
    return m;
  }

  function pick(e) {
    const rect = dom.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObject(getGroup(), true);
    // Skip glass, sheers and anything see-through.
    return hits.find((h) => h.object.visible && !h.object.material?.transparent)?.point || null;
  }

  const onDown = (e) => {
    downAt = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e) => {
    if (!on || !downAt) return;
    const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
    downAt = null;
    if (moved > 5) return; // that was a drag to look around
    const p = pick(e);
    if (!p) return;
    if (!first) {
      first = { p: p.clone(), dot: dot(p) };
      toast('Now click the second point.');
      return;
    }
    const a = first.p;
    const b = p.clone();
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), lineMat);
    line.renderOrder = 10;
    scene.add(line);
    const el = document.createElement('div');
    el.className = 'measure-label';
    const d = a.distanceTo(b);
    el.textContent = fmt(d);
    document.body.appendChild(el);
    items.push({ a, b, line, dots: [first.dot, dot(b)], el, d });
    first = null;
    onChange && onChange(list());
  };
  const onKey = (e) => {
    const t = e.target.tagName;
    if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    if (e.key.toLowerCase() === 'm') toggle();
  };

  function list() {
    return items.map((it) => fmt(it.d));
  }

  function toggle(v = !on) {
    on = v;
    if (!on && first) {
      scene.remove(first.dot);
      first = null;
    }
    document.body.classList.toggle('measuring', on);
    if (on) toast('📏 Measure: click two points on the floor, a wall or furniture.');
    onChange && onChange(list());
  }

  function clear() {
    for (const it of items) {
      scene.remove(it.line, ...it.dots);
      it.el.remove();
    }
    items.length = 0;
    if (first) scene.remove(first.dot);
    first = null;
    onChange && onChange(list());
  }

  // Keep labels on the middle of their line.
  const v = new THREE.Vector3();
  function update() {
    for (const it of items) {
      v.copy(it.a).add(it.b).multiplyScalar(0.5).project(camera);
      const visible = v.z < 1;
      it.el.style.display = visible ? 'block' : 'none';
      if (visible) {
        it.el.style.left = `${((v.x + 1) / 2) * window.innerWidth}px`;
        it.el.style.top = `${((1 - v.y) / 2) * window.innerHeight}px`;
      }
    }
  }

  return {
    attach() {
      dom.addEventListener('pointerdown', onDown);
      dom.addEventListener('pointerup', onUp);
      window.addEventListener('keydown', onKey);
    },
    detach() {
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKey);
      toggle(false);
      clear();
    },
    toggle,
    clear,
    update,
    get on() { return on; },
    list,
  };
}
