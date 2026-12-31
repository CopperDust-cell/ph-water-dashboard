/* Charts, the dam tank and the household check. Needs page.js. */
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
      svg.append('rect').attr('x', 1).attr('y', top).attr('width', T).attr('height', bot - top).attr('rx', 10).style('fill', '#052229').style('stroke', '#458593').style('stroke-width', 1.5);
      made.water = svg.append('g').attr('clip-path', 'url(#tank-clip)').append('g').attr('transform', `translate(0,${bot})`);
      const wave = d3.range(0, T + 121, 5).map((x) => [x, 3 * Math.sin(x / 60 * 2 * Math.PI)]);
      made.water.append('path').attr('class', 'wl-wave').attr('d', d3.line()(wave) + `V${H * 2}H0Z`).style('fill', C.tap).style('fill-opacity', .8);
      made.lines = svg.append('g');
      made.num = svg.append('text').attr('class', 'val').attr('x', 1 + T / 2).attr('text-anchor', 'middle').style('font-size', T < 100 ? '15px' : '18px').style('font-weight', 600);
    }
    made.svg.attr('aria-label', d.dam + ' is at ' + f2(d.level_m) + ' metres, ' + f2(Math.abs(d.gap_m)) + ' metres ' + (d.gap_m < 0 ? 'below' : 'above') + ' its normal high level');
    const marks = [[nh, 'Normal high'], [nh - 10, '10 m below'], [nh - 20, '20 m below'], ...(d.dam === 'Angat' ? [[180, 'Minimum']] : [[nh - 30, '30 m below']])];
    made.lines.selectAll('g').data(marks).join((en) => { const g = en.append('g'); g.append('line'); g.append('text'); return g; }).attr('transform', ([v]) => `translate(0,${y(v)})`).each(function ([, t], i) {
      const g = d3.select(this); g.select('line').attr('x1', 1).attr('x2', T + 8).style('stroke', i ? 'var(--ui-chart-reference)' : 'var(--color-fg)').style('stroke-dasharray', i ? '2 4' : '5 3');
      g.select('text').attr('x', T + 12).attr('dy', '.34em').text(t).style('fill', i ? null : 'var(--color-fg)');
    });
    const go_ = (sel) => still() ? sel : sel.transition().duration(first ? 900 : 550).ease(d3.easeCubicOut);
    go_(made.water).attr('transform', `translate(0,${y(d.level_m)})`);
    made.num.attr('y', Math.min(bot - 10, y(d.level_m) + 30)).text(f1(d.level_m) + ' m');
  }
});

// ---- the day or the years, with a playhead
LIVE.push('daychart');
dash.draw('daychart', {
  mount: () => ({k: null}),
  update(el, made) {
    const rows = rowsOf(V().src);
    if (!rows) { el.replaceChildren(); el.textContent = '—'; made.k = null; return; }
    const W = el.clientWidth, H = 188, m = {t: 26, r: 8, b: 20, l: 8}, now = isDay(), unit = V().unit, pos = (d) => now ? d.slot : d.year, key = [state.view, state.lens, state.isle, W, rows.length, main(rows[rows.length - 1])].join('|');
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
      svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--ui-chart-reference)');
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

// ---- where the water goes: one bar, with every share listed under it
const MIX = [['power', 'Hydropower and steam', '#c98500'], ['farms', 'Farms', '#2fae7d'], ['industry', 'Industry', '#9180ea'], ['other', 'Others', '#dc5a94'], ['piped', 'Piped', '#4a90e2']];
dash.draw('mixbar', (el) => {
  const g = (rowsOf('who') || []).filter((r) => r.flow === 'own' && r.share_2026_pct != null), W = el.clientWidth; el.replaceChildren(); if (!g.length) return;
  const parts = MIX.map(([k, n, c]) => ({n, c, v: g.find((r) => r.key === k).share_2026_pct})), big = document.documentElement.classList.contains('big');
  el.append(...parts.map((p) => {
    const d = document.createElement('div'), t = document.createElement('span'), b = document.createElement('b'), room = p.v / 100 * W; d.style.flex = p.v + ' 1 0'; d.style.background = p.c; d.title = p.n + ' ' + f0(p.v) + '%';
    if (room > p.n.length * (big ? 7.4 : 6.8) + 14) t.textContent = p.n; if (room > 44) { b.textContent = f0(p.v) + '%'; d.append(t, b); } return d;
  }));
  el.setAttribute('aria-label', 'Share of all water taken in 2026, estimated: ' + parts.map((p) => p.n + ' ' + f1(p.v) + '%').join(', '));
  const key = el.nextElementSibling && el.nextElementSibling.matches('.mix-key') ? el.nextElementSibling : document.createElement('div'); key.className = 'pg-leg mix-key';
  key.replaceChildren(...parts.map((p) => { const s = document.createElement('span'); s.style.setProperty('--k', p.c); s.textContent = p.n + ' ' + (p.v < 10 ? f1 : f0)(p.v) + '%'; return s; })); el.after(key);
});

dash.draw('angatchart', (el) => {
  const rows = frame(el, 'angatall'); if (!rows) return;
  const seen = rows.filter((d) => d.kind === 'reading'), next = rows.find((d) => d.kind === 'forecast'), last = seen.at(-1), low = d3.least(seen, (d) => d.level_m);
  const W = el.clientWidth, H = 250, m = {t: 24, r: 10, b: 24, l: 30}, X = (d) => x(utc(d.date)), Y = (d) => y(d.level_m);
  const x = d3.scaleUtc([Date.UTC(2026, 0, 1), Math.max(Date.UTC(2027, 1, 4), utc(last.date))], [m.l, W - m.r]), y = d3.scaleLinear([145, 220], [H - m.b, m.t]);
  const svg = svgIn(el, W, H, 'Angat Dam level in metres: lowest ' + low.level_m + ' on ' + day(low.date) + ', latest ' + last.level_m + ' on ' + day(last.date)), tip = tipFor(el), jan = x(Date.UTC(2026, 0, 4));
  grid(svg, y, [150, 170, 190, 210], m.l, W - m.r, (d) => d);
  [[212, 'Normal high, 212 m', x(Date.UTC(2026, 4, 20)), 'middle', -6], [180, 'Minimum, 180 m', jan, 'start', 15], [160, 'Critical, 160 m', jan, 'start', 15]].forEach(([v, t, at, a, dy]) => {
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(v)).attr('y2', y(v)).style('stroke', 'var(--ui-chart-reference)').style('stroke-dasharray', '2 4');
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
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r + 8).attr('y1', y(25)).attr('y2', y(25)).style('stroke', 'var(--ui-chart-reference)');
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
  svg.append('rect').attr('y', 34).attr('width', W).attr('height', 14).attr('rx', 4).style('fill', 'var(--ui-chart-grid)');
  svg.append('rect').attr('x', x(a)).attr('y', 34).attr('width', x(b) - x(a)).attr('height', 14).style('fill', C.direct);
  svg.append('text').attr('x', x(a)).attr('y', 24).text('UN ' + a + ' to ' + b);
  svg.append('text').attr('x', 0).attr('y', 68).text('0'); svg.append('text').attr('x', W).attr('y', 68).attr('text-anchor', 'end').text(f0(x.domain()[1]) + ' litres');
  if (l == null) return;
  svg.append('line').attr('x1', x(l)).attr('x2', x(l)).attr('y1', 28).attr('y2', 54).style('stroke', 'var(--color-fg)').style('stroke-width', 3).style('stroke-linecap', 'round');
  svg.append('text').attr('class', 'val').attr('x', Math.max(14, Math.min(W - 14, x(l)))).attr('y', 70).attr('text-anchor', 'middle').text('You');
});
const redo = () => { dash.draw('b-litres'); dash.draw('b-scale'); };
for (const [a, b] of [['#in-m3', '#sl-m3'], ['#in-people', '#sl-people']]) for (const [from, to] of [[a, b], [b, a]]) each(from, (i) => i.addEventListener('input', () => { if (i.value !== '') each(to, (o) => { o.value = i.value; }); redo(); }));
