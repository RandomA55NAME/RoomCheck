import { hotels } from '../data/hotels.js';
import { rooms } from '../data/rooms.js';
import { places } from '../data/places.js';
import './roomcheckExperience.css';
import { createRoomDecision } from './roomDecision.js';

const STORAGE_KEY = 'roomcheck.compare.v1';

// skipHome: open straight into the app (e.g. a shared room link).
// onHomeFrame(rect, k): keeps the live 3D Earth framed in the homepage window
// (k = 1) and glides it out to full screen (k → 0) when the visitor explores.
export function initRoomCheckExperience({ onOpenRoom, skipHome = false, onHomeFrame = () => {} }) {
  let selected = readSelection();
  let modal = null;
  const decisionEngine = createRoomDecision({
    rooms,
    hotels,
    onOpenRoom: (hotel, room) => { leaveHome({ quick: true }); onOpenRoom?.(hotel, room); },
    onAddToCompare: (key) => {
      if (!selected.includes(key) && selected.length < 3) selected.push(key);
      saveSelection();
    },
  });

  function readSelection() {
    try {
      const values = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(values) ? values.filter((key) => rooms.some((room) => room.key === key)).slice(0, 3) : [];
    } catch {
      return [];
    }
  }

  function saveSelection() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selected));
    updateCompareLabels();
  }

  function hotelFor(room) {
    return hotels.find((hotel) => hotel.roomTypes.includes(room.key));
  }

  function updateCompareLabels() {
    document.querySelectorAll('[data-rc-open-compare]').forEach((button) => {
      const count = selected.length;
      const label = button.dataset.rcBaseLabel || 'Compare rooms';
      button.textContent = count ? `${label} (${count})` : label;
    });
  }

  function button(label, className, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = className;
    el.textContent = label;
    el.addEventListener('click', action);
    return el;
  }

  function closeModal() {
    modal?.remove();
    modal = null;
  }

  function openCompare(prefillKeys = []) {
    closeModal();
    for (const key of prefillKeys) {
      if (rooms.some((room) => room.key === key) && !selected.includes(key) && selected.length < 3) selected.push(key);
    }
    saveSelection();

    modal = document.createElement('div');
    modal.className = 'rc-modal-backdrop';
    modal.setAttribute('role', 'presentation');
    const dialog = document.createElement('section');
    dialog.className = 'rc-compare-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'rc-compare-title');

    const head = document.createElement('header');
    head.className = 'rc-dialog-head';
    const titleWrap = document.createElement('div');
    const eyebrow = document.createElement('p');
    eyebrow.className = 'rc-eyebrow';
    eyebrow.textContent = 'ROOMCHECK / ROOM COMPARISON';
    const title = document.createElement('h2');
    title.id = 'rc-compare-title';
    title.textContent = 'Find the room that fits.';
    const intro = document.createElement('p');
    intro.className = 'rc-dialog-intro';
    intro.textContent = 'Choose up to three rooms from the existing RoomCheck catalogue. Compare their listed details, then open any room in the original 3D viewer.';
    titleWrap.append(eyebrow, title, intro);
    head.append(titleWrap, button('Close', 'rc-close', closeModal));

    const content = document.createElement('div');
    content.className = 'rc-compare-content';
    const picker = document.createElement('div');
    picker.className = 'rc-picker';
    const pickerTitle = document.createElement('div');
    pickerTitle.className = 'rc-section-head';
    const pickerHeading = document.createElement('h3');
    pickerHeading.textContent = 'Select rooms';
    const count = document.createElement('span');
    count.className = 'rc-count';
    pickerTitle.append(pickerHeading, count);
    const search = document.createElement('input');
    search.className = 'rc-search';
    search.type = 'search';
    search.placeholder = 'Search hotel or room';
    search.setAttribute('aria-label', 'Search hotel or room');
    const list = document.createElement('div');
    list.className = 'rc-room-options';
    picker.append(pickerTitle, search, list);

    const results = document.createElement('div');
    results.className = 'rc-results';
    content.append(picker, results);
    dialog.append(head, content);
    modal.appendChild(dialog);
    modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });
    document.body.appendChild(modal);

    function renderResults() {
      results.replaceChildren();
      const chosen = selected.map((key) => rooms.find((room) => room.key === key)).filter(Boolean);
      const resultHead = document.createElement('div');
      resultHead.className = 'rc-section-head';
      const resultTitle = document.createElement('h3');
      resultTitle.textContent = 'Your comparison';
      const resultHint = document.createElement('span');
      resultHint.className = 'rc-muted';
      resultHint.textContent = chosen.length < 2 ? 'Select at least two rooms' : `${chosen.length} rooms selected`;
      resultHead.append(resultTitle, resultHint);
      results.appendChild(resultHead);

      if (!chosen.length) {
        const empty = document.createElement('div');
        empty.className = 'rc-empty';
        empty.textContent = 'Your comparison starts here. Choose two or three rooms on the left.';
        results.appendChild(empty);
        return;
      }

      const cards = document.createElement('div');
      cards.className = 'rc-selected-grid';
      chosen.forEach((room) => {
        const hotel = hotelFor(room);
        const card = document.createElement('article');
        card.className = 'rc-selected-card';
        const image = document.createElement('img');
        image.src = `/assets/${room.photos?.[0] || ''}`;
        image.alt = `${room.name} room photograph`;
        image.onerror = () => { image.style.display = 'none'; };
        const body = document.createElement('div');
        const hotelName = document.createElement('p');
        hotelName.className = 'rc-card-hotel';
        hotelName.textContent = hotel?.shortName || hotel?.name || 'Hotel';
        const roomName = document.createElement('h4');
        roomName.textContent = room.name;
        const meta = document.createElement('p');
        meta.className = 'rc-card-meta';
        meta.textContent = `${room.listedSize} · up to ${room.maxGuests} guests`;
        const actions = document.createElement('div');
        actions.className = 'rc-card-actions';
        actions.append(
          button('Open in 3D', 'rc-text-button', () => { closeModal(); onOpenRoom?.(hotel, room); }),
          button('Remove', 'rc-remove-button', () => { selected = selected.filter((key) => key !== room.key); saveSelection(); renderOptions(); renderResults(); })
        );
        body.append(hotelName, roomName, meta, actions);
        card.append(image, body);
        cards.appendChild(card);
      });
      results.appendChild(cards);

      if (chosen.length >= 2) {
        const tableWrap = document.createElement('div');
        tableWrap.className = 'rc-table-wrap';
        const table = document.createElement('table');
        table.className = 'rc-table';
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        const blank = document.createElement('th');
        blank.textContent = 'ROOM DETAILS';
        headerRow.appendChild(blank);
        chosen.forEach((room) => {
          const th = document.createElement('th');
          th.textContent = room.name;
          headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);
        const tbody = document.createElement('tbody');
        const rows = [
          ['Hotel', (r) => hotelFor(r)?.shortName || '—'],
          ['Listed area', (r) => r.listedSize || 'Not listed'],
          ['3D model footprint', (r) => Array.isArray(r.size3d) ? `${r.size3d[0]} × ${r.size3d[1]} × ${r.size3d[2]} m` : 'Not available'],
          ['Bed configuration', (r) => r.beds || 'Not listed'],
          ['Maximum guests', (r) => r.maxGuests ?? 'Not listed'],
          ['Window / view type', (r) => r.windowView || 'Not specified'],
        ];
        rows.forEach(([label, value]) => {
          const tr = document.createElement('tr');
          const th = document.createElement('th');
          th.scope = 'row';
          th.textContent = label;
          tr.appendChild(th);
          chosen.forEach((room) => {
            const td = document.createElement('td');
            td.textContent = String(value(room));
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        tableWrap.appendChild(table);
        results.appendChild(tableWrap);
        const note = document.createElement('p');
        note.className = 'rc-disclaimer';
        note.textContent = 'Listed area is hotel listing information. 3D model footprint is RoomCheck’s model dimensions and may be estimated where the hotel does not publish internal measurements. A view label does not guarantee the view from an assigned room.';
        results.appendChild(note);
      }
    }

    function renderOptions() {
      list.replaceChildren();
      const term = search.value.trim().toLowerCase();
      rooms.filter((room) => {
        const hotel = hotelFor(room);
        return `${room.name} ${hotel?.name || ''} ${hotel?.shortName || ''}`.toLowerCase().includes(term);
      }).forEach((room) => {
        const hotel = hotelFor(room);
        const row = document.createElement('label');
        row.className = 'rc-option';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = selected.includes(room.key);
        checkbox.disabled = !checkbox.checked && selected.length >= 3;
        checkbox.addEventListener('change', () => {
          if (checkbox.checked) {
            if (selected.length < 3) selected.push(room.key);
          } else selected = selected.filter((key) => key !== room.key);
          saveSelection();
          renderOptions();
          renderResults();
        });
        const text = document.createElement('span');
        const strong = document.createElement('strong');
        strong.textContent = room.name;
        const small = document.createElement('small');
        small.textContent = `${hotel?.shortName || 'Hotel'} · ${room.listedSize} · max ${room.maxGuests}`;
        text.append(strong, small);
        row.append(checkbox, text);
        list.appendChild(row);
      });
      count.textContent = `${selected.length} / 3 selected`;
    }
    search.addEventListener('input', renderOptions);
    renderOptions();
    renderResults();
    dialog.querySelector('.rc-close')?.focus();
  }

  function createHome() {
    const home = document.createElement('main');
    home.id = 'rc-home';
    home.className = 'rc-home';
    const nav = document.createElement('nav');
    nav.className = 'rc-home-nav';
    const brand = document.createElement('a');
    brand.className = 'rc-brand';
    brand.href = '#top';
    brand.innerHTML = '<span>ROOM</span>CHECK';
    const navActions = document.createElement('div');
    navActions.className = 'rc-nav-actions';
    navActions.append(
      button('Explore hotels', 'rc-nav-link', () => leaveHome()),
      button('Find my room', 'rc-nav-link rc-nav-decision', () => decisionEngine.open()),
      button('Compare rooms', 'rc-nav-compare', () => openCompare())
    );
    nav.append(brand, navActions);

    const hero = document.createElement('section');
    hero.className = 'rc-hero';
    hero.innerHTML = `<div class="rc-hero-copy"><p class="rc-eyebrow">A MORE CONSIDERED WAY TO STAY</p><h1>See the room<br><em>before you book.</em></h1><p class="rc-hero-lede">Go beyond the photographs. Explore real room layouts, understand the space and compare the details that make a stay right for you.</p><div class="rc-hero-actions"><button class="rc-primary" type="button" data-rc-explore>Explore hotel rooms <span>↗</span></button><button class="rc-secondary" type="button" data-rc-open-compare>Compare rooms</button><button class="rc-secondary" type="button" data-rc-open-decision>Find my room</button></div><p class="rc-hero-foot">EXPLORE · UNDERSTAND · DECIDE</p></div><button class="rc-earth-window" type="button" data-rc-earth aria-label="Explore the 3D Earth"><span class="rc-image-caption rc-earth-caption"><span>LIVE 3D EARTH · KL · PENANG · PARIS</span><strong>Tap the Earth to explore ↗</strong></span></button>`;
    // The window shows the real 3D globe running underneath this page.
    hero.querySelector('[data-rc-explore]').addEventListener('click', () => leaveHome());
    hero.querySelector('[data-rc-earth]').addEventListener('click', () => leaveHome());
    hero.querySelector('[data-rc-open-compare]').addEventListener('click', () => openCompare());
    hero.querySelector('[data-rc-open-decision]').addEventListener('click', () => decisionEngine.open());

    const intro = document.createElement('section');
    intro.className = 'rc-home-intro';
    intro.innerHTML = '<div><p class="rc-eyebrow">THE ROOM IS THE DESTINATION</p><h2>Choose with<br><em>clarity.</em></h2></div><p>Hotel photos show you how a room looks. RoomCheck helps you understand how it lives — its listed area, layout, furniture, view context and the details worth checking before you book.</p>';

    const collection = document.createElement('section');
    collection.className = 'rc-collection';
    const collectionHead = document.createElement('div');
    collectionHead.className = 'rc-collection-head';
    collectionHead.innerHTML = '<div><p class="rc-eyebrow">ROOMS TO EXPLORE</p><h2>Discover the collection</h2></div><button class="rc-text-button" type="button" data-rc-open-compare>Compare selected rooms ↗</button>';
    collectionHead.querySelector('[data-rc-open-compare]').addEventListener('click', () => openCompare());
    collection.appendChild(collectionHead);
    const grid = document.createElement('div');
    grid.className = 'rc-home-room-grid';
    rooms.forEach((room) => {
      const hotel = hotelFor(room);
      const card = document.createElement('article');
      card.className = 'rc-home-room-card';
      const img = document.createElement('img');
      img.src = `/assets/${room.photos?.[0] || ''}`;
      img.alt = `${room.name} at ${hotel?.shortName || 'hotel'}`;
      img.loading = 'lazy';
      img.onerror = () => { img.style.visibility = 'hidden'; };
      const details = document.createElement('div');
      details.className = 'rc-home-room-details';
      const hotelName = document.createElement('p');
      hotelName.className = 'rc-card-hotel';
      hotelName.textContent = hotel?.shortName || 'RoomCheck collection';
      const name = document.createElement('h3');
      name.textContent = room.name;
      const meta = document.createElement('p');
      meta.className = 'rc-card-meta';
      meta.textContent = `${room.listedSize} · ${room.maxGuests} guests max`;
      const actions = document.createElement('div');
      actions.className = 'rc-home-card-actions';
      actions.append(
        button('Check fit', 'rc-text-button', () => {
          const city = places.find((place) => place.hotels.includes(hotel?.key));
          decisionEngine.open({ guests: 2, city: city?.key || 'all' });
        }),
        button('Explore in 3D', 'rc-text-button', () => { leaveHome({ quick: true }); onOpenRoom?.(hotel, room); }),
        button(selected.includes(room.key) ? '✓ Added' : '+ Compare', selected.includes(room.key) ? 'rc-added-button' : 'rc-add-button', () => {
          if (selected.includes(room.key)) selected = selected.filter((key) => key !== room.key);
          else if (selected.length < 3) selected.push(room.key);
          else { openCompare(); return; }
          saveSelection();
          actions.querySelector('button:last-child').textContent = selected.includes(room.key) ? '✓ Added' : '+ Compare';
          actions.querySelector('button:last-child').className = selected.includes(room.key) ? 'rc-added-button' : 'rc-add-button';
        })
      );
      details.append(hotelName, name, meta, actions);
      card.append(img, details);
      grid.appendChild(card);
    });
    collection.appendChild(grid);

    const decision = document.createElement('section');
    decision.className = 'rc-decision-strip';
    decision.innerHTML = '<div><p class="rc-eyebrow">A BETTER BOOKING DECISION</p><h2>More than a pretty picture.</h2><p>Use the existing RoomCheck 3D experience to inspect the room, then compare listed details and model dimensions side by side.</p></div>';
    const decisionActions = document.createElement('div');
    decisionActions.className = 'rc-home-decision-actions';
    decisionActions.append(
      button('Find my room ↗', 'rc-primary', () => decisionEngine.open()),
      button('Open comparison studio ↗', 'rc-secondary rc-dark-secondary', () => openCompare())
    );
    decision.appendChild(decisionActions);

    const footer = document.createElement('footer');
    footer.className = 'rc-home-footer';
    footer.innerHTML = '<span>ROOMCHECK</span><span>Understand the room before you reserve it.</span>';
    home.append(nav, hero, intro, collection, decision, footer);
    return home;
  }

  // Keep the live Earth framed in the homepage window while the page is up
  // (it follows scrolling and resizing).
  let frameK = 1;
  let frameRaf = 0;
  let leaving = false;
  function trackEarth() {
    const win = document.querySelector('#rc-home .rc-earth-window');
    if (win) onHomeFrame(win.getBoundingClientRect(), frameK);
    frameRaf = requestAnimationFrame(trackEarth);
  }

  // Explore: the cream page dissolves while the Earth glides out of its
  // window to the centre and grows to full screen. quick = straight into a
  // room (no glide; the room stage fades in on its own).
  function leaveHome({ quick = false } = {}) {
    const homeEl = document.getElementById('rc-home');
    if (!homeEl || leaving) return;
    leaving = true;
    const win = homeEl.querySelector('.rc-earth-window');
    const rect = win?.getBoundingClientRect();
    const visible = rect && rect.bottom > 0 && rect.top < window.innerHeight;
    if (quick || !visible) {
      cancelAnimationFrame(frameRaf);
      onHomeFrame(null, 0);
      homeEl.classList.add('rc-home-leaving');
      document.body.classList.remove('rc-home-active');
      window.setTimeout(() => homeEl.remove(), 350);
      return;
    }
    homeEl.classList.add('rc-home-opening');
    const t0 = performance.now();
    const DURATION = 1300;
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    window.setTimeout(() => document.body.classList.remove('rc-home-active'), DURATION * 0.55);
    const step = (now) => {
      const t = Math.min(1, (now - t0) / DURATION);
      frameK = 1 - ease(t);
      if (t < 1) return;
      cancelAnimationFrame(frameRaf);
      onHomeFrame(null, 0);
      homeEl.remove();
    };
    const tick = (now) => {
      step(now);
      if (document.getElementById('rc-home')) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  if (!skipHome) {
    const home = createHome();
    document.body.appendChild(home);
    document.body.classList.add('rc-home-active');
    trackEarth();
  }

  // "Find my room" lives in the top bar (main.js); comparing stays one tap away.
  const compareLauncher = button('Compare rooms', 'rc-floating-compare', () => openCompare());
  document.body.append(compareLauncher);

  return {
    openCompare,
    openDecision: () => decisionEngine.open(),
    closeHome: leaveHome,
    addRoom(key) {
      if (rooms.some((room) => room.key === key) && !selected.includes(key) && selected.length < 3) selected.push(key);
      saveSelection();
    },
  };
}
