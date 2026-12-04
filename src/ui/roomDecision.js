import { places } from '../data/places.js';

// Additive RoomCheck decision assistant.
// It evaluates only fields already present in the room catalogue. It does not
// alter room geometry, room dimensions, builders, or the original 3D viewer.

const AREA_RE = /(\d+(?:\.\d+)?)\s*m²/i;

function listedArea(room) {
  const match = String(room.listedSize || '').match(AREA_RE);
  return match ? Number(match[1]) : null;
}

function bedType(room) {
  const value = String(room.beds || '').toLowerCase();
  if (value.includes('twin') || value.includes('single')) return 'twin';
  if (value.includes('king')) return 'king';
  return 'unknown';
}

function allRoomText(room) {
  return [room.name, room.beds, ...(room.facts || [])].join(' ').toLowerCase();
}

function hasFeature(room, feature) {
  const text = allRoomText(room);
  const patterns = {
    living: /living room|living area|separate living|lounge|sofa/i,
    kitchen: /kitchen|kitchenette/i,
    bathtub: /bathtub|bath tub|tub/i,
    desk: /work desk|desk/i,
    balcony: /balcony/i,
  };
  return patterns[feature]?.test(text) || false;
}

function viewMatches(room, preference) {
  if (preference === 'any') return true;
  const view = String(room.windowView || '').toLowerCase();
  const text = allRoomText(room);
  if (preference === 'eiffel') return view === 'eiffel' || /eiffel tower/i.test(text);
  if (preference === 'sea') return view === 'sea' || /sea view/i.test(text);
  if (preference === 'garden') return view === 'garden' || /garden view/i.test(text);
  if (preference === 'city') return ['kl', 'gurneycity', 'paris'].includes(view) || /city view/i.test(text);
  return true;
}

export function evaluateRoom(room, preferences) {
  const checks = [];
  const area = listedArea(room);
  const guestsFit = Number(room.maxGuests || 0) >= preferences.guests;
  checks.push({ label: `Capacity for ${preferences.guests} guest${preferences.guests === 1 ? '' : 's'}`, ok: guestsFit, known: Number.isFinite(Number(room.maxGuests)), detail: `Listing maximum: ${room.maxGuests ?? 'not listed'}` });

  if (preferences.minArea > 0) {
    const ok = area != null && area >= preferences.minArea;
    checks.push({ label: `At least ${preferences.minArea} m² listed area`, ok, known: area != null, detail: area == null ? 'Area not listed' : `Listed area: ${area} m²` });
  }
  if (preferences.bed !== 'any') {
    const actual = bedType(room);
    checks.push({ label: `${preferences.bed === 'king' ? 'King' : 'Twin / single'} bed preference`, ok: actual === preferences.bed, known: actual !== 'unknown', detail: room.beds || 'Bed type not listed' });
  }
  for (const feature of ['living', 'kitchen', 'bathtub', 'desk', 'balcony']) {
    if (!preferences.features.includes(feature)) continue;
    const names = { living: 'Separate living / lounge space', kitchen: 'Kitchen or kitchenette', bathtub: 'Bathtub', desk: 'Desk / workspace', balcony: 'Balcony' };
    const present = hasFeature(room, feature);
    checks.push({ label: names[feature], ok: present, known: true, detail: present ? 'Mentioned in the room listing details' : 'Not found in the available room details' });
  }
  if (preferences.view !== 'any') {
    const matches = viewMatches(room, preferences.view);
    const known = Boolean(room.windowView || /view/i.test(allRoomText(room)));
    checks.push({ label: `${preferences.view[0].toUpperCase()}${preferences.view.slice(1)} view preference`, ok: matches, known, detail: room.windowView ? `RoomCheck view category: ${room.windowView}` : 'View category not specified' });
  }

  const passed = checks.filter((item) => item.ok).length;
  const known = checks.filter((item) => item.known).length;
  const score = checks.length ? Math.round((passed / checks.length) * 100) : 100;
  const warnings = room.warnings || [];
  return { room, checks, passed, score, warnings, guestsFit, area };
}

export function createRoomDecision({ rooms, hotels, onOpenRoom, onAddToCompare }) {
  let backdrop = null;

  const hotelFor = (room) => hotels.find((hotel) => hotel.roomTypes.includes(room.key));

  function close() {
    backdrop?.remove();
    backdrop = null;
  }

  function open(prefill = {}) {
    close();
    const prefs = {
      guests: Math.min(8, Math.max(1, Number(prefill.guests) || 2)),
      city: prefill.city || 'all',
      minArea: 0,
      bed: 'any',
      view: 'any',
      features: [],
    };

    backdrop = document.createElement('div');
    backdrop.className = 'rc-modal-backdrop rc-decision-backdrop';
    const dialog = document.createElement('section');
    dialog.className = 'rc-decision-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'rc-decision-title');

    const header = document.createElement('header');
    header.className = 'rc-dialog-head';
    const titleWrap = document.createElement('div');
    titleWrap.innerHTML = '<p class="rc-eyebrow">ROOMCHECK / PERSONAL ROOM MATCH</p><h2 id="rc-decision-title">What makes a room right for you?</h2><p class="rc-dialog-intro">Set your requirements and RoomCheck will compare them with the information already in each room listing. Results show preference matches, not a guarantee of the actual stay.</p>';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'rc-close';
    closeBtn.textContent = 'Close';
    closeBtn.addEventListener('click', close);
    header.append(titleWrap, closeBtn);

    const body = document.createElement('div');
    body.className = 'rc-decision-body';
    const form = document.createElement('div');
    form.className = 'rc-decision-form';
    form.innerHTML = `
      <label class="rc-field"><span>Destination city</span><select name="city">
        <option value="all">All cities</option>
        ${places.map((place) => `<option value="${place.key}">${place.name}</option>`).join('')}
      </select></label>
      <label class="rc-field"><span>How many guests?</span><select name="guests"><option value="1">1 guest</option><option value="2" selected>2 guests</option><option value="3">3 guests</option><option value="4">4 guests</option><option value="5">5 guests</option><option value="6">6 guests</option><option value="7">7 guests</option><option value="8">8 guests</option></select></label>
      <label class="rc-field"><span>Minimum listed room area</span><select name="minArea"><option value="0">No minimum</option><option value="25">25 m² or more</option><option value="30">30 m² or more</option><option value="40">40 m² or more</option><option value="60">60 m² or more</option></select></label>
      <label class="rc-field"><span>Preferred bed</span><select name="bed"><option value="any">Any bed type</option><option value="king">King</option><option value="twin">Twin / single</option></select></label>
      <label class="rc-field"><span>Preferred view category</span><select name="view"><option value="any">No preference</option><option value="city">City</option><option value="sea">Sea</option><option value="garden">Garden</option><option value="eiffel">Eiffel Tower</option></select></label>
      <fieldset class="rc-feature-field"><legend>Room features you need</legend>
        <label><input type="checkbox" value="living"> Separate living space</label>
        <label><input type="checkbox" value="kitchen"> Kitchen / kitchenette</label>
        <label><input type="checkbox" value="bathtub"> Bathtub</label>
        <label><input type="checkbox" value="desk"> Desk / workspace</label>
        <label><input type="checkbox" value="balcony"> Balcony</label>
      </fieldset>
      <button type="button" class="rc-primary rc-run-decision">Find my best matches <span>↗</span></button>`;

    form.querySelector('[name="city"]').value = places.some((place) => place.key === prefs.city) ? prefs.city : 'all';

    const results = document.createElement('div');
    results.className = 'rc-decision-results';
    results.setAttribute('aria-live', 'polite');
    results.innerHTML = '<div class="rc-empty">Choose your requirements, then find the rooms that match.</div>';
    body.append(form, results);
    dialog.append(header, body);
    backdrop.appendChild(dialog);
    backdrop.addEventListener('click', (event) => { if (event.target === backdrop) close(); });
    document.body.appendChild(backdrop);

    function readForm() {
      prefs.city = form.querySelector('[name="city"]').value;
      prefs.guests = Number(form.querySelector('[name="guests"]').value);
      prefs.minArea = Number(form.querySelector('[name="minArea"]').value);
      prefs.bed = form.querySelector('[name="bed"]').value;
      prefs.view = form.querySelector('[name="view"]').value;
      prefs.features = [...form.querySelectorAll('.rc-feature-field input:checked')].map((input) => input.value);
    }

    function render() {
      readForm();
      const cityHotelKeys = prefs.city === 'all'
        ? null
        : places.find((place) => place.key === prefs.city)?.hotels || [];
      const eligibleRooms = rooms.filter((room) => {
        if (!cityHotelKeys) return true;
        const hotel = hotelFor(room);
        return Boolean(hotel && cityHotelKeys.includes(hotel.key));
      });
      const evaluated = eligibleRooms.map((room) => evaluateRoom(room, prefs));
      evaluated.sort((a, b) => b.score - a.score || (b.area || 0) - (a.area || 0));
      results.replaceChildren();
      if (!evaluated.length) {
        const empty = document.createElement('div');
        empty.className = 'rc-empty';
        empty.textContent = 'No room records are currently available for this destination.';
        results.appendChild(empty);
        return;
      }
      const summary = document.createElement('div');
      summary.className = 'rc-decision-summary';
      const summaryTitle = document.createElement('strong');
      const cityName = places.find((place) => place.key === prefs.city)?.name;
      summaryTitle.textContent = `${evaluated.length} rooms assessed${cityName ? ` in ${cityName}` : ''}`;
      const summaryText = document.createElement('span');
      summaryText.textContent = prefs.city === 'all'
        ? 'All destinations · ranked by how many selected requirements match the available listing details.'
        : 'Destination filter applied · ranked by how many selected requirements match the available listing details.';
      summary.append(summaryTitle, summaryText);
      results.appendChild(summary);

      evaluated.forEach((result, index) => {
        const hotel = hotelFor(result.room);
        const card = document.createElement('article');
        card.className = 'rc-decision-card';
        const top = document.createElement('div');
        top.className = 'rc-decision-card-top';
        const identity = document.createElement('div');
        const hotelName = document.createElement('p');
        hotelName.className = 'rc-card-hotel';
        hotelName.textContent = hotel?.shortName || hotel?.name || 'Hotel';
        const roomName = document.createElement('h3');
        roomName.textContent = result.room.name;
        const meta = document.createElement('p');
        meta.className = 'rc-card-meta';
        meta.textContent = `${result.room.listedSize || 'Area not listed'} · up to ${result.room.maxGuests ?? 'unknown'} guests`;
        identity.append(hotelName, roomName, meta);
        const score = document.createElement('div');
        score.className = 'rc-match-score';
        const number = document.createElement('strong');
        number.textContent = `${result.score}%`;
        const label = document.createElement('span');
        label.textContent = 'preference match';
        score.append(number, label);
        top.append(identity, score);
        card.appendChild(top);

        const checks = document.createElement('div');
        checks.className = 'rc-check-list';
        result.checks.forEach((check) => {
          const item = document.createElement('div');
          item.className = `rc-check-item ${check.ok ? 'is-match' : 'is-miss'}`;
          const mark = document.createElement('b');
          mark.textContent = check.ok ? '✓' : '–';
          const copy = document.createElement('span');
          const strong = document.createElement('strong');
          strong.textContent = check.label;
          const detail = document.createElement('small');
          detail.textContent = check.detail;
          copy.append(strong, detail);
          item.append(mark, copy);
          checks.appendChild(item);
        });
        card.appendChild(checks);

        if (result.warnings.length) {
          const warning = document.createElement('p');
          warning.className = 'rc-decision-warning';
          warning.textContent = `Worth checking: ${result.warnings.length} note${result.warnings.length === 1 ? '' : 's'} in the room listing.`;
          card.appendChild(warning);
        }
        const actions = document.createElement('div');
        actions.className = 'rc-card-actions';
        const compare = document.createElement('button');
        compare.type = 'button';
        compare.className = 'rc-text-button';
        compare.textContent = 'Add to comparison';
        compare.addEventListener('click', () => {
          onAddToCompare?.(result.room.key);
          compare.textContent = 'Added to comparison';
          compare.disabled = true;
        });
        const explore = document.createElement('button');
        explore.type = 'button';
        explore.className = 'rc-primary rc-small-primary';
        explore.textContent = 'Explore in 3D ↗';
        explore.addEventListener('click', () => { close(); onOpenRoom?.(hotel, result.room); });
        actions.append(compare, explore);
        card.appendChild(actions);
        results.appendChild(card);
      });
      const caveat = document.createElement('p');
      caveat.className = 'rc-disclaimer';
      caveat.textContent = 'The percentage is a count of selected preference checks that match the available room data. It is not a hotel quality rating. Missing listing details, estimated model dimensions and uncertain room views should be confirmed with the hotel. Accessibility is not inferred by this tool.';
      results.appendChild(caveat);
    }

    form.querySelector('.rc-run-decision').addEventListener('click', render);
    closeBtn.focus();
  }

  return { open, close };
}
