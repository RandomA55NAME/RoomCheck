import { hotels } from './data/hotels.js';
import { rooms } from './data/rooms.js';
import { places } from './data/places.js';

// Dedicated comparison experience. It only reads existing catalogue records
// and launches the existing 3D viewer through its original hash routes.
const STORAGE_KEY = 'roomcheck.home.compare.v1';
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

const root = document.querySelector('#roomcheck-comparison');
const catalog = hotels.flatMap((hotel) => {
  const place = places.find((item) => item.hotels.includes(hotel.key));
  return hotel.roomTypes
    .map((key) => rooms.find((room) => room.key === key))
    .filter(Boolean)
    .map((room) => ({ hotel, room, place }));
});

let selectedKeys = readSelection();
let activeViewerKey = selectedKeys[0] || catalog[0]?.room.key || '';
let pickerFilter = 'all';
let pickerSearch = '';

function readSelection() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(raw)
      ? raw.filter((key) => catalog.some((item) => item.room.key === key)).slice(0, 3)
      : [];
  } catch {
    return [];
  }
}

function persistSelection() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedKeys)); } catch { /* storage may be unavailable */ }
}

function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function itemFor(key) {
  return catalog.find((item) => item.room.key === key) || null;
}

function selectedItems() {
  return selectedKeys.map(itemFor).filter(Boolean);
}

function imagePath(file) {
  return file ? `/assets/${encodeURIComponent(file)}` : '';
}

function roomImage(item) {
  return imagePath(item.room.photos?.[0] || item.hotel.heroPhoto || '');
}

function roomLink(room) {
  const hash = ROOM_HASH[room.key];
  return hash ? `index.html#${encodeURIComponent(hash)}` : 'index.html';
}

function listedArea(room) {
  const match = String(room.listedSize || '').match(/[\d,.]+/);
  if (!match) return null;
  const area = Number.parseFloat(match[0].replace(',', '.'));
  return Number.isFinite(area) ? area : null;
}

function viewGroup(room) {
  if (room.windowView === 'sea') return 'sea';
  if (room.windowView === 'garden') return 'garden';
  if (['eiffel', 'kl', 'gurneyCity'].includes(room.windowView)) return 'city';
  return 'unknown';
}

function viewLabel(room) {
  return ({
    kl: 'Kuala Lumpur skyline illustration',
    gurneyCity: 'Gurney Drive city illustration',
    sea: 'Sea-facing model view — exact assignment to confirm',
    eiffel: 'Eiffel Tower panorama in the 3D model; confirm assigned view',
    garden: 'Illustrative garden-facing model view',
    paris: 'Paris panorama in the 3D model; view not specified',
  })[room.windowView] || 'View details not specified';
}

function placeName(item) {
  return item.place?.name || 'Location not listed';
}

function renderHeader() {
  return `
    <header class="rcx-header rcx-compare-header">
      <a class="rcx-brand" href="home.html" aria-label="RoomCheck home">ROOMCHECK<span>.</span></a>
      <nav class="rcx-nav" aria-label="Main navigation">
        <a href="home.html#explore">Explore rooms</a>
        <a href="home.html#decision">Room decision</a>
        <a class="is-current" href="compare.html" aria-current="page">Comparison Studio</a>
      </nav>
      <a class="rcx-header-cta" href="index.html">Open 3D experience <span aria-hidden="true">↗</span></a>
      <button class="rcx-menu-toggle" type="button" aria-label="Open navigation" aria-expanded="false">☰</button>
    </header>`;
}

function renderHero() {
  return `
    <section class="rcp-hero">
      <div class="rcp-hero-copy">
        <p class="rcx-eyebrow"><span></span> The RoomCheck Comparison Studio</p>
        <h1>See the differences.<br /><em>Choose with clarity.</em></h1>
        <p>Put up to three rooms side by side. Compare the details each hotel publishes, review the important caveats and open every selected room in its original 3D experience.</p>
        <div class="rcp-hero-meta"><span>01 — LISTED ROOM DETAILS</span><span>02 — DIFFERENCE SUMMARY</span><span>03 — 3D EXPLORATION</span></div>
      </div>
      <div class="rcp-hero-side">
        <span class="rcp-hero-index">ROOMCHECK / 02</span>
        <div class="rcp-hero-rule"></div>
        <strong>Better information<br /><em>before reservation.</em></strong>
        <a href="home.html#explore">Add rooms from the collection ↗</a>
      </div>
    </section>`;
}

function roomOptions() {
  const filtered = catalog.filter(({ hotel, room, place }) => {
    const area = room.listedSize || '';
    const query = [hotel.name, room.name, area, placeName({ place })].join(' ').toLowerCase();
    const matchesSearch = !pickerSearch || query.includes(pickerSearch.toLowerCase());
    const matchesCity = pickerFilter === 'all' || place?.key === pickerFilter;
    return matchesSearch && matchesCity;
  });
  return filtered.map(({ hotel, room, place }) => {
    const chosen = selectedKeys.includes(room.key);
    const disabled = !chosen && selectedKeys.length >= 3;
    return `<article class="rcp-picker-card ${chosen ? 'is-chosen' : ''}">
      <img src="${roomImage({ hotel, room })}" alt="" loading="lazy" />
      <div class="rcp-picker-info">
        <span>${escapeHTML(place?.name || hotel.shortName)} · ${escapeHTML(room.listedSize || 'Area not listed')}</span>
        <strong>${escapeHTML(room.name)}</strong>
        <small>${escapeHTML(hotel.shortName)}</small>
        <button type="button" data-toggle-room="${escapeHTML(room.key)}" ${disabled ? 'disabled' : ''} aria-pressed="${chosen}">${chosen ? 'Selected ✓' : disabled ? 'Maximum reached' : '+ Add to comparison'}</button>
      </div>
    </article>`;
  }).join('') || '<p class="rcp-empty-copy">No rooms match these filters.</p>';
}

function renderPicker() {
  return `
    <section class="rcp-picker-section" id="room-picker">
      <div class="rcp-section-heading">
        <div><p class="rcx-eyebrow">BUILD YOUR COMPARISON</p><h2>Select your<br /><em>room options.</em></h2><p>Choose two or three rooms to reveal the detailed comparison.</p></div>
        <div class="rcp-selection-indicator"><strong id="rcp-selected-count">${selectedKeys.length.toString().padStart(2, '0')}</strong><span>OF 03 SELECTED</span></div>
      </div>
      <div class="rcp-picker-tools">
        <label class="rcp-search"><span aria-hidden="true">⌕</span><input id="rcp-search" type="search" placeholder="Search hotel or room" value="${escapeHTML(pickerSearch)}" /></label>
        <div class="rcp-filters" role="group" aria-label="Filter rooms by destination">
          <button type="button" data-city="all" class="${pickerFilter === 'all' ? 'active' : ''}">All destinations</button>
          ${places.map((place) => `<button type="button" data-city="${escapeHTML(place.key)}" class="${pickerFilter === place.key ? 'active' : ''}">${escapeHTML(place.key === 'kl' ? 'Kuala Lumpur' : place.key === 'penang' ? 'Penang' : 'Paris')}</button>`).join('')}
        </div>
      </div>
      <div class="rcp-picker-grid" id="rcp-picker-grid">${roomOptions()}</div>
      <p class="rcp-data-disclaimer">Room area and features are shown from the current RoomCheck listing records. Model dimensions are estimates where noted and are not substituted for official hotel measurements.</p>
    </section>`;
}

function metricDifference(items) {
  if (items.length < 2) return [];
  const areaValues = items.map(({ room }) => listedArea(room));
  const capacities = items.map(({ room }) => Number(room.maxGuests) || null);
  const areaKnown = areaValues.every((value) => value !== null);
  const capacityKnown = capacities.every((value) => value !== null);
  const differences = [];

  if (areaKnown) {
    const max = Math.max(...areaValues);
    const min = Math.min(...areaValues);
    if (max !== min) {
      const idx = areaValues.indexOf(max);
      differences.push({ title: 'Largest listed area', value: `${items[idx].room.name} · ${items[idx].room.listedSize}`, note: `A ${max - min} m² difference between the largest and smallest listed areas.` });
    } else differences.push({ title: 'Listed area', value: 'Same listed area', note: `All ${items.length} selected rooms show ${items[0].room.listedSize}.` });
  } else {
    differences.push({ title: 'Listed area', value: 'Some details are missing', note: 'At least one selected room does not have a readable listed area in the catalogue.' });
  }

  if (capacityKnown) {
    const max = Math.max(...capacities);
    const min = Math.min(...capacities);
    if (max !== min) {
      const idx = capacities.indexOf(max);
      differences.push({ title: 'Highest listed capacity', value: `${items[idx].room.name} · up to ${max} guests`, note: `The listed maximum ranges from ${min} to ${max} guests.` });
    } else differences.push({ title: 'Listed capacity', value: `Same listed maximum · ${max} guests`, note: 'All selected rooms have the same listed maximum guest count.' });
  } else {
    differences.push({ title: 'Guest capacity', value: 'Not available for every room', note: 'Check the room listing or ask the hotel for the missing capacity information.' });
  }

  const groups = items.map(({ room }) => viewGroup(room));
  differences.push(groups.every((value) => value === groups[0])
    ? { title: 'View category', value: 'Same broad category', note: 'The selected room records use the same broad view category; this does not guarantee the assigned-room view.' }
    : { title: 'View category', value: 'Different view categories', note: 'Review each room’s view description and warnings. Illustrated or modelled views are not guarantees.' });
  return differences;
}

function renderDifferenceSummary(items) {
  if (items.length < 2) return '';
  return `
    <section class="rcp-difference-section">
      <div class="rcp-subheading"><p class="rcx-eyebrow">AT A GLANCE</p><h2>What stands<br /><em>apart.</em></h2></div>
      <div class="rcp-difference-grid">${metricDifference(items).map((entry, index) => `
        <article class="rcp-difference-card"><span>0${index + 1}</span><small>${escapeHTML(entry.title)}</small><strong>${escapeHTML(entry.value)}</strong><p>${escapeHTML(entry.note)}</p></article>`).join('')}
      </div>
    </section>`;
}

function compareRow(label, getter, items, options = {}) {
  return `<div class="rcp-table-row ${options.tall ? 'is-tall' : ''}">
    <div class="rcp-table-label">${escapeHTML(label)}</div>
    ${items.map((item) => `<div class="rcp-table-value">${getter(item)}</div>`).join('')}
    ${'<div class="rcp-table-value rcp-empty-cell">—</div>'.repeat(3 - items.length)}
  </div>`;
}

function renderRoomHeader(item, index) {
  return `<article class="rcp-column-head">
    <div class="rcp-column-image"><img src="${roomImage(item)}" alt="${escapeHTML(item.room.name)}" loading="lazy" /><span>OPTION 0${index + 1}</span></div>
    <div class="rcp-column-title"><small>${escapeHTML(item.hotel.shortName)}</small><h3>${escapeHTML(item.room.name)}</h3><button type="button" data-remove-room="${escapeHTML(item.room.key)}">Remove from comparison ×</button></div>
    <a class="rcp-view-link" href="${roomLink(item.room)}" target="_blank" rel="noopener">Open this room in 3D ↗</a>
  </article>`;
}

function renderDetailsTable(items) {
  if (!items.length) return '';
  const columns = items.map(renderRoomHeader).join('');
  return `
    <section class="rcp-detail-section" id="details">
      <div class="rcp-section-heading rcp-detail-heading"><div><p class="rcx-eyebrow">THE ROOM-BY-ROOM BREAKDOWN</p><h2>Details, side<br /><em>by side.</em></h2><p>Only information contained in the current RoomCheck records is shown below.</p></div><a class="rcp-text-link" href="#room-picker">Change selection ↑</a></div>
      <div class="rcp-table-scroll" role="region" aria-label="Room comparison table" tabindex="0">
        <div class="rcp-comparison-table">
          <div class="rcp-table-head"><div class="rcp-table-label">ROOM PROFILE</div>${columns}${'<div class="rcp-table-empty-head"></div>'.repeat(3 - items.length)}</div>
          ${compareRow('Hotel', (item) => escapeHTML(item.hotel.name), items)}
          ${compareRow('Destination', (item) => escapeHTML(placeName(item)), items)}
          ${compareRow('Listed room area', (item) => `<strong class="rcp-primary-metric">${escapeHTML(item.room.listedSize || 'Not listed')}</strong><small>Hotel/listing figure in catalogue</small>`, items)}
          ${compareRow('Bed configuration', (item) => escapeHTML(item.room.beds || 'Not listed'), items)}
          ${compareRow('Maximum guests', (item) => item.room.maxGuests ? `<strong>${Number(item.room.maxGuests)}</strong> guests <small>as recorded in listing data</small>` : 'Not listed', items)}
          ${compareRow('Window / view', (item) => `<strong>${escapeHTML(viewLabel(item.room))}</strong>`, items, { tall: true })}
          ${compareRow('Room features', (item) => `<ul>${(item.room.facts || []).slice(0, 6).map((fact) => `<li>${escapeHTML(fact)}</li>`).join('') || '<li>No feature details supplied</li>'}</ul>`, items, { tall: true })}
          ${compareRow('Important notes', (item) => `<ul class="rcp-warning-list">${(item.room.warnings || []).map((note) => `<li>${escapeHTML(note)}</li>`).join('') || '<li>No specific warning recorded</li>'}</ul>`, items, { tall: true })}
        </div>
      </div>
      <p class="rcp-data-disclaimer">The comparison does not use the internal 3D model measurements as official room dimensions. Check any conflicting or uncertain information with the hotel before booking.</p>
    </section>`;
}

function renderViewerSwitcher(items) {
  if (!items.length) return '';
  const active = itemFor(activeViewerKey) || items[0];
  const activeIndex = items.findIndex(({ room }) => room.key === active.room.key);
  return `
    <section class="rcp-viewer-section" id="three-d">
      <div class="rcp-viewer-copy"><p class="rcx-eyebrow">CONTINUE INTO THE ROOM</p><h2>Explore each room<br /><em>in its own 3D space.</em></h2><p>Choose one of your compared rooms, then open the original RoomCheck 3D experience. Your room models, scale and navigation remain the same.</p>
        <div class="rcp-viewer-options">${items.map((item, index) => `<button type="button" class="${item.room.key === active.room.key ? 'is-active' : ''}" data-viewer-room="${escapeHTML(item.room.key)}"><span>0${index + 1}</span><strong>${escapeHTML(item.hotel.shortName)}</strong><small>${escapeHTML(item.room.name)}</small></button>`).join('')}</div>
      </div>
      <div class="rcp-viewer-launch">
        <div class="rcp-viewer-image"><img src="${roomImage(active)}" alt="${escapeHTML(active.room.name)}" /><span>SELECTED ROOM · OPTION 0${activeIndex + 1}</span><div class="rcp-viewer-image-label"><small>${escapeHTML(active.hotel.shortName)}</small><strong>${escapeHTML(active.room.name)}</strong></div></div>
        <a class="rcx-button rcx-button-dark rcp-launch-button" href="${roomLink(active.room)}" target="_blank" rel="noopener">Open selected room in 3D <span>↗</span></a>
        <p>Opens the existing RoomCheck viewer in a new tab.</p>
      </div>
    </section>`;
}

function renderEmptyComparison(itemCount = 0) {
  const heading = itemCount === 1 ? 'Add one more<br /><em>room possibility.</em>' : 'Start with two<br /><em>room possibilities.</em>';
  const message = itemCount === 1
    ? 'You have selected one room. Add another room above to reveal the differences, review the details side by side and open both original 3D experiences.'
    : 'Add at least two rooms above to compare their listed details, room notes and original 3D experiences.';
  return `
    <section class="rcp-empty-comparison">
      <div class="rcp-empty-symbol">＋</div><div><p class="rcx-eyebrow">YOUR COMPARISON IS READY</p><h2>${heading}</h2><p>${message}</p><a class="rcx-button rcx-button-dark" href="#room-picker">Choose rooms ↓</a></div>
    </section>`;
}

function renderFooter() {
  return `
    <footer class="rcx-footer rcp-footer"><a class="rcx-brand" href="home.html">ROOMCHECK<span>.</span></a><p>See beyond the photographs.<br />Understand the room before you book.</p><div><a href="home.html#explore">Explore rooms</a><a href="home.html#decision">Room decision</a><a href="index.html">Original 3D experience ↗</a></div><small>RoomCheck · An independent room exploration prototype. Listing details and modelled views may vary; always verify important details with the hotel.</small></footer>`;
}

function renderApp() {
  const items = selectedItems();
  root.innerHTML = `${renderHeader()}<main>${renderHero()}${renderPicker()}${items.length >= 2 ? `${renderDifferenceSummary(items)}${renderDetailsTable(items)}${renderViewerSwitcher(items)}` : renderEmptyComparison(items.length)}</main>${renderFooter()}<div class="rcx-selection-toast" id="rcp-toast" role="status" aria-live="polite"></div>`;
  bindEvents();
}

function renderPickerOnly() {
  const grid = document.querySelector('#rcp-picker-grid');
  if (grid) grid.innerHTML = roomOptions();
  const count = document.querySelector('#rcp-selected-count');
  if (count) count.textContent = selectedKeys.length.toString().padStart(2, '0');
}

function showToast(message) {
  const toast = document.querySelector('#rcp-toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('visible'), 2500);
}

function changeSelection(key) {
  if (selectedKeys.includes(key)) {
    selectedKeys = selectedKeys.filter((item) => item !== key);
    if (activeViewerKey === key) activeViewerKey = selectedKeys[0] || catalog[0]?.room.key || '';
    showToast('Room removed from comparison.');
  } else {
    if (selectedKeys.length >= 3) {
      showToast('The Comparison Studio supports up to three rooms.');
      return;
    }
    selectedKeys = [...selectedKeys, key];
    activeViewerKey = key;
    showToast('Room added to comparison.');
  }
  persistSelection();
  renderApp();
}

function bindEvents() {
  const search = document.querySelector('#rcp-search');
  search?.addEventListener('input', (event) => {
    pickerSearch = event.target.value.trim();
    renderPickerOnly();
  });

  document.querySelectorAll('[data-city]').forEach((button) => button.addEventListener('click', () => {
    pickerFilter = button.dataset.city;
    document.querySelectorAll('[data-city]').forEach((item) => item.classList.toggle('active', item === button));
    renderPickerOnly();
  }));

  if (!root.dataset.delegatedEventsBound) {
    root.dataset.delegatedEventsBound = 'true';
    root.addEventListener('click', (event) => {
      const addButton = event.target.closest('[data-toggle-room]');
      if (addButton) {
        changeSelection(addButton.dataset.toggleRoom);
        return;
      }
      const removeButton = event.target.closest('[data-remove-room]');
      if (removeButton) {
        changeSelection(removeButton.dataset.removeRoom);
        return;
      }
      const viewerButton = event.target.closest('[data-viewer-room]');
      if (viewerButton) {
        activeViewerKey = viewerButton.dataset.viewerRoom;
        const items = selectedItems();
        const section = document.querySelector('#three-d');
        if (section) section.outerHTML = renderViewerSwitcher(items);
      }
    });
  }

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
