// Booking widget for the hotel card (and a compact version later for the
// room panel). Shared stay state: adults, children, check-in/out, arrival
// time. "Preview light" switches the app's day/night mode based on the
// arrival hour, and the booking buttons deep-link Booking.com / the hotel's
// official site.

import { setDayNight } from './dayNight.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function ymd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const today = new Date();
const defaultCheckIn = new Date(today.getTime() + 7 * MS_PER_DAY);
const defaultCheckOut = new Date(today.getTime() + 9 * MS_PER_DAY);

// One shared stay state across the app.
export const stay = {
  adults: 2,
  children: 0,
  checkIn: ymd(defaultCheckIn),
  checkOut: ymd(defaultCheckOut),
  arrival: '15:00',
};

const listeners = [];

export function onStayChange(fn) {
  if (typeof fn === 'function') listeners.push(fn);
}

function notify() {
  for (const fn of listeners) fn({ ...stay });
}

export function guestCount() {
  return stay.adults + stay.children;
}

export function nights() {
  const inD = new Date(`${stay.checkIn}T00:00`);
  const outD = new Date(`${stay.checkOut}T00:00`);
  return Math.round((outD - inD) / MS_PER_DAY);
}

/* ------------------------------------------------------------ badge ---- */

// Green "fits N" when the guests fit the room's max, amber "max N" otherwise.
export function roomBadge(room) {
  const guests = guestCount();
  const fits = guests <= room.maxGuests;
  return {
    text: fits ? `fits ${guests}` : `max ${room.maxGuests}`,
    fits,
  };
}

/* --------------------------------------------------------- the widget -- */

function stepper(labelText, { min, max, get, set }) {
  const wrap = document.createElement('div');
  wrap.className = 'stay-row';
  const label = document.createElement('span');
  label.className = 'stay-label';
  label.textContent = labelText;
  const controls = document.createElement('div');
  controls.className = 'stay-stepper';
  const minus = document.createElement('button');
  minus.type = 'button';
  minus.textContent = '−';
  const num = document.createElement('span');
  num.className = 'stay-num';
  const plus = document.createElement('button');
  plus.type = 'button';
  plus.textContent = '+';

  function refresh() {
    const v = get();
    num.textContent = String(v);
    minus.disabled = v <= min;
    plus.disabled = v >= max;
  }

  minus.addEventListener('click', () => {
    set(Math.max(min, get() - 1));
    refresh();
    notify();
  });
  plus.addEventListener('click', () => {
    set(Math.min(max, get() + 1));
    refresh();
    notify();
  });

  controls.append(minus, num, plus);
  wrap.append(label, controls);
  refresh();
  return wrap;
}

function dateRow(labelText, { get, set }) {
  const row = document.createElement('label');
  row.className = 'stay-row';
  const label = document.createElement('span');
  label.className = 'stay-label';
  label.textContent = labelText;
  const input = document.createElement('input');
  input.type = 'date';
  input.value = get();
  input.addEventListener('change', () => {
    set(input.value);
    notify();
  });
  row.append(label, input);
  return row;
}

/**
 * Build the booking widget.
 * @param {object} opts
 * @param {object} opts.hotel            the hotel record (for links)
 * @param {Function} opts.toast          toast(text)
 * @param {boolean} opts.compact         compact mode (no time row) for the room panel
 */
export function createBookingWidget({ hotel, toast, compact = false }) {
  const box = document.createElement('div');
  box.className = 'booking-widget';

  const title = document.createElement('h3');
  title.textContent = 'Your stay';
  box.appendChild(title);

  box.appendChild(
    stepper('Adults', { min: 1, max: 8, get: () => stay.adults, set: (v) => (stay.adults = v) })
  );
  box.appendChild(
    stepper('Children', { min: 0, max: 8, get: () => stay.children, set: (v) => (stay.children = v) })
  );
  box.appendChild(
    dateRow('Check-in', { get: () => stay.checkIn, set: (v) => (stay.checkIn = v) })
  );
  box.appendChild(
    dateRow('Check-out', { get: () => stay.checkOut, set: (v) => (stay.checkOut = v) })
  );

  if (!compact) {
    const timeRow = document.createElement('label');
    timeRow.className = 'stay-row';
    const tl = document.createElement('span');
    tl.className = 'stay-label';
    tl.textContent = 'Arrival time (preview)';
    const timeInput = document.createElement('input');
    timeInput.type = 'time';
    timeInput.value = stay.arrival;
    timeInput.addEventListener('change', () => {
      stay.arrival = timeInput.value;
      notify();
    });
    timeRow.append(tl, timeInput);
    box.appendChild(timeRow);

    const previewBtn = document.createElement('button');
    previewBtn.type = 'button';
    previewBtn.className = 'stay-preview';
    previewBtn.textContent = 'Preview light';
    previewBtn.addEventListener('click', () => {
      const hour = parseInt(stay.arrival.split(':')[0], 10);
      const night = hour < 7 || hour >= 19;
      setDayNight(!night);
      toast(
        night
          ? `Arriving at ${stay.arrival}: it will be dark — lamps on.`
          : `Arriving at ${stay.arrival}: it will be daylight.`
      );
    });
    box.appendChild(previewBtn);
  }

  const summary = document.createElement('p');
  summary.className = 'stay-summary';
  function updateSummary() {
    const n = nights();
    if (n > 0) {
      summary.textContent = `${guestCount()} ${guestCount() === 1 ? 'guest' : 'guests'} · ${n} ${n === 1 ? 'night' : 'nights'}`;
      summary.classList.remove('invalid');
    } else {
      summary.textContent = 'Check dates — check-out must be after check-in.';
      summary.classList.add('invalid');
    }
  }
  box.appendChild(summary);
  updateSummary();
  onStayChange(updateSummary);

  /* ------------------------------------------------- booking buttons -- */

  const btns = document.createElement('div');
  btns.className = 'stay-buttons';

  const bookingBtn = document.createElement('button');
  bookingBtn.type = 'button';
  bookingBtn.className = 'stay-booking';
  bookingBtn.textContent = 'Booking.com ↗';
  bookingBtn.addEventListener('click', () => {
    const params = new URLSearchParams({
      ss: hotel.name,
      checkin: stay.checkIn,
      checkout: stay.checkOut,
      group_adults: String(stay.adults),
      group_children: String(stay.children),
      no_rooms: '1',
    });
    const url = `https://www.booking.com/searchresults.html?${params.toString()}`;
    // Booking.com wants one age param per child (age=8 repeated).
    const full = stay.children ? `${url}&${Array(stay.children).fill('age=8').join('&')}` : url;
    window.open(full, '_blank', 'noopener');
  });
  btns.appendChild(bookingBtn);

  const officialBtn = document.createElement('button');
  officialBtn.type = 'button';
  officialBtn.className = 'stay-official';
  officialBtn.textContent = 'Official site ↗';
  if (hotel.officialLink) {
    officialBtn.addEventListener('click', () => {
      window.open(hotel.officialLink, '_blank', 'noopener');
    });
  } else {
    officialBtn.disabled = true;
    officialBtn.title = 'No official link for this hotel';
  }
  btns.appendChild(officialBtn);
  box.appendChild(btns);

  return box;
}
