// Auto tour: walks the visitor through the room's named stops (ctx.tour, or
// the minimap labels except ENTRY). For each stop it finds the nearest free
// spot for the current viewer's body width, finds a path on a 10 cm grid
// (8 directions, no corner cutting), straightens it, walks it at ~1.1 m/s
// while turning smoothly, then faces the stop for 1.4 s. Any movement key,
// a photo spot or the button again stops the tour.

const SPEED = 1.1; // m/s
const STEP = 0.1; // path grid (m)

const angleDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const nice = (t) => t.charAt(0) + t.slice(1).toLowerCase();

export function createTour({ camera, getWalk, getCtx, toast, onChange = () => {} }) {
  let t = null; // running tour state

  function collides(x, z, r) {
    return getWalk().collides(x, z, r);
  }

  function nearestFree(x, z, r) {
    let best = null;
    for (let dz = -2.5; dz <= 2.5; dz += STEP) {
      for (let dx = -2.5; dx <= 2.5; dx += STEP) {
        const px = x + dx;
        const pz = z + dz;
        if (collides(px, pz, r)) continue;
        const d = dx * dx + dz * dz;
        if (!best || d < best.d) best = { x: px, z: pz, d };
      }
    }
    return best;
  }

  function findPath(ctx, x0, z0, x1, z1, r) {
    const nx = Math.ceil(ctx.W / STEP);
    const nz = Math.ceil(ctx.L / STEP);
    const I = (x) => Math.min(nx - 1, Math.max(0, Math.floor(x / STEP)));
    const J = (z) => Math.min(nz - 1, Math.max(0, Math.floor(z / STEP)));
    const freeCache = new Int8Array(nx * nz); // 0 unknown, 1 free, 2 blocked
    const free = (i, j) => {
      if (i < 0 || j < 0 || i >= nx || j >= nz) return false;
      const k = j * nx + i;
      if (!freeCache[k]) freeCache[k] = collides(i * STEP + STEP / 2, j * STEP + STEP / 2, r) ? 2 : 1;
      return freeCache[k] === 1;
    };
    const prev = new Int32Array(nx * nz).fill(-1);
    const st = J(z0) * nx + I(x0);
    const goal = J(z1) * nx + I(x1);
    const q = [st];
    prev[st] = st;
    let head = 0;
    let found = false;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (head < q.length) {
      const k = q[head++];
      if (k === goal) { found = true; break; }
      const i = k % nx;
      const j = (k / nx) | 0;
      for (const [a, b] of dirs) {
        const ii = i + a;
        const jj = j + b;
        const kk = jj * nx + ii;
        if (!free(ii, jj) || prev[kk] >= 0) continue;
        if (a !== 0 && b !== 0 && !(free(i + a, j) && free(i, j + b))) continue; // no corner cutting
        prev[kk] = k;
        q.push(kk);
      }
    }
    if (!found) return null;
    const pts = [];
    for (let k = goal; k !== st; k = prev[k]) pts.push([(k % nx) * STEP + STEP / 2, ((k / nx) | 0) * STEP + STEP / 2]);
    pts.push([x0, z0]);
    pts.reverse();
    pts[pts.length - 1] = [x1, z1];
    // Straighten: skip points while the straight line stays clear.
    const clear = (a, b) => {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.04);
      for (let s = 1; s < n; s++) if (collides(a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n, r)) return false;
      return true;
    };
    const out = [pts[0]];
    let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !clear(pts[i], pts[j])) j--;
      out.push(pts[j]);
      i = j;
    }
    return out;
  }

  function pose() {
    const w = getWalk();
    return { x: w.pos.x, z: w.pos.y, yaw: w.yaw, pitch: w.pitch };
  }

  function apply(p) {
    const w = getWalk();
    w.setPose(p.x, p.z, p.yaw, p.pitch);
    camera.position.set(p.x, w.eye, p.z);
    camera.rotation.set(p.pitch, p.yaw, 0);
  }

  // Plan the walk to the next reachable stop (or finish).
  function nextStop() {
    const ctx = getCtx();
    const w = getWalk();
    while (t && t.i < t.stops.length) {
      const [name, lx, lz] = t.stops[t.i++];
      const r = w.radius;
      const g = nearestFree(lx, lz, r + 0.04);
      const p = pose();
      const path = g && findPath(ctx, p.x, p.z, g.x, g.z, r + 0.02);
      if (!path) {
        toast(`${name}: can't get there at this body width.`);
        t.phase = 'wait';
        t.timer = 1.6;
        return;
      }
      toast(`▶ ${name}`);
      t.path = path;
      t.k = 1;
      t.look = [lx, lz];
      t.phase = 'walk';
      return;
    }
    finish(true);
  }

  function start() {
    const ctx = getCtx();
    const w = getWalk();
    if (!ctx || !w) return false;
    const stops = ctx.tour || (ctx.labels || []).filter((l) => l[0] !== 'ENTRY').map(([n, x, z]) => [nice(n), x, z]);
    if (!stops.length) return false;
    w.reset();
    w.setPaused(true);
    w.onUserMove = () => stop();
    t = { stops, i: 0, phase: 'wait', timer: 0.2 };
    onChange(true);
    return true;
  }

  function finish(done) {
    if (!t) return;
    t = null;
    const w = getWalk();
    if (w) {
      w.onUserMove = null;
      w.setPaused(false);
    }
    onChange(false);
    if (done) toast('Tour done — walk around yourself, or press ▶ again.');
  }

  function stop() {
    if (t) {
      finish(false);
      toast('Tour stopped.');
    }
  }

  function update(dt) {
    if (!t) return;
    const p = pose();
    if (t.phase === 'wait') {
      t.timer -= dt;
      if (t.timer <= 0) nextStop();
      return;
    }
    if (t.phase === 'walk') {
      const [bx, bz] = t.path[t.k];
      const dx = bx - p.x;
      const dz = bz - p.z;
      const d = Math.hypot(dx, dz);
      const step = SPEED * dt;
      if (d > 0.02) {
        const want = Math.atan2(-dx, -dz); // forward = (-sin yaw, -cos yaw)
        p.yaw += angleDiff(p.yaw, want) * Math.min(1, dt * 5);
      }
      p.pitch += (-0.1 - p.pitch) * Math.min(1, dt * 4);
      if (d <= step) {
        p.x = bx;
        p.z = bz;
        t.k++;
        if (t.k >= t.path.length) {
          t.phase = 'face';
          t.timer = 0.6;
        }
      } else {
        p.x += (dx / d) * step;
        p.z += (dz / d) * step;
      }
      apply(p);
      return;
    }
    if (t.phase === 'face') {
      const want = Math.atan2(-(t.look[0] - p.x), -(t.look[1] - p.z));
      p.yaw += angleDiff(p.yaw, want) * Math.min(1, dt * 6);
      apply(p);
      t.timer -= dt;
      if (t.timer <= 0) {
        t.phase = 'wait';
        t.timer = 1.4;
      }
    }
  }

  return {
    toggle() {
      if (t) {
        stop();
        return false;
      }
      return start();
    },
    stop() {
      if (t) finish(false);
    },
    update,
    get on() {
      return !!t;
    },
  };
}
