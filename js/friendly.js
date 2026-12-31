/* Making the page easier to use: a plain answer at the top, word explanations, help, larger text, and the folding groups.
   Needs page.js, map.js, explore.js and wall.js. Other files call friendly.reveal(element) to open the group an element is in and scroll to it. */
const friendly = (() => {
const $ = (id) => document.getElementById(id), rows = (id) => rowsOf(id) || [];
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const live = (name, fn) => { LIVE.push(name); dash.draw(name, fn); }, set = (name, fn) => { SET.push(name); dash.draw(name, fn); };
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

// ---- the water used by each island group, on its button
document.querySelectorAll('[data-isle-pick]').forEach((b) => { const s = make('small', 'lv'); s.dataset.level = b.dataset.islePick; s.dataset.draw = 'level'; b.append(s); });
live('level', (el) => { const r = cur(), k = el.dataset.level; el.textContent = r ? '≈' + V().f(k === 'all' ? (state.view === 'tap' ? r.total : r[state.lens]) : r[groupKey(k)]) + {tap: ' ML', now: 'M m³', years: 'B m³'}[state.view] : ''; });

// ---- how full is the dam that matters most here? The cut-offs are this page's own. "Normal high level" in WORDS tells readers that.
function levels() {
  const g = rows('damnow'), isle = state.isle; if (!g.length) return null; if (isle === 'vis') return {none: true};
  const d = g.find((x) => x.dam === (isle === 'min' ? 'Pulangi' : 'Angat')), old = wall.age(d.date) > 3, low = d.dam === 'Angat' ? 180 : -1;
  return {d, old, isle, level: d.level_m < low ? 'critical' : d.gap_m >= -.05 ? 'full' : d.gap_m >= -10 ? 'fine' : 'low'};
}
set('plain', (el) => {
  const s = levels(), box = $('say'); box.hidden = !s; if (!s) return; box.className = 'say';
  if (s.none) { const c = rows('islanduse').find((r) => r.id === 'mcwd'); el.textContent = 'PAGASA’s list has no dam in Visayas, so this page can’t say how full the reservoirs there are.' + (c ? ' Metro Cebu needs about ' + f0(c.ml_day) + ' million litres a day, its water district says.' : ''); return; }
  const d = s.d, name = d.dam === 'Angat' ? 'Angat Dam' : d.dam, by = f1(Math.abs(d.gap_m)) + ' m ' + (d.gap_m >= 0 ? 'above' : 'below') + ' its normal high level';
  if (s.old) { box.classList.add('fine'); el.textContent = 'The newest reading found for ' + name + ' is from ' + day(d.date) + ', so this page can’t say how it is now. It was ' + by + ' then.'; return; }
  box.classList.add(s.level); const next = d.dam === 'Angat' && rows('angatall').find((r) => r.kind === 'forecast');
  el.textContent = {full: name + ' is full, at ' + by + '.', fine: name + ' is ' + by + ', which is a comfortable level.', low: name + ' is low, at ' + by + '.', critical: name + ' is below 180 m, its minimum operating level.'}[s.level]
    + (d.dam === 'Angat' ? ' It supplies more than 80% of Metro Manila’s raw water.' : '') + (next ? ' PAGASA expects about ' + f1(next.level_m) + ' m by ' + day(next.date) + '.' : '');
});
set('say-from', (el) => { const s = levels(); if (!s) { el.textContent = ''; return; } const r = s.d && rows('allreadings').find((x) => x.dam === s.d.dam && x.date === s.d.date);
  el.textContent = (s.d ? 'Based on the level for ' + day(s.d.date) + (r ? ', from ' + r.source.replace(/^Inquirer/, 'the Inquirer') : '') + '. ' : '') + 'A full dam doesn’t always mean full taps.';
});

// ---- words
const WORDS = {
  ml: ['Megalitre (ML)', 'One million litres, the same as 1,000 cubic metres. An Olympic-size pool holds about 2.5 ML.'],
  m3: ['Cubic metre (m³)', '1,000 litres. It’s the unit on your water bill, often written as “cu. m.”'],
  mcm: ['Million cubic metres', 'One billion litres. It’s used for a whole country’s water over a day, or a city’s over a year.'],
  bcm: ['Billion cubic metres', 'One trillion litres. It’s used for a whole country’s water over a year.'],
  cms: ['Cubic metres a second (m³/s)', 'How fast water flows. 1 m³ a second is 86.4 million litres a day.'],
  estimate: ['Estimated, not metered', 'No agency shares a live reading of water use that this page can load. The numbers come from utility reports and PSA’s yearly accounts, spread evenly through the day.'],
  nhwl: ['Normal high level', 'The level a dam reaches when it’s full in normal operation. It’s measured from sea level, so it isn’t the depth of the water. On this page, “full” means at or above it, “comfortable” means up to 10 m below, and “low” means more than that. These cut-offs are this page’s own, not official alerts.'],
  stress: ['Water stress', 'Fresh water taken, as a share of what’s available after rivers keep what they need. The FAO counts 25 to 50% as low stress.'],
  hydro: ['Without hydropower', 'Hydropower puts back the water it uses, so this view leaves it out, along with steam plants.'],
  lost: ['Lost or unbilled water', 'Water that leaks, is stolen, or is used but never billed. Engineers call it non-revenue water.'],
  raw: ['Raw water', 'Water from a river, lake or dam before it’s cleaned for drinking.'],
  permit: ['Water permit', 'Permission from the National Water Resources Board to take a set amount of water from a river, lake or well. It’s a limit, not what was actually used.'],
  desal: ['Desalination', 'Taking the salt out of seawater so people can use it.'],
  mwss: ['MWSS', 'The Metropolitan Waterworks and Sewerage System, the government agency in charge of Metro Manila’s water. Maynilad and Manila Water run the service under contracts with it.'],
  nwrb: ['NWRB', 'The National Water Resources Board. It gives out water permits and sets how much Angat water Metro Manila may draw.'],
  pagasa: ['PAGASA', 'The national weather bureau. It posts dam levels every day.'],
  psa: ['PSA', 'The Philippine Statistics Authority. Its Water Accounts say how much water the country takes each year.'],
  district: ['Water district', 'A local, government-owned utility that supplies a city or a group of towns, such as Metro Cebu or Davao City.']
};
const pop = $('word'); let asked = null;
function explain(b) {
  if (asked === b) { hide(); return; } asked = b; const [t, d] = WORDS[b.dataset.term]; $('word-name').textContent = t; $('word-text').textContent = d; pop.hidden = false; document.querySelectorAll('.term[aria-expanded=true]').forEach((x) => x.setAttribute('aria-expanded', 'false')); b.setAttribute('aria-expanded', 'true');
  if (innerWidth >= 700) { const r = b.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight; pop.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.left - 12)) + 'px'; pop.style.top = (r.bottom + 10 + h > innerHeight ? Math.max(10, r.top - h - 10) : r.bottom + 10) + 'px'; } else { pop.style.left = pop.style.top = ''; }
}
function hide(back) { if (!asked) return; const b = asked; asked = null; pop.hidden = true; b.setAttribute('aria-expanded', 'false'); if (back) b.focus({preventScroll: true}); }
document.querySelectorAll('.term').forEach((b) => { b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'word'); b.title = 'What does this mean?'; b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); explain(b); }); });
$('word-close').addEventListener('click', () => hide(true)); document.addEventListener('click', (e) => { if (asked && !pop.contains(e.target)) hide(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && asked) hide(true); }); addEventListener('scroll', () => { if (asked && innerWidth >= 700) hide(); }, {passive: true});
$('words').append(...Object.values(WORDS).sort((a, b) => a[0].localeCompare(b[0])).flatMap(([t, d]) => [make('dt', '', t), make('dd', '', d)]));

// ---- help, offered on a first visit
const help = $('help'), helpBtn = $('help-btn'), showHelp = (on) => { help.hidden = !on; helpBtn.setAttribute('aria-expanded', String(on)); };
const hello = $('hello'), known = () => { store('ph-water-helped', '1'); hello.hidden = true; }; hello.hidden = store('ph-water-helped') === '1';
$('hello-show').addEventListener('click', () => helpBtn.click()); $('hello-no').addEventListener('click', known);
helpBtn.addEventListener('click', () => { known(); showHelp(help.hidden); if (!help.hidden) { help.scrollIntoView({behavior: calmly() ? 'auto' : 'smooth', block: 'nearest'}); $('help-title').focus({preventScroll: true}); } });
$('help-ok').addEventListener('click', () => { showHelp(false); helpBtn.focus({preventScroll: true}); });

// ---- larger text
const size = (on) => { document.documentElement.classList.toggle('big', on); const b = $('big'), t = on ? 'Normal text size' : 'Larger text'; b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'A−' : 'A+'; b.setAttribute('aria-label', t); b.title = t; };
size(store('ph-water-big') === '1'); $('big').addEventListener('click', () => { const on = !document.documentElement.classList.contains('big'); size(on); store('ph-water-big', on ? '1' : '0'); dash.redraw(); });

// ---- folding groups
const groups = [...document.querySelectorAll('details.grp')], label = () => { $('grp-all').textContent = groups.every((g) => g.open) ? 'Close all' : 'Open all'; }, open = (g) => { if (g && !g.open) g.open = true; };
groups.forEach((g) => g.addEventListener('toggle', label));
$('grp-all').addEventListener('click', () => { const all = groups.every((g) => g.open); groups.forEach((g) => { g.open = !all; }); }); addEventListener('beforeprint', () => groups.forEach(open));
function reveal(el) {
  const g = el.closest('details.grp'); if (g && !g.open) { g.open = true; setTimeout(() => reveal(el), 90); return; } // let its charts draw first, so the page stops moving
  const s = el.closest('.pn-slide'); if (s) { wall.show(s.id); el = $('panel'); } el.scrollIntoView({behavior: calmly() ? 'auto' : 'smooth', block: 'start'}); settle(el); }
// if the page above grew while it scrolled, line the section up again, unless the reader has moved on
let touched = 0; ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((n) => addEventListener(n, () => { touched = performance.now(); }, {passive: true, capture: true}));
function settle(el) { const from = performance.now(); setTimeout(() => { const off = el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).scrollMarginTop); if (touched < from && Math.abs(off) > 12 && innerHeight + scrollY < document.documentElement.scrollHeight - 4) el.scrollIntoView({behavior: 'auto', block: 'start'}); }, 1200); }
const fromLink = () => { const el = location.hash.length > 1 && !/=/.test(location.hash) && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el && el.closest('.pg')) reveal(el); };
addEventListener('hashchange', fromLink); dash.onData(() => setTimeout(fromLink, 60));

// one line about what is inside each group
const where = () => state.isle === 'all' ? 'nationwide' : 'in ' + NAMES[state.isle], mine = (r) => state.isle === 'all' || r.island_group === NAMES[state.isle];
set('g1', (el) => { const u = rows('islanduse').filter(mine), n = u.length, t = d3.sum(u, (r) => r.ml_day); el.textContent = n ? (n === 1 ? u[0].utility + ' supplies' : n + ' utilities supply') + ' about ' + f0(t) + ' million litres a day ' + where() + '.' : ''; });
set('g2', (el) => { const t = rows('project_totals').find((r) => r.isle === state.isle); el.textContent = t ? (t.building_ml ? f0(t.building_ml) + ' million litres a day being built' : 'None found being built') + ' and ' + f0(t.proposed_ml) + ' proposed, ' + where() + '.' : ''; });
set('g3', (el) => { const t = d3.greatest(rows('use_types').filter((r) => r.isle === state.isle), (r) => r.m3s); el.textContent = t ? {Power: 'Power plants', Irrigation: 'Irrigation', Municipal: 'Towns and cities', Industrial: 'Industry', Recreation: 'Recreation'}[t.use] + (t.use === 'Power' ? ' hold' : ' holds') + ' the largest share ' + where() + ', ' + f0(t.share_pct) + '% of the water allowed.' : ''; });
set('g5', (el) => { const f = rows('forecast')[0]; el.textContent = f ? 'Tested on 2019 to 2025, the method missed the total by ' + f1(f.total_miss_pct) + '% on average.' : ''; });
// ---- a wide table gets a shadow at its edge while there is more to swipe to
const wide = new ResizeObserver((all) => all.forEach(({target}) => { const t = target.closest('.pg-tw'); t.classList.toggle('swipe', t.scrollWidth > t.clientWidth + 8); }));
document.querySelectorAll('.pg-tw').forEach((t) => { wide.observe(t); wide.observe(t.firstElementChild); });
return {reveal, open, levels, WORDS};
})();
