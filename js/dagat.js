/* The sea: the lagoon behind the header, the animals in it, the "Life in the sea" section, the dam banner's water and the sea floor.
   Needs hayop.js, page.js, map.js, explore.js and friendly.js. Every fact below carries its source. */
const dagat = (() => {
const $ = (id) => document.getElementById(id), NS = 'http://www.w3.org/2000/svg', root = document.documentElement;
const fx = (n, v) => v.toFixed(n); // plain minus signs, as SVG needs
const svgEl = (tag, at = {}) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const dice = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
document.querySelectorAll('[data-hayop]').forEach((e) => e.setAttribute('d', hayop.icon[e.dataset.hayop]));

// ---- moving or still. It starts still for people who ask their device for less motion.
let moving = store('ph-water-still') === '1' ? false : store('ph-water-still') === '0' ? true : !still();
const stop = $('dagat-stop'), onMove = [];
function setMoving(on, save) { moving = on; root.classList.toggle('tigil', !on); stop.textContent = on ? '❚❚' : '▶'; stop.setAttribute('aria-pressed', String(!on)); stop.setAttribute('aria-label', on ? 'Stop the sea from moving' : 'Let the sea move'); if (save) store('ph-water-still', on ? '0' : '1'); if (on) onMove.forEach((f) => f()); }
stop.addEventListener('click', () => setMoving(!moving, true));
// run(box, frame) calls frame(seconds, step) while the box is on screen and the sea is moving
function run(box, frame) {
  let seen = false, ticking = false, last = 0, clock = 0;
  const go_ = (now) => { if (!seen || !moving || document.hidden) { ticking = false; return; } const d = Math.min(.05, (now - last) / 1000); last = now; clock += d; frame(clock, d); requestAnimationFrame(go_); };
  const wake = () => { if (ticking || !seen || !moving || document.hidden) return; ticking = true; last = performance.now(); requestAnimationFrame(go_); };
  new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; wake(); }).observe(box); document.addEventListener('visibilitychange', wake); onMove.push(wake); return wake;
}

// ---- the lagoon
const box = $('dagat'), head = $('top'), lane = $('lane'), floor = box.querySelector('.ilalim'), sea = box.querySelector('.langoy'), rings = svgEl('g'), low = svgEl('g'), high = svgEl('g'); sea.append(low, rings, high);
let W = 0, H = 0, room = [0, 0, 0, 0], wide = false;
const blob = (rnd, x, y, a, b, n = 11) => d3.line().curve(d3.curveCatmullRomClosed).digits(0)(d3.range(n).map((i) => { const t = i / n * 2 * Math.PI, k = .68 + rnd() * .5; return [x + Math.cos(t) * a * k, y + Math.sin(t) * b * k]; }));
function seabed() { // reef and sand patches, the same every time
  const rnd = dice(41), put = (d, fill, o) => floor.append(svgEl('path', {d, fill, opacity: o})); floor.replaceChildren(); const n = Math.round(W / 150) + 2;
  for (let i = 0; i < n; i++) put(blob(rnd, W * (i + rnd()) / n, H * (.25 + rnd() * .7), 60 + rnd() * 90, 22 + rnd() * 34), '#e9fff0', .2);
  const reef = (x, y, s) => { put(blob(rnd, x, y, 74 * s, 34 * s, 14), '#0a7f93', .34); put(blob(rnd, x + 8 * s, y + 4 * s, 50 * s, 22 * s, 12), '#086a80', .36); for (let i = 0; i < 16 * s; i++) { const t = rnd() * 6.28, q = Math.sqrt(rnd()), c = svgEl('circle', {cx: fx(0, x + Math.cos(t) * q * 52 * s), cy: fx(0, y + Math.sin(t) * q * 22 * s), r: fx(1, 2.5 + rnd() * 6 * s), fill: ['#ff9f86', '#ffc2a6', '#f3a6c0', '#f6d98a', '#b59ae8', '#2c9a8f'][Math.floor(rnd() * 6)], opacity: .8}); floor.append(c); } };
  if (wide) { reef(W * .47, H * .88, 1.5); reef(W * .985, H * .4, 1.3); reef(W * .72, H * .95, 1); } else { reef(W * .99, H * .3, 1); reef(W * .97, H * .9, .9); }
}
function size() {
  const b = head.getBoundingClientRect(), pg = box.parentNode.getBoundingClientRect(), l = lane.getBoundingClientRect(); W = Math.round(pg.width); H = Math.round(b.height); box.style.setProperty('--dagat-h', H + 'px'); wide = W >= 900;
  room = [l.left - pg.left, l.top - pg.top, l.right - pg.left, l.bottom - pg.top]; for (const s of [floor, sea]) s.setAttribute('viewBox', `0 0 ${W} ${H}`); seabed(); swimmers.forEach((s) => s.home());
}
// a swimmer heads for a point, turning as it goes, then picks another
function swimmer(name, layer, {scale, pace, deep}) {
  const art = hayop.draw(name), shade = svgEl('path', {d: hayop.icon[name], fill: '#033a4f', opacity: .2}), g = svgEl('g'); g.append(art.node); layer.append(shade, g); const rnd = Math.random;
  const s = {art, x: 0, y: 0, a: 0, v: pace, to: null, gone: false, rush: 0, k: 1, breath: 14,
    home() { const k = scale(); this.k = k; if (!this.to || this.x > W + 60) { this.x = room[0] + (room[2] - room[0]) * .42; this.y = d3.mean(this.band()); this.a = -.05; } this.next(); this.draw(); },
    band() { return [room[1] + 100 * this.k + 2, room[3] - 56 * this.k - 20]; }, // clear of the greeting and the hint
    next() { const m = 46 * this.k + 8, [x0, y0, x1, y1] = room, right = this.x < (x0 + x1) / 2; const [top, low_] = this.band(); this.to = [right ? x1 - m - rnd() * (x1 - x0) * .25 : x0 + m + rnd() * (x1 - x0) * .25, low_ > top ? top + rnd() * (low_ - top) : (top + low_) / 2]; },
    draw() { const turn = `rotate(${fx(1, this.a * 180 / Math.PI)})`, at = `translate(${fx(1, this.x)} ${fx(1, this.y)})`; g.setAttribute('transform', `${at} ${turn} scale(${fx(3, this.k * (1 + .07 * (this.up || 0)))})`); const f = 12 * this.k + 4; shade.setAttribute('transform', `translate(${fx(1, this.x + f)} ${fx(1, this.y + f * 1.7)}) ${turn} scale(${fx(3, this.k * art.size / 24)})`); },
    move(t, d) {
      const dx = this.to[0] - this.x, dy = this.to[1] - this.y, far = Math.hypot(dx, dy), want = Math.atan2(dy, dx); let turn = want - this.a; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.rush = Math.max(0, this.rush - d * .35);
      const agile = (deep ? .5 : 1) * (.85 + this.rush * 2); this.a += Math.max(-agile, Math.min(agile, turn * 1.4)) * d; const speed = pace * (wide ? 1.25 : 1) * (1 + 2.2 * this.rush) * (.55 + .45 * Math.cos(Math.min(1.5, Math.abs(turn)))); this.v += (speed - this.v) * Math.min(1, d * 2);
      this.x += Math.cos(this.a) * this.v * d; this.y += Math.sin(this.a) * this.v * d; if (far < 26 * this.k + 14) { this.rush = Math.min(this.rush, .1); this.next(); }
      if (!deep) { this.breath -= d; if (this.breath < 0) { this.breath = 26 + rnd() * 14; this.air = 2.6; } if (this.air > 0) { const was = this.air; this.air -= d; this.up = Math.sin(Math.PI * Math.max(0, this.air) / 2.6); if (was > 1.3 && this.air <= 1.3) ring(this.x + Math.cos(this.a) * 60 * this.k, this.y + Math.sin(this.a) * 60 * this.k, 26 * this.k); } else this.up = 0; } // it comes up to breathe
      art.step(t, Math.min(1, .25 + this.rush)); this.draw();
    }, drop() { g.remove(); shade.remove(); }};
  return s;
}
function ring(x, y, r) { for (const k of [0, 1]) { const c = svgEl('circle', {cx: x, cy: y, r: 4, fill: 'none', stroke: '#fff', 'stroke-width': 2}); rings.append(c); d3.select(c).style('opacity', .8).transition().delay(k * 220).duration(1300).ease(d3.easeCubicOut).attr('r', r + k * 8).style('opacity', 0).remove(); } }
const swimmers = [], pawikan = swimmer('pawikan', high, {scale: () => wide ? .78 : .5, pace: 24}); swimmers.push(pawikan);
// each island group brings its own animal, deeper down
const KASAMA = {luz: ['butanding', .62, .95, 17], vis: ['lawihan', .5, .8, 30], min: ['dugong', .56, .85, 15]}; let mate = null;
function company(isle) {
  if (mate && mate.isle === isle) return; if (mate) { swimmers.splice(swimmers.indexOf(mate), 1); mate.drop(); mate = null; } const k = KASAMA[isle]; if (!k) return;
  mate = swimmer(k[0], low, {scale: () => wide ? k[2] : k[1], pace: k[3], deep: true}); mate.isle = isle; swimmers.push(mate); if (W) { mate.home(); mate.x = room[2] - 20; mate.a = Math.PI; mate.to = [room[0] + 40, (room[1] + room[3]) / 2]; mate.draw(); }
}
SET.push('kasama'); dash.draw('kasama', () => company(state.isle));
run(box, (t, d) => swimmers.forEach((s) => s.move(t, d)));
new ResizeObserver(size).observe(head); size(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
const tip = $('lane-tip');
box.addEventListener('click', (e) => { const b = box.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, m = 30; if (!moving) setMoving(true, false); ring(x, y, 34); pawikan.to = [Math.max(m, Math.min(W - m, x)), Math.max(m, Math.min(H - m - 14, y))]; pawikan.rush = 1; tip.classList.add('wala'); });
// the light follows the clock in Manila
LIVE.push('araw'); dash.draw('araw', () => { const h = (isDay() ? state.slot : clockSlot()) / 12, part = h < 5 || h >= 18.5 ? 'gabi' : h < 6.5 || h >= 17 ? 'dapit' : 'araw'; for (const e of [box, head]) { e.classList.toggle('gabi', part === 'gabi'); e.classList.toggle('dapit', part === 'dapit'); } });

// ---- the banner fills with water to match Angat Dam: empty at 180 m, full at its normal high level
const LOW = 180;
SET.push('say-tubig'); dash.draw('say-tubig', (el) => { const s = friendly.levels(), d = s && !s.none && !s.old && s.d.dam === 'Angat' ? s.d : null; el.hidden = !d; $('say').classList.toggle('may-sukat', !!d); if (d) { const k = Math.max(0, Math.min(1, (d.level_m - LOW) / (d.normal_high_m - LOW))); el.style.setProperty('--taas', `calc((100% - 28px)*${fx(3, k)})`); } });

// ---- meet the animals
const HAYOP = {
  pawikan: {name: 'Pawikan', english: 'sea turtle', status: 'All five kinds found here are threatened with extinction.', facts: [
    ['Five of the world’s seven sea turtle species live in Philippine waters.', 'DENR', 'https://bmb.gov.ph/wp-content/uploads/2024/01/tb2020-05.pdf'],
    ['Green turtles made 14,220 nests in 2011 on Baguan, one of the Turtle Islands in Tawi-Tawi.', 'Inquirer', 'https://newsinfo.inquirer.net/?p=135529'],
    ['In Morong, Bataan, olive ridley turtles come ashore to nest for about five months, starting in October.', 'GMA News', 'https://www.gmanetwork.com/news/scitech/science/557186/turtles-vulnerable-start-to-life-on-bataan-coast/story/']],
    care: ['If you see one nesting', 'Stay at least 20 metres away. Don’t touch it, ride it or dig up the eggs.', 'Marine Wildlife Watch guide', 'https://www.philippinebeaches.org/?p=5707']},
  butanding: {name: 'Butanding', english: 'whale shark', status: 'The world’s largest fish, and endangered.', facts: [
    ['It feeds mainly on tiny plankton.', 'Inquirer', 'https://newsinfo.inquirer.net/?p=541063'],
    ['WWF has tracked them off Donsol, Sorsogon, since 2007. Its count had reached 771 by May 2025.', 'Inquirer, via Asia News Network', 'https://asianews.network/in-philippines-donsol-whale-shark-conservation-bears-fruit/'],
    ['Each one has its own pattern of spots, much like a fingerprint, so photos can tell them apart.', 'LAMAVE', 'https://lamave-rip.squarespace.com/s/Press-Release-LAMAVE-WWF-07Aug2018.pdf']]},
  lawihan: {name: 'Lawihan', english: 'thresher shark', status: 'Known for its long, whip-like tail.', facts: [
    ['Most mornings they rise to Monad and Kimud shoals, off Malapascua in northern Cebu.', 'Divers Alert Network', 'https://dan.org/?p=50334'],
    ['They come to be cleaned. Small fish called wrasses eat the parasites on their skin and gills.', 'Physics World', 'https://physicsworld.com/a/acoustic-tracking-shows-thresher-sharks-are-early-birds/'],
    ['Both shoals are marine protected areas.', 'Important Shark and Ray Areas', 'https://sharkrayareas.org/wp-content/uploads/isra-factsheets/09Asia/Monad-and-Kimud-Shoals-09Asia.pdf']]},
  dugong: {name: 'Dugong', english: 'sea cow', status: 'Critically endangered in the Philippines.', facts: [
    ['It’s against the law to hurt, hunt, sell or keep one. The dugong has been protected since 1991.', 'BusinessMirror', 'https://businessmirror.com.ph/2022/04/24/saving-the-mysterious-sea-cows/'],
    ['At least 12 were recorded off Malita, Davao Occidental, from 2008 to 2018.', 'GMA News', 'https://www.gmanetwork.com/news/balitambayan/talakayan/996902/pagkamatay-ng-mga-dugong-bakit-nagpapatuloy/story'],
    ['Pollution and garbage are among the threats there, a local forester says.', 'GMA News', 'https://www.gmanetwork.com/news/balitambayan/talakayan/996902/pagkamatay-ng-mga-dugong-bakit-nagpapatuloy/story']]}
};
const pickBox = $('sea-pick'), facts = $('sea-facts'), tank = $('sea-tank'), stage = tank.querySelector('svg'), make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const icon = (name) => { const s = svgEl('svg', {class: 'hay', viewBox: '-14 -13 28 26', 'aria-hidden': 'true'}); s.append(svgEl('path', {d: hayop.icon[name]})); return s; }, link = (text, url) => { const a = make('a', '', text); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };
let shown = null, art = null, where = null;
const buttons = Object.entries(HAYOP).map(([k, h]) => { const b = make('button'); b.type = 'button'; b.dataset.k = k; b.append(icon(k), h.name); b.addEventListener('click', () => meet(k)); return b; }); pickBox.append(...buttons);
function meet(name) {
  if (shown === name) return; shown = name; const h = HAYOP[name]; buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === name)));
  const h3 = make('h3', '', h.name + ' '), ul = make('ul'); h3.append(make('small', '', h.english)); ul.append(...h.facts.map(([t, src, url]) => { const li = make('li', '', t + ' '); li.append(link(src, url)); return li; })); const kids = [h3, make('p', 'lagay', h.status), ul];
  if (h.care) { const p = make('p', 'ingat'); p.append(make('b', '', h.care[0] + '. '), h.care[1] + ' ', link(h.care[2], h.care[3])); kids.push(p); }
  const acts = make('div', 'wl-ctl'), b = make('button', '', 'See it on the map'); b.type = 'button'; b.addEventListener('click', () => { const s = spots().find((x) => x.layer === 'sea' && x.r.hayop === name); if (s) explore.show(s); }); acts.append(b); kids.push(acts); facts.replaceChildren(...kids);
  stage.replaceChildren(); art = hayop.draw(name); stage.append(art.node); where = null; paint(1, 0);
}
function paint(t, d) { // it swims on the spot
  const w = tank.clientWidth, h = tank.clientHeight; if (!w || !art) return; const k = Math.min(w * .74 / art.size, h * .84 / {pawikan: 208, butanding: 160, lawihan: 120, dugong: 100}[shown]); if (d) art.step(t, .35);
  const mid = {pawikan: 4, butanding: -38, lawihan: -36, dugong: -18}[shown]; art.node.setAttribute('transform', `translate(${fx(1, w / 2 - mid * k + 7 * Math.sin(t * .5))} ${fx(1, h / 2 + 5 * Math.sin(t * .8))}) rotate(${fx(1, -5 + 3 * Math.sin(t * .4))}) scale(${fx(3, k)})`);
}
meet('pawikan'); run(tank, paint); new ResizeObserver(() => paint(1, 0)).observe(tank);

// ---- the section bar's pawikan shows how far down the page you are
const bar = $('bar'); let was = 0;
addEventListener('scroll', () => { const y = scrollY, all = document.documentElement.scrollHeight - innerHeight; if (Math.abs(y - was) > 6) { bar.style.setProperty('--harap', y > was ? 1 : -1); was = y; } bar.style.setProperty('--lalim', fx(4, Math.max(0, Math.min(1, y / Math.max(1, all))))); }, {passive: true});

// ---- the sea floor at the bottom
const sahig = $('sahig'); let sahigW = 0;
function reef() {
  const w = sahig.clientWidth; if (!w || w === sahigW) return; sahigW = w; const h = 130, rnd = dice(97), s = svgEl('svg', {width: w, height: h, viewBox: `0 0 ${w} ${h}`}), ground = (x) => h - 20 - 7 * Math.sin(x / 90) - 5 * Math.sin(x / 37 + 1);
  const sand = (up, fill) => s.append(svgEl('path', {fill, d: 'M0 ' + h + d3.range(0, w + 20, 20).map((x) => 'L' + x + ' ' + Math.round(ground(x) - up)).join('') + 'L' + w + ' ' + h + 'Z'}));
  const branch = (x, y, a, len, wd, c, out) => { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; out.push(`M${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}L${Math.round(x2 * 10) / 10} ${Math.round(y2 * 10) / 10}`); if (len > 9) for (const k of [-1, 1]) branch(x2, y2, a + k * (.3 + rnd() * .3), len * (.68 + rnd() * .14), wd, c, out); };
  const COLOR = ['#ff9f86', '#e77fa0', '#a98be0', '#f2c56b', '#4fc3b0'];
  sand(9, '#0b4266');
  for (let x = 12 + rnd() * 20; x < w; x += 46 + rnd() * 62) {
    const y = ground(x), c = COLOR[Math.floor(rnd() * 5)], kind = rnd();
    if (kind < .34) { const out = []; for (const a of [-2, -1.57, -1.14]) branch(x, y, a + (rnd() - .5) * .2, 20 + rnd() * 9, 5, c, out); s.append(svgEl('path', {d: out.join(''), stroke: c, 'stroke-width': 5, 'stroke-linecap': 'round', fill: 'none'})); }
    else if (kind < .56) { const r = 15 + rnd() * 12; s.append(svgEl('path', {d: `M${x - r} ${y + 4}a${r} ${r} 0 0 1 ${2 * r} 0z`, fill: c})); for (const q of [.35, .62, .86]) s.append(svgEl('path', {d: `M${x - r * q} ${y + 4}a${r * q} ${r * q} 0 0 1 ${2 * r * q} 0`, fill: 'none', stroke: '#04223c', 'stroke-opacity': .28, 'stroke-width': 2})); }
    else if (kind < .7) { const r = 24 + rnd() * 16, t = y - 24 - rnd() * 14; s.append(svgEl('path', {d: `M${x - 5} ${y + 5}L${x - 4} ${t + 4}Q${x - r} ${t + 2} ${x - r - 4} ${t - 5}Q${x} ${t - 12} ${x + r + 4} ${t - 5}Q${x + r} ${t + 2} ${x + 4} ${t + 4}L${x + 5} ${y + 5}Z`, fill: c})); }
    else for (let i = 0; i < 6; i++) { const gx = x + (i - 2.5) * 6, l = 26 + rnd() * 34, b = (rnd() - .5) * 14, e = svgEl('path', {class: 'damo', d: `M${gx - 2.4} ${y + 5}Q${gx - 2 + b} ${y - l * .5} ${gx + b * 1.4} ${y - l}Q${gx + 2 + b} ${y - l * .5} ${gx + 2.4} ${y + 5}Z`, fill: i % 2 ? '#3f9a6a' : '#2f7f62'}); e.style.animationDelay = -rnd() * 6 + 's'; s.append(e); }
  }
  sand(-5, '#c9b487'); sand(-11, '#b39c6f'); sahig.replaceChildren(s);
}
reef(); new ResizeObserver(reef).observe(sahig);
setMoving(moving);
return {HAYOP, meet: (name) => { meet(name); friendly.reveal($('sea')); }, icon};
})();
