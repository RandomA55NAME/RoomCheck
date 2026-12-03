// RoomMatch: evidence-led room recommendations built from RoomCheck's existing
// hotel and room catalogue. It does not alter room geometry or the stage flow.
import { hotels } from '../data/hotels.js';
import { rooms } from '../data/rooms.js';
import { places } from '../data/places.js';

const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const areaOf = (room) => Number.parseFloat(room.listedSize) || 0;
const factText = (room) => [...(room.facts || []), ...(room.beds ? [room.beds] : [])].join(' ').toLowerCase();
const has = (room, pattern) => pattern.test(factText(room));

export function evidenceFor(room, prefs) {
  const facts = factText(room);
  const checks = [];
  let earned = 0;
  let possible = 0;
  const add = (label, weight, result, detail) => {
    // Unknown listing information is not treated as a failure or a pass.
    if (result !== null) {
      possible += weight;
      if (result === true) earned += weight;
    }
    checks.push({ label, result, detail });
  };

  add('Guest capacity', 5, prefs.guests <= room.maxGuests,
    `${room.maxGuests} maximum listed guests; you selected ${prefs.guests}.`);
  if (prefs.minArea > 0) add('Room size', 3, areaOf(room) >= prefs.minArea,
    `${room.listedSize} listed; your minimum is ${prefs.minArea} m².`);
  if (prefs.bed === 'king') add('King bed', 2, /king/i.test(room.beds),
    room.beds || 'Bed configuration not listed.');
  if (prefs.bed === 'twin') add('Twin beds', 2, /twin/i.test(room.beds),
    room.beds || 'Bed configuration not listed.');
  if (prefs.separateLiving) {
    const result = /no separate living|without a separate living/i.test(facts) ? false : /separate living|living room/i.test(facts) ? true : null;
    add('Separate living area', 2, result, result === true ? 'Mentioned in the room listing.' : result === false ? 'The listing indicates there is no separate living area.' : 'Not stated in the available room facts.');
  }
  if (prefs.desk) {
    const result = /no desk|without a desk/i.test(facts) ? false : /\bdesk\b|work space|workspace/i.test(facts) ? true : null;
    add('Work desk', 1, result, result === true ? 'Mentioned in the room listing.' : result === false ? 'The listing indicates there is no desk.' : 'Not stated in the available room facts.');
  }
  if (prefs.bathtub) {
    const result = /no bathtub|no bath tub|shower only/i.test(facts) ? false : /bathtub|bath tub/i.test(facts) ? true : null;
    add('Bathtub', 1, result, result === true ? 'Mentioned in the room listing.' : result === false ? 'The listing indicates there is no bathtub.' : 'Not stated in the available room facts.');
  }

  const score = possible ? Math.round((earned / possible) * 100) : 0;
  const hardFit = prefs.guests <= room.maxGuests;
  const knownMisses = checks.filter((c) => c.result === false);
  return { score, hardFit, checks, knownMisses, area: areaOf(room) };
}

export function createRoomMatch({ onSelectRoom }) {
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'roommatch-launcher';
  launcher.innerHTML = '<span aria-hidden="true">✦</span> Find my room';
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-label', 'Find a hotel room that matches your needs');

  const overlay = document.createElement('div');
  overlay.className = 'roommatch-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <section class="roommatch-dialog" role="dialog" aria-modal="true" aria-labelledby="rm-title">
      <header class="roommatch-header">
        <div><div class="roommatch-eyebrow">ROOMCHECK INTELLIGENCE</div><h2 id="rm-title">Find your room</h2><p>Tell us what matters. We'll compare the rooms using the information currently available.</p></div>
        <button class="roommatch-close" type="button" aria-label="Close RoomMatch">×</button>
      </header>
      <div class="roommatch-content">
        <form class="roommatch-form">
          <div class="roommatch-field"><label for="rm-city">Which city are you looking in?</label><select id="rm-city" name="city"><option value="all">All available cities</option>${places.map((place) => `<option value="${esc(place.key)}">${esc(place.name)}</option>`).join('')}</select></div>
          <div class="roommatch-field"><label for="rm-guests">How many guests?</label><input id="rm-guests" name="guests" type="number" min="1" max="16" value="2"></div>
          <div class="roommatch-field"><label for="rm-area">Minimum room size</label><select id="rm-area" name="minArea"><option value="0">No preference</option><option value="35">At least 35 m²</option><option value="40">At least 40 m²</option><option value="50">At least 50 m²</option><option value="65">At least 65 m²</option><option value="75">At least 75 m²</option></select></div>
          <fieldset class="roommatch-field"><legend>Preferred bed</legend><div class="roommatch-choice"><label><input type="radio" name="bed" value="any" checked> Any</label><label><input type="radio" name="bed" value="king"> King</label><label><input type="radio" name="bed" value="twin"> Twin</label></div></fieldset>
          <fieldset class="roommatch-field"><legend>What would make the room better?</legend>
            <label class="roommatch-check"><input type="checkbox" name="separateLiving"> Separate living area</label>
            <label class="roommatch-check"><input type="checkbox" name="desk"> Work desk</label>
            <label class="roommatch-check"><input type="checkbox" name="bathtub"> Bathtub</label>
          </fieldset>
          <p class="roommatch-note">RoomMatch uses listed guest limits, room sizes, bed details and written room facts. It does not claim to verify availability, exact room assignment or accessibility certification.</p>
          <button class="roommatch-submit" type="submit">Find matching rooms <span>→</span></button>
        </form>
        <div class="roommatch-results" aria-live="polite"><div class="roommatch-empty"><span>✦</span><strong>Your room matches will appear here</strong><small>Choose your requirements and compare the available rooms.</small></div></div>
      </div>
    </section>`;

  const close = () => { overlay.hidden = true; document.body.classList.remove('roommatch-open'); };
  const open = () => { overlay.hidden = false; document.body.classList.add('roommatch-open'); overlay.querySelector('#rm-guests').focus(); };
  launcher.addEventListener('click', open);
  overlay.querySelector('.roommatch-close').addEventListener('click', close);
  overlay.addEventListener('click', (event) => { if (event.target === overlay) close(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !overlay.hidden) close(); });

  const form = overlay.querySelector('form');
  const results = overlay.querySelector('.roommatch-results');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const fd = new FormData(form);
    const selectedCity = fd.get('city') || 'all';
    const selectedPlace = places.find((place) => place.key === selectedCity);
    const allowedHotels = selectedPlace ? new Set(selectedPlace.hotels) : null;
    const prefs = {
      guests: Math.max(1, Math.min(16, Number(fd.get('guests')) || 1)),
      minArea: Number(fd.get('minArea')) || 0,
      bed: fd.get('bed') || 'any',
      separateLiving: fd.has('separateLiving'),
      desk: fd.has('desk'),
      bathtub: fd.has('bathtub'),
    };
    const matches = [];
    for (const hotel of hotels) {
      if (allowedHotels && !allowedHotels.has(hotel.key)) continue;
      for (const key of hotel.roomTypes) {
        const room = rooms.find((item) => item.key === key);
        if (room) matches.push({ hotel, room, ...evidenceFor(room, prefs) });
      }
    }
    matches.sort((a, b) => Number(b.hardFit) - Number(a.hardFit) || b.score - a.score || b.area - a.area);
    const cityLabel = selectedPlace ? selectedPlace.name : 'all available cities';
    results.innerHTML = `<div class="roommatch-results-head"><strong>${matches.length} rooms compared</strong><span>Location: ${esc(cityLabel)} · Ranked by known information for your requirements</span></div>` + matches.map((item, index) => {
      const status = !item.hardFit ? 'Guest limit exceeded' : item.knownMisses.length ? 'Some preferences not met' : 'Matches known requirements';
      const statusClass = !item.hardFit ? 'miss' : item.knownMisses.length ? 'partial' : 'good';
      const details = item.checks.map((check) => `<li class="${check.result === true ? 'pass' : check.result === false ? 'fail' : 'unknown'}"><b>${check.result === true ? '✓' : check.result === false ? '×' : '–'} ${esc(check.label)}</b><span>${esc(check.detail)}</span></li>`).join('');
      const photo = item.room.photos?.[0] ? `assets/${encodeURIComponent(item.room.photos[0])}` : '';
      return `<article class="roommatch-card">
        <div class="roommatch-card-top"><span class="roommatch-rank">${index + 1}</span><div class="roommatch-card-title"><strong>${esc(item.room.name)}</strong><small>${esc(item.hotel.shortName)} · ${esc(places.find((place) => place.hotels.includes(item.hotel.key))?.name || 'City not listed')} · ${esc(item.room.listedSize)}</small></div><div class="roommatch-score"><b>${item.score}</b><small>match</small></div></div>
        ${photo ? `<img class="roommatch-photo" src="${photo}" alt="${esc(item.room.name)} room listing photo" loading="lazy">` : ''}
        <div class="roommatch-status ${statusClass}">${esc(status)}</div>
        <ul class="roommatch-checks">${details || '<li><span>No additional preferences selected.</span></li>'}</ul>
        ${item.room.warnings?.length ? `<div class="roommatch-warning"><b>Important listing note</b><span>${esc(item.room.warnings.join(' '))}</span></div>` : ''}
        <button type="button" class="roommatch-explore" data-hotel="${esc(item.hotel.key)}" data-room="${esc(item.room.key)}">Explore this room <span>→</span></button>
      </article>`;
    }).join('') + `<p class="roommatch-disclaimer">Match score reflects only criteria with known information in this project; unknown details are excluded. It is a comparison aid, not an AI prediction or a guarantee of room suitability. Confirm important details with the hotel.</p>`;
    results.querySelectorAll('[data-room]').forEach((button) => button.addEventListener('click', () => {
      const hotel = hotels.find((h) => h.key === button.dataset.hotel);
      const room = rooms.find((r) => r.key === button.dataset.room);
      close();
      if (hotel && room) onSelectRoom?.(hotel, room);
    }));
  });

  document.body.append(launcher, overlay);
  return { open, close, launcher, overlay };
}
