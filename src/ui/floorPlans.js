// "All floor plans": a centred modal with every room type of a hotel side by
// side at the SAME scale — 1 m grid, furniture rectangles, blue window
// lines, labels, name, m² and W × L. Clicking a plan walks into that room.

import { rooms } from '../data/rooms.js';
import { BUILDERS } from '../rooms/builders/index.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cache = new Map(); // room key → built room context (plan data only)

function planOf(key) {
  if (!cache.has(key)) cache.set(key, BUILDERS[key] ? BUILDERS[key]({}) : null);
  return cache.get(key);
}

let modal = null;

export function closePlans() {
  if (modal) {
    modal.remove();
    modal = null;
  }
}

export function openPlans(hotel, onPick) {
  closePlans();
  const list = hotel.roomTypes
    .map((k) => [rooms.find((r) => r.key === k), planOf(k)])
    .filter(([r, c]) => r && c);
  if (!list.length) return;

  const maxL = Math.max(...list.map(([, c]) => c.L));
  const sumW = list.reduce((a, [, c]) => a + c.W, 0);
  const narrow = window.innerWidth < 760;
  const s = narrow
    ? Math.max(12, Math.min(26, (window.innerWidth * 0.8) / Math.max(...list.map(([, c]) => c.W))))
    : Math.max(9, Math.min(30, (window.innerHeight * 0.6) / maxL, (Math.min(window.innerWidth * 0.92, 1200) - 70 - list.length * 36) / sumW));
  const pad = 10;

  modal = document.createElement('div');
  modal.className = 'plan-modal';
  modal.innerHTML = `
    <div class="plan-box">
      <div class="plan-head"><b>${esc(hotel.shortName)} · all room types at the same scale</b><button type="button" class="plan-close" aria-label="Close">✕</button></div>
      <div class="plan-body">${list
        .map(
          ([r, c]) => `<figure>
            <canvas data-r="${r.key}" width="${Math.round(c.W * s + 2 * pad)}" height="${Math.round(c.L * s + 2 * pad)}" title="Walk inside"></canvas>
            <b>${esc(r.name)}</b><span>${esc(r.listedSize)} · ${c.W} × ${c.L} m</span></figure>`
        )
        .join('')}</div>
      <div class="plan-foot">Each square = 1 m. Blue lines are windows. Click a plan to walk inside.</div>
    </div>`;
  document.body.appendChild(modal);

  modal.querySelectorAll('canvas').forEach((cv) => {
    const c = planOf(cv.dataset.r);
    const g = cv.getContext('2d');
    const X = (x) => pad + x * s;
    const Z = (z) => pad + (c.L - z) * s; // window side at the top
    g.fillStyle = '#2a2f3b';
    g.fillRect(X(0), Z(c.L), c.W * s, c.L * s);
    for (const it of c.minimapItems) {
      g.fillStyle = it.colour || '#8a8f96';
      g.fillRect(X(it.x0), Z(it.z1), Math.max(1, (it.x1 - it.x0) * s), Math.max(1, (it.z1 - it.z0) * s));
    }
    g.strokeStyle = 'rgba(139,233,253,.2)';
    g.lineWidth = 1;
    for (let x = 1; x < c.W; x++) {
      g.beginPath();
      g.moveTo(X(x), Z(0));
      g.lineTo(X(x), Z(c.L));
      g.stroke();
    }
    for (let z = 1; z < c.L; z++) {
      g.beginPath();
      g.moveTo(X(0), Z(z));
      g.lineTo(X(c.W), Z(z));
      g.stroke();
    }
    g.strokeStyle = '#cfd5e0';
    g.lineWidth = 2;
    g.strokeRect(X(0), Z(c.L), c.W * s, c.L * s);
    g.strokeStyle = '#6fb6ff';
    g.lineWidth = 3;
    g.beginPath();
    for (const [x0, z0, x1, z1] of c.winLines) {
      g.moveTo(X(x0), Z(z0));
      g.lineTo(X(x1), Z(z1));
    }
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.8)';
    g.font = '600 10px Inter, sans-serif';
    g.textAlign = 'center';
    for (const [t, x, z] of c.labels || []) g.fillText(t, X(x), Z(z) + 3);
    cv.addEventListener('click', () => {
      const room = rooms.find((r) => r.key === cv.dataset.r);
      closePlans();
      onPick(room);
    });
  });

  modal.querySelector('.plan-close').addEventListener('click', closePlans);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closePlans();
  });
}
