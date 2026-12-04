import { hotels } from './data/hotels.js';
import { rooms } from './data/rooms.js';
import { places } from './data/places.js';

// RoomCheck's new front door is an additional Vite entry point. It reads the
// existing catalogue, but does not alter the original 3D application or data.
const ROOM_HASH = {
  jwKing: 'jw-king',
  jwTwin: 'jw-twin',
  jwStudio: 'jw-studio',
  mea1br: 'mea-1br',
  ghDeluxe: 'g-deluxe',
  ghExec: 'g-executive',
  ghSuite: 'g-suite',
  ghExecSuite: 'g-executive-suite',
  pullmanSupTwin: 'pullman-superior-twin',
  pullmanClassicTwin: 'pullman-classic-twin-garden-view',
  pullmanJuniorSuite: 'pullman-junior-suite-king-sofa-bed',
};

const STORAGE_KEY = 'roomcheck.home.compare.v1';
const root = document.querySelector('#roomcheck-home');
const roomCatalog = hotels.flatMap((hotel) => {
  const place = places.find((item) => item.hotels.includes(hotel.key));
  return hotel.roomTypes
    .map((roomKey) => rooms.find((room) => room.key === roomKey))
    .filter(Boolean)
    .map((room) => ({ hotel, room, place }));
});

let selectedKeys = loadSelection();
let activeFilter = 'all';
let searchTerm = '';
let decisionState = { guests: 2, minArea: 0, view: 'any' };

function loadSelection() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((key) => roomCatalog.some((item) => item.room.key === key)).slice(0, 3) : [];
  } catch {
    return [];
  }
}

function saveSelection() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedKeys)); } catch { /* local storage may be unavailable */ }
}

function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function imagePath(file) {
  return file ? `/assets/${encodeURIComponent(file)}` : '';
}

function roomLink(room) {
  const hash = ROOM_HASH[room.key];
  return hash ? `index.html#${encodeURIComponent(hash)}` : 'index.html';
}

function getArea(room) {
  const value = Number.parseFloat(String(room.listedSize || '').replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

function getViewLabel(room) {
  const labels = {
    kl: 'Kuala Lumpur skyline illustration',
    gurneyCity: 'Gurney Drive city illustration',
    sea: 'Sea or city view — confirm with hotel',
    eiffel: 'Eiffel Tower panorama in 3D model',
    garden: 'Garden-facing illustration',
  };
  return labels[room.windowView] || 'View details not specified';
}

function getViewGroup(room) {
  if (room.windowView === 'sea') return 'sea';
  if (room.windowView === 'garden') return 'garden';
  if (room.windowView === 'eiffel' || room.windowView === 'kl' || room.windowView === 'gurneyCity') return 'city';
  return 'unknown';
}

function roomPhoto(hotel, room) {
  return imagePath(room.photos?.[0] || hotel.heroPhoto || '');
}

function renderHeader() {
  return `
    <header class="rcx-header">
      <a class="rcx-brand" href="home.html" aria-label="RoomCheck home">ROOMCHECK<span>.</span></a>
      <nav class="rcx-nav" aria-label="Main navigation">
        <a href="#explore">Explore</a>
        <a href="#decision">Room decision</a>
        <a href="#compare">Compare</a>
      </nav>
      <a class="rcx-header-cta" href="index.html">Open 3D experience <span aria-hidden="true">↗</span></a>
      <button class="rcx-menu-toggle" type="button" aria-label="Open navigation" aria-expanded="false">☰</button>
    </header>`;
}

function renderHero() {
  return `
    <section class="rcx-hero">
      <div class="rcx-hero-copy">
        <p class="rcx-eyebrow"><span></span> A more considered way to choose a stay</p>
        <h1>Know the room<br /><em>before you book.</em></h1>
        <p class="rcx-hero-intro">Hotel photos show you how a room looks. RoomCheck helps you understand how it lives — with immersive 3D exploration, clear room details and side-by-side comparisons.</p>
        <div class="rcx-hero-actions">
          <a class="rcx-button rcx-button-dark" href="#explore">Explore hotel rooms <span>↗</span></a>
          <a class="rcx-text-link" href="#how-it-works">Discover how it works <span>↓</span></a>
        </div>
        <div class="rcx-hero-proof">
          <div><strong>3D</strong><span>walk-through rooms</span></div>
          <div><strong>Real</strong><span>listing details</span></div>
          <div><strong>Clear</strong><span>room comparisons</span></div>
        </div>
      </div>
      <div class="rcx-hero-visual">
        <img src="${imagePath('view_paris_day.jpg')}" alt="Paris skyline with the Eiffel Tower" />
        <div class="rcx-hero-image-shade"></div>
        <div class="rcx-hero-image-note"><span class="rcx-note-kicker">EXPLORE WITH CONFIDENCE</span><strong>From the view<br />to the floor plan.</strong><span class="rcx-note-line"></span><small>ROOMCHECK · HOTEL ROOM INTELLIGENCE</small></div>
        <div class="rcx-hero-index">01 <span>/</span> 03</div>
      </div>
      <div class="rcx-hero-bottom"><span>DESIGNED AROUND THE ROOM, NOT JUST THE RESERVATION</span><span>SCROLL TO EXPLORE ↓</span></div>
    </section>`;
}

function renderIntroStrip() {
  return `
    <section class="rcx-intro-strip" id="how-it-works">
      <div class="rcx-intro-heading"><p class="rcx-eyebrow">THE ROOMCHECK APPROACH</p><h2>A better view of<br /><em>what you're booking.</em></h2></div>
      <div class="rcx-intro-item"><span>01</span><div><strong>Explore in 3D</strong><p>Move through selected rooms using the existing RoomCheck 3D experience.</p></div></div>
      <div class="rcx-intro-item"><span>02</span><div><strong>Understand the details</strong><p>Review listed area, beds, guest capacity and important room notes.</p></div></div>
      <div class="rcx-intro-item"><span>03</span><div><strong>Choose with clarity</strong><p>Compare options and see how each room matches your priorities.</p></div></div>
    </section>`;
}

function renderRoomCard(item) {
  const { hotel, room, place } = item;
  const selected = selectedKeys.includes(room.key);
  const warnings = room.warnings?.length || 0;
  const roomImage = roomPhoto(hotel, room);
  const facts = (room.facts || []).slice(0, 2);
  return `
    <article class="rcx-room-card" data-room-card="${escapeHTML(room.key)}">
      <a class="rcx-room-image" href="${roomLink(room)}" aria-label="Explore ${escapeHTML(room.name)} in 3D">
        <img src="${roomImage}" alt="${escapeHTML(room.name)} at ${escapeHTML(hotel.shortName)}" loading="lazy" />
        <span class="rcx-image-tag">3D ROOM AVAILABLE</span>
        <span class="rcx-image-arrow" aria-hidden="true">↗</span>
      </a>
      <div class="rcx-room-card-content">
        <div class="rcx-room-overline"><span>${escapeHTML(place?.name || 'Hotel')}</span><span>${escapeHTML(room.listedSize || 'Size not listed')}</span></div>
        <h3>${escapeHTML(room.name)}</h3>
        <p class="rcx-hotel-name">${escapeHTML(hotel.name)}</p>
        <div class="rcx-room-facts">${facts.map((fact) => `<span>${escapeHTML(fact)}</span>`).join('')}</div>
        <div class="rcx-card-foot">
          <a class="rcx-card-link" href="${roomLink(room)}">Explore room <span>↗</span></a>
          <button class="rcx-compare-toggle ${selected ? 'is-selected' : ''}" type="button" data-compare="${escapeHTML(room.key)}" aria-pressed="${selected}">${selected ? 'Added ✓' : '+ Compare'}</button>
        </div>
        ${warnings ? `<p class="rcx-caveat">${warnings} room ${warnings === 1 ? 'note' : 'notes'} to review</p>` : ''}
      </div>
    </article>`;
}

function filteredCatalog() {
  return roomCatalog.filter(({ hotel, room, place }) => {
    const haystack = [hotel.name, room.name, room.listedSize, place?.name, ...(room.facts || [])].join(' ').toLowerCase();
    const searchMatch = !searchTerm || haystack.includes(searchTerm.toLowerCase());
    const cityMatch = activeFilter === 'all' || place?.key === activeFilter;
    return searchMatch && cityMatch;
  });
}

function renderExplore() {
  const cards = filteredCatalog();
  return `
    <section class="rcx-section rcx-explore" id="explore">
      <div class="rcx-section-topline"><p class="rcx-eyebrow">THE ROOM COLLECTION</p><span>${roomCatalog.length.toString().padStart(2, '0')} ROOM TYPES · ${hotels.length.toString().padStart(2, '0')} HOTELS</span></div>
      <div class="rcx-section-heading"><div><h2>Find a room that<br /><em>feels right.</em></h2><p>Explore the hotels and room types currently modelled in RoomCheck.</p></div><div class="rcx-explore-tools"><label class="rcx-search"><span aria-hidden="true">⌕</span><input id="rcx-search" type="search" placeholder="Search hotels or rooms" value="${escapeHTML(searchTerm)}" /></label><div class="rcx-filters" role="group" aria-label="Filter by destination"><button data-filter="all" class="${activeFilter === 'all' ? 'active' : ''}">All destinations</button>${places.map((place) => `<button data-filter="${escapeHTML(place.key)}" class="${activeFilter === place.key ? 'active' : ''}">${escapeHTML(place.key === 'kl' ? 'Kuala Lumpur' : place.key === 'penang' ? 'Penang' : 'Paris')}</button>`).join('')}</div></div></div>
      <div class="rcx-room-grid" id="rcx-room-grid">${cards.map(renderRoomCard).join('') || '<div class="rcx-empty">No rooms match your search. Try another hotel or destination.</div>'}</div>
      <p class="rcx-data-note">Room sizes shown are the room listing's stated areas. Some internal dimensions and layouts are estimates; review each room's notes before relying on them.</p>
    </section>`;
}

function renderDecision() {
  return `
    <section class="rcx-decision-section" id="decision">
      <div class="rcx-decision-visual"><img src="${imagePath('pullman_sup_twin_bed.jpg')}" alt="Hotel room with twin beds" loading="lazy" /><div class="rcx-decision-visual-copy"><p class="rcx-eyebrow">A MORE PERSONAL SHORTLIST</p><h2>Find the room<br /><em>that fits your stay.</em></h2><p>Start with what matters to you. RoomCheck will rank the existing room records using their listed information and show why each option appears in your results.</p><a class="rcx-light-link" href="#decision-tool">Build my shortlist <span>↓</span></a></div></div>
      <div class="rcx-decision-tool" id="decision-tool">
        <div class="rcx-tool-heading"><span class="rcx-tool-number">01 / ROOM DECISION</span><h3>Your stay,<br /><em>your priorities.</em></h3><p>Adjust the requirements to see which listed rooms may suit you.</p></div>
        <form class="rcx-decision-form" id="rcx-decision-form">
          <label>How many guests? <strong id="rcx-guest-value">2 guests</strong><input type="range" id="rcx-guests" min="1" max="6" value="2" /></label>
          <label>Preferred minimum room area <strong id="rcx-area-value">Any size</strong><input type="range" id="rcx-min-area" min="0" max="80" step="5" value="0" /></label>
          <label>What kind of view do you prefer?<select id="rcx-view"><option value="any">No preference</option><option value="city">City or landmark</option><option value="sea">Sea view</option><option value="garden">Garden view</option></select></label>
          <button class="rcx-button rcx-button-dark rcx-full-button" type="submit">Find my best matches <span>↗</span></button>
        </form>
        <div class="rcx-decision-results" id="rcx-decision-results" aria-live="polite"><div class="rcx-results-empty"><span>✳</span><strong>Your shortlist starts here.</strong><p>Choose your priorities, then generate a room assessment based on the available listing details.</p></div></div>
        <p class="rcx-method-note">This is a transparent rule-based guide, not an AI prediction or a guarantee of a specific assigned room. Availability, exact room assignment and unverified views must be confirmed with the hotel.</p>
      </div>
    </section>`;
}

function selectedItems() {
  return selectedKeys.map((key) => roomCatalog.find((item) => item.room.key === key)).filter(Boolean);
}

function renderCompare() {
  const items = selectedItems();
  return `
    <section class="rcx-section rcx-compare-section" id="compare">
      <div class="rcx-section-topline"><p class="rcx-eyebrow">THE COMPARISON STUDIO</p><span>UP TO 3 ROOMS</span></div>
      <div class="rcx-section-heading"><div><h2>Two rooms.<br /><em>One clearer choice.</em></h2><p>Add rooms from the collection to compare their listing details in one place.</p><a class="rcx-studio-link" href="compare.html">Open the full Comparison Studio <span>↗</span></a></div><div class="rcx-compare-count"><strong>${items.length.toString().padStart(2, '0')}</strong><span>ROOMS SELECTED</span></div></div>
      <div class="rcx-compare-content" id="rcx-compare-content">${renderComparisonContent(items)}</div>
    </section>`;
}

function renderComparisonContent(items) {
  if (!items.length) {
    return `<div class="rcx-compare-empty"><div class="rcx-empty-mark">＋</div><div><strong>Your comparison starts with a room.</strong><p>Choose “+ Compare” on any room card. You can compare up to three rooms at once.</p></div><a href="#explore" class="rcx-text-link">Browse rooms ↗</a></div>`;
  }
  const row = (label, getter) => `<div class="rcx-compare-row"><div class="rcx-compare-label">${label}</div>${items.map((item) => `<div class="rcx-compare-value">${getter(item)}</div>`).join('')}${'<div class="rcx-compare-spacer"></div>'.repeat(3 - items.length)}</div>`;
  const columns = items.map(({ hotel, room }) => `
    <div class="rcx-compare-room-head">
      <img src="${roomPhoto(hotel, room)}" alt="" loading="lazy" />
      <div><span>${escapeHTML(hotel.shortName)}</span><strong>${escapeHTML(room.name)}</strong><button type="button" data-remove="${escapeHTML(room.key)}">Remove ×</button><a href="${roomLink(room)}">Open in 3D ↗</a></div>
    </div>`).join('');
  return `
    <div class="rcx-compare-table">
      <div class="rcx-compare-columns"><div class="rcx-compare-label rcx-compare-label-top">ROOM DETAILS</div>${columns}${'<div class="rcx-compare-spacer"></div>'.repeat(3 - items.length)}</div>
      ${row('Hotel', (item) => escapeHTML(item.hotel.shortName))}
      ${row('Listed area', (item) => `<strong>${escapeHTML(item.room.listedSize || 'Not listed')}</strong>`)}
      ${row('Beds', (item) => escapeHTML(item.room.beds || 'Not listed'))}
      ${row('Maximum guests', (item) => escapeHTML(item.room.maxGuests ? `${item.room.maxGuests} guests` : 'Not listed'))}
      ${row('View information', (item) => escapeHTML(getViewLabel(item.room)))}
      ${row('Location', (item) => escapeHTML(item.place?.name || 'Not listed'))}
      ${row('Important notes', (item) => `<ul>${(item.room.warnings || []).slice(0, 2).map((note) => `<li>${escapeHTML(note)}</li>`).join('') || '<li>No notes supplied</li>'}</ul>`)}
      <div class="rcx-compare-bottom-note">Only published listing area is compared here. 3D model dimensions are not treated as official architectural measurements.</div>
    </div>`;
}

function renderFooter() {
  return `
    <footer class="rcx-footer"><a class="rcx-brand" href="home.html">ROOMCHECK<span>.</span></a><p>See beyond the photographs.<br />Understand the room before you book.</p><div><a href="#explore">Explore rooms</a><a href="#decision">Room decision</a><a href="#compare">Compare</a><a href="index.html">Original 3D experience ↗</a></div><small>RoomCheck · An independent room exploration prototype. Room layouts are estimates where noted; always confirm details with the hotel.</small></footer>`;
}

function decisionScore(item, preferences) {
  const { room } = item;
  const area = getArea(room);
  const capacityPass = Number(room.maxGuests || 0) >= preferences.guests;
  const areaPass = preferences.minArea === 0 || (area !== null && area >= preferences.minArea);
  const viewGroup = getViewGroup(room);
  const viewPass = preferences.view === 'any' || viewGroup === preferences.view;

  const capacityPoints = capacityPass ? 45 : 0;
  const areaPoints = preferences.minArea === 0 ? 30 : area === null ? 0 : Math.max(0, Math.min(30, Math.round((area / preferences.minArea) * 30)));
  const viewPoints = preferences.view === 'any' ? 25 : viewPass ? 25 : 0;
  const score = capacityPoints + areaPoints + viewPoints;
  const reasons = [];
  reasons.push(capacityPass ? `Listed for up to ${room.maxGuests} guests` : `Capacity is below your ${preferences.guests}-guest requirement`);
  reasons.push(area === null ? 'No listed room area found' : `${room.listedSize} listed area`);
  reasons.push(preferences.view === 'any' ? 'No specific view preference' : viewPass ? `Matches your ${preferences.view} view preference` : 'Does not match your selected view preference');
  return { score, capacityPass, areaPass, viewPass, reasons, eligible: capacityPass && areaPass && viewPass };
}

function runDecision(preferences) {
  const ranked = roomCatalog.map((item) => ({ item, result: decisionScore(item, preferences) }))
    .sort((a, b) => Number(b.result.eligible) - Number(a.result.eligible) || b.result.score - a.result.score || (getArea(b.item.room) || 0) - (getArea(a.item.room) || 0))
    .slice(0, 4);
  const matches = ranked.filter(({ result }) => result.eligible);
  const visible = matches.length ? ranked.filter(({ result }) => result.eligible).slice(0, 3) : ranked.slice(0, 3);
  const title = matches.length ? 'Your strongest matches' : 'Closest options to review';
  const intro = matches.length ? 'These rooms meet the requirements you selected, based on the listing data available.' : 'No room fully meets every selected requirement. These are the closest options; check the notes before deciding.';
  const cards = visible.map(({ item, result }) => `
    <article class="rcx-result-card">
      <img src="${roomPhoto(item.hotel, item.room)}" alt="" loading="lazy" />
      <div class="rcx-result-info"><span>${escapeHTML(item.hotel.shortName)} · ${escapeHTML(item.room.listedSize || 'Area not listed')}</span><strong>${escapeHTML(item.room.name)}</strong><small>${result.score}% criteria score · ${result.eligible ? 'Meets selected requirements' : 'One or more requirements need review'}</small><ul>${result.reasons.map((reason) => `<li>${escapeHTML(reason)}</li>`).join('')}</ul><a href="${roomLink(item.room)}">Explore this room in 3D ↗</a></div>
    </article>`).join('');
  return `<div class="rcx-results-heading"><span class="rcx-tool-number">ASSESSMENT RESULTS</span><h4>${title}</h4><p>${intro}</p></div>${cards}`;
}

function renderApp() {
  root.innerHTML = `${renderHeader()}<main>${renderHero()}${renderIntroStrip()}${renderExplore()}${renderDecision()}${renderCompare()}</main>${renderFooter()}<div class="rcx-selection-toast" id="rcx-toast" role="status" aria-live="polite"></div>`;
  bindEvents();
}

function refreshExplore() {
  const grid = document.querySelector('#rcx-room-grid');
  if (grid) grid.innerHTML = filteredCatalog().map(renderRoomCard).join('') || '<div class="rcx-empty">No rooms match your search. Try another hotel or destination.</div>';
}

function refreshCompare() {
  const section = document.querySelector('#rcx-compare-content');
  const count = document.querySelector('.rcx-compare-count strong');
  if (section) section.innerHTML = renderComparisonContent(selectedItems());
  if (count) count.textContent = selectedKeys.length.toString().padStart(2, '0');
  document.querySelectorAll('[data-compare]').forEach((button) => {
    const active = selectedKeys.includes(button.dataset.compare);
    button.classList.toggle('is-selected', active);
    button.setAttribute('aria-pressed', String(active));
    button.textContent = active ? 'Added ✓' : '+ Compare';
  });
}

function showToast(message) {
  const toast = document.querySelector('#rcx-toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('visible'), 2600);
}

function bindEvents() {
  document.querySelector('#rcx-search')?.addEventListener('input', (event) => {
    searchTerm = event.target.value.trim();
    refreshExplore();
  });
  document.querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach((item) => item.classList.toggle('active', item === button));
    refreshExplore();
  }));

  root.addEventListener('click', (event) => {
    const compareButton = event.target.closest('[data-compare]');
    if (compareButton) {
      const key = compareButton.dataset.compare;
      if (selectedKeys.includes(key)) selectedKeys = selectedKeys.filter((item) => item !== key);
      else if (selectedKeys.length >= 3) { showToast('You can compare up to three rooms at a time.'); return; }
      else selectedKeys = [...selectedKeys, key];
      saveSelection();
      refreshCompare();
      showToast(selectedKeys.includes(key) ? 'Room added to your comparison.' : 'Room removed from your comparison.');
      return;
    }
    const removeButton = event.target.closest('[data-remove]');
    if (removeButton) {
      selectedKeys = selectedKeys.filter((key) => key !== removeButton.dataset.remove);
      saveSelection();
      refreshCompare();
      refreshExplore();
      showToast('Room removed from your comparison.');
    }
  });

  const guestsInput = document.querySelector('#rcx-guests');
  const areaInput = document.querySelector('#rcx-min-area');
  const updateDecisionLabels = () => {
    decisionState.guests = Number(guestsInput.value);
    decisionState.minArea = Number(areaInput.value);
    document.querySelector('#rcx-guest-value').textContent = `${decisionState.guests} ${decisionState.guests === 1 ? 'guest' : 'guests'}`;
    document.querySelector('#rcx-area-value').textContent = decisionState.minArea ? `${decisionState.minArea} m² minimum` : 'Any size';
  };
  guestsInput?.addEventListener('input', updateDecisionLabels);
  areaInput?.addEventListener('input', updateDecisionLabels);
  document.querySelector('#rcx-view')?.addEventListener('change', (event) => { decisionState.view = event.target.value; });
  document.querySelector('#rcx-decision-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    decisionState.view = document.querySelector('#rcx-view').value;
    const results = document.querySelector('#rcx-decision-results');
    results.innerHTML = runDecision(decisionState);
    results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  const menuToggle = document.querySelector('.rcx-menu-toggle');
  menuToggle?.addEventListener('click', () => {
    const header = document.querySelector('.rcx-header');
    const open = header.classList.toggle('menu-open');
    menuToggle.setAttribute('aria-expanded', String(open));
  });
  document.querySelectorAll('.rcx-nav a').forEach((link) => link.addEventListener('click', () => {
    document.querySelector('.rcx-header')?.classList.remove('menu-open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  }));
}

renderApp();
