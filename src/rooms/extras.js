// Floor extras drawn in their own group in the room scene (not inside the
// room group, so mirrored rooms don't flip them):
// - 1 m floor grid with "X m wide / Y m long / each square = 1 m × 1 m"
// - "Vs my room": an orange outline of the visitor's own room, centred on
//   this floor (size saved in localStorage), plus a dashed box on the minimap.

import * as THREE from 'three';

const KEY = 'roomcheck.myroom';

function loadMine() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    if (v && v.w >= 1 && v.l >= 1) return { w: +v.w, l: +v.l };
  } catch (e) {
    /* storage unavailable */
  }
  return { w: 3.5, l: 4.0 };
}

export function createExtras({ scene, camera }) {
  const group = new THREE.Group();
  scene.add(group);
  let ctx = null;
  let gridOn = false;
  let mineOn = false;
  const mine = loadMine();
  let labels = []; // { el, pos }

  function clearDraw() {
    while (group.children.length) {
      const o = group.children.pop();
      o.geometry?.dispose();
      o.material?.dispose();
    }
    labels.forEach((l) => l.el.remove());
    labels = [];
    if (ctx) ctx.mineRect = null;
  }

  function label(text, pos, cls) {
    const el = document.createElement('div');
    el.className = `floor-label ${cls}`;
    el.textContent = text;
    document.body.appendChild(el);
    labels.push({ el, pos });
  }

  function draw() {
    clearDraw();
    if (!ctx) return;
    const { W, L } = ctx;
    if (gridOn) {
      const pts = [];
      for (let x = 0; x <= W + 1e-6; x += 1) pts.push(x, 0.015, 0, x, 0.015, L);
      for (let z = 0; z <= L + 1e-6; z += 1) pts.push(0, 0.015, z, W, 0.015, z);
      pts.push(W, 0.015, 0, W, 0.015, L, 0, 0.015, L, W, 0.015, L);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      group.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x8be9fd, transparent: true, opacity: 0.65 })));
      label(`${+W.toFixed(2)} m wide`, new THREE.Vector3(W / 2, 0.05, L - 0.4), 'dim');
      label(`${+L.toFixed(2)} m long`, new THREE.Vector3(W - 0.3, 0.05, L / 2), 'dim');
      label('each square = 1 m × 1 m', new THREE.Vector3(W / 2, 0.05, L / 2), 'dim');
    }
    if (mineOn) {
      const r = { x0: (W - mine.w) / 2, z0: (L - mine.l) / 2, x1: (W + mine.w) / 2, z1: (L + mine.l) / 2 };
      const y = 0.022;
      const outline = new THREE.BufferGeometry().setFromPoints(
        [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1], [r.x0, r.z0]].map(([x, z]) => new THREE.Vector3(x, y, z))
      );
      group.add(new THREE.Line(outline, new THREE.LineBasicMaterial({ color: 0xffa94d })));
      const fill = new THREE.Mesh(
        new THREE.PlaneGeometry(mine.w, mine.l),
        new THREE.MeshBasicMaterial({ color: 0xffa94d, transparent: true, opacity: 0.15, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })
      );
      fill.rotation.x = -Math.PI / 2;
      fill.position.set((r.x0 + r.x1) / 2, 0.02, (r.z0 + r.z1) / 2);
      fill.renderOrder = 3;
      group.add(fill);
      label(`your room ${mine.w} × ${mine.l} m`, new THREE.Vector3((r.x0 + r.x1) / 2, 0.05, r.z0 + 0.25), 'mine');
      ctx.mineRect = r; // the minimap draws it as a dashed box
    }
  }

  const v = new THREE.Vector3();
  function update() {
    for (const l of labels) {
      v.copy(l.pos).project(camera);
      const behind = v.z > 1;
      l.el.style.display = behind || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1 ? 'none' : '';
      l.el.style.left = `${((v.x + 1) / 2) * window.innerWidth}px`;
      l.el.style.top = `${((1 - v.y) / 2) * window.innerHeight}px`;
    }
  }

  return {
    build(newCtx) {
      ctx = newCtx;
      draw();
    },
    clear() {
      clearDraw();
      ctx = null;
    },
    toggleGrid() {
      gridOn = !gridOn;
      draw();
      return gridOn;
    },
    toggleMine() {
      mineOn = !mineOn;
      draw();
      return mineOn;
    },
    setMine(w, l) {
      if (!(w >= 1 && w <= 30 && l >= 1 && l <= 30)) return false;
      mine.w = Math.round(w * 100) / 100;
      mine.l = Math.round(l * 100) / 100;
      try {
        localStorage.setItem(KEY, JSON.stringify(mine));
      } catch (e) {
        /* storage unavailable */
      }
      draw();
      return true;
    },
    get mine() {
      return { ...mine, on: mineOn };
    },
    get gridOn() {
      return gridOn;
    },
    update,
  };
}
