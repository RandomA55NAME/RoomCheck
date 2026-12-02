// Wheelchair route check: flood-fill the floor on a 5 cm grid from the door
// using the wheelchair's body radius, then test whether each target zone of
// the room (Bathroom, Bedside, Window — set by the room builder in
// ctx.targets) has any reachable cell.

export const WHEELCHAIR = { eye: 1.2, r: 0.36 }; // 0.72 m wide

export function wheelchairRoutes(ctx, r = WHEELCHAIR.r) {
  const s = 0.05;
  const nx = Math.ceil(ctx.W / s);
  const nz = Math.ceil(ctx.L / s);
  const blocked = (x, z) => {
    if (x < r || x > ctx.W - r || z < r || z > ctx.L - r) return true;
    for (const o of ctx.obstacles) if (x > o.x0 - r && x < o.x1 + r && z > o.z0 - r && z < o.z1 + r) return true;
    return false;
  };
  const seen = new Uint8Array(nx * nz);
  const start = ctx.start || { x: ctx.W / 2, z: 0.6 };
  const si = Math.min(nx - 1, Math.floor(start.x / s));
  const sj = Math.min(nz - 1, Math.floor(start.z / s));
  const result = {};
  const targets = ctx.targets || {};
  for (const k of Object.keys(targets)) result[k] = false;
  if (blocked(si * s + s / 2, sj * s + s / 2)) return result; // can't even get in

  const queue = [sj * nx + si];
  seen[queue[0]] = 1;
  for (let h = 0; h < queue.length; h++) {
    const k = queue[h];
    const i = k % nx;
    const j = (k / nx) | 0;
    const x = i * s + s / 2;
    const z = j * s + s / 2;
    for (const [name, inZone] of Object.entries(targets)) if (!result[name] && inZone(x, z, ctx)) result[name] = true;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ii = i + a;
      const jj = j + b;
      if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
      const kk = jj * nx + ii;
      if (seen[kk] || blocked(ii * s + s / 2, jj * s + s / 2)) continue;
      seen[kk] = 1;
      queue.push(kk);
    }
  }
  return result;
}
