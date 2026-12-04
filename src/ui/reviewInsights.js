// "What guests mention": a quick keyword scan of the Google reviews shown on
// the hotel card, grouped into the topics RoomCheck cares about (room size,
// accessibility, noise…). Tapping a topic filters the reviews to the ones
// that mention it and highlights the words. It's a keyword scan of the few
// reviews Google returns — a pointer, not a full analysis — and says so.

const TOPICS = [
  { key: 'size', label: 'Room size', good: ['spacious', 'roomy', 'big room', 'large room', 'huge room', 'plenty of space', 'lots of space', 'generous'], bad: ['small', 'cramped', 'tiny', 'tight', 'smaller than', 'narrow', 'compact'] },
  { key: 'access', label: 'Accessibility', neutral: true, good: ['wheelchair', 'accessible', 'accessibility', 'elderly', 'disabled', 'ramp', 'step-free', 'grab bar', 'walker'], bad: ['not accessible', 'stairs only', 'steps to'] },
  { key: 'noise', label: 'Noise', good: ['quiet', 'peaceful', 'soundproof'], bad: ['noisy', 'noise', 'loud', 'thin walls', 'construction'] },
  { key: 'clean', label: 'Cleanliness', good: ['clean', 'spotless', 'tidy'], bad: ['dirty', 'stain', 'stained', 'smell', 'smelly', 'mould', 'mold', 'dusty', 'cockroach'] },
  { key: 'bath', label: 'Bathroom', good: ['bathtub', 'rain shower', 'nice bathroom', 'great bathroom', 'big bathroom'], bad: ['leak', 'leaking', 'no bathtub', 'small bathroom', 'water pressure'] },
  { key: 'view', label: 'View', good: ['view', 'views', 'sea view', 'city view', 'sunset'], bad: ['no view', 'blocked view'] },
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const re = (words) => new RegExp(`\\b(${words.map(esc).join('|')})\\b`, 'gi');

// Count good / bad mentions per topic. A "bad" phrase that contains a good
// word (e.g. "no view") is counted once, as bad.
function scan(text) {
  const out = {};
  for (const t of TOPICS) {
    const bad = (text.match(re(t.bad)) || []).length;
    const goodText = text.replace(re(t.bad), ' ');
    const good = (goodText.match(re(t.good)) || []).length;
    if (good || bad) out[t.key] = { good, bad };
  }
  return out;
}

// Put the matching words of `topic` (or of all topics) in <mark>s, safely.
function highlight(el, text, topic) {
  el.textContent = '';
  const words = topic ? [...topic.bad, ...topic.good] : [];
  if (!words.length) {
    el.textContent = text;
    return;
  }
  let last = 0;
  for (const m of text.matchAll(re(words))) {
    el.append(text.slice(last, m.index));
    const mark = document.createElement('mark');
    mark.textContent = m[0];
    const isBad = topic.bad.some((w) => w.toLowerCase() === m[0].toLowerCase());
    mark.className = isBad ? 'bad' : topic.neutral ? 'neutral' : 'good';
    el.append(mark);
    last = m.index + m[0].length;
  }
  el.append(text.slice(last));
}

// items: [{ item: <article>, textEl, moreBtn, text }]
export function addReviewInsights(box, listEl, items) {
  const scans = items.map((i) => scan(i.text || ''));
  const totals = {};
  for (const s of scans) {
    for (const [k, v] of Object.entries(s)) {
      totals[k] = totals[k] || { good: 0, bad: 0, reviews: 0 };
      totals[k].good += v.good;
      totals[k].bad += v.bad;
      totals[k].reviews += 1;
    }
  }
  const found = TOPICS.filter((t) => totals[t.key]);

  const wrap = document.createElement('div');
  wrap.className = 'hc-insights';
  const title = document.createElement('div');
  title.className = 'hc-insights-title';
  title.textContent = found.length ? 'What guests mention' : 'What guests mention: none of the usual room topics in these reviews';
  wrap.appendChild(title);

  const chips = document.createElement('div');
  chips.className = 'hc-insights-chips';
  wrap.appendChild(chips);
  let active = null;

  const apply = () => {
    const topic = TOPICS.find((t) => t.key === active) || null;
    items.forEach((it, i) => {
      const show = !topic || scans[i][topic.key];
      it.item.style.display = show ? '' : 'none';
      highlight(it.textEl, it.text || '(rating only, no text)', topic);
      if (topic && show) {
        it.textEl.classList.remove('clamp'); // show the whole review when filtering
        if (it.moreBtn) it.moreBtn.style.display = 'none';
      } else if (it.moreBtn) {
        it.moreBtn.style.display = '';
        it.textEl.classList.add('clamp');
        it.moreBtn.textContent = 'Read more';
      }
    });
    for (const c of chips.children) c.classList.toggle('on', c.dataset.k === (active || 'all'));
  };

  const chip = (k, label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hc-chip';
    b.dataset.k = k;
    b.textContent = label;
    b.addEventListener('click', () => {
      active = k === 'all' || active === k ? null : k;
      apply();
    });
    chips.appendChild(b);
  };
  if (found.length) chip('all', `All ${items.length}`);
  for (const t of found) {
    const v = totals[t.key];
    const parts = [];
    if (t.neutral) parts.push(`${v.reviews} review${v.reviews === 1 ? '' : 's'}`); // a mention isn't praise
    else if (v.good) parts.push(`${v.good} 👍`);
    if (v.bad) parts.push(`${v.bad} 👎`);
    chip(t.key, `${t.label} · ${parts.join(' ')}`);
  }

  const note = document.createElement('p');
  note.className = 'hc-rev-note';
  note.textContent = `Keyword scan of the ${items.length} review${items.length === 1 ? '' : 's'} Google shows here — a pointer, not a full analysis.`;
  wrap.appendChild(note);

  box.insertBefore(wrap, listEl);
  apply();
}
