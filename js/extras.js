/* ---------- Distritos (barras por partido), enlaces de sección, presupuesto electoral y logotipos ---------- */
(function () {
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const okId = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{6,80}$/.test(v);
  const mdp = (v) => '$' + (v / 1e6).toLocaleString('es-MX', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' mdp';
  const N = (v) => +v || 0;
  window.biLogo = (siglas) => { const p = dash.data('partidos'); if (p.status !== 'ok') return null; const r = p.data.find((x) => x.siglas === siglas); return r && okId(r.logo) ? '/_blob/' + r.logo : null; };

  /* --- Distritos: barras apiladas anchas, con los colores de cada partido --- */
  const BCOL = {'PAN y aliados': 'PAN', 'Morena y aliados': 'Morena', 'MC': 'MC', 'PRI y aliados': 'PRI'};
  const FALLBACK = {'PAN y aliados': '#2E008B', 'Morena y aliados': '#AF272F', 'MC': '#FF8200', 'PRI y aliados': '#BE3A34', 'Independiente': '#6B7280', 'Otros': '#B9C2CC'};
  const CORTO = {'PAN y aliados': 'PAN', 'Morena y aliados': 'Morena', 'MC': 'MC', 'PRI y aliados': 'PRI', 'Independiente': 'Ind.', 'Otros': 'Otros'};
  const ORDEN = ['PAN y aliados', 'Morena y aliados', 'MC', 'PRI y aliados', 'Independiente', 'Otros'];
  const colorBloque = (b) => { const p = dash.data('partidos'); const r = p.status === 'ok' ? p.data.find((x) => x.siglas === BCOL[b]) : null; return r && /^#[0-9a-f]{6}$/i.test(r.color || '') ? r.color : (FALLBACK[b] || FALLBACK.Otros); };
  const tinta = (hex) => { const c = d3.rgb(hex); return (c.r * 299 + c.g * 587 + c.b * 114) / 1000 > 150 ? '#1b1b1b' : '#fff'; };
  dash.draw('ch_dist', (e) => {
    const d = dash.data('res_dist'); if (!biStatus(e, d.status)) return;
    e.replaceChildren();
    const rows = d.data.filter((r) => r.eleccion_id === BI.sel.distrito);
    if (!rows.length) { e.textContent = 'Sin datos para esta elección.'; return; }
    const by = d3.rollups(rows, (v) => { const tot = N(v[0].votacion_total); const b = d3.rollups(v, (w) => d3.sum(w, (x) => N(x.votos)), (x) => x.bloque).map(([k, s]) => ({bloque: k, pct: s / tot * 100, votos: s})); return {tot, b, mun: v[0].municipios}; }, (r) => +r.distrito).sort((a, c) => a[0] - c[0]);
    const blocs = ORDEN.filter((b) => rows.some((r) => r.bloque === b));
    const ley = el('div', 'bi-legend'); blocs.forEach((b) => { const s = el('span'); const i = el('i', 'bi-dot'); i.style.background = colorBloque(b); s.append(i, b); ley.append(s); }); e.append(ley);
    const w = Math.max(300, e.clientWidth || 320), narrow = w < 560, rowH = 30, barH = 20, labW = narrow ? 40 : 190, rightW = narrow ? 64 : 104, top = 8, h = top + by.length * rowH + 24;
    const x = d3.scaleLinear().domain([0, 100]).range([labW, w - rightW]);
    const svg = d3.select(e).append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', 'Reparto del voto por bloque en los 18 distritos locales, ' + BI.ELEC[BI.sel.distrito] + '; cada barra se mide sobre el 100% de la votación del distrito, incluidos nulos');
    const tip = d3.select(e).append('div').attr('class', 'bi-tip').style('display', 'none');
    [0, 25, 50, 75, 100].forEach((t) => {
      svg.append('line').attr('x1', x(t)).attr('x2', x(t)).attr('y1', top).attr('y2', h - 18).style('stroke', 'var(--color-border-line)').style('stroke-dasharray', t === 50 ? '4 3' : '1 4');
      svg.append('text').attr('x', x(t)).attr('y', h - 4).attr('text-anchor', 'middle').style('font-size', '11px').style('fill', 'var(--color-fg-muted)').text(t + '%');
    });
    by.forEach(([dist, o], i) => {
      const y = top + i * rowH, g = svg.append('g').attr('class', 'dist-row');
      g.append('rect').attr('x', 0).attr('y', y).attr('width', w).attr('height', rowH).style('fill', i % 2 ? 'transparent' : 'color-mix(in srgb, var(--color-fg) 3%, transparent)');
      g.append('text').attr('x', 4).attr('y', y + rowH / 2 + 4).style('font-size', '12px').style('font-weight', 600).style('fill', 'var(--color-fg)').text('D' + dist);
      if (!narrow) g.append('text').attr('x', 34).attr('y', y + rowH / 2 + 4).style('font-size', '11px').style('fill', 'var(--color-fg-muted)').text(String(o.mun).length > 26 ? String(o.mun).slice(0, 25) + '…' : o.mun);
      const segs = o.b.slice().sort((a, c) => ORDEN.indexOf(a.bloque) - ORDEN.indexOf(c.bloque));
      let acc = 0;
      segs.forEach((s) => {
        const x0 = x(acc), x1 = x(acc + s.pct), wd = Math.max(0, x1 - x0 - 2), col = colorBloque(s.bloque);
        const r = g.append('rect').attr('x', x0 + 1).attr('y', y + (rowH - barH) / 2).attr('width', wd).attr('height', barH).attr('rx', 4).style('fill', col);
        if (wd > 34) g.append('text').attr('x', x0 + 1 + wd / 2).attr('y', y + rowH / 2 + 4).attr('text-anchor', 'middle').style('font-size', '11px').style('font-weight', 600).style('fill', tinta(col)).style('pointer-events', 'none').text(Math.round(s.pct) + '%');
        r.on('pointerenter pointermove', (ev) => { const b = e.getBoundingClientRect(); tip.style('display', 'block').style('left', Math.min(ev.clientX - b.left + 12, b.width - 250) + 'px').style('top', (ev.clientY - b.top + 12) + 'px').text('Distrito ' + dist + ' · ' + s.bloque + ': ' + BI.pf(s.pct) + ' (' + BI.nf.format(s.votos) + ' votos)'); })
          .on('pointerleave', () => tip.style('display', 'none'));
        acc += s.pct;
      });
      const [p1, p2] = o.b.slice().sort((a, c) => c.pct - a.pct);
      g.append('text').attr('x', w - rightW + 10).attr('y', y + rowH / 2 + 4).style('font-size', '12px').style('font-weight', 700).style('fill', colorBloque(p1.bloque))
        .text(CORTO[p1.bloque] + (p2 ? ' +' + (p1.pct - p2.pct).toLocaleString('es-MX', {maximumFractionDigits: 1}) : ''));
    });
  });

  /* --- Enlace propio para cada sección --- */
  document.querySelectorAll('[data-anchor]').forEach((btn) => btn.addEventListener('click', () => {
    const id = btn.dataset.anchor; const t = document.getElementById(id);
    if (window.dash && dash.setLink) dash.setLink(id);
    if (t) t.scrollIntoView({behavior: 'smooth', block: 'start'});
    document.querySelectorAll('[data-anchor]').forEach((b) => b.classList.toggle('copiado', b === btn));
    setTimeout(() => btn.classList.remove('copiado'), 4000);
  }));
  (function abrirSeccion() {
    const h = decodeURIComponent((location.hash || '').slice(1)); if (!h) return;
    const t = document.getElementById(h); if (!t || t.hasAttribute('data-panel')) return;
    const panel = t.closest('[data-panel]'); if (!panel) return;
    document.querySelectorAll('[data-tab="' + panel.getAttribute('data-panel') + '"]').forEach((b) => b.click());
    if (window.dash && dash.setLink) dash.setLink(h);
    setTimeout(() => t.scrollIntoView({block: 'start'}), 400);
  })();

  /* --- Presupuesto electoral 2027 --- */
  dash.calc('pres_resumen', {inputs: ['presupuesto_2027'], title: 'Presupuesto electoral 2027: totales',
    description: 'Suma del proyecto 2027: total, operación del IEE, financiamiento a partidos y candidaturas, y parte de campañas.',
    fn: (presupuesto_2027) => {
      const s = (f) => d3.sum(presupuesto_2027.filter(f), (r) => +r.monto || 0);
      const total = s(() => true), iee = s((r) => r.grupo === 'Operación del IEE'), partidos = s((r) => r.grupo === 'Partidos y candidaturas');
      return [{total, iee, partidos, campanas: s((r) => /campaña/i.test(r.concepto)), pct_iee: +(iee / total * 100).toFixed(1), pct_partidos: +(partidos / total * 100).toFixed(1)}];
    }});
  const kpi = (f, fmt) => (e) => { const s = dash.data('pres_resumen'); if (!biStatus(e, s.status)) return; e.textContent = s.data[0] ? fmt(s.data[0][f]) : '—'; };
  dash.draw('pr_total', kpi('total', mdp));
  dash.draw('pr_iee', kpi('iee', mdp));
  dash.draw('pr_part', kpi('partidos', mdp));
  dash.draw('pr_camp', kpi('campanas', mdp));

  const GCOL = {'Operación del IEE': ['#2F7A2E', '#3E8E3C', '#5AA357', '#7DB978', '#A3CF9F', '#C6E2C3'], 'Partidos y candidaturas': ['#E07B12', '#F28C1B', '#F5A54D', '#F8BE7F', '#FBD7B0']};
  dash.draw('pr_treemap', (e) => {
    const s = dash.data('presupuesto_2027'); if (!biStatus(e, s.status)) return;
    e.replaceChildren();
    const w = Math.max(300, e.clientWidth || 320), h = w < 560 ? 420 : 340;
    const groups = d3.groups(s.data, (r) => r.grupo).map(([g, v]) => ({name: g, children: v.map((r) => ({name: r.concepto, value: +r.monto || 0, grupo: g})).sort((a, b) => b.value - a.value)}));
    const root = d3.hierarchy({name: 'Total', children: groups}).sum((d) => d.value || 0).sort((a, b) => b.value - a.value);
    d3.treemap().size([w, h]).paddingInner(3).paddingOuter(0).paddingTop((d) => d.depth === 1 ? 22 : 0).round(true)(root);
    const total = root.value;
    const svg = d3.select(e).append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', 'Reparto del presupuesto electoral 2027 de Aguascalientes entre la operación del IEE y el financiamiento a partidos');
    const tip = d3.select(e).append('div').attr('class', 'bi-tip').style('display', 'none');
    root.children.forEach((g) => svg.append('text').attr('x', g.x0 + 2).attr('y', g.y0 + 15).style('font-size', '13px').style('font-weight', 700).style('fill', 'var(--color-fg)').text(g.data.name + ' · ' + mdp(g.value) + ' (' + Math.round(g.value / total * 100) + '%)'));
    const leaves = root.leaves();
    const cell = svg.selectAll('g.cell').data(leaves).join('g').attr('class', 'cell').attr('transform', (d) => `translate(${d.x0},${d.y0})`);
    cell.append('rect').attr('width', (d) => Math.max(0, d.x1 - d.x0)).attr('height', (d) => Math.max(0, d.y1 - d.y0)).attr('rx', 6)
      .style('fill', (d) => { const pal = GCOL[d.data.grupo] || ['#999']; return pal[Math.min(pal.length - 1, d.parent.children.indexOf(d))]; });
    cell.each(function (d) {
      const cw = d.x1 - d.x0, ch = d.y1 - d.y0; if (cw < 70 || ch < 34) return;
      const t = d3.select(this).append('text').attr('x', 8).attr('y', 18).style('fill', '#fff').style('font-size', '12px');
      const words = d.data.name.split(' '); let line = '', ln = 0; const maxC = Math.floor((cw - 14) / 6.6);
      words.forEach((wd) => { if ((line + ' ' + wd).trim().length > maxC && line) { if (ln < 2) t.append('tspan').attr('x', 8).attr('dy', ln ? 14 : 0).text(line); line = wd; ln++; } else line = (line + ' ' + wd).trim(); });
      if (ln < 3) t.append('tspan').attr('x', 8).attr('dy', ln ? 14 : 0).text(line);
      if (ch > 34 + Math.min(ln, 2) * 14) d3.select(this).append('text').attr('x', 8).attr('y', 18 + (Math.min(ln, 2) + 1) * 15).style('fill', '#fff').style('font-size', '13px').style('font-weight', 700).text(mdp(d.value));
    });
    cell.on('pointerenter pointermove', (ev, d) => { const r = e.getBoundingClientRect(); tip.style('display', 'block').style('left', Math.min(ev.clientX - r.left + 12, r.width - 250) + 'px').style('top', (ev.clientY - r.top + 12) + 'px').text(d.data.grupo + ' · ' + d.data.name + ': ' + mdp(d.value) + ' (' + (d.value / total * 100).toLocaleString('es-MX', {maximumFractionDigits: 1}) + '% del total)'); })
      .on('pointerleave', () => tip.style('display', 'none'));
  });

  dash.draw('pr_fin', (e) => {
    const s = dash.data('financiamiento_2026'), p = dash.data('partidos'); if (!biStatus(e, s.status)) return;
    e.replaceChildren();
    const tip = el('div', 'bi-tip'); tip.style.display = 'none'; tip.style.maxWidth = '260px';
    const rows = s.data.slice().sort((a, b) => N(b.total) - N(a.total)); const tot = d3.sum(rows, (r) => N(r.total)), max = d3.max(rows, (r) => N(r.total)) || 1;
    rows.forEach((r) => {
      const pr = p.status === 'ok' ? p.data.find((x) => x.siglas === r.siglas) : null;
      const row = el('div', 'fin-row'); row.setAttribute('data-key', r.siglas);
      const logo = el('span', 'fin-logo'); if (pr && okId(pr.logo)) { const im = el('img'); im.src = '/_blob/' + pr.logo; im.alt = r.siglas; logo.append(im); } else logo.append(el('b', null, r.siglas.slice(0, 3)));
      const name = el('span', 'fin-name', r.siglas);
      const track = el('span', 'fin-track'); const fill = el('span', 'fin-fill'); fill.style.width = (N(r.total) / max * 100) + '%'; fill.style.background = pr && /^#[0-9a-f]{6}$/i.test(pr.color || '') ? pr.color : 'var(--b-otr)'; track.append(fill);
      const val = el('span', 'fin-val', N(r.total) ? mdp(N(r.total)) + ' · ' + (N(r.total) / tot * 100).toLocaleString('es-MX', {maximumFractionDigits: 1}) + '%' : 'Sin financiamiento');
      row.append(logo, name, track, val); e.append(row);
      row.addEventListener('pointerenter', () => { row.classList.add('activo'); });
      row.addEventListener('pointermove', (ev) => { const b = e.getBoundingClientRect(); tip.style.display = 'block'; tip.style.left = Math.min(ev.clientX - b.left + 12, b.width - 260) + 'px'; tip.style.top = (ev.clientY - b.top + 14) + 'px';
        tip.textContent = (pr ? pr.nombre : r.siglas) + ': ' + (N(r.total) ? mdp(N(r.total)) + ' (' + BI.nf.format(Math.round(N(r.total))) + ' pesos), ' + (N(r.total) / tot * 100).toLocaleString('es-MX', {maximumFractionDigits: 1}) + '% del total. Ordinarias ' + mdp(N(r.ordinarias)) + ' · específicas ' + mdp(N(r.especificas)) + '.' : 'sin financiamiento ordinario en 2026.'); });
      row.addEventListener('pointerleave', () => { row.classList.remove('activo'); tip.style.display = 'none'; });
    });
    e.append(tip);
  });
})();
