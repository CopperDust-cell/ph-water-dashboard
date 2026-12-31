/* Rain expected at each dam over the next seven days, from Open-Meteo (https://open-meteo.com), CC BY 4.0, free for non-commercial pages.
   Needs page.js and wall.js. If the request fails, the tab says so. */
(() => {
const $ = (id) => document.getElementById(id), KEEP = 'ph-water-rain', AGE = 60 * 6e4;
async function get(dams) {
  try { const c = JSON.parse(sessionStorage.getItem(KEEP)); if (c && Date.now() - c.at < AGE && c.rows.length === dams.length) return c; } catch { /* no storage */ }
  const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + dams.map((d) => d.lat).join() + '&longitude=' + dams.map((d) => d.lon).join() + '&daily=precipitation_sum&forecast_days=7&timezone=Asia%2FManila', AbortSignal.timeout ? {signal: AbortSignal.timeout(15000)} : {});
  if (!r.ok) throw new Error('Open-Meteo answered ' + r.status);
  const all = await r.json(); if (!Array.isArray(all) || all.length !== dams.length || all.some((x) => !x.daily || !Array.isArray(x.daily.precipitation_sum))) throw new Error('Unexpected answer from Open-Meteo');
  const out = {at: Date.now(), days: all[0].daily.time, rows: all.map((x, i) => ({dam: dams[i].dam, mm: x.daily.precipitation_sum.map(Number)}))};
  try { sessionStorage.setItem(KEEP, JSON.stringify(out)); } catch { /* no storage */ }
  return out;
}
const say = (text) => { const p = document.createElement('p'); p.className = 'pg-sub'; p.textContent = text; $('rain-box').replaceChildren(p); };
let got = null;
function list() {
  if (!got) return; const here = damsHere().map((d) => d.dam), rows_ = got.rows.filter((r) => here.includes(r.dam)).map((r) => ({...r, week: d3.sum(r.mm)})), top = Math.max(20, d3.max(rows_, (r) => r.week) || 0);
  if (!rows_.length) { say('PAGASA’s list has no dam in Visayas. Pick All, Luzon or Mindanao to see the rain expected there.'); return; }
  const ul = document.createElement('ul'), p = document.createElement('p'); ul.className = 'wx-list'; p.className = 'wl-lab'; p.textContent = 'Millimetres, ' + shortDay(got.days[0]) + ' to ' + shortDay(got.days.at(-1));
  ul.append(...rows_.sort((a, b) => b.week - a.week).map((r) => { const li = document.createElement('li'), n = document.createElement('span'), bar = document.createElement('i'), fill = document.createElement('i'), side = document.createElement('span'), b = document.createElement('b'), s = document.createElement('small'); n.textContent = r.dam; bar.className = 'wx-bar'; fill.style.width = 100 * r.week / top + '%'; bar.append(fill); b.textContent = f0(r.week) + ' mm'; s.textContent = f0(r.mm[0]) + ' mm today'; side.append(b, s); li.append(n, bar, side); return li; }));
  $('rain-box').replaceChildren(p, ul);
}
SET.push('rain-list'); dash.draw('rain-list', list);
let begun = false;
dash.onData(async () => {
  if (begun) return; begun = true; const dams = rowsOf('damnow'); if (!dams) return;
  try { got = await get(dams); list(); const a = got.rows.find((r) => r.dam === 'Angat'); if (a) wall.note('Rain', 'About ' + f0(d3.sum(a.mm)) + ' mm expected at Angat in 7 days, says Open-Meteo.'); }
  catch (e) { console.info('Rain: ' + e.message); say('The rain forecast didn’t load. Please try again later.'); }
});
document.querySelectorAll('[data-isle-pick]').forEach((b) => b.addEventListener('click', list)); $('bar-isle').addEventListener('change', list);
})();
