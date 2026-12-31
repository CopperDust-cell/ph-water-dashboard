// Every figure the page works out from the data files.
import {dash} from './dash.js';

export const GROUPS = [['Luzon', 'luz'], ['Visayas', 'vis'], ['Mindanao', 'min']];

dash.calc('reported', {inputs: ['psa_years', 'refs'], title: 'PSA water use by year, billion m³',
  description: 'Total and piped water as PSA reports them. Used is PSA’s freshwater withdrawal where published, otherwise water stress times available water. Power is total minus used.',
  fn: (psa_years, refs) => {
    if (!refs.length) return [];
    const available = refs[0].renewable_bcm - refs[0].env_flow_bcm, r2 = (v) => Math.round(100 * v) / 100;
    const rows = psa_years.map((r) => {
      const used = r.withdrawals_bcm == null ? r.stress_pct * available / 100 : r.withdrawals_bcm;
      return {year: r.year, total: r.total_bcm, used: r2(used), tap: r.piped_bcm, power: r2(r.total_bcm - used), direct: r2(used - r.piped_bcm),
        stress_pct: r.stress_pct, spending_php_bn: r.spending_php_bn, used_is: r.withdrawals_bcm == null ? 'worked back' : 'reported'};
    });
    return rows.map((r, i) => {
      const p = rows[i - 1], c = (k) => p ? Math.round(1000 * (r[k] / p[k] - 1)) / 10 : null;
      return {...r, total_chg_pct: c('total'), used_chg_pct: c('used'), tap_chg_pct: c('tap'), spend_chg_pct: c('spending_php_bn')};
    });
  }});

dash.calc('forecast', {inputs: ['reported', 'refs'], title: '2026 estimate and how it tested',
  description: 'The last reported year grown at the median yearly growth so far. Each earlier year from 2019 was forecast the same way from the years before it, and the misses are averaged.',
  fn: (reported, refs) => {
    const rows = reported || []; if (rows.length < 6 || !refs.length) return [];
    const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    const growth = (k, n) => median(rows.slice(1, n + 1).map((r, i) => r[k] / rows[i][k] - 1)), last = rows.length - 1, r2 = (v) => Math.round(100 * v) / 100, r1 = (v) => Math.round(10 * v) / 10;
    const out = {year: rows[last].year + 1};
    for (const k of ['total', 'used', 'tap', 'spending_php_bn']) {
      const g = growth(k, last), miss = [];
      for (let i = 3; i < last; i += 1) miss.push(Math.abs(100 * (rows[i][k] * (1 + growth(k, i)) / rows[i + 1][k] - 1)));
      out[k] = r2(rows[last][k] * (1 + g)); out[k + '_growth_pct'] = r1(100 * g); out[k + '_miss_pct'] = r1(miss.reduce((a, b) => a + b, 0) / miss.length); out[k + '_worst_pct'] = r1(Math.max(...miss));
    }
    out.stress_pct = r1(100 * out.used / (refs[0].renewable_bcm - refs[0].env_flow_bcm));
    return [out];
  }});

dash.calc('water', {inputs: ['reported', 'forecast'], title: 'Water use by year with the 2026 estimate, billion m³', description: 'PSA’s reported years, then the estimate for 2026.',
  fn: (reported, forecast) => {
    const rows = reported || [], f = (forecast || [])[0], p = rows[rows.length - 1]; if (!f || !p) return rows;
    const r2 = (v) => Math.round(100 * v) / 100, c = (k) => Math.round(1000 * (f[k] / p[k] - 1)) / 10;
    return [...rows, {year: f.year, total: f.total, used: f.used, tap: f.tap, power: r2(f.total - f.used), direct: r2(f.used - f.tap), stress_pct: f.stress_pct, spending_php_bn: f.spending_php_bn, used_is: 'estimated',
      total_chg_pct: c('total'), used_chg_pct: c('used'), tap_chg_pct: c('tap'), spend_chg_pct: c('spending_php_bn'), estimated: true}];
  }});

dash.calc('method', {inputs: ['forecast'], title: 'How the 2026 estimate tested', description: 'Median growth used, and how far the same method missed the reported figures for 2019 to 2025.',
  fn: (forecast) => { const f = (forecast || [])[0]; return f ? [['All water, billion m³', 'total'], ['Without hydropower, billion m³', 'used'], ['Piped, billion m³', 'tap'], ['Spending, ₱ billion', 'spending_php_bn']]
    .map(([figure, k]) => ({figure, estimate: f[k], growth_pct: f[k + '_growth_pct'], miss_pct: f[k + '_miss_pct'], worst_pct: f[k + '_worst_pct']})) : []; }});

dash.calc('groupfacts', {inputs: ['permits'], title: 'Water permits by island group, m³ a second',
  description: 'The World Bank paper’s 12 regions added up by island group, with each group’s share of power permits and of all other permits.',
  fn: (permits) => {
    const sum = (rows, k) => rows.reduce((a, r) => a + (r[k] || 0), 0), r1 = (v) => Math.round(10 * v) / 10;
    return ['Luzon', 'Visayas', 'Mindanao'].map((g) => {
      const rows = permits.filter((r) => r.island_group === g);
      return {island_group: g, power_m3s: r1(sum(rows, 'power_m3s')), irrigation_m3s: r1(sum(rows, 'irrigation_m3s')), municipal_m3s: r1(sum(rows, 'municipal_m3s')), industrial_m3s: r1(sum(rows, 'industrial_m3s')),
        power_share: sum(rows, 'power_m3s') / sum(permits, 'power_m3s'), other_share: sum(rows, 'all_but_power_m3s') / sum(permits, 'all_but_power_m3s')};
    });
  }});

dash.calc('losswater', {inputs: ['utilities', 'islanduse'], title: 'Water lost by Metro Manila’s utilities, million litres a day', description: 'Water put into the pipes is today’s billed pace divided by the share that gets billed.',
  fn: (utilities, islanduse) => utilities.map((u) => { const b = (islanduse || []).find((r) => r.utility === u.utility); return b ? {utility: u.utility, now_pct: u.lost_pct, billed_ml: b.ml_day, put_in_ml: b.ml_day / (1 - u.lost_pct / 100)} : null; }).filter(Boolean)});

export const USES = [['Power', 'power_m3s'], ['Irrigation', 'irrigation_m3s'], ['Municipal', 'municipal_m3s'], ['Industrial', 'industrial_m3s'], ['Recreation', 'recreation_m3s']];
dash.calc('use_types', {inputs: ['permits'], title: 'Water permits by use and island', description: 'The World Bank paper’s regions added up for each use, with each use’s share of all surface water permits there.',
  fn: (permits) => [['all', ''], ['luz', 'Luzon'], ['vis', 'Visayas'], ['min', 'Mindanao']].flatMap(([isle, g]) => {
    const keys = {Power: 'power_m3s', Irrigation: 'irrigation_m3s', Municipal: 'municipal_m3s', Industrial: 'industrial_m3s', Recreation: 'recreation_m3s'};
    const rows = permits.filter((r) => !g || r.island_group === g), v = (k) => rows.reduce((a, r) => a + (r[k] || 0), 0), all = Object.values(keys).reduce((a, k) => a + v(k), 0);
    return Object.entries(keys).map(([use, k]) => ({key: isle + ' ' + use, isle, use, m3s: Math.round(10 * v(k)) / 10, share_pct: Math.round(1000 * v(k) / all) / 10}));
  })});

dash.calc('project_totals', {inputs: ['projects', 'islanduse'], title: 'New water supply by island, million litres a day', description: 'Projects added up by status, next to the pace of the utilities on this page.',
  fn: (projects, islanduse) => [['all', ''], ['luz', 'Luzon'], ['vis', 'Visayas'], ['min', 'Mindanao']].map(([isle, g]) => {
    const at = (rows) => rows.filter((r) => !g || r.island_group === g).reduce((a, r) => a + r.ml_day, 0);
    return {isle, now_ml: Math.round(at(islanduse || [])), building_ml: Math.round(at(projects.filter((r) => r.status === 'building'))), proposed_ml: Math.round(at(projects.filter((r) => r.status === 'proposed')))};
  })});

dash.calc('years', {inputs: ['water', 'groupfacts'], title: 'Water taken by year and island group, billion m³',
  description: 'PSA’s yearly figures and the 2026 estimate. Each island group gets its permit share of power water and of all other water.',
  fn: (water, groupfacts) => {
    const g = (groupfacts || []), of = (n) => g.find((r) => r.island_group === n);
    if (g.length < 3) return [];
    return (water || []).map((w) => {
      const part = (n) => w.power * of(n).power_share + w.used * of(n).other_share, u = (n) => w.used * of(n).other_share;
      return {...w, luz_total: part('Luzon'), vis_total: part('Visayas'), min_total: part('Mindanao'), luz_used: u('Luzon'), vis_used: u('Visayas'), min_used: u('Mindanao')};
    });
  }});

dash.calc('estimate', {inputs: ['years'], title: 'Estimated water taken through the day, million m³',
  description: 'The 2026 estimate divided evenly over 365 days and 288 five-minute steps, added up from midnight.',
  fn: (years) => {
    const y = (years || []).find((r) => r.year === 2026); if (!y) return [];
    const keys = ['total', 'used', 'power', 'direct', 'tap', 'luz_total', 'vis_total', 'min_total', 'luz_used', 'vis_used', 'min_used'];
    return Array.from({length: 289}, (_, slot) => ({slot, ...Object.fromEntries(keys.map((k) => [k, y[k] * 1000 / 365 * slot / 288]))}));
  }});

dash.calc('islanduse', {inputs: ['utility_use', 'utility_new', 'utility_pattern'], title: 'Tap water by utility: pace now and full year',
  description: 'Year to date is scaled by how much of an earlier year had been billed by the same date. The daily pace is what is left, over the days left. Water districts report a daily demand, used as it is.',
  fn: (utility_use, utility_new, utility_pattern) => utility_use.map((b) => {
    const ok = (r) => (Number(r.billed_mcm) > 0 && Number(r.days) > 0) || Number(r.demand_ml_day) > 0;
    const n = utility_new.filter((r) => r.utility_id === b.id && /^\d{4}-\d\d-\d\d$/.test(r.asof) && r.asof > b.asof && ok(r)).sort((x, y) => y.asof.localeCompare(x.asof))[0], r = n || b;
    const billed = Number(r.billed_mcm), days = Number(r.days), p = utility_pattern.find((x) => x.utility_id === b.id && x.cutoff === r.asof.slice(5));
    let pace, year;
    if (!(billed > 0)) { pace = Number(r.demand_ml_day); year = pace * 365 / 1000; }
    else if (days >= 365 || !p) { pace = billed * 1000 / days; year = pace * 365 / 1000; }
    else { year = billed * p.past_full_mcm / p.past_to_date_mcm; pace = (year - billed) * 1000 / (365 - days); }
    return {id: b.id, utility: b.utility, owner: b.owner, island_group: b.island_group, area: b.area, ml_day: Math.round(10 * pace) / 10, year_mcm: Math.round(10 * year) / 10,
      based_on: (billed > 0 ? 'Billed' : 'Demand') + ', ' + r.period, source: String(r.source || ''), url: String(r.url || '')};
  })});

dash.calc('island_year', {inputs: ['islanduse'], title: 'Tap water by island over 2026, million m³', description: 'The full-year estimates of the utilities on each island, added up.',
  fn: (islanduse) => ['Luzon', 'Visayas', 'Mindanao'].map((g) => ({island_group: g, year_mcm: Math.round((islanduse || []).filter((r) => r.island_group === g).reduce((a, r) => a + r.year_mcm, 0))}))});

dash.calc('tapday', {inputs: ['islanduse'], title: 'Tap water used through the day, million litres',
  description: 'Each utility’s expected day spread evenly over 288 five-minute steps, added up from midnight.',
  fn: (islanduse) => {
    const rows = islanduse || []; if (!rows.length) return [];
    const sum = (f) => rows.filter(f).reduce((a, r) => a + r.ml_day, 0);
    const day = {total: sum(() => true), maynilad: sum((r) => r.owner === 'maynilad'), manilawater: sum((r) => r.owner === 'manilawater'), district: sum((r) => r.owner === 'district'),
      luz: sum((r) => r.island_group === 'Luzon'), vis: sum((r) => r.island_group === 'Visayas'), min: sum((r) => r.island_group === 'Mindanao')};
    for (const [k, g] of [['luz', 'Luzon'], ['vis', 'Visayas'], ['min', 'Mindanao']]) for (const o of ['maynilad', 'manilawater', 'district']) day[o + '_' + k] = sum((r) => r.island_group === g && r.owner === o);
    return Array.from({length: 289}, (_, slot) => ({slot, ...Object.fromEntries(Object.entries(day).map(([k, v]) => [k, v * slot / 288]))}));
  }});

dash.calc('tapshare', {inputs: ['islanduse', 'water'], title: 'Share of national piped water covered', description: 'These utilities’ 2026 total against the 2026 estimate of all piped water, in percent.',
  fn: (islanduse, water) => { const y = (water || []).find((r) => r.year === 2026); return y && islanduse && islanduse.length ? 100 * islanduse.reduce((a, r) => a + r.year_mcm, 0) / (y.tap * 1000) : null; }});

dash.calc('allocation', {inputs: ['mwss_allocation', 'allocation_new'], title: 'Angat water allowed for MWSS', description: 'Each change found in 2026, newest first. One m³ a second is 86.4 million litres a day.',
  fn: (mwss_allocation, allocation_new) => {
    const by = new Map([...mwss_allocation, ...allocation_new.filter((r) => /^\d{4}-\d\d$/.test(r.month) && Number(r.cms) > 0)].map((r) => [r.month, r]));
    return [...by.values()].sort((a, b) => b.month.localeCompare(a.month)).map((r) => ({month: r.month, cms: Number(r.cms), ml_day: Math.round(Number(r.cms) * 86.4), source: String(r.source || ''), url: String(r.url || '')}));
  }});

dash.calc('kpi', {inputs: ['water'], title: 'Whole country, 2026 estimate', description: 'The 2026 estimate and its change from PSA’s 2025 figures, in percent.',
  fn: (water) => (water || []).filter((r) => r.year === 2026)});

dash.calc('who', {inputs: ['psa_years', 'psa_sectors', 'water'], title: 'Water by user, billion m³',
  description: 'PSA’s share for each user times the total taken directly or piped, for 2024 and 2025. For 2026, the estimated totals are split in 2025’s proportions.',
  fn: (psa_years, psa_sectors, water) => {
    const vol = (flow, year) => { const y = psa_years.find((r) => r.year === year); return y ? (flow === 'own' ? y.own_use_bcm : y.piped_bcm) : 0; };
    const rows = psa_sectors.filter((s) => s.year === 2025).map((s) => {
      const p = psa_sectors.find((x) => x.year === 2024 && x.flow === s.flow && x.key === s.key);
      return {id: s.flow + '-' + s.key, flow: s.flow, key: s.key, user: s.sector, share_pct: s.share_pct, bcm: s.share_pct * vol(s.flow, 2025) / 100, bcm_2024: p.share_pct * vol(s.flow, 2024) / 100};
    });
    rows.push({id: 'own-piped', flow: 'own', key: 'piped', user: 'Piped by utilities', share_pct: null, bcm: vol('piped', 2025), bcm_2024: vol('piped', 2024)});
    const w = (water || []).find((r) => r.year === 2026), rest = rows.filter((r) => r.flow === 'own' && !['power', 'piped'].includes(r.key)).reduce((a, r) => a + r.bcm, 0);
    const next = (r) => !w ? null : r.flow === 'piped' ? w.tap * r.share_pct / 100 : r.key === 'piped' ? w.tap : r.key === 'power' ? w.power : w.direct * r.bcm / rest;
    return rows.map((r) => ({...r, change: r.bcm - r.bcm_2024, change_pct: 100 * (r.bcm / r.bcm_2024 - 1), bcm_2026: next(r), share_2026_pct: w ? 100 * next(r) / (r.flow === 'piped' ? w.tap : w.total) : null}));
  }});

dash.calc('damnow', {inputs: ['dams_base', 'dams_new'], title: 'Newest reading for each dam',
  description: 'The latest reading saved for each dam, and its distance from the normal high level.',
  fn: (dams_base, dams_new) => dams_base.map((b) => {
    const n = dams_new.filter((r) => r.dam === b.dam && /^\d{4}-\d\d-\d\d$/.test(r.date) && r.date >= b.date && Number(r.level_m) > 0)
      .sort((x, y) => y.date.localeCompare(x.date) || String(y.added_at || '').localeCompare(String(x.added_at || '')))[0];
    const level = n ? Number(n.level_m) : b.level_m, ch = n ? n.change_24h_m : b.change_24h_m;
    return {dam: b.dam, date: n ? n.date : b.date, level_m: level, normal_high_m: b.normal_high_m, change_24h_m: ch == null || ch === '' ? null : Number(ch),
      gap_m: b.normal_high_m == null ? null : Math.round(100 * (level - b.normal_high_m)) / 100, lat: b.lat, lon: b.lon};
  })});

dash.calc('allreadings', {inputs: ['dams_base', 'angat_history', 'dams_new', 'angat_daily'], title: 'All dam readings',
  description: 'Published readings, newest first.',
  fn: (dams_base, angat_history, dams_new, angat_daily) => {
    const row = (r, dam, added) => ({key: (added ? 'added-' + r.id : r.date + '-' + dam), date: r.date, dam, level_m: Number(r.level_m), source: String(r.source || 'PAGASA'), url: String(r.url || ''), added_id: added ? r.id : '', added_at: added ? String(r.added_at || '') : ''});
    const ok = (r) => /^\d{4}-\d\d-\d\d$/.test(r.date) && Number(r.level_m) > 0, saved = dams_new.filter((r) => ok(r) && r.dam), seen = new Set(saved.map((r) => r.date + r.dam).concat(dams_base.map((r) => r.date + r.dam)));
    return [...dams_base.map((r) => row(r, r.dam, false)), ...angat_history.filter((r) => r.kind === 'reading').map((r) => row(r, 'Angat', false)),
      ...angat_daily.filter((r) => ok(r) && !seen.has(r.date + 'Angat')).map((r) => row(r, 'Angat', false)), ...saved.map((r) => row(r, String(r.dam), true))]
      .sort((a, b) => b.date.localeCompare(a.date) || b.added_at.localeCompare(a.added_at) || a.dam.localeCompare(b.dam));
  }});

dash.calc('angatall', {inputs: ['allreadings', 'angat_history', 'forecast_new'], title: 'Angat Dam readings, 2026',
  description: 'Every Angat reading, one a day, plus PAGASA’s forecast. The forecast is dropped once readings reach its date.',
  fn: (allreadings, angat_history, forecast_new) => {
    const by = new Map();
    for (const r of (allreadings || [])) if (r.dam === 'Angat' && !by.has(r.date)) by.set(r.date, {date: r.date, level_m: r.level_m, kind: 'reading', source: r.source});
    const seen = [...by.values()].sort((a, b) => a.date.localeCompare(b.date)), last = seen.length ? seen[seen.length - 1].date : '';
    return [...seen, ...[...forecast_new.filter((r) => /^\d{4}-\d\d-\d\d$/.test(r.date) && Number(r.level_m) > 0).sort((a, b) => String(b.issued || '').localeCompare(String(a.issued || ''))), ...angat_history.filter((r) => r.kind === 'forecast')]
      .filter((r) => r.date > last).slice(0, 1).map((r) => ({date: r.date, level_m: Number(r.level_m), kind: 'forecast', source: String(r.source || 'PAGASA')}))];
  }});

dash.calc('angatout', {inputs: ['angatall', 'damnow'], title: 'Angat now and PAGASA’s forecast', description: 'Level minus the 212 m normal high.',
  fn: (angatall, damnow) => {
    const rows = angatall || [], a = (damnow || []).find((r) => r.dam === 'Angat'), last = rows.filter((r) => r.kind === 'reading').pop(), next = rows.find((r) => r.kind === 'forecast');
    if (!a || !last) return [];
    return [['Latest', last], ['Forecast', next]].filter((x) => x[1]).map(([when, r]) => ({when, date: r.date, level_m: r.level_m, gap_m: Math.round(100 * (r.level_m - a.normal_high_m)) / 100}));
  }});

dash.calc('valuechg', {inputs: ['value_m3'], title: 'Output per m³ of water, with change', description: 'Change from 2024 to 2025, in percent.',
  fn: (value_m3) => value_m3.map((r) => ({sector: r.sector, y2024: r.y2024, y2025: r.y2025, change_pct: Math.round(1000 * (r.y2025 / r.y2024 - 1)) / 10}))});

dash.calc('avgbill', {inputs: ['refs'], title: 'Average Maynilad connection, m³ a month', description: 'Billed volume in 2025 divided by billed connections and twelve months.',
  fn: (refs) => refs.length ? Math.round(10 * refs[0].maynilad_billed_2025_mcm * 1e6 / refs[0].maynilad_connections_2025 / 12) / 10 : null});
