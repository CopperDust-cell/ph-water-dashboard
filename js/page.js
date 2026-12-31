/* Numbers, tables, controls and what the page is showing. Needs d3, dash.js and calc.js.
   LIVE names are redrawn when the time, year or island changes, SET names only when the island or tab changes. */
const f0 = d3.format(',.0f'), f1 = d3.format(',.1f'), f2 = d3.format(',.2f'), fml = (v) => (v % 1 && v < 100 ? f1 : f0)(v);
const signed = (v, f) => { const s = f(Math.abs(v)); return (Number(s.replace(/,/g, '')) === 0 ? '' : v > 0 ? '+' : '−') + s; };
const utc = (s) => d3.utcParse('%Y-%m-%d')(s), day = (s) => d3.utcFormat('%-d %b %Y')(utc(s)), shortDay = (s) => d3.utcFormat('%-d %b')(utc(s));
const C = {power: 'var(--power)', direct: 'var(--direct)', tap: 'var(--tap)'}, N = {power: 'Hydropower and steam', direct: 'Taken directly', tap: 'Piped'};
const rowsOf = (id) => { const g = dash.data(id); return g.status === 'ok' && g.data && g.data.length ? g.data : null; };
function each(sel, fn) { document.querySelectorAll(sel).forEach(fn); }

// one printed value
function put(name, src, get) {
  dash.draw(name, (el) => {
    const g = dash.data(src); let v = null;
    if (g.status === 'ok') { try { v = get(g.data); } catch { v = null; } }
    el.textContent = v == null ? '—' : v;
  });
}
put('m-surf', 'water_sources', (d) => f1(d[0].surface_pct) + '%');
put('m-ground', 'water_sources', (d) => f1(d[0].ground_pct) + '%');
put('k-total', 'kpi', (d) => f1(d[0].total));
put('k-total-c', 'kpi', (d) => signed(d[0].total_chg_pct, f1) + '%');
put('k-used', 'kpi', (d) => f1(d[0].used));
put('k-used-c', 'kpi', (d) => signed(d[0].used_chg_pct, f1) + '%');
put('k-tap', 'kpi', (d) => f2(d[0].tap));
put('k-tap-c', 'kpi', (d) => signed(d[0].tap_chg_pct, f1) + '%');
put('k-spend', 'kpi', (d) => f1(d[0].spending_php_bn));
put('k-spend-c', 'kpi', (d) => signed(d[0].spend_chg_pct, f1) + '%');
put('w-fac', 'who', (d) => f0(d.find((r) => r.id === 'own-industry').change_pct) + '%');
put('n-lost', 'losses', (d) => f2(d.find((r) => r.year === 2025).lost_bcm));
put('n-lost16', 'losses', (d) => f2(d.find((r) => r.year === 2016).lost_bcm));
put('s-home', 'spend_sector', (d) => f1(d.find((r) => r.payer === 'Homes').y2025));
put('s-home24', 'spend_sector', (d) => f1(d.find((r) => r.payer === 'Homes').y2024));
put('un-lo', 'refs', (d) => d[0].un_low_l);
put('un-hi', 'refs', (d) => d[0].un_high_l);
put('b-avg', 'avgbill', (d) => f0(d));
put('mt-avg', 'forecast', (d) => f1(d[0].total_miss_pct) + '%');
put('u-share', 'tapshare', (d) => f0(d) + '%');
const month = (m) => d3.utcFormat('%B %Y')(d3.utcParse('%Y-%m')(m));
put('mw-cms', 'allocation', (d) => f0(d[0].cms));
put('mw-month', 'allocation', (d) => month(d[0].month));
put('last-check', 'lastcheck', (d) => { const t = Date.parse(d[0].checked_at); return isFinite(t) ? new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Manila', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(new Date(t)) : null; });
const lastA = (d) => d.filter((r) => r.kind === 'reading').at(-1);
put('a-now', 'angatall', (d) => f1(lastA(d).level_m));
put('a-date', 'angatall', (d) => shortDay(lastA(d).date));
put('a-gap', 'damnow', (d) => signed(d.find((r) => r.dam === 'Angat').gap_m, f1));

// tables
function cell(tr, text, cls) { const td = document.createElement('td'); td.textContent = text; if (cls) td.className = cls; tr.append(td); return td; }
function table(name, src, key, cells) {
  dash.draw(name, (tb) => tb.replaceChildren(...(rowsOf(src) || []).map((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = r[key]; cells(r).forEach((c, i) => cell(tr, c, i ? '' : 'wrap')); return tr;
  })));
}
table('out-rows', 'angatout', 'when', (r) => [r.when, day(r.date), f2(r.level_m), signed(r.gap_m, f2)]);
table('method-rows', 'method', 'figure', (r) => [r.figure, f1(r.estimate), '+' + f1(r.growth_pct) + '%', f1(r.miss_pct) + '%', f1(r.worst_pct) + '%']);
function linked(td, text, url) { if (/^https?:\/\//.test(url)) { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = text; td.append(a); } else td.append(text); }
dash.draw('alloc-rows', (tb) => tb.replaceChildren(...(rowsOf('allocation') || []).map((r) => {
  const tr = document.createElement('tr'); tr.dataset.key = r.month;
  cell(tr, d3.utcFormat('%b %Y')(d3.utcParse('%Y-%m')(r.month))); cell(tr, f0(r.cms)); cell(tr, f0(r.ml_day)); linked(cell(tr, '', 'l'), r.source, r.url); return tr;
})));
const peso = (v) => '₱' + (v < 100 ? f1 : f0)(v);
table('value-rows', 'valuechg', 'sector', (r) => [r.sector, peso(r.y2024), peso(r.y2025), signed(r.change_pct, f1) + '%']);
dash.draw('reading-rows', (tb) => {
  tb.replaceChildren(...(rowsOf('allreadings') || []).map((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = r.key;
    cell(tr, day(r.date)); cell(tr, r.dam, 'l'); cell(tr, f2(r.level_m));
    const td = cell(tr, '', 'l');
    if (/^https?:\/\//.test(r.url)) { const a = document.createElement('a'); a.href = r.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = r.source; td.append(a); } else td.append(r.source);
    return tr;
  }));
});

// chart helpers
function frame(el, src) {
  const rows = rowsOf(src); el.replaceChildren(); if (rows) return rows;
  const st = dash.data(src).status, p = document.createElement('p'); p.className = 'pg-lab';
  p.textContent = st === 'error' || st === 'missing' ? 'This chart’s data didn’t load.' : '—'; el.append(p); return null;
}
function tipFor(el) {
  const t = document.createElement('div'); let wait; t.className = 'pg-tip'; el.append(t);
  return {
    show(x, y, head, rows) {
      clearTimeout(wait);
      const h = document.createElement('div'); h.textContent = head; h.style.color = 'var(--color-fg)';
      t.replaceChildren(h, ...rows.map(([c, label, v]) => {
        const d = document.createElement('div'); if (c) { const i = document.createElement('i'); i.style.background = c; d.append(i); }
        d.append(label + ' ' + v); return d;
      }));
      const w = t.offsetWidth, W = el.clientWidth;
      t.style.left = Math.max(0, Math.min(W - w, x + 12 + w > W ? x - w - 12 : x + 12)) + 'px'; t.style.top = Math.max(0, y) + 'px'; t.style.visibility = 'visible';
    },
    hide() { t.style.visibility = 'hidden'; },
    leave(e) { clearTimeout(wait); if (e.pointerType === 'mouse') this.hide(); else wait = setTimeout(() => this.hide(), 4000); }
  };
}
const svgIn = (el, W, H, label) => d3.select(el).append('svg').attr('width', W).attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', label).style('touch-action', 'pan-y');
const barPath = (x, y, w, h, r) => { r = Math.min(r, w, h / 2); return `M${x},${y}h${w - r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - r)}z`; };
function hbars(el, rows, o) {
  const W = el.clientWidth, step = 46, H = rows.length * step, x = d3.scaleLinear([0, o.max], [0, Math.max(40, W - o.valueWidth)]);
  const svg = svgIn(el, W, H, o.aria), tip = tipFor(el);
  const g = svg.selectAll('g').data(rows).join('g').attr('transform', (d, i) => `translate(0,${i * step})`);
  g.append('text').attr('y', 13).text(o.name);
  if (o.track) g.append('path').attr('d', barPath(0, 20, x(o.max), 14, 4)).style('fill', 'var(--ui-chart-grid)');
  g.append('path').attr('d', (d) => barPath(0, 20, Math.max(2, x(o.value(d))), 14, 4)).style('fill', o.color);
  g.append('text').attr('class', 'val').attr('y', 31.5).attr('x', (d) => (o.track ? x(o.max) : x(o.value(d))) + 8).text(o.text);
  g.append('rect').attr('width', W).attr('height', step).attr('fill', 'transparent')
    .on('pointerenter pointermove pointerdown', (e, d) => { const [px, py] = d3.pointer(e, el); tip.show(px, py - 8, o.name(d), o.tip(d)); }).on('pointerleave', (e) => tip.leave(e));
}
function grid(svg, y, ticks, l, r, fmt) {
  svg.selectAll('.gl').data(ticks).join('g').attr('transform', (d) => `translate(0,${y(d)})`).call((g) => {
    g.append('line').attr('x1', l).attr('x2', r).style('stroke', 'var(--ui-chart-grid)');
    g.append('text').attr('x', l - 6).attr('dy', '.32em').attr('text-anchor', 'end').text(fmt);
  });
}
const yy = (W) => (d) => W < 460 ? '’' + String(d).slice(2) : d;

// ---- what the wall is showing
const SLOTS = 288, LAST = 2026, LIVE = [], SET = [];
const state = {isle: 'all', layer: 'dams', tone: null, status: null, spot: null, use: null, dam: 'Angat', pick: 2026, ticks: new Set(), loss: {may: 20, mw: null}, plan: 'building', view: 'tap', lens: 'total', slot: 0, year: 2026, mode: 'clock', timer: null};
const isDay = () => state.view !== 'years';
const VIEW = {
  tap: {src: 'tapday', f: f0, unit: ' million litres', short: ' ML', keys: [['maynilad', 'var(--may)'], ['manilawater', 'var(--mw)'], ['district', 'var(--dist)']]},
  now: {src: 'estimate', f: f1, unit: ' million m³', short: ' M m³'}, years: {src: 'years', f: f1, unit: ' billion m³', short: ' B m³'}
};
const V = () => VIEW[state.view], groupKey = (k) => state.view === 'tap' ? k : k + '_' + state.lens;
const main = (d) => state.isle !== 'all' ? d[groupKey(state.isle)] : state.view === 'tap' ? d.total : d[state.lens];
// what the day chart stacks: utilities for tap water, uses for all water
function layers() {
  const i = state.isle;
  if (state.view === 'tap') return V().keys.map(([k, c]) => [(d) => d[i === 'all' ? k : k + '_' + i], c]);
  if (i === 'all') return (state.lens === 'used' ? ['direct', 'tap'] : ['power', 'direct', 'tap']).map((k) => [(d) => d[k], C[k]]);
  const rest = [(d) => d[i + '_used'], C.direct];
  return state.lens === 'used' ? [rest] : [[(d) => d[i + '_total'] - d[i + '_used'], C.power], rest];
}
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAMES = {all: 'Nationwide', luz: 'Luzon', vis: 'Visayas', min: 'Mindanao'};
const manila = (o) => new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Manila', ...o}).format(new Date());
const hms = () => manila({hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'}).split(':').map(Number);
const exact = () => { const [h, m, s] = hms(); return (h * 3600 + m * 60 + s) / 300; };
const clockSlot = () => Math.floor(exact());
const hhmm = (s) => String(Math.floor(s / 12)).padStart(2, '0') + ':' + String(Math.floor(s % 12) * 5).padStart(2, '0');
state.slot = clockSlot();
// today's running totals at any moment, or a whole year's figures
function cur() {
  if (!isDay()) { const r = rowsOf('years'); return r ? r.find((d) => d.year === state.year) || null : null; }
  const r = rowsOf(V().src); if (!r) return null;
  const t = state.mode === 'clock' ? exact() : state.slot, full = r[SLOTS];
  return Object.fromEntries(Object.keys(full).map((k) => [k, full[k] * t / SLOTS]));
}
function live(name, get) { LIVE.push(name); dash.draw(name, (el) => { const r = cur(); el.textContent = r ? get(r) : '—'; }); }
live('r-year', () => state.year);
live('chip-year', () => state.year);
LIVE.push('r-total');
let shown = null, run = 0;
dash.draw('r-total', (el) => {
  const r = cur(); cancelAnimationFrame(run); if (!r) { el.textContent = '—'; return; }
  const to = main(r), f = V().f, kind = state.view + state.lens, from = shown && shown.kind === kind && shown.isle !== state.isle && !still() ? shown.v : null, t0 = performance.now();
  shown = {kind, isle: state.isle, v: to};
  if (from == null) { el.textContent = f(to); return; }
  const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 450)); el.textContent = f(from + (to - from) * d3.easeCubicOut(k)); if (k < 1) run = requestAnimationFrame(step); };
  run = requestAnimationFrame(step);
});
// how much has gone since the page was opened
const born = Date.now(), perSecond = () => { const g = isDay() && rowsOf(V().src); return g ? main(g[SLOTS]) * 1e6 / 86400 : null; };
dash.draw('count', (el) => { const p = perSecond(); el.textContent = p == null ? '—' : f0(p * (Date.now() - born) / 1000); });
dash.draw('rate', (el) => { const p = perSecond(); el.textContent = p == null ? '—' : f0(p); });
SET.push('count', 'rate');
setInterval(() => { if (!document.hidden && isDay()) dash.draw('count'); }, still() ? 1000 : 100);
[4, 5, 6, 7].forEach((n) => { SET.push('isle-' + n); dash.draw('isle-' + n, (el) => { el.textContent = n > 3 && state.isle === 'all' ? 'nationwide' : NAMES[state.isle]; }); });
live('x-share', (r) => { const t = state.view === 'tap' ? r.total : r[state.lens]; return t ? f0(100 * main(r) / t) + '%' : '—'; });
function putIsle(name, src, get) { SET.push(name); dash.draw(name, (el) => { const d = (rowsOf(src) || []).find((x) => (x.isle || x.island_group) === state.isle || x.island_group === NAMES[state.isle]); el.textContent = d ? get(d) : '—'; }); }
putIsle('t-year', 'island_year', (d) => f0(d.year_mcm));
putIsle('pl-now', 'project_totals', (d) => f0(d.now_ml));
putIsle('pl-bld', 'project_totals', (d) => f0(d.building_ml));
putIsle('pl-pro', 'project_totals', (d) => f0(d.proposed_ml));
put('ll-now', 'damnow', (d) => f1(d.find((x) => x.dam === 'Lake Lanao').level_m));
put('ll-date', 'damnow', (d) => shortDay(d.find((x) => x.dam === 'Lake Lanao').date));
live('r-power', (r) => isDay() ? '—' : f1(state.isle === 'all' ? r.power : r[state.isle + '_total'] - r[state.isle + '_used']));
SET.push('mt-avg', 'uses', 'll-now', 'll-date', 'pk-ml', 'pk-n', 'pk-pct');

// ---- the picked dam
const damsHere = () => (rowsOf('damnow') || []).filter((d) => state.isle === 'all' || HOME(d) === state.isle);
const dam = () => { const g = damsHere(); return g.find((d) => d.dam === state.dam) || g[0] || null; };
const DAM = ['dam-chips', 'dam-gauge', 'dm-name', 'dm-age', 'dm-level', 'dm-nh', 'dm-gap', 'dm-chg'];
SET.push(...DAM);
function putDam(name, get) { dash.draw(name, (el) => { const d = dam(); el.textContent = d ? get(d) : '—'; }); }
putDam('dm-name', (d) => d.dam);
putDam('dm-level', (d) => f2(d.level_m));
putDam('dm-nh', (d) => d.normal_high_m == null ? '—' : f2(d.normal_high_m));
putDam('dm-gap', (d) => d.gap_m == null ? '—' : signed(d.gap_m, f2));
putDam('dm-chg', (d) => d.change_24h_m == null ? 'Not given' : d.change_24h_m === 0 ? 'None' : signed(d.change_24h_m, f2) + ' m');
putDam('dm-age', (d) => {
  const n = Math.round((Date.parse(new Date().toLocaleDateString('en-CA', {timeZone: 'Asia/Manila'})) - Date.parse(d.date)) / 864e5);
  return day(d.date) + (n < 0 ? '' : n === 0 ? ', today' : n === 1 ? ', yesterday' : ', ' + n + ' days ago');
});
function pickDam(name) { state.dam = name; keep(); controls(); DAM.forEach((n) => dash.draw(n)); }
function pickIsle(k) { state.isle = k; go(); }

// ---- ticked projects, and what the loss sliders say
const ticked = () => (rowsOf('projects') || []).filter((r) => state.ticks.has(r.project) && (state.isle === 'all' || r.island_group === NAMES[state.isle]));
const sum = (rows) => rows.reduce((a, r) => a + r.ml_day, 0);
dash.draw('pk-ml', (el) => { const v = sum(ticked()); el.textContent = v % 1 ? f1(v) : f0(v); });
dash.draw('pk-n', (el) => { const n = ticked().length; el.textContent = n + (n === 1 ? ' project' : ' projects'); });
dash.draw('pk-pct', (el) => { const t = (rowsOf('project_totals') || []).find((x) => x.isle === state.isle), p = t && t.now_ml ? 100 * sum(ticked()) / t.now_ml : null; el.textContent = p == null ? '—' : (p < 10 ? f1 : f0)(p) + '%'; });
const LOSS = [['may', 'Maynilad'], ['mw', 'Manila Water']];
const lossOf = (k, u) => { const g = (rowsOf('losswater') || []).find((x) => x.utility === u); return g ? {...g, pct: state.loss[k] == null ? g.now_pct : state.loss[k]} : null; };
const freed = () => { const g = LOSS.map(([k, u]) => lossOf(k, u)); return g.every(Boolean) ? g.reduce((a, d) => a + d.put_in_ml * (d.now_pct - d.pct) / 100, 0) : null; };
const PCT = (v) => f1(v) + '%';
LOSS.forEach(([k, u]) => {
  dash.draw('wi-' + k + '-v', (el) => { const d = lossOf(k, u); el.textContent = d ? PCT(d.pct) : '—'; });
  dash.draw('wi-' + k + '-now', (el) => { const d = lossOf(k, u); el.textContent = d ? PCT(d.now_pct) : '—'; });
});
dash.draw('wi-total', (el) => { const v = freed(); el.textContent = v == null ? '—' : signed(v, f0); });
dash.draw('wi-people', (el) => { const v = freed(), g = rowsOf('refs'); if (v == null || !g) { el.textContent = '—'; return; } const n = v * 1e6 / g[0].un_high_l; el.textContent = n >= 1e6 ? f1(n / 1e6) + ' million' : f0(Math.round(n / 1000) * 1000); });
dash.draw('wi-bars', (el) => {
  const v = freed(), g = rowsOf('projects'); el.replaceChildren(); if (v == null || !g) { el.textContent = '—'; return; }
  const rows = [{n: 'Your change', v: Math.max(0, v), you: true}, ...g.filter((r) => r.status === 'building' && r.island_group === 'Luzon').sort((a, b) => b.ml_day - a.ml_day).slice(0, 2).map((r) => ({n: r.project + ', being built', v: r.ml_day}))];
  hbars(el, rows, {max: Math.max(600, d3.max(rows, (d) => d.v)), valueWidth: 120, name: (d) => d.n, value: (d) => d.v, color: (d) => d.you ? 'var(--flow)' : '#7ba5ab', text: (d) => f0(d.v) + ' ML',
    aria: 'Million litres a day: ' + rows.map((d) => d.n + ' ' + f0(d.v)).join(', '), tip: (d) => [[null, 'A day', f0(d.v) + ' million litres']]});
});
function tick(name, on) { if (on) state.ticks.add(name); else state.ticks.delete(name); controls(); ['pk-ml', 'pk-n', 'pk-pct', 'plan-rows'].forEach((n) => dash.draw(n)); }
function drawLoss() { controls(); ['wi-may-v', 'wi-mw-v', 'wi-total', 'wi-people', 'wi-bars'].forEach((n) => dash.draw(n)); }

const plans = (rows) => rows.filter((r) => r.status === state.plan && (state.isle === 'all' || r.island_group === NAMES[state.isle]));
function controls() {
  // a part shows only when every condition it carries is met
  const now = {'data-view': state.view, 'data-only': state.lens, 'data-isle': state.isle, 'data-est': state.year === LAST ? 'yes' : 'no', 'data-layer-note': state.layer,
    'data-nh': dam() && dam().normal_high_m == null ? 'no' : 'yes', 'data-pick': ticked().length ? 'some' : 'none', 'data-pickest': state.pick === LAST ? 'yes' : 'no', 'data-wi': (([v]) => v == null || Math.abs(v) < .5 ? 'same' : v > 0 ? 'more' : 'less')([freed()])};
  each(Object.keys(now).map((a) => '[' + a + ']').join(), (p) => { p.hidden = Object.keys(now).some((a) => p.hasAttribute(a) && !p.getAttribute(a).split(' ').includes(now[a])); });
  each('[data-isle-pick]', (b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-isle-pick') === state.isle)));
  each('[data-layer]', (b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-layer') === state.layer)));
  each('[data-plan]', (b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-plan') === state.plan)));
  const g = rowsOf('projects');
  each('[data-plan-empty]', (p) => { p.hidden = !g || plans(g).length > 0; });
  ['tap', 'now', 'years'].forEach((v) => each('#view-' + v, (b) => b.setAttribute('aria-pressed', String(state.view === v))));
  each('#slot', (i) => { i.value = state.slot; i.setAttribute('aria-valuetext', hhmm(state.slot)); });
  each('#yearslot', (i) => { i.value = state.year; i.setAttribute('aria-valuetext', String(state.year)); });
  each('#lens', (i) => { i.value = state.lens; });
  each('#yr-prev', (b) => { b.disabled = state.pick <= 2015; });
  each('#yr-next', (b) => { b.disabled = state.pick >= LAST; });
  each('#sync', (b) => b.setAttribute('aria-pressed', String(state.mode === 'clock')));
  each('#play', (b) => b.setAttribute('aria-pressed', String(state.mode === 'play')));
  each('#play .on', (s) => { s.hidden = state.mode === 'play'; });
  each('#play .off', (s) => { s.hidden = state.mode !== 'play'; });
}
// ---- the address holds the island, tab, year and dam, so a link opens the same view
function keep() {
  const q = new URLSearchParams();
  if (state.isle !== 'all') q.set('island', NAMES[state.isle].toLowerCase());
  if (state.view !== 'tap') q.set('show', state.view === 'now' ? 'all-water' : 'years');
  if (state.view === 'years' && state.year !== LAST) q.set('year', state.year);
  if (state.view !== 'tap' && state.lens === 'used') q.set('without', 'hydropower');
  if (state.dam !== 'Angat' && dam() && dam().dam === state.dam) q.set('dam', state.dam);
  const hash = String(q);
  if (!hash && location.hash && !/=/.test(location.hash)) return;
  if (hash !== location.hash.slice(1)) history.replaceState(null, '', hash ? '#' + hash : location.pathname + location.search);
}
function restore() {
  if (location.hash && !/=/.test(location.hash)) return;
  const q = new URLSearchParams(location.hash.slice(1)), isle = Object.keys(NAMES).find((k) => NAMES[k].toLowerCase() === q.get('island')), year = Number(q.get('year'));
  state.isle = isle || 'all'; state.view = {'all-water': 'now', years: 'years'}[q.get('show')] || 'tap'; state.lens = q.get('without') === 'hydropower' ? 'used' : 'total';
  state.year = year >= 2015 && year < LAST ? Math.round(year) : LAST; state.mode = state.view === 'years' && state.year !== LAST ? 'hold' : 'clock'; state.dam = q.get('dam') || 'Angat';
}
restore();
addEventListener('hashchange', () => { if (/=/.test(location.hash)) { stop(); restore(); go(); } }); // a plain #section link is friendly.js's
each('#share', (b) => b.addEventListener('click', async () => {
  const say = (id) => ['share-ok', 'share-no'].forEach((k) => each('#' + k, (p) => { p.hidden = k !== id; }));
  say(null);
  if (navigator.share) { try { await navigator.share({title: document.title, url: location.href}); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(location.href); say('share-ok'); } catch { say('share-no'); }
}));
function go(tick) { controls(); LIVE.forEach((n) => dash.draw(n)); if (!tick) SET.forEach((n) => dash.draw(n)); if (state.mode !== 'play') keep(); }
function stop() { clearInterval(state.timer); state.timer = null; }
function latest() { stop(); state.mode = 'clock'; state.slot = clockSlot(); state.year = LAST; go(); }
function view(v) { state.view = v; latest(); }
['tap', 'now', 'years'].forEach((v) => each('#view-' + v, (b) => b.addEventListener('click', () => view(v))));
each('#slot', (i) => i.addEventListener('input', () => { stop(); state.mode = 'hold'; state.slot = Number(i.value); go(); }));
each('#yearslot', (i) => i.addEventListener('input', () => { stop(); state.year = Number(i.value); state.mode = state.year === LAST ? 'clock' : 'hold'; go(); }));
each('#lens', (i) => i.addEventListener('change', () => { state.lens = i.value === 'used' ? 'used' : 'total'; go(); }));
each('#sync', (b) => b.addEventListener('click', latest));
each('[data-isle-pick]', (b) => b.addEventListener('click', () => pickIsle(b.getAttribute('data-isle-pick'))));
// ---- sliders, ticks and years
LOSS.forEach(([k]) => each('#wi-' + k, (i) => i.addEventListener('input', () => { state.loss[k] = Number(i.value); drawLoss(); })));
each('#wi-reset', (b) => b.addEventListener('click', () => { LOSS.forEach(([k, u]) => { state.loss[k] = null; const d = lossOf(k, u); if (d) each('#wi-' + k, (i) => { i.value = d.now_pct; }); }); drawLoss(); }));
each('#pk-clear', (b) => b.addEventListener('click', () => { state.ticks.clear(); go(); }));
const YEAR = ['yp-year', 'yp-total', 'yp-used', 'yp-tap', 'yp-stress', 'yp-spend', 'yearchart', 'stresschart', 'spendchart'];
function pickYear(y) { state.pick = Math.max(2015, Math.min(LAST, y)); controls(); YEAR.forEach((n) => dash.draw(n)); }
each('#yr-prev', (b) => b.addEventListener('click', () => pickYear(state.pick - 1)));
each('#yr-next', (b) => b.addEventListener('click', () => pickYear(state.pick + 1)));
const putYear = (name, get) => dash.draw(name, (el) => { const d = (rowsOf('years') || []).find((x) => x.year === state.pick); el.textContent = d ? get(d) : '—'; });
putYear('yp-year', (d) => d.year);
putYear('yp-total', (d) => f1(d.total));
putYear('yp-used', (d) => f1(d.used));
putYear('yp-tap', (d) => f2(d.tap));
putYear('yp-stress', (d) => f1(d.stress_pct) + '%');
putYear('yp-spend', (d) => f1(d.spending_php_bn));
each('[data-plan]', (b) => b.addEventListener('click', () => { state.plan = b.getAttribute('data-plan'); controls(); dash.draw('plan-rows'); }));
each('#play', (b) => b.addEventListener('click', () => {
  if (state.mode === 'play') { stop(); state.mode = 'hold'; go(); return; }
  stop(); state.mode = 'play';
  if (isDay()) { if (state.slot >= SLOTS - 1) state.slot = 0; } else if (state.year >= LAST) state.year = 2015;
  state.timer = setInterval(() => {
    if (isDay()) { if (state.slot >= SLOTS - 1) { stop(); state.mode = 'hold'; } else state.slot += 1; }
    else { state.year += 1; if (state.year >= LAST) { stop(); state.mode = 'clock'; } }
    go(true);
  }, isDay() ? 60 : 700);
  go();
}));
dash.onData(controls);

// ---- tables that follow the island switch
SET.push('use-rows', 'plan-rows');
dash.draw('plan-rows', (tb) => tb.replaceChildren(...plans(rowsOf('projects') || []).map((r) => {
  const tr = document.createElement('tr'); tr.dataset.key = r.project;
  const lab = document.createElement('label'), box = document.createElement('input'), txt = document.createElement('span'), sm = document.createElement('small');
  lab.className = 'wl-tickbox'; box.type = 'checkbox'; box.checked = state.ticks.has(r.project); sm.textContent = r.kind + ', ' + r.island_group; txt.append(r.project, sm); lab.append(box, txt); cell(tr, '', 'wrap').append(lab);
  box.addEventListener('change', () => tick(r.project, box.checked));
  cell(tr, r.ml_day % 1 ? f1(r.ml_day) : f0(r.ml_day)); linked(cell(tr, '', 'l wrap'), r.when, r.url); return tr;
})));
dash.draw('use-rows', (tb) => tb.replaceChildren(...(rowsOf('islanduse') || []).filter((r) => state.isle === 'all' || r.island_group === NAMES[state.isle]).map((r) => {
  const tr = document.createElement('tr'); tr.dataset.key = r.utility;
  const first = cell(tr, r.utility, 'wrap'), isl = document.createElement('small'); isl.textContent = r.island_group; first.append(isl);
  cell(tr, f0(r.ml_day)); cell(tr, f1(r.year_mcm)); linked(cell(tr, '', 'l wrap'), r.based_on, r.url); return tr;
})));

live('clock', () => !isDay() ? state.year : state.mode === 'clock' ? manila({hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}) : hhmm(state.slot));
// each second the running totals move on, and each five minutes everything does
setInterval(() => {
  if (document.hidden || state.mode !== 'clock' || !isDay()) return;
  if (clockSlot() !== state.slot) { state.slot = clockSlot(); go(true); } else ['clock', 'r-total', 'fig-note', 'x-share'].forEach((n) => dash.draw(n));
}, 1000);
dash.draw('clock-date', (el) => { el.textContent = manila({weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'}).replace(',', ''); });

// ---- uses: each has its own shape as well as its own color
const TYPES = {Power: ['#c98500', d3.symbolSquare], Irrigation: ['#2fae7d', d3.symbolCircle], Municipal: ['#4a90e2', d3.symbolDiamond], Industrial: ['#9180ea', d3.symbolTriangle], Recreation: ['#dc5a94', d3.symbolStar]};
dash.draw('uses', {
  mount: () => ({}),
  update(el) {
    const rows = (rowsOf('use_types') || []).filter((r) => r.isle === state.isle), max = d3.max(rows, (r) => r.m3s) || 1;
    if (dash.data('use_types').status === 'error') { el.textContent = 'This list’s data didn’t load.'; return; }
    d3.select(el).selectAll('button').data(rows, (r) => r.use).join((enter) => {
      const b = enter.append('button').attr('type', 'button').on('click', (e, r) => explore.use(r.use));
      b.append('svg').attr('width', 20).attr('height', 20).attr('viewBox', '-10 -10 20 20').attr('aria-hidden', 'true').append('path').attr('d', (r) => d3.symbol(TYPES[r.use][1], 130)()).style('fill', (r) => TYPES[r.use][0]);
      b.append('span').text((r) => r.use);
      b.append('span').append('span').attr('class', 'bar').style('display', 'block').style('background', (r) => TYPES[r.use][0]);
      const n = b.append('span').attr('class', 'num'); n.append('b'); n.append('small');
      return b;
    }).attr('aria-pressed', (r) => String(state.use === r.use)).each(function (r) {
      const b = d3.select(this);
      b.select('.bar').style('width', r.m3s ? Math.max(1.5, 100 * r.m3s / max) + '%' : '0');
      b.select('.num b').text(f0(r.m3s)); b.select('.num small').text(f1(r.share_pct) + '%');
    });
  }
});
