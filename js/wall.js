/* The top of the page: headline figures, the flick-through panel and the strip of short notes. Needs page.js. */
const wall = (() => {
const $ = (id) => document.getElementById(id), rows = (id) => rowsOf(id) || [], live = (name, fn) => { LIVE.push(name); dash.draw(name, fn); };

// ---- headline figures
live('fig-who', (el) => {
  const who = state.isle === 'all' ? 'The Philippines' : NAMES[state.isle];
  el.textContent = state.view === 'tap' ? 'Tap water supplied today by ' + (state.isle === 'all' ? 'the main utilities' : NAMES[state.isle] + '’s main utilities') : state.view === 'now' ? who + ' has taken today' : who + ' took in ' + state.year;
});
live('fig-tag', (el) => { const t = state.view === 'years' ? (state.year === LAST ? 'estimate' : '') : state.mode === 'clock' ? 'estimate' : 'estimate at ' + hhmm(state.slot), more = state.view !== 'tap' && state.lens === 'used' ? 'without hydropower' : ''; el.textContent = [t, more].filter(Boolean).join(', '); el.hidden = !el.textContent; el.className = 'fig-tag low'; });
live('fig-note', (el) => {
  const r = cur(), b = (t) => { const x = document.createElement('b'); x.textContent = t; return x; }; el.replaceChildren(); if (!r) return;
  const full = (rowsOf(V().src) || []).at(-1), i = state.isle;
  if (state.view === 'tap') {
    const part = {all: [['Maynilad', r.maynilad], ['Manila Water', r.manilawater], ['districts', r.district]], luz: [['Maynilad', r.maynilad_luz], ['Manila Water', r.manilawater_luz]], vis: [['Metro Cebu', r.district_vis], ['Boracay', r.manilawater_vis]], min: [['Davao City', r.district_min]]}[i];
    part.forEach(([n, v], k) => el.append((k ? ', ' : '') + n + ' ', b(f0(v)))); el.append('. By midnight: ', b('≈' + f0(main(full))), '.');
  } else if (state.view === 'now') { const y = rows('years').find((d) => d.year === LAST); if (i === 'all' && state.lens === 'total') el.append('Only ', b(f1(r.tap)), ' of that was piped by utilities. '); if (y) el.append('All of 2026: ', b('≈' + f1(main(y))), ' billion m³.'); }
  else { const p = rows('years').find((d) => d.year === r.year - 1); if (p) el.append(b(signed(100 * (main(r) / main(p) - 1), f1) + '%'), ' on the year before.'); else el.append('The first year on this page.'); }
});
// an everyday size for the big number: an Olympic pool holds 2.5 million litres
live('bawat', (el) => {
  const r = cur(); el.hidden = !r; if (!r) return; const pools = main(r) * {tap: 1e6, now: 1e9, years: 1e12}[state.view] / 2.5e6, box = document.createElement('span'), text = document.createElement('span'); box.className = 'fans';
  const s = d3.select(box).append('svg').attr('viewBox', '0 0 34 24').attr('aria-hidden', 'true'); s.append('path').attr('d', 'M2 15q4-4 7.500 0t7.500 0 7.500 0 7.500 0M2 21q4-4 7.500 0t7.500 0 7.500 0 7.500 0'); s.append('path').attr('d', 'M11 14V5a2.600 2.600 0 0 1 5.200 0M20 14V5a2.600 2.600 0 0 1 5.200 0M11 9h9');
  text.textContent = 'That would fill about ' + (pools >= 1e6 ? f1(pools / 1e6) + ' million' : f0(pools >= 1e4 ? Math.round(pools / 100) * 100 : pools)) + ' Olympic-size pools, at 2.5 million litres each.'; el.replaceChildren(box, text);
});
SET.push('fig-stress', 'fig-stress-note'); LIVE.push('fig-stress', 'fig-stress-note');
const stressRow = () => rows('years').find((d) => d.year === (isDay() ? LAST : state.year));
dash.draw('fig-stress', (el) => { const r = stressRow(); el.textContent = r ? (r.estimated ? '≈' : '') + f1(r.stress_pct) + '%' : '—'; });
dash.draw('fig-stress-note', (el) => { const r = stressRow(), p = rows('years').find((d) => d.year === 2025); el.textContent = !r ? '' : r.estimated ? 'of available fresh water, 2026 estimate. It was ' + f1(p.stress_pct) + '% in 2025.' : 'of available fresh water in ' + r.year + ', PSA says.'; });
dash.draw('fig-spark', (el) => {
  const d = rows('angatall').filter((r) => r.kind === 'reading'), W = el.clientWidth, H = 34; el.replaceChildren(); if (d.length < 2 || !W) return;
  const x = d3.scaleUtc(d3.extent(d, (r) => utc(r.date)), [2, W - 5]), y = d3.scaleLinear(d3.extent(d, (r) => r.level_m), [H - 4, 5]), z = d.at(-1);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Angat Dam level through 2026');
  svg.append('path').attr('d', d3.line().x((r) => x(utc(r.date))).y((r) => y(r.level_m))(d)).style('fill', 'none').style('stroke', '#8fe3f0').style('stroke-width', 1.5); svg.append('circle').attr('cx', x(utc(z.date))).attr('cy', y(z.level_m)).attr('r', 3.5).style('fill', '#fff');
});
const today = () => Date.parse(new Date().toLocaleDateString('en-CA', {timeZone: 'Asia/Manila'})), age = (date) => Math.round((today() - Date.parse(date)) / 864e5);
SET.push('old-dam');
dash.draw('old-dam', (el) => {
  const g = rows('damnow').filter((d) => state.isle === 'all' ? HOME(d) === 'luz' : HOME(d) === state.isle), newest = g.length ? d3.max(g, (d) => d.date) : null, n = newest ? age(newest) : 0; el.hidden = !(n > 2);
  el.textContent = n > 2 ? 'The newest dam readings for ' + (state.isle === 'min' ? 'Mindanao' : 'Luzon') + ' are ' + f0(n) + ' days old, so the levels may have changed.' : '';
});

// ---- sunrise and sunset in Manila, worked out from the date
function sunAt(rise) {
  const [d, m, y] = manila({day: '2-digit', month: '2-digit', year: 'numeric'}).split('/').map(Number), rad = Math.PI / 180, lat = 14.6, lon = 120.98, n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (n - 1 + .25);
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g)), dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad, min = 720 - 4 * (lon + (rise ? ha : -ha)) - eq + 480;
  return {min, text: String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(Math.floor(min % 60)).padStart(2, '0')};
}
live('sun', (el) => { const m = clockSlot() * 5, up = sunAt(true), down = sunAt(false); el.textContent = ' · ' + (m >= up.min && m < down.min ? 'sunset ' + down.text : 'sunrise ' + up.text); });

// ---- the panel: tabs, or swipe
const track = $('pn-track'), slides = [...track.children];
const tabs = slides.map((s) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s.dataset.tab; b.addEventListener('click', () => show(s)); return b; }); $('pn-tabs').append(...tabs);
const nameTab = () => { tabs[0].textContent = isDay() ? 'Today' : 'By year'; }; ['tap', 'now', 'years'].forEach((v) => $('view-' + v).addEventListener('click', nameTab)); nameTab();
const show = (s, quick) => track.scrollTo({left: s.offsetLeft - track.offsetLeft, behavior: quick || still() ? 'auto' : 'smooth'}), onNow = () => Math.max(0, tabs.findIndex((b) => b.getAttribute('aria-pressed') === 'true'));
const fit = () => { track.style.height = slides[onNow()].offsetHeight + 'px'; }; // as tall as the view on show
const mark = () => { const i = Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / (track.clientWidth + 12)))); tabs.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i))); fit(); };
track.addEventListener('scroll', () => requestAnimationFrame(mark), {passive: true}); mark();
let wide = 0; new ResizeObserver(() => { if (track.clientWidth === wide) return; const i = onNow(); wide = track.clientWidth; show(slides[i], true); }).observe(track);
const grown = new ResizeObserver(fit); slides.forEach((s) => grown.observe(s));

// ---- short notes
const extra = []; let at = 0, timer = null;
function notes() {
  const out = [], a = rows('damnow').find((d) => d.dam === 'Angat'), next = rows('angatall').find((r) => r.kind === 'forecast'), m = rows('allocation')[0], l = rows('lastcheck')[0], big = d3.greatest(rows('projects').filter((p) => p.status === 'building'), (p) => p.ml_day), day_ = (rowsOf('tapday') || []).at(-1), low = d3.least(rows('angatall').filter((r) => r.kind === 'reading'), (r) => r.level_m);
  if (a) out.push(['Angat', f2(a.level_m) + ' m on ' + shortDay(a.date) + (a.change_24h_m == null ? '' : a.change_24h_m === 0 ? ', the same as the day before' : ', ' + (a.change_24h_m > 0 ? 'up ' : 'down ') + f2(Math.abs(a.change_24h_m)) + ' m in 24 hours') + '.']);
  if (next) out.push(['Next', 'PAGASA expects Angat near ' + f1(next.level_m) + ' m by ' + shortDay(next.date) + '.']);
  if (day_) out.push(['Today', 'About ' + f0(day_.total) + ' million litres of tap water by midnight.']);
  if (m) out.push(['MWSS', 'May draw ' + f0(m.cms) + ' m³ a second from Angat since ' + month(m.month) + '.']);
  if (low) out.push([shortDay(low.date), 'Angat fell to ' + f2(low.level_m) + ' m, its lowest level on record.']);
  if (big) out.push(['Coming', big.project.replace(/ \(.*\)/, '') + ': ' + f0(big.ml_day) + ' million litres a day. Target: ' + big.when + '.']);
  if (l && isFinite(Date.parse(l.checked_at))) out.push(['Data', 'Last checked for new figures ' + new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Manila', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(new Date(l.checked_at)) + '.']);
  return [...extra, ...out];
}
// the strip stays as tall as its longest note, so the page below never moves
function roomy() { const p = $('tick-text'), b = $('tick-tag'), now = [b.textContent, p.textContent]; p.style.minHeight = ''; let most = 0; for (const [a, c] of notes()) { b.textContent = a; p.textContent = c; most = Math.max(most, p.offsetHeight); } [b.textContent, p.textContent] = now; p.style.minHeight = most + 'px'; }
const say = () => { const n = notes(); $('tick').hidden = !n.length; if (!n.length) return; at = (at + n.length) % n.length; $('tick-tag').textContent = n[at][0]; $('tick-text').textContent = n[at][1]; };
const run_ = (on) => { clearInterval(timer); timer = on ? setInterval(() => { if (!document.hidden && !$('tick').matches(':hover, :focus-within')) { at += 1; say(); } }, 8000) : null; $('tick-stop').textContent = on ? '❚❚' : '▶'; $('tick-stop').setAttribute('aria-label', on ? 'Pause the notes' : 'Play the notes'); };
$('tick-next').addEventListener('click', () => { at += 1; say(); }); $('tick-stop').addEventListener('click', () => run_(!timer)); dash.onData(() => { say(); roomy(); }); SET.push('tick'); dash.draw('tick', roomy); run_(!still());
return {show: (id) => show($(id)), note: (tag, text) => { extra.unshift([tag, text]); say(); roomy(); }, age};
})();
