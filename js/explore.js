/* Ways to explore: search, the details card, the map's layers and key, zoom buttons and the section bar.
   Needs page.js and map.js. Other files call explore.show(spot), .find(layer, id), .use(name), .layer(name, filter) and .search(text). */
const explore = (() => {
const $ = (id) => document.getElementById(id);
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const toMap = () => $('map').scrollIntoView({behavior: calmly() ? 'auto' : 'smooth', block: 'start'});
const redraw = () => { controls(); ['map', 'mapkey', 'uses'].forEach((n) => dash.draw(n)); };
const find = (layer, id) => spots().find((s) => s.layer === layer && s.id === id);

// ---- who supplies which town. A town split between two utilities lists both. DATA-SOURCES.md says where this comes from.
const M = 'maynilad', E = 'manila-water-east';
const TOWN = [
  ['Metro Manila', [M, E], 'Maynilad in the west and south, Manila Water in the east'], ['Manila', [M, E], 'Maynilad, except in Santa Ana and San Andres'], ['Quezon City', [M, E], 'Maynilad in the north and west, Manila Water in the east'], ['Makati', [E, M], 'Manila Water, except west of the South Superhighway'], ['Caloocan', [M]], ['Malabon', [M]], ['Navotas', [M]], ['Valenzuela', [M]], ['Pasay', [M]], ['Parañaque', [M]], ['Las Piñas', [M]], ['Muntinlupa', [M]],
  ['Bacoor', [M]], ['Imus', [M]], ['Kawit', [M]], ['Noveleta', [M]], ['Rosario, Cavite', [M]], ['Cavite City', [M]],
  ['Pasig', [E]], ['Mandaluyong', [E]], ['Marikina', [E]], ['San Juan', [E]], ['Taguig', [E]], ['Pateros', [E]], ['Antipolo', [E]], ['Cainta', [E]], ['Taytay, Rizal', [E]], ['Angono', [E]], ['Binangonan', [E]], ['San Mateo, Rizal', [E]], ['Rodriguez (Montalban)', [E]], ['Baras', [E]], ['Cardona', [E]], ['Jalajala', [E]], ['Morong, Rizal', [E]], ['Pililla', [E]], ['Tanay', [E]], ['Teresa', [E]],
  ['Santa Rosa, Laguna', ['laguna-water']], ['Biñan', ['laguna-water']], ['Cabuyao', ['laguna-water']], ['Pagsanjan', ['laguna-water']], ['Clark Freeport', ['clark-water']], ['Boracay', ['boracay-water']],
  ['Cebu City', ['mcwd']], ['Mandaue', ['mcwd']], ['Lapu-Lapu', ['mcwd']], ['Talisay, Cebu', ['mcwd']], ['Consolacion', ['mcwd']], ['Liloan, Cebu', ['mcwd']], ['Compostela, Cebu', ['mcwd']], ['Cordova', ['mcwd']], ['Davao City', ['dcwd']]
];
const townText = (t) => { const n = t[1].map((id) => (find('taps', id) || {}).name).filter(Boolean); return n.join(' and ') + (t[2] ? ': ' + t[2] : ''); };

// ---- moving the page to something
function show(s, scroll = true) {
  Object.assign(state, {layer: s.layer, tone: null, status: null, use: null, spot: s}); if (state.isle !== 'all' && s.isle !== state.isle) state.isle = 'all';
  if (s.layer === 'dams') state.dam = s.id;
  go(); redraw(); card(); if (s.lat != null) mapView.fly(s.id); if (scroll) toMap();
}
function layer(name, o = {}, scroll = true) { Object.assign(state, {layer: name, tone: null, status: null, use: null, spot: null}, o); go(); redraw(); card(); mapView.reset(); if (scroll) toMap(); }
function use(name) { const on = state.layer === 'permits' && state.use === name; layer('permits', {use: on ? null : name}, !on); }
document.querySelectorAll('[data-layer]').forEach((b) => b.addEventListener('click', () => layer(b.getAttribute('data-layer'), {}, false)));
$('map-plans').addEventListener('click', () => layer('projects', {status: state.plan}));

// ---- the details card
function card(focus) {
  const box = $('pick'), s = state.spot; box.hidden = !s; box.replaceChildren(); if (!s) return;
  const r = s.r, top = make('div', 'wl-pick-top'), name = make('h3', '', s.name), shut = make('button', '', 'Close'); name.tabIndex = -1; shut.type = 'button'; shut.addEventListener('click', () => { pick(null); $('find').focus({preventScroll: true}); }); top.append(name, shut); box.append(top);
  const dl = make('dl'), row = (k, v, url) => { if (v == null || v === '') return; const d = make('dd'); if (url && /^https:\/\//.test(url)) { const a = make('a', '', v); a.href = url; a.target = '_blank'; a.rel = 'noopener'; d.append(a); } else d.textContent = v; dl.append(make('dt', '', k), d); };
  const acts = make('div', 'wl-ctl'), add = (text, fn) => { const b = make('button', '', text); b.type = 'button'; b.addEventListener('click', () => fn(b)); acts.append(b); return b; };
  let size = '';
  if (s.layer === 'dams') {
    size = f2(r.level_m) + ' m · ' + (r.gap_m == null ? 'no normal level given' : Math.abs(r.gap_m) < .005 ? 'at its normal high' : f2(Math.abs(r.gap_m)) + ' m ' + (r.gap_m > 0 ? 'above' : 'below') + ' normal high');
    const src = (rowsOf('allreadings') || []).find((x) => x.dam === r.dam && x.date === r.date);
    row('Read on', day(r.date)); row('Normal high', r.normal_high_m == null ? null : f2(r.normal_high_m) + ' m'); row('In 24 hours', r.change_24h_m == null ? 'Not given' : signed(r.change_24h_m, f2) + (r.change_24h_m ? ' m' : '')); row('Source', src && src.source, src && src.url);
    add('See it in the tank', () => friendly.reveal($('dams')));
  } else if (s.layer === 'taps') {
    size = '≈' + f0(r.ml_day) + ' million litres a day'; const loss = (rowsOf('utilities') || []).find((x) => x.utility === r.utility);
    row('Serves', r.area); row('All of 2026', '≈' + f1(r.year_mcm) + ' million m³'); row('Based on', r.based_on, r.url); row('Lost or unbilled', loss && f1(loss.lost_pct) + '% at the end of 2025');
    add('All utilities', () => friendly.reveal($('utilities-card')));
  } else if (s.layer === 'projects') {
    size = fml(r.ml_day) + ' million litres a day · ' + (r.status === 'building' ? 'being built' : 'proposed'); row('Water from', r.kind); row('Target', r.when); row('Source', r.source, r.url); row('On the map', s.lat == null ? 'No single place, so it isn’t shown' : 'Placed roughly');
    const b = add('', () => { tick(r.project, !state.ticks.has(r.project)); label(); }), label = () => { const on = state.ticks.has(r.project); b.textContent = on ? 'Ticked: take it off' : 'Tick it to add it up'; b.setAttribute('aria-pressed', String(on)); }; label();
    add('All projects', () => { state.plan = r.status; controls(); dash.draw('plan-rows'); friendly.reveal($('planned')); });
  } else if (s.layer === 'sea') {
    size = r.what; row('When', r.when); row('Source', r.source, r.url); add('About the ' + r.title.toLowerCase(), () => dagat.meet(r.hayop)); top.prepend(dagat.icon(r.hayop));
  } else {
    size = f0(s.size) + ' m³ a second in permits'; USES.forEach(([n, k]) => row(n, (r[k] < 10 ? f1 : f0)(r[k] || 0) + ' m³/s')); add('All permits', () => friendly.reveal($('uses')));
  }
  box.append(make('p', 'wl-pick-size', size), dl, acts); if (focus) name.focus({preventScroll: true});
}
let slide = null;
function pick(s) {
  if (!s && !state.spot) return; state.spot = s; card(); dash.draw('map'); if (s && s.layer === 'dams') pickDam(s.id);
  clearTimeout(slide); if (s) slide = setTimeout(() => $('pick').scrollIntoView({behavior: calmly() ? 'auto' : 'smooth', block: 'nearest'}), 380); // wait, in case this tap starts a double-tap
}
mapView.onPick = pick;
// a picked place that the new island group doesn't show is let go
const letGo = () => { if (state.spot && state.isle !== 'all' && state.spot.isle !== state.isle) { state.spot = null; card(); dash.draw('map'); } };
document.querySelectorAll('[data-isle-pick]').forEach((b) => b.addEventListener('click', letGo));

// ---- the key under the map also filters it
SET.push('mapkey');
dash.draw('mapkey', (el) => {
  const had = el.contains(document.activeElement) ? [...el.children].indexOf(document.activeElement) : -1;
  const chip = (text, color, on, fn, shape = d3.symbolCircle, hollow) => { const b = make('button'), i = d3.create('svg').attr('viewBox', '-9 -9 18 18').attr('width', 16).attr('height', 16).attr('aria-hidden', 'true'); i.append('path').attr('d', d3.symbol(shape, 110)()).style('fill', hollow ? 'none' : color).style('stroke', hollow ? color : 'none').style('stroke-width', 2); b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.append(i.node(), text); b.addEventListener('click', fn); return b; };
  const flip = (k, v) => () => { state[k] = state[k] === v ? null : v; redraw(); };
  const seen = spots().filter((s) => s.layer === 'dams' && (state.isle === 'all' || s.isle === state.isle)).map((s) => toneOf(s.r));
  el.replaceChildren(...({
    dams: () => TONES.filter(([k]) => seen.includes(k)).map(([k, t, c]) => chip(t, c, state.tone === k, flip('tone', k))),
    taps: () => [], sea: () => [],
    projects: () => [chip('Being built', 'var(--flow)', state.status === 'building', flip('status', 'building'), d3.symbolDiamond), chip('Proposed', 'var(--flow)', state.status === 'proposed', flip('status', 'proposed'), d3.symbolDiamond, true)],
    permits: () => USES.map(([n]) => chip(n, TYPES[n][0], state.use === n, () => layer('permits', {use: state.use === n ? null : n}, false), TYPES[n][1]))
  }[state.layer])());
  el.hidden = !el.children.length;
  if (had >= 0 && el.children[had]) el.children[had].focus();
});
$('zoom-in').addEventListener('click', () => mapView.by(2)); $('zoom-out').addEventListener('click', () => mapView.by(.5)); $('zoom-all').addEventListener('click', () => mapView.reset());

// ---- search
let index = null, from = null;
function build() {
  const all = spots(); if (index && from === all) return index; if (!all.length) return []; from = all;
  const kind = {dams: (s) => 'Dam or lake · ' + f1(s.r.level_m) + ' m', taps: (s) => 'Utility · ' + s.r.area, projects: (s) => 'Project, ' + (s.r.status === 'building' ? 'being built' : 'proposed') + ' · ' + fml(s.size) + ' ML a day', permits: (s) => 'Water permits · ' + f0(s.size) + ' m³ a second', sea: (s) => s.r.what};
  index = [...TOWN.map((t) => ({type: 'town', name: t[0], sub: 'Water from ' + townText(t), town: t, n: ' ' + norm(t[0]), key: ' ' + norm(t[0])})),
    ...all.map((s) => ({type: s.layer, name: s.name, sub: kind[s.layer](s), spot: s, n: ' ' + norm(s.name), key: ' ' + norm([s.name, s.layer === 'taps' ? s.r.area + ' ' + (SHORT[s.id] || '') : s.layer === 'projects' ? s.r.kind : s.layer === 'dams' ? 'dam' : s.layer === 'sea' ? 'sea life marine ' + {pawikan: 'turtle', butanding: 'whale shark', lawihan: 'thresher shark', dugong: 'sea cow'}[s.r.hayop] : 'permits'].join(' '))}))];
  return index;
}
function search(text, most = 7) {
  const q = norm(text), want = q.split(' ').filter(Boolean); if (!q) return [];
  const rank = {town: 30, dams: 26, taps: 24, projects: 10, sea: 8, permits: 0}, score = (x) => (x.n === ' ' + q ? 90 : 0) + (x.n.startsWith(' ' + q) ? 60 : want.every((w) => x.n.includes(' ' + w)) ? 40 : 0) + rank[x.type];
  return build().filter((x) => want.every((w) => x.key.includes(' ' + w))).map((x) => [score(x), x]).sort((a, b) => b[0] - a[0]).slice(0, most).map((x) => x[1]);
}
const open = (x) => show(x.town ? find('taps', x.town[1][0]) : x.spot);
const field_ = $('find'), menu = $('find-list'); let hits = [], on = -1;
const shutMenu = () => { menu.hidden = true; field_.setAttribute('aria-expanded', 'false'); field_.removeAttribute('aria-activedescendant'); on = -1; };
const point = (i) => { on = i; [...menu.children].forEach((li, n) => li.setAttribute('aria-selected', String(n === i))); if (i >= 0) { field_.setAttribute('aria-activedescendant', 'find-' + i); menu.children[i].scrollIntoView({block: 'nearest'}); } };
function choose(x) { field_.value = ''; shutMenu(); field_.blur(); open(x); }
field_.addEventListener('input', () => {
  hits = search(field_.value); on = -1; if (!norm(field_.value)) { shutMenu(); return; }
  menu.replaceChildren(...(hits.length ? hits.map((x, i) => {
    const li = make('li'), t = make('span', '', x.name); li.id = 'find-' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false'); t.append(make('small', '', x.sub)); const dot = make('i', 'wl-dot ' + x.type); if (x.type === 'sea') dot.append(dagat.icon(x.spot.r.hayop)); li.append(dot, t);
    li.addEventListener('pointerdown', (e) => e.preventDefault()); li.addEventListener('click', () => choose(x)); return li;
  }) : [make('li', 'none', 'Nothing on this page matches. It covers seven utilities, so many towns aren’t here.')]));
  menu.hidden = false; field_.setAttribute('aria-expanded', 'true');
});
field_.addEventListener('keydown', (e) => {
  if (menu.hidden || !hits.length) { if (e.key === 'Escape') { field_.value = ''; shutMenu(); } return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); point((on + (e.key === 'ArrowDown' ? 1 : on < 0 ? 0 : -1) + hits.length) % hits.length); }
  else if (e.key === 'Enter') { e.preventDefault(); choose(hits[Math.max(0, on)]); }
  else if (e.key === 'Escape') { e.preventDefault(); shutMenu(); }
});
field_.addEventListener('blur', () => setTimeout(shutMenu, 120));
document.querySelector('.wl-find').addEventListener('submit', (e) => { e.preventDefault(); if (hits.length && !menu.hidden) choose(hits[0]); });

// ---- the section bar, shown once the island buttons scroll away
const bar = $('bar'), chips = $('bar-chips'), isle = $('bar-isle');
const SECTIONS = [['now', 'Water now'], ['map', 'Map'], ['mix', 'Where it goes'], ['dams', 'Dam levels'], ['panel', 'Today'], ['sea', 'Sea life'], ['g-supply', 'Who supplies it'], ['g-plans', 'New projects'], ['g-permits', 'Permits'], ['g-years', 'The years'], ['g-method', 'The estimate'], ['official', 'Sources']];
const jump = SECTIONS.filter(([id]) => $(id)).map(([id, text]) => { const b = make('button', '', text); b.type = 'button'; b.addEventListener('click', () => { const g = $(id); if (g.matches('details')) friendly.open(g); friendly.reveal(g); }); return {id, b}; });
chips.append(...jump.map((j) => j.b)); isle.addEventListener('change', () => { pickIsle(isle.value); letGo(); }); SET.push('bar-isle'); dash.draw('bar-isle', (el) => { el.value = state.isle; });
let ticking = false, here = null;
function spy() {
  ticking = false; const up = document.querySelector('.wl-isles').getBoundingClientRect().bottom < 0; bar.hidden = !up; if (!up) { here = null; return; }
  const now = jump.map((j) => [j, $(j.id).getBoundingClientRect()]).filter(([, r]) => r.height).sort((a, b) => a[1].top - b[1].top || a[1].left - b[1].left), past = now.filter(([, r]) => r.top <= 90 && r.bottom > 60), at = (past.at(-1) || now[0])[0];
  if (at === here) return; here = at; jump.forEach((j) => j === at ? j.b.setAttribute('aria-current', 'true') : j.b.removeAttribute('aria-current')); chips.scrollTo({left: at.b.offsetLeft - (chips.clientWidth - at.b.offsetWidth) / 2, behavior: calmly() ? 'auto' : 'smooth'});
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, {passive: true});
return {show, find, use, layer, search, open, TOWN, townText};
})();
