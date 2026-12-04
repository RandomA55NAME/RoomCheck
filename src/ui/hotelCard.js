// Shared right-hand hotel card, used by both city stages. Shows the hero
// photo, name, address, facts line, room type rows (click → enter room),
// the booking widget, the hotel's note from notes/data.md, and (for hotels
// with 2+ room types) the "compare floor plans" button (placeholder).
// Room badges react to the shared stay state (guests vs the room's max).

import { rooms } from '../data/rooms.js';
import { createBookingWidget, roomBadge, onStayChange } from './booking.js';
import { createSaveButton } from './savedStays.js';
import { wheelchairSummary } from './wheelchairSummary.js';
import { fetchHotelReviews, mapsSearchUrl, reviewsConfigured } from './googleReviews.js';
import './reviews.css';
import { addReviewInsights } from './reviewInsights.js';

// Wheelchair check on/off, remembered while the app is open.
let a11yOn = false;

export function createHotelCard({ onSelectRoom, onComparePlans, onCompareRooms, toast }) {
  let cardEl = null;
  let currentHotel = null;
  let unsubscribe = null;

  function roomRow(hotel, room) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'hotel-room-row';
    const thumb = document.createElement('img');
    thumb.src = `assets/${room.photos[0]}`;
    thumb.alt = `${room.name} listing photo`;
    thumb.loading = 'lazy';
    const info = document.createElement('div');
    info.className = 'hotel-room-info';
    const name = document.createElement('span');
    name.className = 'hotel-room-name';
    name.textContent = room.name;
    const meta = document.createElement('span');
    meta.className = 'hotel-room-meta';
    meta.textContent = `${room.listedSize} · ${shortBeds(room.beds)} · max ${room.maxGuests}`;
    // ♿ line, filled in when the wheelchair check is switched on.
    const a11y = document.createElement('span');
    a11y.className = 'hotel-room-a11y';
    info.append(name, meta, a11y);
    const badge = document.createElement('span');
    badge.className = 'hotel-room-badge';
    row.append(thumb, info, badge);
    row.addEventListener('click', () => {
      if (onSelectRoom) onSelectRoom(hotel, room);
    });

    function refreshBadge() {
      const b = roomBadge(room);
      badge.textContent = b.text;
      badge.classList.toggle('over', !b.fits);
    }
    refreshBadge();
    row._refreshBadge = refreshBadge;
    row._fillA11y = () => {
      if (a11y.childNodes.length) return;
      const r = wheelchairSummary(room.key);
      if (!r) {
        a11y.textContent = '♿ not checked for this room yet';
        return;
      }
      a11y.append('♿ ');
      Object.entries(r).forEach(([k, ok], i) => {
        if (i) a11y.append(' · ');
        const b = document.createElement('b');
        b.className = ok ? 'yes' : 'no';
        b.textContent = `${k} ${ok ? '✓' : '✗'}`;
        a11y.append(b);
      });
    };
    return row;
  }

  // "Guest reviews": live Google reviews on request, or a Google Maps link.
  function reviewsSection(hotel) {
    const box = document.createElement('section');
    box.className = 'hc-reviews';
    const h = document.createElement('h3');
    h.textContent = 'Guest reviews';
    box.appendChild(h);

    const link = (href, text) => {
      const a = document.createElement('a');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = text;
      return a;
    };
    const fallback = (why) => {
      box.querySelector('.hc-rev-btn')?.remove();
      const a = link(mapsSearchUrl(hotel), '★ Read reviews on Google Maps ↗');
      a.className = 'hc-rev-btn';
      box.appendChild(a);
      if (why) {
        const p = document.createElement('p');
        p.className = 'hc-rev-note';
        p.textContent = why;
        box.appendChild(p);
      }
    };

    if (!reviewsConfigured) {
      fallback('');
      return box;
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hc-rev-btn';
    btn.textContent = '★ Show Google reviews';
    box.appendChild(btn);
    btn.addEventListener('click', () => {
      btn.disabled = true;
      btn.textContent = 'Loading reviews from Google…';
      fetchHotelReviews(hotel)
        .then((r) => {
          btn.remove();
          renderReviews(box, r, link);
        })
        .catch(() => fallback("Couldn't load Google reviews here right now."));
    });
    return box;
  }

  function renderReviews(box, r, link) {
    const stars = (n) => '★★★★★'.slice(0, Math.round(n || 0)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n || 0));
    const sum = document.createElement('div');
    sum.className = 'hc-rev-summary';
    const score = document.createElement('span');
    score.className = 'hc-rev-score';
    score.textContent = r.rating != null ? r.rating.toFixed(1) : '–';
    const st = document.createElement('span');
    st.className = 'hc-rev-stars';
    st.textContent = stars(r.rating);
    const cnt = document.createElement('span');
    cnt.className = 'hc-rev-count';
    cnt.textContent = r.count != null ? `${r.count.toLocaleString()} Google reviews` : 'Google reviews';
    sum.append(score, st, cnt);
    box.appendChild(sum);

    const list = document.createElement('div');
    list.className = 'hc-rev-list';
    const items = [];
    for (const rv of r.reviews) {
      const item = document.createElement('article');
      item.className = 'hc-rev';
      const head = document.createElement('div');
      head.className = 'hc-rev-head';
      const who = rv.authorUri ? link(rv.authorUri, rv.author) : Object.assign(document.createElement('b'), { textContent: rv.author });
      const meta = document.createElement('span');
      meta.textContent = `${stars(rv.rating)} · ${rv.when}`;
      head.append(who, meta);
      const text = document.createElement('div');
      text.className = 'hc-rev-text clamp';
      text.textContent = rv.text || '(rating only, no text)';
      item.append(head, text);
      let more = null;
      if (rv.text.length > 220) {
        more = document.createElement('button');
        more.type = 'button';
        more.className = 'hc-rev-more';
        more.textContent = 'Read more';
        more.addEventListener('click', () => {
          const open = text.classList.toggle('clamp');
          more.textContent = open ? 'Read more' : 'Show less';
        });
        item.appendChild(more);
      }
      list.appendChild(item);
      items.push({ item, textEl: text, moreBtn: more, text: rv.text });
    }
    if (!r.reviews.length) {
      const p = document.createElement('p');
      p.className = 'hc-rev-note';
      p.textContent = 'Google returned no written reviews for this hotel.';
      list.appendChild(p);
    }
    box.appendChild(list);
    if (items.length) addReviewInsights(box, list, items); // "What guests mention"

    const foot = document.createElement('div');
    foot.className = 'hc-rev-foot';
    const src = document.createElement('span');
    src.textContent = 'Reviews from Google Maps';
    foot.append(src, link(r.url, 'See all on Google Maps ↗'));
    box.appendChild(foot);
  }

  function shortBeds(beds) {
    // "1 King (1.93 × 2.03 m)" -> "1 King"; "2 Twin (1.2 × 2.0 m each)" -> "2 Twin"
    const m = beds.match(/^(\d+\s+\w+)/);
    return m ? m[1] : beds;
  }

  function open(hotel) {
    close();
    currentHotel = hotel;

    // Hero photo: the hotel's own if it has one, else the first room photo.
    const heroFile =
      hotel.heroPhoto || rooms.find((r) => r.key === hotel.roomTypes[0])?.photos[0];

    cardEl = document.createElement('aside');
    cardEl.className = 'hotel-card';

    const hero = document.createElement('img');
    hero.className = 'hotel-card-hero';
    if (heroFile) hero.src = `assets/${heroFile}`;
    else hero.style.display = 'none'; // no photo yet (e.g. rooms not modelled)
    hero.alt = `${hotel.name} photo`;
    hero.loading = 'lazy';

    const nameEl = document.createElement('h2');
    nameEl.textContent = hotel.name;

    // Compact hotel-level save button (♡ ↔ ♥), under the name.
    const saveBtn = createSaveButton(`hotel:${hotel.key}`, { hotelName: hotel.shortName });
    saveBtn.addEventListener('saved-toggle', (e) => {
      toast(e.detail.on ? `Saved ${hotel.name} to your stays.` : `Removed ${hotel.name} from your stays.`);
    });

    const address = document.createElement('p');
    address.className = 'hotel-card-address';
    address.textContent = hotel.address;

    if (hotel.factsLine) {
      const facts = document.createElement('p');
      facts.className = 'hotel-card-facts';
      facts.textContent = hotel.factsLine;
      cardEl.append(hero, nameEl, saveBtn, address, facts);
    } else {
      cardEl.append(hero, nameEl, saveBtn, address);
    }

    const sectionTitle = document.createElement('h3');
    sectionTitle.textContent = hotel.roomTypes.length ? 'Room types — click to walk inside' : 'Room types';
    cardEl.appendChild(sectionTitle);

    const roomTypes = hotel.roomTypes.map((key) => rooms.find((r) => r.key === key));
    const list = document.createElement('div');
    list.className = 'hotel-room-list';
    const rows = roomTypes.map((room) => roomRow(hotel, room));
    for (const row of rows) list.appendChild(row);

    // Wheelchair check: can a 0.72 m wheelchair reach the bathroom, the
    // bedside and the window from the door, in each room type?
    const a11yBtn = document.createElement('button');
    a11yBtn.type = 'button';
    a11yBtn.className = 'hotel-a11y-toggle';
    const setA11y = (on) => {
      a11yOn = on;
      a11yBtn.classList.toggle('on', on);
      a11yBtn.textContent = on ? '♿ Wheelchair check: on' : '♿ Wheelchair check';
      list.classList.toggle('show-a11y', on);
      if (on) for (const row of rows) row._fillA11y();
    };
    a11yBtn.title = 'Can a 0.72 m wheelchair get from the door to the bathroom, bedside and window?';
    a11yBtn.addEventListener('click', () => setA11y(!a11yOn));
    setA11y(a11yOn);
    if (rows.length) cardEl.append(a11yBtn, list);

    // Booking widget (shared stay state; badges above react to it).
    cardEl.appendChild(createBookingWidget({ hotel, toast }));

    // Hotel note from notes/data.md.
    if (hotel.note) {
      const note = document.createElement('p');
      note.className = 'hotel-card-note';
      note.textContent = hotel.note;
      cardEl.appendChild(note);
    }

    // Compare floor plans (hotels with 2+ room types).
    if (hotel.roomTypes.length >= 2) {
      const compare = document.createElement('button');
      compare.type = 'button';
      compare.className = 'hotel-card-compare';
      compare.textContent = '🗺 Compare all floor plans at the same scale';
      compare.addEventListener('click', () => onComparePlans && onComparePlans(hotel));
      cardEl.appendChild(compare);
    }

    // Additive RoomCheck comparison entry point. This compares room listing
    // details across the full catalogue without changing the floor-plan tool.
    if (hotel.roomTypes.length >= 1 && onCompareRooms) {
      const compareRooms = document.createElement('button');
      compareRooms.type = 'button';
      compareRooms.className = 'hotel-card-compare rc-hotel-compare';
      compareRooms.textContent = '⇄ Compare rooms across hotels';
      compareRooms.addEventListener('click', onCompareRooms);
      cardEl.appendChild(compareRooms);
    }

    if (hotel.accessibilityNote) {
      const a11y = document.createElement('p');
      a11y.className = 'hotel-card-note';
      a11y.textContent = hotel.accessibilityNote;
      cardEl.appendChild(a11y);
    }

    cardEl.appendChild(reviewsSection(hotel));

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'hotel-card-close';
    closeBtn.setAttribute('aria-label', 'Close hotel card');
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', close);
    cardEl.appendChild(closeBtn);

    document.body.appendChild(cardEl);

    // Re-badge all rows whenever the shared stay state changes.
    unsubscribe = onStayChange(() => {
      for (const row of rows) row._refreshBadge();
    });
  }

  function close() {
    if (unsubscribe) {
      // Listeners live for the app's lifetime; nothing to truly unsubscribe
      // with the current simple registry — just drop our reference.
      unsubscribe = null;
    }
    if (cardEl) {
      cardEl.remove();
      cardEl = null;
    }
    currentHotel = null;
  }

  return { open, close, get currentHotel() { return currentHotel; } };
}
