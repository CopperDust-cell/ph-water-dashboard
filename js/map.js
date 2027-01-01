/* The map: islands with dams, utilities, planned projects or water permits, and zoom. Needs page.js.
   explore.js sets mapView.onPick and uses mapView.fly, by and reset. */
const TINT = {L: '#3f7d55', V: '#4c8d5e', M: '#3b7453', O: '#2a5b62'}, LAND = {luz: 'L', vis: 'V', min: 'M'}, ISLAND = {L: 'luz', V: 'vis', M: 'min'}, ISLE = {Luzon: 'luz', Visayas: 'vis', Mindanao: 'min'};
const BOX = {all: [[116.9, 4.9], [127.0, 19.2]], luz: [[119.4, 12.2], [124.6, 19.2]], vis: [[121.6, 8.75], [126.0, 12.8]], min: [[121.6, 5.3], [126.8, 10.05]]};
const TOWNS = {
  luz: [['Laoag', 120.50, 18.2, 1], ['Naga', 123.3, 13.72, 0], ['Tuguegarao', 121.83, 17.61, 0]],
  vis: [['Panay', 122.42, 11.28, 2], ['Negros', 122.72, 9.72, 2], ['Bohol', 124.2, 9.86, 2], ['Leyte', 124.93, 10.75, 0], ['Samar', 125.25, 11.98, 2]],
  min: [['Zamboanga', 122.18, 6.86, 0], ['Cagayan de Oro', 124.6, 8.62, 2], ['Butuan', 125.62, 9.05, 0], ['General Santos', 125.02, 6.32, 1]]
};
// well-known places to meet sea animals, placed roughly. Facts about each animal are in dagat.js.
const PLACES = [
  ['pawikan', 'Morong, Bataan', 14.68, 120.2, 'luz', 'Olive ridley, green and hawksbill turtles nest here.', 'From October, for about five months', 'Daily Tribune', 'https://tribune.net.ph/2026/02/24/aboitizpower-partners-release-336-olive-ridley-hatchlings-in-morong-bataan'],
  ['pawikan', 'Apo Island, Negros Oriental', 9.07, 123.27, 'vis', 'Green turtles graze in the shallows beside a marine sanctuary.', null, 'The New York Times, in the NZ Herald', 'https://nzherald.co.nz/world/this-sea-turtle-sanctuary-has-survived-40-years-climate-change-may-kill-it/BDA5RPQVDBCLRM2TGK6JWGOXZE'],
  ['pawikan', 'Turtle Islands, Tawi-Tawi', 6.12, 118.3, 'min', 'A major nesting ground for green and hawksbill turtles in Southeast Asia.', null, 'DENR', 'https://denr.gov.ph/?p=5547'],
  ['butanding', 'Donsol, Sorsogon', 12.78, 123.55, 'luz', 'Whale sharks come here to feed on plankton.', 'December to May', 'VERA Files', 'https://verafiles.org/?p=11965'],
  ['lawihan', 'Malapascua, Cebu', 11.42, 123.98, 'vis', 'Thresher sharks visit two nearby shoals to be cleaned by small fish.', 'Most mornings', 'Divers Alert Network', 'https://dan.org/?p=50334'],
  ['dugong', 'Malita, Davao Occidental', 6.38, 125.72, 'min', 'One of five priority sites for protecting dugongs in the country.', null, 'BusinessMirror', 'https://businessmirror.com.ph/2022/04/24/saving-the-mysterious-sea-cows/']
].map(([hayop_, place, lat, lon, isle, what, when, source, url]) => ({hayop: hayop_, place, lat, lon, isle, what, when, source, url, title: {pawikan: 'Pawikan', butanding: 'Butanding', lawihan: 'Lawihan', dugong: 'Dugong'}[hayop_]}));
// roughly the middle of each utility's area
const SERVES = {maynilad: [14.46, 120.95], 'manila-water-east': [14.62, 121.13], 'laguna-water': [14.27, 121.09], 'clark-water': [15.19, 120.55], 'boracay-water': [11.97, 121.93], mcwd: [10.33, 123.9], dcwd: [7.1, 125.6]};
const SHORT = {mcwd: 'Metro Cebu', dcwd: 'Davao City', 'laguna-water': 'Laguna Water', 'clark-water': 'Clark Water', 'boracay-water': 'Boracay Water'};
const OWNER = {maynilad: 'var(--may)', manilawater: 'var(--mw)', district: 'var(--dist)'};
const TONES = [['near', 'Near or above normal high', 'var(--near)'], ['mid', '1 to 10 m below', 'var(--mid)'], ['far', 'Over 10 m below', 'var(--far)'], ['none', 'No normal level given', '#9fb6bb']];
const toneOf = (d) => d.gap_m == null ? 'none' : d.gap_m >= -1 ? 'near' : d.gap_m >= -10 ? 'mid' : 'far', tone = (d) => TONES.find((t) => t[0] === toneOf(d))[2];
const HOME = (d) => d.lat > 12 ? 'luz' : 'min', partOf = ([g, c]) => g === 'O' ? (c[1] < 7.6 ? 'M' : 'L') : g;
const calmly = still, mapView = {t: d3.zoomIdentity, onPick() {}};

// ---- everything that can be on the map: {layer, id, name, label, lat, lon, isle, r}
let spotsFrom = null, spotsAll = [];
function spots() {
  const src = ['damnow', 'islanduse', 'projects', 'permits'].map(rowsOf); if (src.some((s) => !s)) return [];
  if (spotsFrom && src.every((s, i) => s === spotsFrom[i])) return spotsAll;
  const [dams, taps, projects, permits] = src; spotsFrom = src;
  spotsAll = [
    ...dams.map((r) => ({layer: 'dams', id: r.dam, name: r.dam, label: r.dam + (r.gap_m == null ? '' : ' ' + signed(r.gap_m, f1) + ' m'), lat: r.lat, lon: r.lon, isle: HOME(r), size: r.dam === 'Angat' ? 1e4 : r.normal_high_m || 1, r})),
    ...taps.map((r) => ({layer: 'taps', id: r.id, name: r.utility, label: (SHORT[r.id] || r.utility) + ' ' + f0(r.ml_day) + ' ML', lat: SERVES[r.id][0], lon: SERVES[r.id][1], isle: ISLE[r.island_group], size: r.ml_day, r})),
    ...projects.map((r) => ({layer: 'projects', id: r.project, name: r.project, label: r.project.replace(/ \(.*\)$/, '') + ' ' + fml(r.ml_day) + ' ML', lat: r.lat, lon: r.lon, isle: ISLE[r.island_group], size: r.ml_day, r})),
    ...permits.map((r) => ({layer: 'permits', id: r.region, name: r.region, label: r.region, lat: r.lat, lon: r.lon, isle: ISLE[r.island_group], size: USES.reduce((a, [, k]) => a + (r[k] || 0), 0), r})),
    ...PLACES.map((r, i) => ({layer: 'sea', id: 'sea' + i, name: r.title + ', ' + r.place, label: r.title, lat: r.lat, lon: r.lon, isle: r.isle, size: 9 - i, r}))
  ];
  return spotsAll;
}
const permitOf = (s) => state.use ? s.r[USES.find((u) => u[0] === state.use)[1]] || 0 : s.size;
const onMap = (s) => s.lat != null && s.layer === state.layer && (s.layer !== 'dams' || !state.tone || toneOf(s.r) === state.tone) && (s.layer !== 'projects' || !state.status || s.r.status === state.status) && (s.layer !== 'permits' || permitOf(s) > 0);

function buildMap(el, old) {
  el.replaceChildren();
  const isle = state.isle, all = isle === 'all', W = Math.max(280, el.clientWidth), proj = d3.geoMercator().center([122.05, 12.25]).scale(1).translate([0, 0]);
  const [lo, hi] = state.layer === 'sea' && isle === 'min' ? [[117.3, 4.4], [127.8, 11.9]] : BOX[isle], a = proj(lo), b = proj(hi), k = W / (b[0] - a[0]), H = Math.round((a[1] - b[1]) * k); proj.scale(k).translate([-a[0] * k, -b[1] * k]);
  const u = (W < 460 ? 1 : Math.min(1.3, W / 460)) * (document.documentElement.classList.contains('big') ? 1.14 : 1), here = (s) => all || s.isle === isle, layer = state.layer;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img');
  const geo = svg.append('g').attr('class', 'wl-geo');
  const shore = ([, c]) => { let t = ''; for (let i = 0; i < c.length; i += 2) { const q = proj([c[i], c[i + 1]]); t += (i ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1); } return t + 'Z'; }, all_ = (window.PHGEO || []).map(shore).join('');
  for (const [w, o] of [[15, .1], [8, .2], [3.4, .6]]) geo.append('path').attr('class', 'baybay').attr('d', all_).style('fill', 'none').style('stroke', '#37c4c6').style('stroke-opacity', o).style('stroke-width', w); // shallow water along the coast
  geo.selectAll('path.land').data(window.PHGEO || []).join('path').attr('class', 'land').attr('d', shore)
    .style('fill', (d) => all || partOf(d) === LAND[isle] ? TINT[d[0] === 'O' ? 'O' : partOf(d)] : TINT.O).style('stroke', '#03203a').style('stroke-width', .6);
  const st = spots().filter((s) => s.layer === layer && s.lat != null).sort((x, y) => y.size - x.size), at = new Map(st.map((s) => [s, proj([s.lon, s.lat])]));
  svg.attr('aria-label', 'Map of ' + (all ? 'Luzon, Visayas and Mindanao' : NAMES[isle]) + ' with ' + {dams: 'dams, metres from normal high level: ', taps: 'water utilities, million litres a day: ', projects: 'planned water projects, million litres a day: ', permits: 'water permits by region: ', sea: 'places to meet sea animals: '}[layer] + st.filter(here).map((s) => s.label).join(', '));
  const top = Math.max(1, d3.max(spots().filter((s) => s.layer === 'permits'), (s) => s.size) || 1), disc = d3.scaleSqrt([0, top], [0, (all ? 27 : 36) * u]);
  const area = (s) => ({dams: () => (all ? 70 : 130), taps: () => 60 + s.size * (all ? .16 : .3), projects: () => 55 + Math.min(1200, s.size) * (all ? .2 : .35), permits: () => Math.PI * Math.max(3, disc(permitOf(s))) ** 2, sea: () => 420}[layer]()) * (layer === 'permits' ? 1 : u * u);
  const big_ = (all ? 1.02 : 1.3) * u, shape = (s) => layer === 'sea' ? hayop.icon[s.r.hayop] : d3.symbol({dams: d3.symbolCircle, taps: d3.symbolSquare, projects: d3.symbolDiamond, permits: d3.symbolCircle}[layer], area(s))(), hollow = (s) => layer === 'projects' && s.r.status === 'proposed';
  const ink = (s) => layer === 'sea' ? '#f2fbf9' : layer === 'dams' ? tone(s.r) : layer === 'taps' ? OWNER[s.r.owner] : layer === 'projects' ? 'var(--flow)' : state.use ? TYPES[state.use][0] : '#8fe3f0';
  const marks = svg.append('g').selectAll('path').data(st).join('path').attr('d', shape).style('fill', (s) => hollow(s) ? '#072c49' : ink(s)).style('fill-opacity', layer === 'permits' ? .72 : (s) => hollow(s) ? .7 : 1).style('stroke', (s) => hollow(s) ? ink(s) : '#03203a').style('stroke-width', (s) => hollow(s) ? 1.8 : 1.3);
  const halo = (t, w) => t.style('paint-order', 'stroke').style('stroke', '#03203a').style('stroke-width', w).style('stroke-linejoin', 'round').style('font-variant-numeric', 'tabular-nums');
  let val = null, names = null, towns = null;
  if (all) {
    names = halo(svg.append('g').selectAll('text').data([{k: 'luz', n: 'Luzon', at: [122.75, 17.6]}, {k: 'vis', n: 'Visayas', at: [126.85, 13.45], end: 1}, {k: 'min', n: 'Mindanao', at: [122.35, 5.75]}]).join('text').attr('class', 'wl-pickgrid').attr('text-anchor', (d) => d.end ? 'end' : 'start'), 3);
    names.append('tspan').attr('x', 0).style('font-size', 12.5 * u + 'px').style('fill', 'var(--color-fg-muted)').text((d) => d.n + ' ›');
    names.on('click', (e, d) => { e.stopPropagation(); pickIsle(d.k); });
    val = names.append('tspan').attr('x', 0).attr('dy', 19 * u).style('font-size', 18 * u + 'px').style('font-weight', 600);
  } else towns = halo(svg.append('g').style('pointer-events', 'none').selectAll('text').data(TOWNS[isle]).join('text'), 3).attr('text-anchor', (d) => ['start', 'end', 'middle'][d[3]]).style('font-size', 12 * u + 'px').style('fill', 'var(--color-fg-muted)').text((d) => d[0]);
  // ---- zoom: the land scales, while marks and names keep a readable size
  const tags = halo(svg.append('g').attr('class', 'wl-tags'), 3.5), ring = svg.append('circle').attr('class', 'wl-ring').style('display', 'none');
  const move = (t, q) => `translate(${t.applyX(q[0]).toFixed(1)},${t.applyY(q[1]).toFixed(1)})`, grow = (z) => layer === 'permits' ? Math.min(3, 1 + (z - 1) * .3) : Math.min(2, 1 + (z - 1) * .17);
  let t = d3.zoomIdentity; const picked = () => st.find((s) => state.spot && s.id === state.spot.id);
  const place = () => {
    const s = grow(t.k); geo.attr('transform', t); marks.attr('transform', (d) => move(t, at.get(d)) + ` scale(${(layer === 'sea' ? s * big_ : s).toFixed(2)})`);
    if (names) names.attr('transform', (d) => move(t, proj(d.at))); if (towns) towns.attr('transform', (d) => move(t, proj([d[1], d[2]])));
    tags.selectAll('text').attr('transform', (d) => move(t, at.get(d.s)));
    const p = picked(); ring.style('display', p ? null : 'none'); if (p) ring.attr('transform', move(t, at.get(p))).attr('r', 5 + Math.sqrt(area(p) / Math.PI) * s * 1.15);
    svg.style('cursor', t.k > 1.01 ? 'grab' : null).style('touch-action', t.k > 1.01 ? 'none' : 'pan-y'); mapView.t = t;
    document.getElementById('zoom-out').disabled = document.getElementById('zoom-all').disabled = t.k <= 1.01;
  };
  // Name what there is room for, on the right or the left, skipping any name that would touch another
  const nameThem = () => {
    const box = svg.node().getBoundingClientRect(), f = W / (box.width || W), used = [[0, 0, 52, t.k > 1.01 ? 156 : 56], ...(names ? names.nodes() : []).map((n) => { const r = n.getBoundingClientRect(); return [(r.left - box.left) * f - 4, (r.top - box.top) * f, (r.right - box.left) * f + 4, (r.bottom - box.top) * f]; })], out = [], p = picked(), size = (all ? 11 : 12) * u;
    const hit = (v) => used.some((o) => v[0] < o[2] && v[2] > o[0] && v[1] < o[3] && v[3] > o[1]), list = [...(p ? [p] : []), ...st.filter((s) => s !== p)].filter((s) => onMap(s) && here(s));
    if (layer !== 'permits') list.forEach((s) => { const [x, y] = t.apply(at.get(s)), r = Math.sqrt(area(s) / Math.PI) * grow(t.k); used.push([x - r, y - r, x + r, y + r]); });
    for (const s of list) {
      if (all && t.k < 1.6 && out.length >= (layer === 'permits' ? 12 : 6)) break;
      const [x, y] = t.apply(at.get(s)), r = Math.sqrt(area(s) / Math.PI) * grow(t.k), inside = layer === 'permits', text = inside ? (permitOf(s) < 10 ? f1 : f0)(permitOf(s)) : s.label, w = text.length * size * .56 + 4, h = size * .72;
      if (x < 0 || y < 6 || x > W || y > H - 4) continue;
      for (const side of inside ? [0] : [1, -1]) {
        const x0 = side > 0 ? x + r + 5 : side < 0 ? x - r - 5 - w : x - w / 2, y0 = inside && r < size ? y - r - size * .8 : y, v = [x0, y0 - h, x0 + w, y0 + h];
        if (x0 < 2 || v[2] > W - 2 || hit(v)) continue; used.push(v); out.push({s, text, side, dx: side * (r + 5), dy: y0 - y}); break;
      }
    }
    tags.selectAll('text').data(out, (d) => d.s.id).join('text').attr('text-anchor', (d) => d.side > 0 ? 'start' : d.side < 0 ? 'end' : 'middle').attr('dx', (d) => d.dx).attr('dy', (d) => d.dy + size * .35).style('font-size', size + 'px').style('font-weight', (d) => d.s === p || layer === 'permits' ? 600 : 500).text((d) => d.text).attr('transform', (d) => move(t, at.get(d.s)));
  };
  const edge = [[0, 0], [W, H]], most = all ? 16 : 9;
  const zoom = d3.zoom().scaleExtent([1, most]).extent(edge).translateExtent(edge)
    // One finger scrolls the page until the map is zoomed in. Wheel zoom needs Ctrl or Cmd.
    .filter((e) => e.type === 'wheel' ? e.ctrlKey || e.metaKey : e.type.startsWith('touch') ? e.touches.length > 1 || t.k > 1.01 : !e.button)
    .on('zoom', (e) => { t = e.transform; tip.hide(); place(); }).on('end', nameThem);
  const glide = (to, ms = 650) => (calmly() ? svg : svg.transition().duration(ms)).call(zoom.transform, zoom.constrain()(to, edge, edge)), center = (q, z) => glide(d3.zoomIdentity.translate(W / 2 - q[0] * z, H / 2 - q[1] * z).scale(z));
  Object.assign(mapView, {
    by: (f) => (calmly() ? svg : svg.transition().duration(250)).call(zoom.scaleBy, f), reset: () => glide(d3.zoomIdentity), refresh: () => { place(); nameThem(); },
    fly: (id) => { const s = st.find((x) => x.id === id); if (s) center(at.get(s), Math.max(t.k, all ? 5 : 2.6)); return !!s; }
  });
  const tip = tipFor(el), hitAt = (x, y, reach) => {
    const gap = (s) => { const q = t.apply(at.get(s)), r = layer === 'permits' ? Math.max(3, disc(permitOf(s))) * grow(t.k) : 0; return Math.max(0, Math.hypot(q[0] - x, q[1] - y) - r * .8); }, s = d3.least(st.filter(onMap), gap); return s && gap(s) <= reach ? s : null;
  };
  svg.on('pointermove', (e) => { // a mouse gets a preview; a tap or click opens the full card
    if (e.pointerType !== 'mouse' || e.buttons) return tip.hide();
    const [x, y] = d3.pointer(e, svg.node()), f = el.clientWidth / W, s = hitAt(x, y, 14); svg.style('cursor', s ? 'pointer' : t.k > 1.01 ? 'grab' : null); if (!s) return tip.hide();
    const q = t.apply(at.get(s)); tip.show(q[0] * f, q[1] * f + 8, s.name, [[ink(s), layer === 'dams' ? f2(s.r.level_m) + ' m' : layer === 'sea' ? s.r.what : layer === 'permits' ? f0(permitOf(s)) + ' m³ a second' : fml(s.size) + ' ML a day', ''], [null, 'Click for details', '']]);
  }).on('pointerleave', () => tip.hide());
  let last = 0, spot = [0, 0];
  svg.on('click', (e) => {
    const q = d3.pointer(e, svg.node()), twice = e.timeStamp - last < 350 && Math.hypot(q[0] - spot[0], q[1] - spot[1]) < 24; last = twice ? 0 : e.timeStamp; spot = q; tip.hide();
    if (twice) { (calmly() ? svg : svg.transition().duration(300)).call(zoom.scaleBy, 2, q); return; }
    const s = hitAt(q[0], q[1], matchMedia('(pointer: coarse)').matches ? 20 : 12); if (s) { mapView.onPick(s); return; }
    const land = e.target.classList.contains('land') && ISLAND[partOf(d3.select(e.target).datum())]; // tapping another island picks it
    if (land && land !== state.isle && t.k <= 1.01) pickIsle(land); else mapView.onPick(null);
  });
  svg.call(zoom).on('dblclick.zoom', null);
  const same = old && old.isle === isle && old.w === el.clientWidth, from = old && old.isle !== isle && !calmly() && BOX[old.isle];
  svg.call(zoom.transform, same ? mapView.t : d3.zoomIdentity);
  if (from) { // slide from the island group shown before
    const p = proj(from[0]), q = proj(from[1]), mix = d3.interpolateArray([p[0], q[1], q[0] - p[0], p[1] - q[1]], [0, 0, W, H]);
    svg.attr('viewBox', mix(0).join(' ')).transition('slide').duration(560).ease(d3.easeCubicInOut).attrTween('viewBox', () => (k) => mix(k).join(' ')).on('end', nameThem);
    svg.selectChildren('g').filter((d, i) => i > 0).style('opacity', 0).transition('slide').delay(400).duration(200).style('opacity', 1);
  }
  return {w: el.clientWidth, big: document.documentElement.classList.contains('big'), isle, layer, use: state.use, from: spotsFrom, marks, val, here};
}
LIVE.push('map');
dash.draw('map', {
  mount: () => ({m: null}),
  update(el, made) {
    spots(); const o = made.m, same = o && o.w === el.clientWidth && o.big === document.documentElement.classList.contains('big') && o.isle === state.isle && o.layer === state.layer && o.use === state.use && o.from === spotsFrom;
    if (!same) made.m = buildMap(el, o);
    const m = made.m, row = cur(), v = V(), key = [state.tone, state.status, state.spot && state.spot.id].join('|');
    if (m.key !== key) { m.key = key; m.marks.style('opacity', (s) => !onMap(s) ? .1 : m.here(s) ? 1 : .3); mapView.refresh(); }
    if (m.val) m.val.text((d) => row ? '≈' + v.f(row[groupKey(d.k)]) + v.short : '—');
  }
});
