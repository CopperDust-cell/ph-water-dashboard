/* A small data and drawing layer. It loads the JSON files, works out the calcs, and fills every element that has a data-draw name.
 *   dash.calc(id, {inputs, fn})   a table worked out from other tables
 *   dash.data(id)                 {status, data}
 *   dash.draw(name, how)          how to fill [data-draw="name"]: a function(el), or {mount(el), update(el, made)}
 *   dash.draw(name)               redraw it
 *   dash.onData(fn)               run fn once the data is in
 * An element inside a hidden part or a closed <details> waits, and is drawn when it is shown. An element marked data-own hides and shows itself. */
const dash = (() => {
  const FILES = ['psa_years', 'psa_sectors', 'value_m3', 'spend_sector', 'losses', 'refs', 'dams_base', 'angat_history', 'utilities',
    'permits', 'water_sources', 'utility_use', 'mwss_allocation', 'utility_pattern', 'projects'];
  // data/latest.json holds the parts that change often, one list for each name
  const LATEST = ['dams_new', 'angat_daily', 'forecast_new', 'utility_new', 'allocation_new', 'lastcheck'];
  const raw = new Map(), calcs = new Map(), worked = new Map(), drawers = new Map(), listeners = [], mounted = new WeakMap(), stale = new WeakSet();
  let ready = false;

  function data(id) {
    if (raw.has(id)) return raw.get(id);
    if (!calcs.has(id)) return {status: ready ? 'missing' : 'loading', data: null};
    if (!ready) return {status: 'loading', data: null};
    if (!worked.has(id)) {
      const c = calcs.get(id), inputs = c.inputs.map(data); let out = {status: 'error', data: null};
      if (inputs.every((i) => i.status === 'ok')) { try { out = {status: 'ok', data: c.fn(...inputs.map((i) => i.data))}; } catch (e) { console.error('calc ' + id, e); } }
      worked.set(id, out);
    }
    return worked.get(id);
  }
  const away = (el) => el.closest('[hidden]:not([data-own])') || el.closest('details:not([open]) > :not(summary)');
  function paint(el, how) {
    if (away(el)) { stale.add(el); return; }
    stale.delete(el);
    try {
      if (typeof how === 'function') { how(el); return; }
      if (!mounted.has(el)) { el.replaceChildren(); mounted.set(el, how.mount(el) || {}); }
      how.update(el, mounted.get(el));
    } catch (e) { console.error('draw ' + el.dataset.draw, e); }
  }
  function draw(name, how) {
    if (how) drawers.set(name, how);
    if (ready && drawers.has(name)) document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => paint(el, drawers.get(name)));
  }
  const catchUp = (part) => { for (const el of [part, ...part.querySelectorAll('[data-draw]')]) if (stale.has(el)) paint(el, drawers.get(el.dataset.draw)); };
  new MutationObserver((list) => { for (const {target} of list) if (!target.hidden) catchUp(target); }).observe(document.body, {subtree: true, attributes: true, attributeFilter: ['hidden']});
  document.addEventListener('toggle', (e) => { if (e.target.open) catchUp(e.target); }, true);

  const all = () => drawers.forEach((how, name) => draw(name));
  let width = innerWidth, wait;
  addEventListener('resize', () => { if (innerWidth === width) return; width = innerWidth; clearTimeout(wait); wait = setTimeout(all, 150); });

  const failed = () => { document.getElementById('load-msg').hidden = false; };
  async function load(name) { const res = await fetch('data/' + name + '.json', {cache: 'no-cache'}); if (!res.ok) throw new Error(name + ' ' + res.status); return res.json(); }
  document.addEventListener('DOMContentLoaded', async () => {
    await Promise.all([
      ...FILES.map((name) => load(name).then((rows) => raw.set(name, {status: 'ok', data: rows}), () => { raw.set(name, {status: 'error', data: null}); failed(); })),
      load('latest').catch(() => { failed(); return {}; }).then((got) => LATEST.forEach((name) => raw.set(name, {status: 'ok', data: Array.isArray(got[name]) ? got[name] : []})))
    ]);
    ready = true; listeners.forEach((fn) => fn()); all();
  });
  return {data, draw, redraw: all, calc(id, c) { calcs.set(id, c); }, onData(fn) { listeners.push(fn); if (ready) fn(); }};
})();
