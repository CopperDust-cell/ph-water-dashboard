// A small data and drawing layer. It loads the JSON files, works out the calcs,
// and fills every element that has a data-draw name. No other library is needed for it.
const FILES = ['psa_years', 'psa_sectors', 'value_m3', 'spend_sector', 'losses', 'refs', 'dams_base', 'angat_history', 'utilities',
  'permits', 'water_sources', 'utility_use', 'mwss_allocation', 'utility_pattern', 'projects'];
// data/latest.json holds the parts that change often, one list for each name
const LATEST = ['dams_new', 'angat_daily', 'forecast_new', 'utility_new', 'allocation_new', 'lastcheck'];

const raw = new Map(), calcs = new Map(), worked = new Map(), drawers = new Map(), listeners = [];
const mounted = new WeakMap(), stale = new WeakSet();
let ready = false;

function data(id) {
  if (raw.has(id)) return raw.get(id);
  if (!calcs.has(id)) return {status: ready ? 'missing' : 'loading', data: null};
  if (!ready) return {status: 'loading', data: null};
  if (!worked.has(id)) {
    const c = calcs.get(id), inputs = c.inputs.map(data);
    let out = {status: 'error', data: null};
    if (inputs.every((i) => i.status === 'ok')) {
      try { out = {status: 'ok', data: c.fn(...inputs.map((i) => i.data))}; } catch (e) { console.error('calc ' + id, e); }
    }
    worked.set(id, out);
  }
  return worked.get(id);
}

function paint(el, drawer) {
  if (el.closest('[hidden]')) { stale.add(el); return; }
  stale.delete(el);
  try {
    if (typeof drawer === 'function') { drawer(el); return; }
    if (!mounted.has(el)) { el.replaceChildren(); mounted.set(el, drawer.mount(el) || {}); }
    drawer.update(el, mounted.get(el));
  } catch (e) { console.error('draw ' + el.dataset.draw, e); }
}

function draw(name, drawer) {
  if (drawer) drawers.set(name, drawer);
  if (ready && drawers.has(name)) document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => paint(el, drawers.get(name)));
}


// a part that was hidden is drawn when it is first shown
new MutationObserver((list) => {
  for (const {target} of list) {
    if (target.hidden) continue;
    for (const el of [target, ...target.querySelectorAll('[data-draw]')]) if (stale.has(el)) paint(el, drawers.get(el.dataset.draw));
  }
}).observe(document.body, {subtree: true, attributes: true, attributeFilter: ['hidden']});

let width = innerWidth, wait;
addEventListener('resize', () => {
  if (innerWidth === width) return;
  width = innerWidth; clearTimeout(wait); wait = setTimeout(() => drawers.forEach((d, name) => draw(name)), 150);
});

async function load(name) {
  const res = await fetch('data/' + name + '.json', {cache: 'no-cache'});
  if (!res.ok) throw new Error(name + ' ' + res.status);
  return res.json();
}
const failed = () => { document.getElementById('load-msg').hidden = false; };
async function start() {
  await Promise.all([
    ...FILES.map((name) => load(name).then((rows) => raw.set(name, {status: 'ok', data: rows}), () => { raw.set(name, {status: 'error', data: null}); failed(); })),
    load('latest').catch(() => { failed(); return {}; }).then((all) => LATEST.forEach((name) => raw.set(name, {status: 'ok', data: Array.isArray(all[name]) ? all[name] : []})))
  ]);
  ready = true;
  listeners.forEach((fn) => fn());
  drawers.forEach((d, name) => draw(name));
}

export const dash = {
  data, draw, start,
  calc(id, c) { calcs.set(id, c); },
  onData(fn) { listeners.push(fn); if (ready) fn(); }
};
