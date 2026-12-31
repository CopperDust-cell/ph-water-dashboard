// Everything the page shows: numbers, tables, map, charts and controls.
import {dash} from './dash.js';
import {GROUPS, USES} from './calc.js';

const f0 = d3.format(',.0f'), f1 = d3.format(',.1f'), f2 = d3.format(',.2f');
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
for (const [n, g] of [['i-luz', 'Luzon'], ['i-vis', 'Visayas'], ['i-min', 'Mindanao']]) put(n, 'island_year', (d) => f0(d.find((r) => r.island_group === g).year_mcm));
put('u-share', 'tapshare', (d) => f0(d) + '%');
const month = (m) => d3.utcFormat('%B %Y')(d3.utcParse('%Y-%m')(m));
put('mw-cms', 'allocation', (d) => f0(d[0].cms));
put('mw-month', 'allocation', (d) => month(d[0].month));
put('last-check', 'lastcheck', (d) => { const t = Date.parse(d[0].checked_at); return isFinite(t) ? new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Manila', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(new Date(t)) : null; });
put('last-dam', 'damnow', (d) => day(d3.max(d, (r) => r.date)));
const lastA = (d) => d.filter((r) => r.kind === 'reading').at(-1);
put('a-now', 'angatall', (d) => f1(lastA(d).level_m));
put('a-date', 'angatall', (d) => shortDay(lastA(d).date));

// tables
function cell(tr, text, cls) { const td = document.createElement('td'); td.textContent = text; if (cls) td.className = cls; tr.append(td); return td; }
function table(name, src, key, cells) {
  dash.draw(name, (tb) => tb.replaceChildren(...(rowsOf(src) || []).map((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = r[key]; cells(r).forEach((c, i) => cell(tr, c, i ? '' : 'wrap')); return tr;
  })));
}
table('out-rows', 'angatout', 'when', (r) => [r.when, day(r.date), f2(r.level_m), signed(r.gap_m, f2)]);
table('method-rows', 'method', 'figure', (r) => [r.figure, f1(r.estimate), '+' + f1(r.growth_pct) + '%', f1(r.miss_pct) + '%', f1(r.worst_pct) + '%']);
table('util-rows', 'utilities', 'utility', (r) => [r.utility, f1(r.billed_mcm)]);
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
  if (o.track) g.append('path').attr('d', barPath(0, 20, x(o.max), 14, 4)).style('fill', 'var(--cds-chart-grid)');
  g.append('path').attr('d', (d) => barPath(0, 20, Math.max(2, x(o.value(d))), 14, 4)).style('fill', o.color);
  g.append('text').attr('class', 'val').attr('y', 31.5).attr('x', (d) => (o.track ? x(o.max) : x(o.value(d))) + 8).text(o.text);
  g.append('rect').attr('width', W).attr('height', step).attr('fill', 'transparent')
    .on('pointerenter pointermove pointerdown', (e, d) => { const [px, py] = d3.pointer(e, el); tip.show(px, py - 8, o.name(d), o.tip(d)); }).on('pointerleave', (e) => tip.leave(e));
}
function grid(svg, y, ticks, l, r, fmt) {
  svg.selectAll('.gl').data(ticks).join('g').attr('transform', (d) => `translate(0,${y(d)})`).call((g) => {
    g.append('line').attr('x1', l).attr('x2', r).style('stroke', 'var(--cds-chart-grid)');
    g.append('text').attr('x', l - 6).attr('dy', '.32em').attr('text-anchor', 'end').text(fmt);
  });
}
const yy = (W) => (d) => W < 460 ? '’' + String(d).slice(2) : d;

// ---- what the wall is showing
const SLOTS = 288, LAST = 2026, LIVE = [], SET = [];
const state = {isle: 'all', use: null, dam: 'Angat', pick: 2026, ticks: new Set(), loss: {may: 20, mw: null}, plan: 'building', view: 'tap', lens: 'total', slot: 0, year: 2026, mode: 'clock', timer: null};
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
live('r-time', () => state.mode === 'clock' ? manila({hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}) : hhmm(state.slot));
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
dash.draw('tick', (el) => { const p = perSecond(); el.textContent = p == null ? '—' : f0(p * (Date.now() - born) / 1000); });
dash.draw('rate', (el) => { const p = perSecond(); el.textContent = p == null ? '—' : f0(p); });
SET.push('tick', 'rate');
setInterval(() => { if (!document.hidden && isDay()) dash.draw('tick'); }, still() ? 1000 : 100);
[1, 2, 3, 4, 5, 6, 7].forEach((n) => { SET.push('isle-' + n); dash.draw('isle-' + n, (el) => { el.textContent = n > 3 && state.isle === 'all' ? 'nationwide' : NAMES[state.isle]; }); });
live('x-share', (r) => { const t = state.view === 'tap' ? r.total : r[state.lens]; return t ? f0(100 * main(r) / t) + '%' : '—'; });
function putIsle(name, src, get) { SET.push(name); dash.draw(name, (el) => { const d = (rowsOf(src) || []).find((x) => (x.isle || x.island_group) === state.isle || x.island_group === NAMES[state.isle]); el.textContent = d ? get(d) : '—'; }); }
putIsle('t-year', 'island_year', (d) => f0(d.year_mcm));
putIsle('pl-now', 'project_totals', (d) => f0(d.now_ml));
putIsle('pl-bld', 'project_totals', (d) => f0(d.building_ml));
putIsle('pl-pro', 'project_totals', (d) => f0(d.proposed_ml));
put('ll-now', 'damnow', (d) => f1(d.find((x) => x.dam === 'Lake Lanao').level_m));
put('ll-date', 'damnow', (d) => shortDay(d.find((x) => x.dam === 'Lake Lanao').date));
live('t-may', (r) => state.view === 'tap' ? f0(r.maynilad) : '—');
live('t-mw', (r) => state.view === 'tap' ? f0(r.manilawater) : '—');
live('n-tap', (r) => state.view === 'now' ? f2(r.tap) : '—');
live('r-chg', (r) => { if (isDay()) return '—'; const p = rowsOf('years').find((d) => d.year === r.year - 1); return p ? signed(100 * (main(r) / main(p) - 1), f1) + '%' : '—'; });
live('r-stress', (r) => isDay() ? '—' : f1(r.stress_pct) + '%');
live('r-power', (r) => isDay() ? '—' : f1(state.isle === 'all' ? r.power : r[state.isle + '_total'] - r[state.isle + '_used']));
SET.push('n-year', 'mt-avg', 'uses', 'll-now', 'll-date', 'pk-ml', 'pk-n', 'pk-pct');
put('n-year', 'years', (d) => { const r = d.find((x) => x.year === LAST); return f1(state.isle === 'all' ? r[state.lens] : r[state.isle + '_' + state.lens]); });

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
function pickDam(name) { state.dam = name; keep(); controls(); DAM.forEach((n) => dash.draw(n)); dash.draw('map'); }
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
  hbars(el, rows, {max: Math.max(600, d3.max(rows, (d) => d.v)), valueWidth: 120, name: (d) => d.n, value: (d) => d.v, color: (d) => d.you ? 'var(--flow)' : '#5d7680', text: (d) => f0(d.v) + ' million litres',
    aria: 'Million litres a day: ' + rows.map((d) => d.n + ' ' + f0(d.v)).join(', '), tip: (d) => [[null, 'A day', f0(d.v) + ' million litres']]});
});
function drawLoss() { controls(); ['wi-may-v', 'wi-mw-v', 'wi-total', 'wi-people', 'wi-bars'].forEach((n) => dash.draw(n)); }

const plans = (rows) => rows.filter((r) => r.status === state.plan && (state.isle === 'all' || r.island_group === NAMES[state.isle]));
function controls() {
  // a part shows only when every condition it carries is met
  const now = {'data-view': state.view, 'data-only': state.lens, 'data-isle': state.isle, 'data-est': state.year === LAST ? 'yes' : 'no', 'data-use': state.use ? 'some' : 'none',
    'data-nh': dam() && dam().normal_high_m == null ? 'no' : 'yes', 'data-pick': ticked().length ? 'some' : 'none', 'data-pickest': state.pick === LAST ? 'yes' : 'no', 'data-wi': (([v]) => v == null || Math.abs(v) < .5 ? 'same' : v > 0 ? 'more' : 'less')([freed()])};
  each(Object.keys(now).map((a) => '[' + a + ']').join(), (p) => { p.hidden = Object.keys(now).some((a) => p.hasAttribute(a) && !p.getAttribute(a).split(' ').includes(now[a])); });
  each('[data-isle-pick]', (b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-isle-pick') === state.isle)));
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
  if (hash !== location.hash.slice(1)) history.replaceState(null, '', hash ? '#' + hash : location.pathname + location.search);
}
function restore() {
  const q = new URLSearchParams(location.hash.slice(1)), isle = Object.keys(NAMES).find((k) => NAMES[k].toLowerCase() === q.get('island')), year = Number(q.get('year'));
  state.isle = isle || 'all'; state.view = {'all-water': 'now', years: 'years'}[q.get('show')] || 'tap'; state.lens = q.get('without') === 'hydropower' ? 'used' : 'total';
  state.year = year >= 2015 && year < LAST ? Math.round(year) : LAST; state.mode = state.view === 'years' && state.year !== LAST ? 'hold' : 'clock'; state.dam = q.get('dam') || 'Angat';
}
restore();
addEventListener('hashchange', () => { stop(); restore(); go(); });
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
// ---- the menu that jumps to a section
function menu(open) { each('#menu', (b) => b.setAttribute('aria-expanded', String(open))); each('#menu-list', (l) => { l.hidden = !open; }); }
each('#menu', (b) => b.addEventListener('click', () => menu(b.getAttribute('aria-expanded') !== 'true')));
each('[data-go]', (b) => b.addEventListener('click', () => { menu(false); each('#' + b.getAttribute('data-go'), (p) => p.scrollIntoView({behavior: still() ? 'auto' : 'smooth', block: 'start'})); }));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.wl-bar')) menu(false); });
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
  lab.className = 'wl-pick'; box.type = 'checkbox'; box.checked = state.ticks.has(r.project); sm.textContent = r.kind + ', ' + r.island_group; txt.append(r.project, sm); lab.append(box, txt); cell(tr, '', 'wrap').append(lab);
  box.addEventListener('change', () => { if (box.checked) state.ticks.add(r.project); else state.ticks.delete(r.project); controls(); ['pk-ml', 'pk-n', 'pk-pct'].forEach((n) => dash.draw(n)); });
  cell(tr, r.ml_day % 1 ? f1(r.ml_day) : f0(r.ml_day)); linked(cell(tr, '', 'l wrap'), r.when, r.url); return tr;
})));
dash.draw('use-rows', (tb) => tb.replaceChildren(...(rowsOf('islanduse') || []).filter((r) => state.isle === 'all' || r.island_group === NAMES[state.isle]).map((r) => {
  const tr = document.createElement('tr'); tr.dataset.key = r.utility;
  const first = cell(tr, r.utility, 'wrap'), isl = document.createElement('small'); isl.textContent = r.island_group; first.append(isl);
  cell(tr, f0(r.ml_day)); cell(tr, f1(r.year_mcm)); linked(cell(tr, '', 'l wrap'), r.based_on, r.url); return tr;
})));

dash.draw('clock', {
  mount(el) {
    const tick = () => {
      el.textContent = manila({hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'});
      if (state.mode !== 'clock' || !isDay()) return;
      if (clockSlot() !== state.slot) { state.slot = clockSlot(); go(true); } else ['r-total', 'r-time', 'n-tap', 't-may', 't-mw', 'x-share'].forEach((n) => dash.draw(n));
    };
    tick();
    return {tick, id: setInterval(tick, 1000)};
  },
  update(el, made) { made.tick(); },
  unmount(el, made) { clearInterval(made.id); }
});
dash.draw('clock-date', (el) => { el.textContent = manila({weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'}).replace(',', ''); });

// ---- uses: each has its own shape as well as its own color
const TYPES = {Power: ['#c98500', d3.symbolSquare], Irrigation: ['#2fae7d', d3.symbolCircle], Municipal: ['#4a93e6', d3.symbolDiamond], Industrial: ['#9085e9', d3.symbolTriangle], Recreation: ['#e0679f', d3.symbolStar]};
dash.draw('uses', {
  mount: () => ({}),
  update(el) {
    const rows = (rowsOf('use_types') || []).filter((r) => r.isle === state.isle), max = d3.max(rows, (r) => r.m3s) || 1;
    if (dash.data('use_types').status === 'error') { el.textContent = 'This list’s data didn’t load.'; return; }
    d3.select(el).selectAll('button').data(rows, (r) => r.use).join((enter) => {
      const b = enter.append('button').attr('type', 'button').on('click', (e, r) => { state.use = state.use === r.use ? null : r.use; controls(); dash.draw('uses'); dash.draw('map'); });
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

// ---- dam chips and the tank
dash.draw('dam-chips', (el) => {
  const now = dam();
  d3.select(el).selectAll('button').data(damsHere(), (d) => d.dam).join((enter) => { const b = enter.append('button').attr('type', 'button').on('click', (e, d) => pickDam(d.dam)); b.append('i'); b.append('span').text((d) => d.dam); return b; })
    .attr('aria-pressed', (d) => String(now && d.dam === now.dam)).each(function (d) { d3.select(this).select('i').style('background', tone(d)); if (now && d.dam === now.dam) el.scrollLeft = this.offsetLeft - (el.clientWidth - this.offsetWidth) / 2; });
});
dash.draw('dam-gauge', {
  mount: () => ({}),
  update(el, made) {
    const d = dam(); if (!d || d.normal_high_m == null) { el.replaceChildren(); made.w = 0; return; }
    const W = Math.max(130, el.clientWidth), H = 220, T = W < 200 ? 70 : 104, top = 8, bot = H - 8, nh = d.normal_high_m, y = d3.scaleLinear([Math.min(nh - 35, d.level_m - 4), nh + 6], [bot, top]), first = made.w !== W;
    if (first) {
      el.replaceChildren(); made.w = W;
      const svg = svgIn(el, W, H, ''); made.svg = svg;
      svg.append('clipPath').attr('id', 'tank-clip').append('rect').attr('x', 1).attr('y', top).attr('width', T).attr('height', bot - top).attr('rx', 10);
      svg.append('rect').attr('x', 1).attr('y', top).attr('width', T).attr('height', bot - top).attr('rx', 10).style('fill', '#081014').style('stroke', '#3a5863').style('stroke-width', 1.5);
      made.water = svg.append('g').attr('clip-path', 'url(#tank-clip)').append('g').attr('transform', `translate(0,${bot})`);
      const wave = d3.range(0, T + 121, 5).map((x) => [x, 3 * Math.sin(x / 60 * 2 * Math.PI)]);
      made.water.append('path').attr('class', 'wl-wave').attr('d', d3.line()(wave) + `V${H * 2}H0Z`).style('fill', C.tap).style('fill-opacity', .8);
      made.lines = svg.append('g');
      made.num = svg.append('text').attr('class', 'val').attr('x', 1 + T / 2).attr('text-anchor', 'middle').style('font-size', T < 100 ? '15px' : '18px').style('font-weight', 600);
    }
    made.svg.attr('aria-label', d.dam + ' is at ' + f2(d.level_m) + ' metres, ' + f2(Math.abs(d.gap_m)) + ' metres ' + (d.gap_m < 0 ? 'below' : 'above') + ' its normal high level');
    const marks = [[nh, 'Normal high'], [nh - 10, '10 m below'], [nh - 20, '20 m below'], ...(d.dam === 'Angat' ? [[180, 'Minimum']] : [[nh - 30, '30 m below']])];
    made.lines.selectAll('g').data(marks).join((en) => { const g = en.append('g'); g.append('line'); g.append('text'); return g; }).attr('transform', ([v]) => `translate(0,${y(v)})`).each(function ([, t], i) {
      const g = d3.select(this); g.select('line').attr('x1', 1).attr('x2', T + 8).style('stroke', i ? 'var(--cds-chart-reference)' : 'var(--color-fg)').style('stroke-dasharray', i ? '2 4' : '5 3');
      g.select('text').attr('x', T + 12).attr('dy', '.34em').text(t).style('fill', i ? null : 'var(--color-fg)');
    });
    const go_ = (sel) => still() ? sel : sel.transition().duration(first ? 900 : 550).ease(d3.easeCubicOut);
    go_(made.water).attr('transform', `translate(0,${y(d.level_m)})`);
    made.num.attr('y', Math.min(bot - 10, y(d.level_m) + 30)).text(f1(d.level_m) + ' m');
  }
});

// ---- the map
const TINT = {L: '#24505f', V: '#2f6b6a', M: '#3a5470', O: '#28333a'}, LAND = {luz: 'L', vis: 'V', min: 'M'};
const BOX = {all: [[116.9, 4.9], [127.0, 19.0]], luz: [[119.4, 12.3], [124.6, 18.95]], vis: [[121.6, 8.75], [126.0, 12.8]], min: [[121.6, 5.3], [126.8, 10.05]]};
const PLACES = {
  luz: [['Laoag', 120.50, 18.2, 1], ['Manila', 120.86, 14.3, 1], ['Naga', 123.3, 13.72, 0], ['Tuguegarao', 121.83, 17.61, 0]],
  vis: [['Panay', 122.42, 11.28, 2], ['Negros', 122.72, 9.72, 2], ['Bohol', 124.2, 9.86, 2], ['Leyte', 124.93, 10.75, 0], ['Samar', 125.25, 11.98, 2]],
  min: [['Zamboanga', 122.18, 6.86, 0], ['Cagayan de Oro', 124.6, 8.42, 2], ['Butuan', 125.62, 9.05, 0], ['General Santos', 125.02, 6.32, 1]]
};
const SERVES = {'boracay-water': ['Boracay', 121.93, 11.97, 1], mcwd: ['Metro Cebu', 123.9, 10.33, 1], dcwd: ['Davao City', 125.6, 7.1, -1]};
const BESIDE = {Ambuklao: [1, -6], Binga: [1, 5], 'San Roque': [1, 1], Pantabangan: [1, 0], Magat: [1, 0], Angat: [1, -3], Ipo: [-1, -5], 'La Mesa': [-1, 8], Caliraya: [1, 5], 'Lake Lanao': [-1, 0], Pulangi: [1, 0]};
const HOME = (d) => d.lat > 12 ? 'luz' : 'min', ISLE = {Luzon: 'luz', Visayas: 'vis', Mindanao: 'min'};
const tone = (d) => d.gap_m == null ? '#8aa3ad' : d.gap_m >= -1 ? 'var(--near)' : d.gap_m >= -10 ? 'var(--mid)' : 'var(--far)';
const ISLAND = {L: 'luz', V: 'vis', M: 'min'}, partOf = ([g, c]) => g === 'O' ? (c[1] < 7.6 ? 'M' : 'L') : g;
function buildMap(el, from) {
  el.replaceChildren();
  const isle = state.isle, all = isle === 'all', use = state.use, W = Math.max(280, el.clientWidth), proj = d3.geoMercator().center([122.05, 12.25]).scale(1).translate([0, 0]);
  const [lo, hi] = BOX[isle], a = proj(lo), b = proj(hi), k = W / (b[0] - a[0]), H = Math.round((a[1] - b[1]) * k);
  proj.scale(k).translate([-a[0] * k, -b[1] * k]);
  const u = W < 460 ? 1 : Math.min(1.35, W / 460), dams = rowsOf('damnow') || [];
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'Map of ' + (all ? 'Luzon, Visayas and Mindanao' : NAMES[isle]) + (use ? ' with ' + use.toLowerCase() + ' water permits by region' : ' with dams. Metres from normal high level: ' + dams.filter((d) => all || HOME(d) === isle).map((d) => d.dam + ' ' + (d.gap_m == null ? 'not given' : d.gap_m)).join(', ')));
  svg.append('g').selectAll('path').data(window.PHGEO || []).join('path').attr('class', 'land').attr('d', ([, c]) => {
    let t = ''; for (let i = 0; i < c.length; i += 2) { const p = proj([c[i], c[i + 1]]); t += (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); } return t + 'Z';
  }).style('fill', ([g, c]) => { const at = partOf([g, c]); return all || at === LAND[isle] ? TINT[at] : TINT.O; }).style('stroke', '#081014').style('stroke-width', .6);
  const halo = (t, w) => t.style('paint-order', 'stroke').style('stroke', '#081014').style('stroke-width', w).style('stroke-linejoin', 'round').style('font-variant-numeric', 'tabular-nums');
  const pts = [], pin = (p, head, rows, name) => pts.push({p, head, rows, name}), spot = {};
  let ring = null;
  // with a use picked, a place name that a circle would cover is left out
  const spots = use ? (rowsOf('permits') || []).filter((d) => ISLE[d.island_group] === isle).map((d) => proj([d.lon, d.lat])) : [];
  const clear = ([n, lon, lat, side]) => { const [x, y] = proj([lon, lat]), w = n.length * 6.5 * u, x0 = x - [0, w, w / 2][side]; return !spots.some(([p, q]) => p > x0 - 30 * u && p < x0 + w + 30 * u && Math.abs(q - y) < 34 * u); };
  if (!all) halo(svg.append('g').selectAll('text').data(PLACES[isle].filter(clear)).join('text'), 3).attr('x', (d) => proj([d[1], d[2]])[0]).attr('y', (d) => proj([d[1], d[2]])[1])
    .attr('text-anchor', (d) => ['start', 'end', 'middle'][d[3]]).style('font-size', 12 * u + 'px').style('fill', 'var(--color-fg-muted)').text((d) => d[0]);
  if (use) {
    // where the permits for the picked use are
    const key = USES.find((x) => x[0] === use)[1], rows = (rowsOf('permits') || []).filter((d) => d[key] > 0 && (all || ISLE[d.island_group] === isle)), size = d3.scaleSqrt([0, d3.max(rowsOf('permits') || [], (d) => d[key] || 0)], [0, (all ? 26 : 34) * u]);
    const g = svg.append('g').selectAll('g').data([...rows].sort((x, y) => y[key] - x[key])).join('g').attr('transform', (d) => `translate(${proj([d.lon, d.lat])})`);
    g.append('circle').attr('r', (d) => Math.max(3, size(d[key]))).style('fill', TYPES[use][0]).style('fill-opacity', .72).style('stroke', '#081014').style('stroke-width', 1.4);
    halo(g.append('text'), 3).attr('text-anchor', 'middle').attr('dy', '.35em').style('font-size', 12 * u + 'px').style('font-weight', 600).attr('y', (d) => size(d[key]) > 13 * u ? 0 : -Math.max(3, size(d[key])) - 9 * u).text((d) => d[key] < 10 ? f1(d[key]) : f0(d[key]));
    rows.forEach((d) => pin(proj([d.lon, d.lat]), d.region, [[TYPES[use][0], use, f1(d[key]) + ' m³ a second']]));
  } else {
    const mine = (d) => all || HOME(d) === isle, shown = dams.filter(mine), at = (d) => proj([d.lon, d.lat]);
    svg.append('g').selectAll('circle').data([...shown].sort((x, y) => (y.gap_m == null ? 0 : y.gap_m) - (x.gap_m == null ? 0 : x.gap_m))).join('circle').attr('cx', (d) => at(d)[0]).attr('cy', (d) => at(d)[1]).attr('r', (all ? 5 : 6) * u).style('fill', tone).style('stroke', '#081014').style('stroke-width', 1.4);
    if (!all) halo(svg.append('g').selectAll('text').data(shown).join('text'), 3.5).attr('x', (d) => at(d)[0] + (BESIDE[d.dam] || [1])[0] * 13 * u).attr('y', (d) => at(d)[1] + ((BESIDE[d.dam] || [1, 0])[1] + 4) * u).attr('text-anchor', (d) => (BESIDE[d.dam] || [1])[0] > 0 ? 'start' : 'end')
      .style('font-size', 12.5 * u + 'px').text((d) => d.dam + (d.gap_m == null ? '' : ' ' + signed(d.gap_m, f1) + ' m'));
    const say = (d) => f2(d.level_m) + ' m' + (d.gap_m == null ? '' : ' (' + signed(d.gap_m, f1) + ')');
    shown.forEach((d) => { const near = shown.filter((q) => Math.hypot(at(q)[0] - at(d)[0], at(q)[1] - at(d)[1]) < (all ? 12 : 4) * u); pin(at(d), near.length > 1 ? 'Level, and against normal high' : d.dam, near.map((q) => [tone(q), near.length > 1 ? q.dam : 'Level', say(q)]).concat([[null, 'Read', day(d.date)]]), d.dam); spot[d.dam] = at(d); });
    ring = svg.append('circle').attr('r', 9.5 * u).style('fill', 'none').style('stroke', 'var(--color-fg)').style('stroke-width', 1.6);
    if (isle === 'vis' || isle === 'min') {
      const serve = (rowsOf('islanduse') || []).filter((r) => SERVES[r.id] && ISLE[r.island_group] === isle), g = svg.append('g').selectAll('g').data(serve).join('g').attr('transform', (d) => `translate(${proj([SERVES[d.id][1], SERVES[d.id][2]])})`);
      g.append('rect').attr('x', -5 * u).attr('y', -5 * u).attr('width', 10 * u).attr('height', 10 * u).attr('rx', 1.5).style('fill', 'var(--flow)').style('stroke', '#081014').style('stroke-width', 1.4);
      const t = halo(g.append('text'), 3.5).attr('text-anchor', (d) => SERVES[d.id][3] > 0 ? 'start' : 'end');
      t.append('tspan').attr('x', (d) => SERVES[d.id][3] * 10 * u).attr('y', -1 * u).style('font-size', 12.5 * u + 'px').text((d) => SERVES[d.id][0]);
      t.append('tspan').attr('x', (d) => SERVES[d.id][3] * 10 * u).attr('dy', 15 * u).style('font-size', 14 * u + 'px').style('font-weight', 600).text((d) => f0(d.ml_day) + ' ML a day');
      serve.forEach((d) => pin(proj([SERVES[d.id][1], SERVES[d.id][2]]), d.utility, [['var(--flow)', 'Now', f0(d.ml_day) + ' million litres a day'], [null, 'All of 2026:', f1(d.year_mcm) + ' million m³']]));
    }
  }
  let val = null;
  if (all) {
    const names = halo(svg.append('g').selectAll('text').data([{k: 'luz', n: 'Luzon', at: [122.75, 17.6]}, {k: 'vis', n: 'Visayas', at: [126.85, 13.45], end: 1}, {k: 'min', n: 'Mindanao', at: [122.35, 5.75]}])
      .join('text').attr('transform', (d) => `translate(${proj(d.at)})`).attr('text-anchor', (d) => d.end ? 'end' : 'start'), 3);
    names.append('tspan').attr('x', 0).style('font-size', 12.5 * u + 'px').style('fill', 'var(--color-fg-muted)').text((d) => d.n);
    val = names.append('tspan').attr('x', 0).attr('dy', 19 * u).style('font-size', 18 * u + 'px').style('font-weight', 600);
  }
  const tip = tipFor(el);
  svg.on('pointermove pointerdown', (e) => {
    const [x, y] = d3.pointer(e, svg.node()), f = el.clientWidth / W, far = (q) => Math.hypot(q.p[0] - x, q.p[1] - y), hit = d3.least(pts, far);
    if (!hit || far(hit) > 22) { tip.hide(); return; }
    tip.show(hit.p[0] * f, Math.min(hit.p[1] * f + 8, el.clientHeight - 110), hit.head, hit.rows);
  }).on('pointerleave', (e) => tip.leave(e)).on('click', (e) => {
    const [x, y] = d3.pointer(e, svg.node()), far = (q) => Math.hypot(q.p[0] - x, q.p[1] - y), hit = d3.least(pts, far);
    if (!all && hit && far(hit) <= 22) { if (hit.name) pickDam(hit.name); return; }
    // the island under the finger, or the nearest coast within reach
    let part = e.target.classList.contains('land') ? partOf(d3.select(e.target).datum()) : null, best = 30;
    if (!part) for (const [g, c] of window.PHGEO || []) for (let i = 0; i < c.length; i += 2) { const p = proj([c[i], c[i + 1]]), q = Math.hypot(p[0] - x, p[1] - y); if (q < best) { best = q; part = partOf([g, c]); } }
    if (part && ISLAND[part] !== state.isle) pickIsle(ISLAND[part]);
  });
  const marks = svg.selectChildren().filter((d, i) => i > 0);
  if (all) marks.style('pointer-events', 'none');
  if (from && from !== isle && !still()) {
    const p = proj(BOX[from][0]), q = proj(BOX[from][1]), mix = d3.interpolateArray([p[0], q[1], q[0] - p[0], p[1] - q[1]], [0, 0, W, H]);
    svg.attr('viewBox', mix(0).join(' ')).transition().duration(560).ease(d3.easeCubicInOut).attrTween('viewBox', () => (t) => mix(t).join(' '));
    marks.style('opacity', 0).transition().delay(400).duration(220).style('opacity', 1);
  }
  return {val, ring, spot};
}
LIVE.push('map');
dash.draw('map', {
  mount: () => ({m: null, key: ''}),
  update(el, made) {
    const key = [el.clientWidth, state.isle, state.use, JSON.stringify(rowsOf('damnow') || []), JSON.stringify(rowsOf('islanduse') || []), (rowsOf('permits') || []).length].join('|');
    if (!made.m || made.key !== key) { made.m = buildMap(el, made.isle); made.key = key; made.isle = state.isle; }
    if (made.m.ring) { const d = state.isle === 'vis' ? null : dam(), p = d && made.m.spot[d.dam]; made.m.ring.style('display', p && state.isle !== 'all' ? null : 'none'); if (p) made.m.ring.attr('cx', p[0]).attr('cy', p[1]); }
    const row = cur(), v = V();
    if (made.m.val) made.m.val.text((d) => row ? v.f(row[groupKey(d.k)]) + v.short : '—');
  }
});

// ---- the day or the years, with a playhead
LIVE.push('daychart');
dash.draw('daychart', {
  mount: () => ({k: null}),
  update(el, made) {
    const rows = rowsOf(V().src);
    if (!rows) { el.replaceChildren(); el.textContent = '—'; made.k = null; return; }
    const W = el.clientWidth, H = 170, m = {t: 24, r: 8, b: 20, l: 8}, now = isDay(), unit = V().unit, pos = (d) => now ? d.slot : d.year, key = [state.view, state.lens, state.isle, W, rows.length, main(rows[rows.length - 1])].join('|');
    if (made.k !== key) {
      el.replaceChildren();
      const last = rows[rows.length - 1], x = d3.scaleLinear([pos(rows[0]), pos(last)], [m.l + (now ? 0 : 8), W - m.r - (now ? 0 : 8)]), y = d3.scaleLinear([0, d3.max(rows, main)], [H - m.b, m.t]);
      const svg = svgIn(el, W, H, now ? 'Estimated water since midnight, reaching ' + f0(main(last)) + unit : 'Water taken by year in billion cubic metres: ' + rows.map((d) => d.year + ' ' + f1(main(d))).join(', '));
      let base = () => 0;
      layers().forEach(([k, color]) => {
        const b0 = base, top = (d) => b0(d) + k(d);
        svg.append('path').attr('d', d3.area().x((d) => x(pos(d))).y0((d) => y(b0(d))).y1((d) => y(top(d)))(rows)).style('fill', color).style('fill-opacity', .36); base = top;
      });
      const path = (set, dash_) => svg.append('path').attr('d', d3.line().x((d) => x(pos(d))).y((d) => y(main(d)))(set)).style('fill', 'none').style('stroke', 'var(--flow)').style('stroke-width', 2).style('stroke-dasharray', dash_ ? '5 4' : null);
      if (now) path(rows, true); else { path(rows.filter((d) => !d.estimated), false); path(rows.slice(-2), true); }
      svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--cds-chart-reference)');
      if (now) [0, 6, 12, 18, 24].forEach((h) => svg.append('text').attr('x', x(h * 12)).attr('y', H - 4).attr('text-anchor', h === 0 ? 'start' : h === 24 ? 'end' : 'middle').text(String(h).padStart(2, '0') + ':00'));
      else rows.forEach((d) => svg.append('text').attr('x', x(d.year)).attr('y', H - 4).attr('text-anchor', 'middle').text(yy(W)(d.year)));
      svg.append('text').attr('class', 'val').attr('x', W - m.r).attr('y', 14).attr('text-anchor', 'end').text(now ? 'By midnight, ' + f0(main(last)) + unit : f1(main(last)) + ' billion m³ in ' + last.year + (last.estimated ? ', estimated' : ''));
      const line = svg.append('line').attr('y1', m.t - 6).attr('y2', y(0)).style('stroke', 'var(--color-fg)').style('stroke-width', 1.2);
      const dot = svg.append('circle').attr('r', 5).style('fill', 'var(--color-fg)').style('stroke', 'var(--color-panel)').style('stroke-width', 2);
      svg.selectAll('text.val').raise();
      const pick = (e) => {
        const v = Math.round(x.invert(d3.pointer(e, svg.node())[0])); stop(); state.mode = 'hold';
        if (isDay()) state.slot = Math.max(0, Math.min(SLOTS - 1, v)); else { state.year = Math.max(2015, Math.min(LAST, v)); if (state.year === LAST) state.mode = 'clock'; }
        go();
      };
      svg.append('rect').attr('width', W).attr('height', H).attr('fill', 'transparent').style('cursor', 'pointer').on('pointerdown', pick).on('pointermove', (e) => { if (e.buttons) pick(e); });
      svg.style('touch-action', 'pan-y');
      Object.assign(made, {k: key, x, y, line, dot});
    }
    const r = cur(), px = made.x(now ? state.slot : state.year);
    made.line.attr('x1', px).attr('x2', px); made.dot.attr('cx', px).attr('cy', made.y(main(r)));
  }
});

LIVE.push('groupbars');
dash.draw('groupbars', (el) => {
  const r = cur(), v = V(), all = rowsOf(v.src); el.replaceChildren(); if (!r || !all) { el.textContent = '—'; return; }
  hbars(el, GROUPS.map(([n, k]) => ({n, v: r[groupKey(k)], share: 100 * r[groupKey(k)] / (main(r) || 1)})), {max: d3.max(all, (d) => d[groupKey('luz')]), valueWidth: 124, name: (d) => d.n, value: (d) => d.v, color: 'var(--flow)',
    text: (d) => v.f(d.v) + v.unit, aria: 'By island group:' + GROUPS.map(([n, k]) => ' ' + n + ' ' + v.f(r[groupKey(k)])).join(',') + v.unit, tip: (d) => [[null, 'Estimated', v.f(d.v) + v.unit], [null, 'Share', f0(d.share) + '%']]});
});

dash.draw('mixbar', (el) => {
  const g = rowsOf('water_sources');
  el.replaceChildren(...(g ? [['surface_pct', C.tap], ['ground_pct', C.power]] : []).map(([k, c]) => { const d = document.createElement('div'); d.style.width = g[0][k] + '%'; d.style.background = c; return d; }));
});

dash.draw('angatchart', (el) => {
  const rows = frame(el, 'angatall'); if (!rows) return;
  const seen = rows.filter((d) => d.kind === 'reading'), next = rows.find((d) => d.kind === 'forecast'), last = seen.at(-1), low = d3.least(seen, (d) => d.level_m);
  const W = el.clientWidth, H = 250, m = {t: 24, r: 10, b: 24, l: 30}, X = (d) => x(utc(d.date)), Y = (d) => y(d.level_m);
  const x = d3.scaleUtc([Date.UTC(2026, 0, 1), Math.max(Date.UTC(2027, 1, 4), utc(last.date))], [m.l, W - m.r]), y = d3.scaleLinear([145, 220], [H - m.b, m.t]);
  const svg = svgIn(el, W, H, 'Angat Dam level in metres: lowest ' + low.level_m + ' on ' + day(low.date) + ', latest ' + last.level_m + ' on ' + day(last.date)), tip = tipFor(el), jan = x(Date.UTC(2026, 0, 4));
  grid(svg, y, [150, 170, 190, 210], m.l, W - m.r, (d) => d);
  [[212, 'Normal high, 212 m', x(Date.UTC(2026, 4, 20)), 'middle', -6], [180, 'Minimum, 180 m', jan, 'start', 15], [160, 'Critical, 160 m', jan, 'start', 15]].forEach(([v, t, at, a, dy]) => {
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(v)).attr('y2', y(v)).style('stroke', 'var(--cds-chart-reference)').style('stroke-dasharray', '2 4');
    svg.append('text').attr('x', at).attr('y', y(v) + dy).attr('text-anchor', a).text(v === 180 && W < 400 ? 'Min. 180 m' : t);
  });
  const line = d3.line().x(X).y(Y);
  svg.append('path').attr('d', line(seen)).style('fill', 'none').style('stroke', C.tap).style('stroke-width', 2.2).style('stroke-linejoin', 'round');
  if (next) svg.append('path').attr('d', line([last, next])).style('fill', 'none').style('stroke', C.tap).style('stroke-width', 2).style('stroke-dasharray', '5 4');
  svg.append('g').selectAll('circle').data(rows).join('circle').attr('cx', X).attr('cy', Y).attr('r', (d) => d === last || d === low ? 5 : 3.2)
    .style('fill', (d) => d.kind === 'forecast' ? 'var(--color-panel)' : C.tap).style('stroke', (d) => d.kind === 'forecast' ? C.tap : 'var(--color-panel)').style('stroke-width', 1.6);
  svg.append('text').attr('class', 'val').attr('x', X(low) + 12).attr('y', Y(low) + 5).text(f2(low.level_m) + ' m, ' + shortDay(low.date));
  svg.append('text').attr('class', 'val').attr('x', X(last) + 6).attr('y', Y(last) - 10).attr('text-anchor', 'end').text(f1(last.level_m) + ' m, ' + shortDay(last.date));
  if (next) svg.append('text').attr('class', 'val').attr('x', X(next) + 4).attr('y', Y(next) + 20).attr('text-anchor', 'end').text(f1(next.level_m) + ' m forecast');
  svg.append('g').selectAll('text').data(d3.utcMonth.every(3).range(new Date(Date.UTC(2026, 0, 1)), x.domain()[1])).join('text').attr('x', (d) => x(d)).attr('y', H - 6).attr('text-anchor', (d, i) => i ? 'middle' : 'start').text((d) => d3.utcFormat(d.getUTCFullYear() === 2026 ? '%b' : '%b %Y')(d));
  svg.append('rect').attr('width', W).attr('height', H).attr('fill', 'transparent')
    .on('pointerenter pointermove pointerdown', (e) => { const px = d3.pointer(e, el)[0], d = d3.least(rows, (r) => Math.abs(X(r) - px)); tip.show(X(d), Math.min(Y(d) + 10, H - 90), day(d.date), [[C.tap, d.kind === 'forecast' ? 'Forecast' : 'Level', f2(d.level_m) + ' m'], [null, 'Source:', d.source]]); })
    .on('pointerleave', (e) => tip.leave(e));
});

dash.draw('lostbars', (el) => {
  const rows = frame(el, 'utilities'); if (!rows) return;
  hbars(el, rows, {max: 100, valueWidth: 62, track: true, name: (d) => d.utility, value: (d) => d.lost_pct, color: 'var(--flow)', text: (d) => f1(d.lost_pct) + '%',
    aria: 'Water lost or unbilled: ' + rows.map((d) => d.utility + ' ' + d.lost_pct + '%').join(', '), tip: (d) => [[null, 'Serves', d.zone], [null, 'Lost or unbilled', f1(d.lost_pct) + '%']]});
});

dash.draw('yearchart', (el) => {
  const rows = frame(el, 'years'); if (!rows) return;
  const W = el.clientWidth, H = 270, m = {t: 22, r: 2, b: 24, l: 32}, keys = ['power', 'direct', 'tap'];
  const x = d3.scaleBand(rows.map((d) => d.year), [m.l, W - m.r]).padding(.28), y = d3.scaleLinear([0, d3.max(rows, (d) => d.total)], [H - m.b, m.t]).nice(4);
  const svg = svgIn(el, W, H, 'Water taken by year in billion cubic metres: ' + rows.map((d) => d.year + ' ' + f1(d.total)).join(', ')), tip = tipFor(el), z = rows.find((d) => d.year === state.pick) || rows[rows.length - 1];
  svg.append('rect').attr('class', 'band').attr('x', x(z.year) - x.step() * .14).attr('width', x.step()).attr('y', 0).attr('height', H - 1).attr('rx', 5).style('fill', 'var(--flow)').style('fill-opacity', .16);
  grid(svg, y, y.ticks(4), m.l, W - m.r, (d) => d);
  svg.append('g').selectAll('text').data(rows).join('text').attr('x', (d) => x(d.year) + x.bandwidth() / 2).attr('y', H - 6).attr('text-anchor', 'middle').text((d) => yy(W)(d.year));
  d3.stack().keys(keys)(rows).forEach((s, i) => {
    svg.append('g').selectAll('rect').data(s).join('rect').attr('x', (d) => x(d.data.year)).attr('width', x.bandwidth()).attr('y', (d) => y(d[1]) + (i < 2 ? 2 : 0))
      .attr('height', (d) => Math.max(1, y(d[0]) - y(d[1]) - (i < 2 ? 2 : 0))).attr('rx', i === 2 ? 1 : 0).style('fill', C[keys[i]]).style('opacity', (d) => d.data.estimated ? .5 : 1);
  });
  svg.append('text').attr('class', 'val').attr('x', Math.max(m.l + 16, Math.min(W - 18, x(z.year) + x.bandwidth() / 2))).attr('y', y(z.total) - 7).attr('text-anchor', 'middle').text(f1(z.total));
  svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', (d) => x(d.year) - x.step() * .14).attr('width', x.step()).attr('height', H).attr('fill', 'transparent')
    .on('pointerenter pointermove pointerdown', (e, d) => tip.show(d3.pointer(e, el)[0], m.t, d.year + (d.estimated ? ' estimate: ' : ': ') + f1(d.total) + ' billion m³', keys.map((k) => [C[k], N[k], f1(d[k])]).reverse())).on('pointerleave', (e) => tip.leave(e)).on('click', (e, d) => pickYear(d.year)).style('cursor', 'pointer');
});

dash.draw('stresschart', (el) => {
  const rows = frame(el, 'years'); if (!rows) return;
  const W = el.clientWidth, H = 230, m = {t: 18, r: 20, b: 24, l: 38}, x = d3.scalePoint(rows.map((d) => d.year), [m.l + 8, W - m.r]), y = d3.scaleLinear([20, 35], [H - m.b, m.t]), z = rows.find((d) => d.year === state.pick) || rows[rows.length - 1];
  const svg = svgIn(el, W, H, 'Water stress in percent: ' + rows.map((d) => d.year + ' ' + d.stress_pct).join(', ')), tip = tipFor(el);
  svg.append('rect').attr('class', 'band').attr('x', x(z.year) - Math.min(18, x.step() / 2)).attr('width', Math.min(36, x.step())).attr('y', 0).attr('height', H - 1).attr('rx', 5).style('fill', 'var(--flow)').style('fill-opacity', .16);
  grid(svg, y, [20, 25, 30, 35], m.l, W - m.r + 8, (d) => d + '%');
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r + 8).attr('y1', y(25)).attr('y2', y(25)).style('stroke', 'var(--cds-chart-reference)');
  svg.append('text').attr('x', W - m.r + 8).attr('y', y(25) + 16).attr('text-anchor', 'end').text('Low stress starts at 25%');
  [[rows.filter((d) => !d.estimated), null], [rows.slice(-2), '5 4']].forEach(([set, dots]) => svg.append('path').attr('d', d3.line().x((d) => x(d.year)).y((d) => y(d.stress_pct))(set)).style('fill', 'none').style('stroke', 'var(--flow)').style('stroke-width', 2).style('stroke-dasharray', dots));
  svg.append('g').selectAll('text').data(rows).join('text').attr('x', (d) => x(d.year)).attr('y', H - 6).attr('text-anchor', 'middle').text((d) => yy(W)(d.year));
  svg.append('circle').attr('cx', x(z.year)).attr('cy', y(z.stress_pct)).attr('r', 4.5).style('fill', 'var(--color-panel)').style('stroke', 'var(--flow)').style('stroke-width', 2);
  svg.append('text').attr('class', 'val').attr('x', Math.max(m.l + 18, x(z.year))).attr('y', y(z.stress_pct) - 11).attr('text-anchor', 'middle').text(f1(z.stress_pct) + '%');
  svg.append('rect').attr('width', W).attr('height', H).attr('fill', 'transparent')
    .on('pointerenter pointermove pointerdown', (e) => { const px = d3.pointer(e, el)[0], d = d3.least(rows, (r) => Math.abs(x(r.year) - px)); tip.show(x(d.year), y(d.stress_pct) + 14, String(d.year), [[null, 'Water stress', f1(d.stress_pct) + '%'], [null, 'Withdrawn', f1(d.used) + ' billion m³, ' + d.used_is]]); })
    .on('pointerleave', (e) => tip.leave(e)).on('click', (e) => { const px = d3.pointer(e, el)[0]; pickYear(d3.least(rows, (r) => Math.abs(x(r.year) - px)).year); }).style('cursor', 'pointer');
});

dash.draw('whochart', (el) => {
  const all = frame(el, 'who'); if (!all) return;
  const rows = all.filter((d) => d.flow === 'own' && d.bcm_2026 != null).sort((a, b) => b.bcm_2026 - a.bcm_2026); if (!rows.length) return;
  hbars(el, rows, {max: rows[0].bcm_2026, valueWidth: 112, name: (d) => d.user, value: (d) => d.bcm_2026, color: (d) => d.key === 'power' ? C.power : d.key === 'piped' ? C.tap : C.direct,
    text: (d) => f1(d.bcm_2026) + ' (' + f0(d.share_2026_pct) + '%)', aria: 'Water taken in 2026, estimated, in billion cubic metres: ' + rows.map((d) => d.user + ' ' + f1(d.bcm_2026)).join(', '), tip: (d) => [[null, '2026 estimate', f1(d.bcm_2026) + ' billion m³'], [null, '2025', f1(d.bcm) + ' billion m³'], [null, '2024', f1(d.bcm_2024) + ' billion m³']]});
});
dash.draw('pipedchart', (el) => {
  const all = frame(el, 'who'); if (!all) return;
  const rows = all.filter((d) => d.flow === 'piped' && d.bcm_2026 != null).sort((a, b) => b.bcm_2026 - a.bcm_2026); if (!rows.length) return;
  hbars(el, rows, {max: rows[0].bcm_2026, valueWidth: 112, name: (d) => d.user, value: (d) => d.bcm_2026, color: 'var(--flow)', text: (d) => f2(d.bcm_2026) + ' (' + f1(d.share_pct) + '%)',
    aria: 'Piped water used in 2026, estimated, in billion cubic metres: ' + rows.map((d) => d.user + ' ' + f2(d.bcm_2026)).join(', '), tip: (d) => [[null, '2026 estimate', f2(d.bcm_2026) + ' billion m³'], [null, '2025', f2(d.bcm) + ' billion m³'], [null, '2024', f2(d.bcm_2024) + ' billion m³']]});
});
dash.draw('spendchart', (el) => {
  const rows = frame(el, 'years'); if (!rows) return;
  const W = el.clientWidth, H = 230, m = {t: 24, r: 2, b: 24, l: 32}, z = rows.find((d) => d.year === state.pick) || rows[rows.length - 1], x = d3.scaleBand(rows.map((d) => d.year), [m.l, W - m.r]).padding(.28), y = d3.scaleLinear([0, d3.max(rows, (d) => d.spending_php_bn)], [H - m.b, m.t]).nice(4);
  const svg = svgIn(el, W, H, 'Spending on water in billion pesos: ' + rows.map((d) => d.year + ' ' + d.spending_php_bn).join(', ')), tip = tipFor(el);
  svg.append('rect').attr('class', 'band').attr('x', x(z.year) - x.step() * .14).attr('width', x.step()).attr('y', 0).attr('height', H - 1).attr('rx', 5).style('fill', 'var(--flow)').style('fill-opacity', .16);
  grid(svg, y, y.ticks(4), m.l, W - m.r, (d) => d);
  svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', (d) => x(d.year)).attr('width', x.bandwidth()).attr('y', (d) => y(d.spending_php_bn)).attr('height', (d) => y(0) - y(d.spending_php_bn)).attr('rx', 2).style('fill', 'var(--flow)').style('opacity', (d) => d.estimated ? .5 : 1);
  svg.append('g').selectAll('text').data(rows).join('text').attr('x', (d) => x(d.year) + x.bandwidth() / 2).attr('y', H - 6).attr('text-anchor', 'middle').text((d) => yy(W)(d.year));
  svg.append('text').attr('class', 'val').attr('x', Math.max(m.l + 16, Math.min(W - 18, x(z.year) + x.bandwidth() / 2))).attr('y', y(z.spending_php_bn) - 7).attr('text-anchor', 'middle').text(f1(z.spending_php_bn));
  svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', (d) => x(d.year) - x.step() * .14).attr('width', x.step()).attr('height', H).attr('fill', 'transparent')
    .on('pointerenter pointermove pointerdown', (e, d) => tip.show(d3.pointer(e, el)[0], m.t, d.year + (d.estimated ? ' estimate' : ''), [[null, 'Spent', '₱' + f1(d.spending_php_bn) + ' billion']])).on('pointerleave', (e) => tip.leave(e)).on('click', (e, d) => pickYear(d.year)).style('cursor', 'pointer');
});

// your own bill
const field = (id) => { const i = document.querySelector(id); return i ? Number(i.value) : NaN; };
const litres = () => { const v = field('#in-m3'), n = field('#in-people'); return v >= 0 && n >= 1 && isFinite(v / n) ? v * 1000 / (365 / 12) / n : null; };
dash.draw('b-litres', (el) => { const l = litres(); el.textContent = l == null ? '—' : f0(l); });
dash.draw('b-scale', (el) => {
  const rows = frame(el, 'refs'); if (!rows) return;
  const l = litres(), a = rows[0].un_low_l, b = rows[0].un_high_l, W = el.clientWidth, H = 84, x = d3.scaleLinear([0, Math.max(300, (l || 0) * 1.1)], [0, W - 6]);
  const svg = svgIn(el, W, H, 'Your use of ' + (l == null ? 'unknown' : f0(l)) + ' litres against the UN range of ' + a + ' to ' + b);
  svg.append('rect').attr('y', 34).attr('width', W).attr('height', 14).attr('rx', 4).style('fill', 'var(--cds-chart-grid)');
  svg.append('rect').attr('x', x(a)).attr('y', 34).attr('width', x(b) - x(a)).attr('height', 14).style('fill', C.direct);
  svg.append('text').attr('x', x(a)).attr('y', 24).text('UN ' + a + ' to ' + b);
  svg.append('text').attr('x', 0).attr('y', 68).text('0'); svg.append('text').attr('x', W).attr('y', 68).attr('text-anchor', 'end').text(f0(x.domain()[1]) + ' litres');
  if (l == null) return;
  svg.append('line').attr('x1', x(l)).attr('x2', x(l)).attr('y1', 28).attr('y2', 54).style('stroke', 'var(--color-fg)').style('stroke-width', 3).style('stroke-linecap', 'round');
  svg.append('text').attr('class', 'val').attr('x', Math.max(14, Math.min(W - 14, x(l)))).attr('y', 70).attr('text-anchor', 'middle').text('You');
});
const redo = () => { dash.draw('b-litres'); dash.draw('b-scale'); };
for (const [a, b] of [['#in-m3', '#sl-m3'], ['#in-people', '#sl-people']]) for (const [from, to] of [[a, b], [b, a]]) each(from, (i) => i.addEventListener('input', () => { if (i.value !== '') each(to, (o) => { o.value = i.value; }); redo(); }));

dash.start();
