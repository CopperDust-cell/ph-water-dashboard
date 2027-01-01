/* "Ask about this page": answers from this page's own data. It isn't AI, and it sends nothing anywhere. Questions stay in the browser.
   Needs page.js, map.js, explore.js, wall.js and friendly.js. To add an answer, add a rule to RULES: [pattern, function returning {say, go}]. The first rule that matches wins.
   A reply can also carry spots (places to open on the map), items (a list), act ([button text, function]), link and next (questions to offer). */
(() => {
const PAGE = 'https://copperdust-cell.github.io/ph-water-dashboard/', REPO = 'https://github.com/CopperDust-cell/ph-water-dashboard';
const rows = (id) => rowsOf(id) || [], clean = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, '').replace(/[^a-z0-9.%]+/g, ' ').replace(/\.(?!\d)/g, ' ').trim();
const add = (a, f) => a.reduce((n, r) => n + (f(r) || 0), 0), ml = (v) => fml(v) + ' million litres a day', where = (g) => g ? NAMES[g] : 'the whole country', inIsle = (g) => (r) => !g || r.island_group === NAMES[g], stopped = (t) => /[.!?]$/.test(t) ? t : t + '.';

// ---- dams
const damLine = (d) => d.dam + ': ' + f2(d.level_m) + ' m' + (d.gap_m == null ? '' : ', ' + f2(Math.abs(d.gap_m)) + ' m ' + (d.gap_m >= 0 ? 'above' : 'below') + ' its normal high') + ' (' + shortDay(d.date) + ')';
function sayDam(d) {
  const next = d.dam === 'Angat' && rows('angatall').find((r) => r.kind === 'forecast'), old = wall.age(d.date);
  return {say: [d.dam + ' was at ' + f2(d.level_m) + ' m on ' + day(d.date) + '.' + (d.gap_m == null ? ' No normal high level is given for it.' : ' Its normal high level is ' + f2(d.normal_high_m) + ' m, so it was ' + f2(Math.abs(d.gap_m)) + ' m ' + (d.gap_m >= 0 ? 'above' : 'below') + ' that.'),
    ...(d.change_24h_m == null ? [] : [d.change_24h_m === 0 ? 'It didn’t change in the 24 hours before.' : 'It went ' + (d.change_24h_m > 0 ? 'up' : 'down') + ' ' + f2(Math.abs(d.change_24h_m)) + ' m in the 24 hours before.']),
    ...(next ? ['PAGASA expects about ' + f1(next.level_m) + ' m by ' + day(next.date) + '.'] : []), ...(old > 2 ? ['That reading is ' + f0(old) + ' days old, so the level may have changed.'] : [])],
    spots: [explore.find('dams', d.dam)], next: d.dam === 'Angat' ? ['What was Angat’s lowest level?', 'How much may MWSS draw from Angat?', 'Which dams are low?'] : ['Which dams are low?', 'How full is Angat Dam?']};
}
function sayDams(q, g) {
  if (g === 'vis') return {say: ['PAGASA’s list has no dam in Visayas, so this page has no level to show there.'], next: ['Who supplies water in Cebu City?', 'New water projects in Visayas']};
  const all = rows('damnow').filter((d) => !g || HOME(d) === g), low = /\b(low|lowest|mababa|below|critical|empty|worst)\b/.test(q), full = /\b(full|fullest|highest|puno|above)\b/.test(q), rank = all.filter((d) => d.gap_m != null).sort((a, b) => a.gap_m - b.gap_m), take = low ? rank.filter((d) => d.gap_m < -1) : full ? rank.filter((d) => d.gap_m >= -1).reverse() : all;
  if (!take.length) return {say: ['None of the dams here ' + (low ? 'is more than 1 m below' : 'is within 1 m of') + ' its normal high level.'], go: 'dams'};
  return {say: [low ? 'More than 1 m below their normal high level, furthest first:' : full ? 'At, above or within 1 m of their normal high level:' : 'The newest reading for each dam:'], items: take.map(damLine), spots: take.map((d) => explore.find('dams', d.dam)), go: 'dams', next: ['How full is Angat Dam?', 'What does normal high level mean?']};
}
function sayAngatPast(q) {
  const g = rows('angatall').filter((r) => r.kind === 'reading'), r = /\b(highest|pinakamataas)\b/.test(q) ? d3.greatest(g, (x) => x.level_m) : d3.least(g, (x) => x.level_m); if (!r) return null;
  return {say: ['The ' + (/\b(highest|pinakamataas)\b/.test(q) ? 'highest' : 'lowest') + ' Angat reading on this page for 2026 is ' + f2(r.level_m) + ' m, on ' + day(r.date) + '.', ...(/\b(highest|pinakamataas)\b/.test(q) ? [] : ['That July low is a record. Its minimum operating level is 180 m.'])], go: 'angat', next: ['How full is Angat Dam?']};
}
function sayForecast() { const n = rows('angatall').find((r) => r.kind === 'forecast'); return n ? {say: ['PAGASA expects Angat to be at about ' + f1(n.level_m) + ' m by ' + day(n.date) + '.', 'This page has no forecast for the other dams.'], go: 'angat', next: ['How full is Angat Dam?', 'How much rain is coming?']} : null; }

// ---- utilities, towns and losses
function sayTown(t) { const s = t[1].map((id) => explore.find('taps', id)).filter(Boolean); return {say: [t[0] + ' gets its water from ' + explore.townText(t) + '.', ...(t[1].length > 1 ? ['Your bill says which one is yours.'] : []), 'This follows each utility’s service area, and some homes there may use wells or other suppliers.'], spots: s, next: s[0] && lostOf(s[0].name) ? ['How much water does ' + s[0].name.replace(/ East$/, '') + ' lose?', 'How full is Angat Dam?'] : ['Which utilities are on this page?']}; }
const lostOf = (name) => rows('utilities').find((u) => name.startsWith(u.utility));
function sayUtility(s) {
  const r = s.r, u = lostOf(s.name); return {say: [s.name + ' supplies about ' + ml(r.ml_day) + ' in ' + r.area + '.', 'For all of 2026 that comes to about ' + f1(r.year_mcm) + ' million m³. Based on: ' + stopped(r.based_on), ...(u && !/Laguna|Clark|Boracay/.test(s.name) ? ['It lost or never billed ' + f1(u.lost_pct) + '% at the end of 2025.'] : [])], spots: [s], go: 'utilities-card', next: ['Which utilities are on this page?', 'Where does the data come from?']};
}
function sayUtilities(g) { const all = rows('islanduse').filter(inIsle(g)); return {say: ['Tap water supplied by the utilities on this page in ' + where(g) + ', about ' + ml(add(all, (r) => r.ml_day)) + ' together:'], items: all.map((r) => r.utility + ': ' + f0(r.ml_day) + ' ML a day, ' + r.area), spots: all.map((r) => explore.find('taps', r.id)), more: 'Many towns have other suppliers that aren’t on this page.', go: 'utilities-card'}; }
function sayLost(q) {
  const u = rows('utilities').filter((r) => !/\b(maynilad|manila water)\b/.test(q) || q.includes(r.utility.toLowerCase())), n = rows('losses').find((r) => r.year === 2025);
  return {say: ['Lost or never billed at the end of 2025: ' + u.map((r) => r.utility + ' ' + f1(r.lost_pct) + '%').join(', ') + '.', ...(n ? ['Nationwide, PSA counts ' + f2(n.lost_bcm) + ' billion m³ for 2025.'] : []), 'Some of it leaks, some is stolen, and some is used but never billed.'], go: 'losses-card', act: ['Try the “what if” sliders', () => friendly.reveal($('losses-card'))], next: ['What does lost or unbilled water mean?', 'Who supplies the water?']};
}

// ---- use
function sayUse(q, g) {
  const taps = rows('tapday').at(-1), y = rows('years').find((r) => r.year === LAST), k = g || 'total', tap = taps && taps[k]; if (!taps || !y) return null;
  return {say: ['The main utilities supply about ' + ml(tap) + ' of tap water in ' + where(g) + '.', 'All water taken in 2026, with farms, industry and power plants: about ' + f1(g ? y[g + '_total'] : y.total) + ' billion m³, or ' + f1(g ? y[g + '_used'] : y.used) + ' billion without hydropower.' + (g ? ' The island split follows older water permits, so it’s rough.' : ''), 'These are estimates, not meter readings.'],
    act: g ? ['Set the page to ' + NAMES[g], () => { pickIsle(g); $('now').scrollIntoView({block: 'start'}); }] : null, go: 'now', next: ['How accurate is this?', 'Where does most of the water go?', 'What is the water stress?']};
}
function sayYear(q) { const y = Number((q.match(/\b20(1[5-9]|2[0-6])\b/) || [])[0]), r = rows('years').find((x) => x.year === y); return r ? {say: ['In ' + y + ', the country took ' + (r.estimated ? 'about ' : '') + f1(r.total) + ' billion m³ of water, or ' + f1(r.used) + ' billion without hydropower.', 'Utilities piped ' + f2(r.tap) + ' billion m³. Water stress was ' + f1(r.stress_pct) + '%.', r.estimated ? 'PSA’s real 2026 figure is due around September 2027.' : y < 2023 ? 'These are PSA’s figures, except “without hydropower”, which is worked back from its water stress figures.' : 'These are PSA’s figures.'], act: ['Show ' + y + ' in the charts', () => { pickYear(y); friendly.reveal($('yearly')); }]} : null; }
function sayWhere() { const w = rows('who').filter((r) => r.flow === 'own' && r.bcm_2026 != null).sort((a, b) => b.bcm_2026 - a.bcm_2026); return {say: ['In the 2026 estimate, most water goes to hydropower and steam plants, then to farms. Hydropower puts its water back.'], items: w.slice(0, 6).map((r) => r.user + ': ' + f1(r.bcm_2026) + ' billion m³'), go: 'who', next: ['What is the water stress?', 'Who may take water?']}; }
function sayStress() { const g = rows('years'), a = g.find((r) => r.year === LAST), b = g.find((r) => r.year === 2025); return {say: ['Water stress was ' + f1(b.stress_pct) + '% in 2025, says PSA, and about ' + f1(a.stress_pct) + '% in this page’s 2026 estimate.', 'The FAO counts 25 to 50% as low stress.'], go: 'stress', next: ['What does water stress mean?', 'How accurate is this?']}; }
function sayPermits(q, g) {
  const at = spots().find((x) => x.layer === 'permits' && (' ' + q + ' ').includes(' ' + clean(x.name) + ' ')); if (at) return {say: ['Permits in ' + at.name + ' add up to ' + f0(at.size) + ' m³ a second:'], items: USES.map(([n, key]) => n + ': ' + (at.r[key] < 10 ? f1 : f0)(at.r[key] || 0)), more: 'A permit is a limit, not what was actually used.', act: ['Show it on the map', () => explore.show(at)]};
  const t = rows('use_types').filter((r) => r.isle === (g || 'all')).sort((a, b) => b.m3s - a.m3s), one = {Power: /\b(hydro\w*|power)\b/, Irrigation: /\b(irrigation|farm\w*|patubig|agri\w*)\b/, Municipal: /\b(municipal|towns?|cities|household)\b/, Industrial: /\b(industr\w*|factor\w*)\b/}, k = Object.keys(one).find((x) => one[x].test(q)), r = k && t.find((x) => x.use === k);
  if (r) return {say: [k + ' permits in ' + where(g) + ' add up to ' + f0(r.m3s) + ' m³ a second, ' + f1(r.share_pct) + '% of the water allowed.', 'A permit is a limit, not what was actually used.'], act: ['Show it on the map', () => explore.layer('permits', {use: k})], go: 'uses'};
  return {say: ['Water permits in ' + where(g) + ', in m³ a second:'], items: t.map((x) => x.use + ': ' + f0(x.m3s) + ' (' + f1(x.share_pct) + '%)'), more: 'From a 2023 World Bank paper. A permit is a limit, not what was actually used.', go: 'uses', act: ['Show them on the map', () => explore.layer('permits')]};
}
function sayMwss() { const m = rows('allocation')[0]; return m ? {say: ['MWSS may draw ' + f0(m.cms) + ' m³ a second from Angat, about ' + ml(m.ml_day) + '. The water board set it in ' + month(m.month) + ', and it’s the newest figure found.', 'The usual allowance is 50 to 52 m³ a second.'], go: 'mwss-card', next: ['What does MWSS mean?', 'How full is Angat Dam?']} : null; }

// ---- projects
const projLine = (r) => r.project + ': ' + fml(r.ml_day) + ' ML a day, ' + (r.status === 'building' ? 'being built' : 'proposed') + '. ' + stopped(r.when);
function sayProjects(q, g) {
  const st = /\b(proposed|plan(ned)? only)\b/.test(q) ? 'proposed' : /\b(building|being built|construction|under construction|ginagawa)\b/.test(q) ? 'building' : null, desal = /\b(desalin\w*|seawater|dagat)\b/.test(q), all = rows('projects').filter(inIsle(g)).filter((r) => (!st || r.status === st) && (!desal || r.kind === 'Seawater')).sort((a, b) => b.ml_day - a.ml_day);
  if (!all.length) return {say: ['This page found no such project in ' + where(g) + '. Smaller ones may be missing.'], go: 'planned'};
  return {say: [(desal ? 'Seawater plants' : 'New water projects') + ' in ' + where(g) + ', ' + ml(add(all, (r) => r.ml_day)) + ' together:'], items: all.map(projLine), spots: all.map((r) => explore.find('projects', r.project)), go: 'planned', next: ['How big is Kaliwa Dam?', 'What does desalination mean?']};
}
function sayProject(s) { const r = s.r; return {say: [r.project + ' would add ' + ml(r.ml_day) + '. It is ' + (r.status === 'building' ? 'being built' : 'only proposed') + '.', 'Water from: ' + stopped(r.kind.toLowerCase()) + ' Target: ' + stopped(r.when) + ' Source: ' + stopped(r.source)], spots: [s], link: [r.url, 'Open the source'], go: 'planned', next: ['New water projects in ' + r.island_group]}; }

// ---- sea life
function sayHayop(name) { const h = dagat.HAYOP[name], at = spots().filter((s) => s.layer === 'sea' && s.r.hayop === name); return {say: ['The ' + h.name.toLowerCase() + ' is a ' + h.english + '. ' + h.status, ...h.facts.slice(0, 2).map((f) => f[0]), ...(h.care ? [h.care[0] + ': ' + h.care[1]] : [])], items: at.map((s) => s.name + ': ' + s.r.what), spots: at, act: ['Meet the ' + h.name.toLowerCase(), () => dagat.meet(name)], next: ['What lives in the sea here?', ...Object.values(dagat.HAYOP).filter((x) => x !== h).slice(0, 1).map((x) => 'Tell me about the ' + x.name.toLowerCase())]}; }
const saySea = (g) => { const at = spots().filter((s) => s.layer === 'sea' && (!g || s.isle === g)); return {say: ['This page shows four sea animals, and well-known places to meet them' + (g ? ' in ' + NAMES[g] : '') + ':'], items: at.map((s) => s.name + ': ' + s.r.what), spots: at, go: 'sea', next: ['Tell me about the pawikan', 'Tell me about the dugong']}; };

// ---- words
const TERMS = [['ml', /\b(ml|mld|megalit\w*)\b/], ['nhwl', /\b(normal high|nhwl)\b/], ['stress', /\bstress\b/], ['lost', /\b(lost|unbilled|non ?revenue|nrw)\b/], ['raw', /\braw water\b/], ['permit', /\bpermits?\b/], ['desal', /\bdesalin\w*\b/], ['mwss', /\bmwss\b/], ['nwrb', /\bnwrb\b/], ['pagasa', /\bpagasa\b/], ['psa', /\bpsa\b/], ['district', /\bwater districts?\b/], ['cms', /\b(cms|m3 s|cubic met(er|re)s? (a|per) second)\b/], ['bcm', /\b(bcm|billion m3|billion cubic)\b/], ['mcm', /\b(mcm|million m3|million cubic)\b/], ['m3', /\b(m3|cubic met(er|re)s?|cu m|cubic)\b/], ['hydro', /\bwithout hydropower\b/], ['estimate', /\bestimated?\b/]];
const sayWord = (q) => { const t = TERMS.find(([, p]) => p.test(q)); if (!t) return null; const w = friendly.WORDS[t[0]]; return {say: [w[0] + ': ' + w[1]], act: ['See every word explained', () => { if ($('help').hidden) $('help-btn').click(); $('words').closest('details').open = true; }]}; };

// ---- the rules, first match wins
const RULES = [
  [/^(hi|hello|hey|kumusta|kamusta|magandang \w+|good (morning|afternoon|evening))\b/, () => ({say: ['Hello! Ask about a dam, your town’s water, or how much water an island group uses.'], next: ['How full is Angat Dam?', 'Who supplies water in Makati?']})],
  [/^(thanks?|thank you|salamat)\b/, () => ({say: ['You’re welcome!']})],
  [/\b(what can you|help me|how do i use|paano gamitin)\b/, () => ({say: ['I can look up:'], items: ['Dam levels, and the forecast for Angat', 'Which utility supplies a town', 'Tap water and all water by island group', 'New projects, water permits and water stress', 'The pawikan and other sea animals', 'What a word means'], next: ['How full is Angat Dam?', 'Who supplies water in Davao City?']})],
  [/\b(no water|walang tubig|nawalan ng tubig|interrupt\w*|outage|low pressure|mahina(ng)? (ang )?tubig|schedule|when will (the )?water)\b/, () => ({say: ['This page doesn’t track water interruptions or pressure. Your own utility posts its schedule.'], link: ['https://www.mayniladwater.com.ph/', 'Maynilad’s website'], next: ['Who supplies water in Makati?']})],
  [/\b(pawikan|pagong|(sea )?turtles?)\b/, () => sayHayop('pawikan')], [/\b(butanding|whale ?sharks?)\b/, () => sayHayop('butanding')], [/\b(lawihan|threshers?|pating|sharks?)\b/, () => sayHayop('lawihan')], [/\b(dugongs?|sea ?cows?)\b/, () => sayHayop('dugong')],
  [/\b(sea ?life|marine|buhay ?dagat|lives? in the sea|animals?|hayop|isda|fish|corals?|dolphins?|whales?)\b/, (q, g) => saySea(g)],
  [/\b(sewer\w*|sewage|drains?|wastewater|used water|septic|imburnal)\b/, () => ({say: ['Maynilad put its sewerage coverage at 27.7% in September 2026, and its sanitation coverage, which includes emptying septic tanks, at 68%.', 'This page has no such figure for the other utilities.'], go: 'sea', link: ['https://tribune.net.ph/2026/11/05/maynilad-net-income-climbs-102-to-p126b', 'Open the source']})],
  [/\b(safe|drink(ing)?|potable|inumin|malinis|quality|contaminat\w*)\b/, () => ({say: ['This page counts how much water there is, not how clean it is. Ask your utility or the Department of Health about drinking water.']})],
  [/\b(flood\w*|baha|spill\w*|evacuat\w*|warning|bagyo|typhoon)\b/, () => ({say: ['This page doesn’t give flood or storm warnings. Please follow PAGASA and your local government.'], link: ['https://www.pagasa.dost.gov.ph/', 'PAGASA’s website']})],
  [/\b(real ?time|live|accura\w*|reliable|trust|tumpak|totoo|metered|how sure)\b/, () => { const f = rows('forecast')[0]; return {say: ['The water use shown is estimated, not metered live. It is spread evenly through the day, because no agency shares a live meter that this page can load.', 'Dam levels are real readings, each shown with its date.', ...(f ? ['Tested on 2019 to 2025, the yearly method missed the total by ' + f1(f.total_miss_pct) + '% on average.'] : [])], go: 'method', next: ['When is this updated?', 'Where does the data come from?']}; }],
  [/\b(updated?|update|refresh\w*|last check\w*|how often|kailan na ?update)\b/, () => { const l = rows('lastcheck')[0]; return {say: ['A scheduled Claude task looks for new dam levels and utility reports each morning, at about 8:05 in Manila.', ...(l && isFinite(Date.parse(l.checked_at)) ? ['Last checked: ' + new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Manila', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(new Date(l.checked_at)) + '.'] : [])]}; }],
  [/\b(who (made|built|designed|created)|gumawa|creator|author|contact|feedback)\b/, () => ({say: ['Designed by Aldrich Fenix and assisted by Claude Code. It’s free and independent.', 'To report something wrong, open an issue on GitHub.'], link: [REPO + '/issues', 'Open GitHub']})],
  [/\b(open source|source code|github|licen[cs]e|copy this|reuse|free to use)\b/, () => ({say: ['The page’s code is open source under the MIT licence. The figures belong to their sources and keep their own terms.'], link: [REPO, 'Open GitHub'], go: 'notes'})],
  [/\b(are you (an )?(ai|bot|robot|claude|chatgpt)|who are you|sino ka)\b/, () => ({say: ['I’m not AI. I match your words with this page’s own data, and your question stays in your browser.']})],
  [/\b(source|sources|data come|comes? from|data from|saan galing|galing saan|pinagkunan)\b/, (q) => /\bwater come|tubig\b/.test(q) ? null : ({say: ['PSA’s Water Accounts, PAGASA’s dam levels, a 2023 World Bank paper on permits, the utilities’ own reports, and news reports for projects and some dams. Rain comes from Open-Meteo.', 'Each source and its terms is listed at the bottom of the page.'], go: 'official'})],
  [/\b(price|rate|rates|tariff|how much is|magkano|singil)\b/, (q) => /\bgrowth|loss\b/.test(q) ? null : ({say: ['This page has no water rates. Your utility and MWSS publish them.', ...(rows('spend_sector').length ? ['It does show what the country spends: homes paid about ₱' + f1(rows('spend_sector').find((r) => r.payer === 'Homes').y2025) + ' billion in 2025.'] : [])], go: 'spending'})],
  [/\b(what (is|are|does)|whats|meaning|mean|define|ano ang|ano ibig sabihin|explain)\b/, (q) => /\b(mean|meaning|define|explain|ibig sabihin)\b/.test(q) || !/\b(level|now|today|much|lowest|highest|in (luzon|visayas|mindanao)|the water stress|forecast)\b/.test(q) ? sayWord(q) : null],
  [/\b(rain\w*|ulan|umuulan)\b/, () => ({say: ['The Rain tab shows how much is expected at each dam over the next 7 days, from Open-Meteo. It’s a computer forecast, not a gauge.'], go: 'rain'})],
  [/\b(el ni[nñ]o|la ni[nñ]a|drought|tagtuyot|climate)\b/, () => ({say: ['Angat fell to a record low in July 2026 and had refilled by December. PSA’s yearly numbers follow permits, so they won’t show this year’s drought.'], go: 'angat', next: ['What was Angat’s lowest level?']})],
  [/\b(my (own )?(use|bill|consumption|usage)|per person|per capita|each person|bawat tao|gamit ko|litres a day do i)\b/, () => ({say: ['The “Your use” tab works it out from the cubic metres on your bill and how many people live with you. The UN says countries should aim for at least 50 to 100 litres a person a day.'], go: 'bill'})],
  [/\b(forecast|expected|next month|tomorrow|bukas|january|enero)\b/, (q) => /\b(dam|angat|level|tubig|water)\b/.test(q) ? sayForecast() : null],
  [/\b(mwss|allocation|allowance|may draw|nwrb)\b/, () => sayMwss()],
  [/\bangats?\b.*\b(lowest|highest|record|pinakamababa|pinakamataas)\b|\b(lowest|highest|record)\b.*\bangats?\b/, (q) => sayAngatPast(q)],
  [/\bstress\b/, () => sayStress()],
  [/\b(enough|shortage|sapat|kulang|crisis|krisis|run out|mauubos)\b/, () => { const d = rows('damnow').find((x) => x.dam === 'Angat'); return {say: ['This page can’t say whether supply will be enough. It can show how full the dams are.', ...sayDam(d).say.slice(0, 1)], spots: [explore.find('dams', 'Angat')], next: ['Which dams are low?', 'What is the forecast for Angat Dam?']}; }],
  [/\b(leak\w*|lost|lose|loses|losing|losses|loss|nawawala|unbilled|nrw|non ?revenue|stolen)\b/, (q) => sayLost(q)],
  [/\b20(1[5-9]|2[0-5])\b/, (q) => sayYear(q)],
  [/\b(spend|spends|spent|spending|gastos)\b/, () => { const k = rows('kpi')[0]; return k ? {say: ['The country is estimated to spend ₱' + f1(k.spending_php_bn) + ' billion on water in 2026.'], go: 'spending'} : null; }],
  [/\b(permits?|allowed to take|may take)\b/, (q, g) => sayPermits(q, g)],
  [/\b(projects?|proyekto|planned|upcoming|new (dams?|plants?|supply)|future|desalin\w*|being built)\b/, (q, g) => sayProjects(q, g)]
];
const LATER = [
  [/\b(dams?|reservoirs?|levels?|puno|how full)\b/, (q, g) => sayDams(q, g)],
  [/\b(utilit\w*|suppl(y|ies|iers?)|concessionaires?|nagsusupply|providers?)\b/, (q, g) => sayUtilities(g)],
  [/\b(where|most|biggest|largest|saan)\b.*\b(water|tubig|users?)\b/, () => sayWhere()],
  [/\b(hydro\w*|irrigation|farms?|industr\w*|factor\w*)\b/, (q, g) => g ? sayPermits(q, g) : sayWhere()],
  [/\b(consum\w*|use|uses|used|usage|demand|konsumo|gamit|water|tubig|how much|gaano)\b/, (q, g) => sayUse(q, g)]
];
const FILLER = /\b(who|what|whats|where|which|how|is|are|the|a|an|of|in|on|at|for|to|does|do|tell|me|about|show|find|supplies|supply|supplier|supplied|water|dam|dams|full|level|levels|gets?|from|now|today|big|much|ang|ng|sa|na|po|ba|sino|saan|ano|gaano|kapuno|puno|nagsusupply|nag|tubig|city|town|my|i|live|utility|project|plant|when|will|be|finished|done|status|and)\b/g;
function named(q) {
  const dams = rows('damnow').find((d) => (' ' + q + ' ').includes(' ' + clean(d.dam) + ' ') || (' ' + q + ' ').includes(' ' + clean(d.dam) + 's ') || (d.dam === 'Lake Lanao' && /\blanao\b/.test(q))); if (dams) return sayDam(dams);
  const u = [['maynilad', /\bmaynilad\b/], ['laguna-water', /\blaguna water\b/], ['clark-water', /\bclark water\b/], ['boracay-water', /\bboracay water\b/], ['mcwd', /\b(mcwd|metro(politan)? cebu)\b/], ['dcwd', /\bdcwd\b/], ['manila-water-east', /\bmanila water\b/]].find(([, p]) => p.test(q)); if (u) { const s = explore.find('taps', u[0]); if (s) return sayUtility(s); }
  const town = explore.TOWN.map((t) => [clean(t[0].split(/,| \(/)[0]), t]).filter(([n]) => (' ' + q + ' ').includes(' ' + n + ' ')).sort((a, b) => b[0].length - a[0].length)[0]; if (town) { const a = sayTown(town[1]); return /\b(consum\w*|use|uses|used|usage|konsumo|how much)\b/.test(q) ? {...a, say: ['This page has no water use figure for one town.', ...a.say]} : a; }
  const left = q.replace(FILLER, ' ').replace(/ +/g, ' ').trim(); if (left.length < 3 || /^(luzon|visayas|mindanao|philippines|country|nationwide)$/.test(left)) return null;
  const hit = explore.search(left, 1)[0]; if (!hit) return /\b(suppl\w*|provider|nagsusupply)\b.*\b(in|sa|for|to)\b/.test(q) && !/\b(metro manila|luzon|visayas|mindanao)\b/.test(q) ? {say: ['That place isn’t on this page. It covers seven utilities, in Metro Manila, Rizal, Cavite, Laguna, Clark, Boracay, Metro Cebu and Davao City.'], next: ['Which utilities are on this page?', 'Who supplies water in Pasig?']} : null;
  return hit.town ? sayTown(hit.town) : {dams: () => sayDam(hit.spot.r), taps: () => sayUtility(hit.spot), projects: () => sayProject(hit.spot), permits: () => ({say: ['Permits in ' + hit.name + ' add up to ' + f0(hit.spot.size) + ' m³ a second.'], spots: [hit.spot]}), sea: () => sayHayop(hit.spot.r.hayop)}[hit.type]();
}
function answer(text) {
  const q = clean(text); if (!q) return null; if (!rows('damnow').length) return {say: ['The page’s data is still loading. Please try again in a moment.']};
  const isles = ['luz', 'vis', 'min'].filter((k) => q.includes(NAMES[k].toLowerCase())), g = isles.length === 1 ? isles[0] : null, run = (rules) => { for (const [p, fn] of rules) if (p.test(q)) { const r = fn(q, g); if (r) return r; } return null; };
  const proj = rows('projects').find((r) => { const first = clean(r.project).split(' ')[0]; return first.length > 5 && !/^(another|various)$/.test(first) && q.includes(first); }); if (proj && !/\b(who|sino)\b/.test(q)) return sayProject(explore.find('projects', proj.project));
  return run(RULES) || named(q) || run(LATER);
}

// ---- the panel
const $ = (id) => document.getElementById(id), panel = $('chat'), log = $('chat-log'), box = $('chat-q'), opener = $('chat-open');
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
function bubble(who) { const b = make('div', 'ch-msg ' + who); b.append(make('span', 'ch-who', who === 'you' ? 'You asked: ' : 'Page helper: ')); log.append(b); return b; }
function copy(text, note) { const done = () => { note.textContent = 'Copied.'; }, fail = () => { note.textContent = 'Your browser blocked copying.'; }; try { navigator.clipboard.writeText(text).then(done, fail); } catch { fail(); } }
const btn = (text, fn, cls) => { const b = make('button', cls || '', text); b.type = 'button'; b.addEventListener('click', fn); return b; };
const away = (fn) => () => { if (innerWidth < 900) close(); fn(); }; // on a phone the panel covers the map, so close it first
const canShow = (s) => s && s.lat != null;
function offers(question, r) {
  const more = ['How full is Angat Dam?', 'Which dams are low?', 'New water projects in Visayas', 'How much water does Mindanao use?', 'What is the water stress?'], asked = clean(question), said = new Set([...log.querySelectorAll('.you p')].map((p) => clean(p.textContent)));
  return [...new Set([...(r && r.next || []), ...more])].filter((t) => clean(t) !== asked && !said.has(clean(t)) && answer(t)).slice(0, 3);
}
function ask(text) {
  const question = text.trim().slice(0, 300); if (!question) return;
  log.querySelectorAll('.ch-next').forEach((n) => n.remove()); hint();
  const mine = bubble('you'); mine.append(make('p', '', question));
  const r = answer(question), b = bubble('page'), at = r && r.spots || [];
  (r ? r.say : ['I couldn’t find that in this page’s data. Try a dam, a town, a utility or an island group.']).forEach((t) => b.append(make('p', '', t)));
  if (r && r.items) {
    const ul = make('ul');
    r.items.forEach((t, i) => { const li = make('li'), s = at[i]; if (canShow(s) && t.startsWith(s.name)) li.append(btn(s.name, away(() => explore.show(s))), t.slice(s.name.length)); else li.textContent = t; ul.append(li); });
    b.append(ul); if (r.more) b.append(make('p', '', r.more)); if (at.some(canShow)) b.append(make('p', 'ch-note', 'Tap a name to see it on the map.'));
  }
  const acts = make('div', 'ch-acts'), note = make('p', 'ch-note'), single = !(r && r.items) && at.find(canShow); note.setAttribute('role', 'status');
  if (single) acts.append(btn('Show it on the map', away(() => explore.show(single)), 'main')); else if (r && r.act) acts.append(btn(r.act[0], away(r.act[1]), 'main'));
  if (r && r.go && $(r.go) && !single) acts.append(btn('See it on the page', away(() => friendly.reveal($(r.go)))));
  if (r && r.link && /^https:\/\//.test(r.link[0])) { const a = make('a', '', r.link[1]); a.href = r.link[0]; a.target = '_blank'; a.rel = 'noopener'; acts.append(a); }
  if (r) acts.append(btn('Copy', () => copy([question, '', ...r.say, ...(r.items || []).map((i) => '- ' + i), '', PAGE].join('\n'), note)));
  b.append(acts, note);
  const ideas = offers(question, r); if (ideas.length) { const n = make('div', 'ch-next'), row = make('div', 'ch-acts'); row.append(...ideas.map((t) => btn(t, () => ask(t)))); n.append(make('p', '', 'Ask next'), row); b.append(n); }
  log.scrollTo({top: log.scrollTop + mine.getBoundingClientRect().top - log.getBoundingClientRect().top - 10, behavior: calmly() ? 'auto' : 'smooth'}); // scroll the list only, never the panel
}
const READY = ['Is this real time?', 'How accurate is this?', 'How full is Angat Dam?', 'Which dams are low?', 'Which dams are full?', 'What was Angat’s lowest level?', 'What is the forecast for Angat Dam?', 'How much may MWSS draw from Angat?', 'How much water does Luzon use?', 'How much water does Visayas use?', 'How much water does Mindanao use?', 'Which utilities are on this page?', 'How much water is lost?', 'What is the water stress?', 'New water projects in Luzon', 'New water projects in Visayas', 'New water projects in Mindanao', 'Desalination plants', 'Water permits in Mindanao', 'Where does most of the water go?', 'Where does the data come from?', 'When is this updated?', 'Who made this page?', 'What does normal high level mean?', 'What does ML mean?', 'What lives in the sea here?', 'Tell me about the pawikan', 'Tell me about the butanding', 'Tell me about the lawihan', 'Tell me about the dugong'];
const sug = $('chat-sug');
function hint() {
  const q = clean(box.value), words = q.split(' ').filter(Boolean); let list = [];
  if (q.length > 1) {
    list = READY.filter((t) => { const k = ' ' + clean(t); return words.every((w) => k.includes(' ' + w)); }).slice(0, 2);
    explore.search(box.value.replace(/^\s*(who supplies( water)?( in)?|how full is|tell me about|show( me)?|where is|sino.*?sa)\s+/i, ''), 4).forEach((x) => { if (list.length < 4) list.push({town: 'Who supplies water in ' + x.name + '?', dams: 'How full is ' + x.name + (x.name === 'Angat' ? ' Dam' : '') + '?', taps: 'How much does ' + x.name + ' supply?', projects: 'What is the ' + x.name + '?', permits: 'Water permits in ' + x.name, sea: x.spot && x.spot.r.title && 'Tell me about the ' + x.spot.r.title.toLowerCase()}[x.type]); });
  }
  sug.replaceChildren(...[...new Set(list)].map((t) => btn(t, () => { box.value = ''; ask(t); }))); sug.hidden = !list.length;
}
box.addEventListener('input', hint);
function open() { panel.hidden = false; opener.setAttribute('aria-expanded', 'true'); opener.hidden = true; if (innerWidth >= 900) box.focus(); else $('chat-title').focus(); }
function close() { panel.hidden = true; opener.hidden = false; opener.setAttribute('aria-expanded', 'false'); opener.focus({preventScroll: true}); }
opener.addEventListener('click', open); $('chat-close').addEventListener('click', close);
panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
$('chat-form').addEventListener('submit', (e) => { e.preventDefault(); const t = box.value; box.value = ''; ask(t); });
panel.querySelectorAll('[data-ask]').forEach((b) => b.addEventListener('click', () => ask(b.textContent)));
opener.hidden = false;
window.pageHelper = {answer};
})();
