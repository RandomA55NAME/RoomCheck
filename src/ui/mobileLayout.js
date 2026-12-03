// Phone layout helpers. Only adds body classes and one small switch; the
// actual layout lives in mobile.css (phones only, ≤ 760 px wide).
//
// body.sf-open     StayFit Lab is open → hide the breadcrumb, toolbar,
//                  walk pad etc. so the Lab has the screen.
// body.sf-report   On phones the Lab's two columns share one bottom sheet;
//                  this shows the Stay fit report instead of the setup.
// body.rp-open     The room info panel is open → hide the walk pad/minimap.

export function initMobileLayout() {
  const watch = (selector, fn) => {
    const el = document.querySelector(selector);
    if (!el) {
      setTimeout(() => watch(selector, fn), 500);
      return;
    }
    fn(el);
    new MutationObserver(() => fn(el)).observe(el, { attributes: true, attributeFilter: ['style', 'class'] });
  };

  watch('.stayfit', (root) => {
    const open = root.style.display !== 'none';
    document.body.classList.toggle('sf-open', open);
    if (!root.querySelector('.sf-mswitch')) addSwitch(root);
  });

  watch('.room-panel', (panel) => {
    document.body.classList.toggle('rp-open', panel.classList.contains('open'));
  });
}

function addSwitch(root) {
  const bar = document.createElement('div');
  bar.className = 'sf-mswitch';
  const mk = (label, title, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.title = title;
    b.addEventListener('click', fn);
    bar.appendChild(b);
    return b;
  };
  const setup = mk('Set up stay', 'Guests, luggage, belongings', () => show(false));
  const report = mk('Stay fit report', 'How well the room suits your setup', () => show(true));
  mk('✕', 'Close StayFit Lab', () => root.querySelector('.sf-close')?.click());
  function show(rep) {
    document.body.classList.toggle('sf-report', rep);
    setup.classList.toggle('on', !rep);
    report.classList.toggle('on', rep);
  }
  show(false);
  root.appendChild(bar);
}
