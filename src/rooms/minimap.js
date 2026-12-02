// Top-down minimap of the room (bottom right, next to the walk pad): room
// outline, furniture rectangles in their colours, windows as blue lines,
// zone labels (BED, BATH…), gold dots for photo spots, and the player as a
// purple dot with a view cone. The window side is at the top.

export function createMinimap() {
  const wrap = document.createElement('div');
  wrap.className = 'minimap';
  const canvas = document.createElement('canvas');
  wrap.appendChild(canvas);
  const g = canvas.getContext('2d');
  const MAX = 190; // longest side in CSS pixels

  function draw(ctx, player) {
    if (!ctx) return;
    const pad = 10;
    const s = Math.min(MAX / ctx.W, MAX / ctx.L);
    const w = Math.round(ctx.W * s + pad * 2);
    const h = Math.round(ctx.L * s + pad * 2);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // z grows towards the window, which is drawn at the top.
    const X = (x) => pad + x * s;
    const Z = (z) => pad + (ctx.L - z) * s;

    g.clearRect(0, 0, w, h);
    g.fillStyle = '#20242d';
    g.fillRect(X(0), Z(ctx.L), ctx.W * s, ctx.L * s);

    for (const it of ctx.minimapItems) {
      g.fillStyle = it.colour || '#8a8f96';
      g.fillRect(X(it.x0), Z(it.z1), Math.max(1, (it.x1 - it.x0) * s), Math.max(1, (it.z1 - it.z0) * s));
    }

    g.strokeStyle = '#cfd5e0';
    g.lineWidth = 2;
    g.strokeRect(X(0), Z(ctx.L), ctx.W * s, ctx.L * s);

    g.strokeStyle = '#6fb6ff';
    g.lineWidth = 4;
    g.beginPath();
    for (const [x0, z0, x1, z1] of ctx.winLines || []) {
      g.moveTo(X(x0), Z(z0));
      g.lineTo(X(x1), Z(z1));
    }
    g.stroke();

    g.fillStyle = 'rgba(255,255,255,.8)';
    g.font = '600 9px Inter, sans-serif';
    g.textAlign = 'center';
    for (const [text, x, z] of ctx.labels || []) g.fillText(text, X(x), Z(z) + 3);

    // "Vs my room" outline (dashed orange).
    if (ctx.mineRect) {
      const r = ctx.mineRect;
      g.save();
      g.setLineDash([4, 3]);
      g.strokeStyle = '#ffa94d';
      g.lineWidth = 1.5;
      g.strokeRect(X(r.x0), Z(r.z1), (r.x1 - r.x0) * s, (r.z1 - r.z0) * s);
      g.restore();
    }

    g.fillStyle = '#e8b84a';
    for (const sp of ctx.spots || []) {
      g.beginPath();
      g.arc(X(sp.pos[0]), Z(sp.pos[2]), 3.2, 0, Math.PI * 2);
      g.fill();
    }

    if (player) {
      const px = X(player.x);
      const pz = Z(player.z);
      // Forward = (-sin yaw, -cos yaw) in room space; the map flips z.
      const a = Math.atan2(Math.cos(player.yaw), -Math.sin(player.yaw));
      g.fillStyle = 'rgba(167,139,250,.28)';
      g.beginPath();
      g.moveTo(px, pz);
      g.arc(px, pz, 34, a - 0.55, a + 0.55);
      g.closePath();
      g.fill();
      g.fillStyle = '#a78bfa';
      g.beginPath();
      g.arc(px, pz, 5, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#fff';
      g.lineWidth = 1.5;
      g.stroke();
    }
  }

  return { el: wrap, draw };
}
