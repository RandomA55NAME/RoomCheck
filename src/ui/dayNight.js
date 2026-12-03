// Global day/night switch: "☀ Day" / "🌙 Night" buttons top right and the N key.
// Other modules register hooks with onDayNight(fn); every hook gets called
// with true (day) or false (night) whenever the mode changes.

import '../style.css';

let isDay = true;
const hooks = [];

export function onDayNight(fn) {
  if (typeof fn === 'function') hooks.push(fn);
}

export function isDayMode() {
  return isDay;
}

export function setDayNight(day) {
  const next = Boolean(day);
  if (next === isDay) return;
  isDay = next;
  syncButtons();
  for (const fn of hooks) fn(isDay);
}

function toggle() {
  setDayNight(!isDay);
}

function syncButtons() {
  dayBtn.classList.toggle('active', isDay);
  nightBtn.classList.toggle('active', !isDay);
  // The whole UI follows the mode: body.day / body.night drive the theme
  // variables (panels, text, inputs, borders) in style.css.
  document.body.classList.toggle('day', isDay);
  document.body.classList.toggle('night', !isDay);
}

const wrap = document.createElement('div');
wrap.className = 'daynight';

const dayBtn = document.createElement('button');
dayBtn.type = 'button';
dayBtn.textContent = '☀ Day';
dayBtn.title = 'Switch to day (N)';

const nightBtn = document.createElement('button');
nightBtn.type = 'button';
nightBtn.textContent = '🌙 Night';
nightBtn.title = 'Switch to night (N)';

dayBtn.addEventListener('click', () => setDayNight(true));
nightBtn.addEventListener('click', () => setDayNight(false));
window.addEventListener('keydown', (e) => {
  if (e.key === 'n' || e.key === 'N') toggle();
});

wrap.append(dayBtn, nightBtn);
document.body.appendChild(wrap);
syncButtons();
