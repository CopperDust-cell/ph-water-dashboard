/* The Filipino side of the page: the greeting, the plain answer in Filipino and the weave patterns. Needs page.js, wall.js and friendly.js. */
(() => {
const $ = (id) => document.getElementById(id), live = (name, fn) => { LIVE.push(name); dash.draw(name, fn); }, set = (name, fn) => { SET.push(name); dash.draw(name, fn); };
// ---- greeting: Filipino for the whole country and Luzon, Cebuano for Visayas and Mindanao
const HELLO = {fil: ['Magandang umaga', 'Magandang tanghali', 'Magandang hapon', 'Magandang gabi'], ceb: ['Maayong buntag', 'Maayong udto', 'Maayong hapon', 'Maayong gabii']};
const today = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Manila', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'}).formatToParts(new Date()).map((x) => [x.type, x.value])); return {md: Number(p.month + p.day), hour: Number(p.hour)}; };
const WISH = [[(d) => d >= 1231 || d <= 105, 'Manigong Bagong Taon!', 'Malipayong Bag-ong Tuig!'], [(d) => d >= 1216, 'Maligayang Pasko!', 'Malipayong Pasko!'], [(d) => d === 612, 'Maligayang Araw ng Kalayaan!', 'Maligayang Araw ng Kalayaan!']];
live('bati', (el) => {
  const {md, hour} = today(), lang = state.isle === 'vis' || state.isle === 'min' ? 'ceb' : 'fil', part = hour < 4 || hour >= 18 ? 3 : hour < 11 ? 0 : hour < 13 ? 1 : 2, wish = WISH.find(([on]) => on(md));
  el.lang = lang; el.textContent = HELLO[lang][part] + '! ' + (wish ? wish[lang === 'ceb' ? 2 : 1] : lang === 'ceb' ? 'Kumusta ang atong tubig?' : 'Kumusta ang tubig natin?');
});
// The parol is a Christmas star lantern. Christmas in the Philippines starts in September.
$('parol').toggleAttribute('hidden', !((d) => d >= 901 || d <= 106)(today().md));

// ---- the plain answer in Filipino
const BUWAN = ['Enero', 'Pebrero', 'Marso', 'Abril', 'Mayo', 'Hunyo', 'Hulyo', 'Agosto', 'Setyembre', 'Oktubre', 'Nobyembre', 'Disyembre'], petsa = (s) => Number(s.slice(8)) + ' ' + BUWAN[Number(s.slice(5, 7)) - 1] + ' ' + s.slice(0, 4);
set('sagot', (el) => {
  const s = friendly.levels(); if (!s) { el.textContent = ''; return; } const n = s.d && (s.d.dam === 'Angat' ? 'Angat Dam' : s.d.dam);
  el.textContent = s.none ? 'Walang sukat ng dam para sa Visayas.' : s.old ? 'Luma na ang huling sukat ng dam sa ' + NAMES[s.isle === 'all' ? 'luz' : s.isle] + '.' : {full: 'Puno ang ' + n + '.', fine: 'Maayos pa ang tubig sa ' + n + '.', low: 'Mababa ang tubig sa ' + n + '.', critical: 'Napakababa ng tubig sa ' + n + '.'}[s.level];
});
set('sagot-2', (el) => {
  const s = friendly.levels(); el.textContent = ''; if (!s) return; if (s.none) { el.textContent = 'Wala sa listahan ng PAGASA ang mga dam dito.'; return; } const d = s.d;
  if (s.old) { el.textContent = 'Noong ' + petsa(d.date) + ' pa ang pinakabagong nakita ng pahinang ito.'; return; }
  el.textContent = 'Nasa ' + f1(d.level_m) + ' metro ito noong ' + petsa(d.date) + ', ' + (d.gap_m >= 0 ? 'lampas sa' : 'kulang ng ' + f1(-d.gap_m) + ' metro sa') + ' normal na taas na ' + f0(d.normal_high_m) + ' metro.';
});
// ---- the part of the day under the chart
const BUHAY = [[6, 'Madaling-araw', 'Tanks often refill while people sleep.'], [11, 'Umaga', 'Baths, cooking and laundry often start the day.'], [13, 'Tanghali', 'Midday often means cooking and washing dishes.'], [18, 'Hapon', 'Plants often get watered, and laundry gets rinsed.'], [24, 'Gabi', 'Dinner, dishes and evening baths often come now.']];
live('buhay', (el) => { el.hidden = !isDay(); const [, name, text] = BUHAY.find(([h]) => state.slot / 12 < h) || BUHAY[4], b = document.createElement('b'); b.lang = 'fil'; b.textContent = name + '. '; el.replaceChildren(b, text + ' The line is even because no hourly data was found.'); });
// ---- the weave band shows the island group picked
set('habi', (el) => { el.dataset.weave = state.isle; });
})();
