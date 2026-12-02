/* ---------- Análisis de encuestas, fichas y noticias (rev. 26 nov; versión pública) ---------- */
(function () {
  const TOK = {Ruvalcaba: 'Ruvalcaba', MartinDelCampo: 'Martín del Campo', Montanez: 'Montañez', Munoz: 'Muñoz', Martinez: 'Lorena Martínez', Ambriz: 'Ambriz', Olivares: 'Olivares', Macias: 'Macías'};
  const today = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); };
  const ts = (v) => { const p = String(v || '').split('-').map(Number); if (!p[0]) return NaN; return Date.UTC(p[0], (p[1] || 1) - 1, p[2] || 15); };
  const N = (v) => +v || 0;
  const PARTY_OF = {MartinDelCampo: 'PAN', Montanez: 'PAN', Ruvalcaba: 'Morena', Munoz: 'MC', Ambriz: 'PRI', Olivares: 'PRI', Macias: 'PRI'};
  const PB = {PAN: 'PAN y aliados', Morena: 'Morena y aliados', MC: 'MC', PRI: 'PRI y aliados'};
  const PCOL = {PAN: 'var(--b-pan)', PRI: 'var(--b-pri)', PVEM: 'var(--b-pvem)', PT: 'var(--b-pt)', MC: 'var(--b-mc)', Morena: 'var(--b-mor)', PAZ: 'var(--b-paz)', 'Somos México': 'var(--b-sm)', PAS: 'var(--b-pas)', APA: 'var(--b-apa)', MLA: 'var(--b-mla)', PRD: 'var(--b-prd)', Independiente: 'var(--b-ind)'};
  const partyOf = (r) => { if (r && r.partido && PCOL[r.partido]) return r.partido; const o = String((r && r.opcion) || r || ''); const m = /\(([^)]+)\)\s*$/.exec(o); if (m && PCOL[m[1]]) return m[1]; if (PCOL[o.trim()]) return o.trim(); if (/morena/i.test(o)) return 'Morena'; for (const k in TOK) if (PARTY_OF[k] && o.includes(TOK[k])) return PARTY_OF[k]; return null; };
  window.biPC = (r) => { const p = partyOf(r); return p ? PCOL[p] : (/aún no|otro|ninguno|no sabe|no decide/i.test(String((r && r.opcion) || '')) ? 'var(--b-otr)' : 'var(--b-ind)'); };
  const bloc0 = (o) => { o = String(o || ''); if (/\(PAN\)|^PAN$/.test(o)) return 'PAN y aliados'; if (/Morena/i.test(o)) return 'Morena y aliados'; if (/\(MC\)|^MC$/.test(o)) return 'MC'; if (/\(PRI\)|^PRI$/.test(o)) return 'PRI y aliados'; return null; };
  const bloc = (o, r) => { const p = partyOf(r || o); return p ? (PB[p] || null) : bloc0(o); };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const lnk = (u, t, cls) => { const s = BI.safeUrl(u); if (!s) return null; const a = el('a', cls || null, t); a.href = s; return a; };
  const f1 = (v) => (v == null || isNaN(v)) ? '—' : v.toLocaleString('es-MX', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  window.BI_TOK = TOK;
  document.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => { const t = document.querySelector('[data-tab="' + b.dataset.goto + '"]'); if (t) { t.click(); window.scrollTo({top: 0, behavior: 'smooth'}); } }));

  dash.calc('enc_polls', {inputs: ['encuestas'], title: 'Encuestas estatales: PAN contra Morena',
    fn: (enc) => {
      const t = today(), g = new Map();
      for (const r of enc) {
        if (/interna/i.test(r.escenario || '') || /capital/i.test(r.ambito || '')) continue;
        const b = bloc(r.opcion, r); if (!b) continue;
        const k = r.casa + '|' + r.fecha;
        const o = g.get(k) || {clave: k, casa: r.casa, fecha: r.fecha, muestra: N(r.muestra) || null, fuente_url: r.fuente_url, metodologia: r.metodologia || '', esc: new Map()};
        const e = o.esc.get(r.escenario) || {}; e[b] = N(r.valor); o.esc.set(r.escenario, e); g.set(k, o);
      }
      const out = [];
      for (const o of g.values()) {
        const es = [...o.esc.values()].filter((e) => e['PAN y aliados'] != null && e['Morena y aliados'] != null);
        if (!es.length) continue;
        const pan = d3.mean(es, (e) => e['PAN y aliados']), mor = d3.mean(es, (e) => e['Morena y aliados']);
        const age = Math.max(0, (t - ts(o.fecha)) / 864e5);
        const peso = Math.pow(0.5, age / 30) * Math.sqrt((o.muestra || 400) / 400);
        out.push({clave: o.clave, casa: o.casa, fecha: o.fecha, muestra: o.muestra, escenarios: es.length, pan: +pan.toFixed(1), morena: +mor.toFixed(1), margen: +(pan - mor).toFixed(1), pan2p: +(pan / (pan + mor) * 100).toFixed(1), peso: +peso.toFixed(3), fuente_url: o.fuente_url, metodologia: o.metodologia});
      }
      return out.sort((a, b) => ts(b.fecha) - ts(a.fecha));
    }});

  dash.calc('agregado', {inputs: ['enc_polls'], title: 'Promedio ponderado de encuestas',
    fn: (p) => {
      if (!p.length) return [];
      const W = d3.sum(p, (r) => r.peso) || 1, avg = (f) => d3.sum(p, (r) => r[f] * r.peso) / W;
      const pan = avg('pan'), mor = avg('morena');
      return [{pan: +pan.toFixed(1), morena: +mor.toFixed(1), margen: +(pan - mor).toFixed(1), pan2p: +avg('pan2p').toFixed(1), encuestas: p.length, casas: new Set(p.map((r) => r.casa)).size,
        min_margen: d3.min(p, (r) => r.margen), max_margen: d3.max(p, (r) => r.margen), todas_pan: p.every((r) => r.margen > 0), ultima: p[0].fecha, lider: pan >= mor ? 'PAN y aliados' : 'Morena y aliados'}];
    }});

  dash.calc('candidatos', {inputs: ['encuestas'], title: 'Promedio por aspirante en careos',
    fn: (enc) => {
      const t = today(), m = new Map();
      for (const r of enc) {
        if (/interna|partido/i.test(r.escenario || '') || /capital/i.test(r.ambito || '')) continue;
        let mm = /^(.+?) \(([^)]+)\)$/.exec(r.opcion || '');
        if (!mm && r.partido && !PCOL[String(r.opcion).trim()] && !/aún no|otro|ninguno|no sabe/i.test(r.opcion || '')) mm = [null, r.opcion, r.partido];
        if (!mm) continue;
        const w = Math.pow(0.5, Math.max(0, (t - ts(r.fecha)) / 864e5) / 30);
        const o = m.get(mm[1]) || {aspirante: mm[1], partido: mm[2], bloque: bloc(r.opcion, r), color: PCOL[mm[2]] || 'var(--b-ind)', s: 0, w: 0, n: 0, ultima: ''};
        o.s += N(r.valor) * w; o.w += w; o.n += 1; if (String(r.fecha) > o.ultima) o.ultima = r.fecha; m.set(mm[1], o);
      }
      return [...m.values()].map((o) => ({aspirante: o.aspirante, partido: o.partido, bloque: o.bloque, color: o.color, promedio: +(o.s / o.w).toFixed(1), menciones: o.n, ultima: o.ultima})).sort((a, b) => b.promedio - a.promedio);
    }});

  dash.calc('estim_mun', {inputs: ['res_mun', 'agregado'], title: 'Estimación por municipio (gubernatura)',
    fn: (res, agg) => {
      if (!agg.length) return [];
      const g = res.filter((r) => r.eleccion_id === 'gob2022' && !/sin equivalencia/.test(r.municipio));
      const by = d3.rollup(g, (v) => ({pan: d3.sum(v.filter((r) => r.bloque === 'PAN y aliados'), (r) => N(r.votos)), mor: d3.sum(v.filter((r) => r.bloque === 'Morena y aliados'), (r) => N(r.votos))}), (r) => r.municipio);
      let P = 0, M = 0; for (const v of by.values()) { P += v.pan; M += v.mor; }
      const base = P / (P + M) * 100, swing = agg[0].pan2p - base;
      return [...by].map(([mun, v]) => {
        const b22 = v.pan / (v.pan + v.mor) * 100, est = Math.max(0, Math.min(100, b22 + swing)), mg = 2 * est - 100;
        return {municipio: mun, pan2p_2022: +b22.toFixed(1), pan2p_est: +est.toFixed(1), margen_est: +mg.toFixed(1), adelante: mg >= 0 ? 'PAN y aliados' : 'Morena y aliados', lectura: Math.abs(mg) < 6 ? 'Competido' : (Math.abs(mg) < 15 ? 'Ventaja' : 'Ventaja amplia'), oscilacion: +swing.toFixed(1)};
      }).sort((a, b) => a.margen_est - b.margen_est);
    }});

  dash.draw('partidos_chips', (e) => {
    const s = dash.data('partidos'); if (!biStatus(e, s.status)) return; e.replaceChildren();
    s.data.forEach((r) => { const d = el('div', 'bi-party'); const i = el('i'); i.style.background = /^#[0-9a-f]{6}$/i.test(r.color || '') ? r.color : 'var(--b-otr)';
      if (/^[A-Za-z0-9_-]{6,80}$/.test(r.logo || '')) { const im = el('img', 'bi-party-logo'); im.src = '/_blob/' + r.logo; im.alt = 'Logotipo de ' + r.siglas; d.classList.add('con-logo'); d.append(im); } const t = el('div'); t.append(el('b', null, r.siglas), el('span', null, r.nombre + ' · ' + r.tipo + (r.nota ? ' · ' + r.nota : '')), (() => { const L = el('span', 'bi-party-links'); [[r.web, 'Sitio oficial'], [r.web_ags, 'En Aguascalientes'], [r.ficha_iee, 'Ficha en el IEE']].forEach(([u, txt]) => { const a = lnk(u, txt); if (a) { a.target = '_blank'; a.rel = 'noopener'; L.append(a); } }); return L; })()); d.append(i, t); e.append(d); });
  });

  dash.draw('hoy_lider', (e) => {
    const a = dash.data('agregado'); if (!biStatus(e, a.status)) return;
    const r = a.data[0]; if (!r) { e.textContent = 'Aún no hay encuestas estatales suficientes.'; return; }
    e.replaceChildren();
    const panLid = r.lider === 'PAN y aliados';
    const L = panLid ? ['el PAN', 'el PAN y sus aliados', r.pan, 'Morena', 'Morena y sus aliados', r.morena] : ['Morena', 'Morena y sus aliados', r.morena, 'el PAN', 'el PAN y sus aliados', r.pan];
    const h = el('div', 'bi-lead');
    h.append('En la carrera por la gubernatura, hoy va adelante ', el('b', null, L[0]), '. ', L[1][0].toUpperCase() + L[1].slice(1) + ' tienen ', el('b', null, f1(L[2]) + '%'), ' de la intención de voto, contra ', el('b', null, f1(L[5]) + '%'), ' de ' + L[4] + ', su competidor más cercano, en el promedio de ' + r.encuestas + ' encuestas estatales de ' + r.casas + ' casas. Ventaja de ' + L[0] + ' sobre ' + L[3] + ': ', el('b', null, f1(Math.abs(r.margen)) + ' puntos'), '.');
    const p = el('p', 'bi-muted', (r.todas_pan ? 'Todas las encuestas estatales publicadas ponen al PAN adelante' : 'Las encuestas no coinciden en quién va adelante') + ' (ventajas de ' + f1(r.min_margen) + ' a ' + f1(r.max_margen) + ' puntos). Las encuestas describen el momento; faltan más de seis meses y aún no hay candidaturas oficiales.');
    e.append(h, p);
  });

  dash.draw('ch_agg', (e) => {
    const s = dash.data('enc_polls'), a = dash.data('agregado'); if (!biStatus(e, s.status)) return;
    e.replaceChildren(); const rows = s.data.slice().sort((x, y) => ts(x.fecha) - ts(y.fecha)); if (!rows.length) { e.textContent = 'Sin encuestas.'; return; }
    const w = Math.max(300, e.clientWidth || 320), h = 240, m = {l: 40, r: 12, t: 12, b: 28};
    const x = d3.scaleUtc().domain([d3.min(rows, (r) => ts(r.fecha)) - 7 * 864e5, today() + 3 * 864e5]).range([m.l, w - m.r]);
    const y = d3.scaleLinear().domain([0, Math.max(60, d3.max(rows, (r) => r.pan) + 5)]).range([h - m.b, m.t]);
    const svg = d3.select(e).append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', 'Porcentaje de PAN y de Morena en cada encuesta estatal, con el promedio ponderado');
    const tip = d3.select(e).append('div').attr('class', 'bi-tip').style('display', 'none');
    y.ticks(5).forEach((v) => { svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(v)).attr('y2', y(v)).style('stroke', 'var(--color-border-line)'); svg.append('text').attr('x', m.l - 6).attr('y', y(v) + 4).attr('text-anchor', 'end').style('font-size', '11px').style('fill', 'var(--color-fg-muted)').text(v + '%'); });
    const mes = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    x.ticks(d3.utcMonth.every(1)).forEach((d) => svg.append('text').attr('x', x(d)).attr('y', h - 8).attr('text-anchor', 'middle').style('font-size', '11px').style('fill', 'var(--color-fg-muted)').text(mes[d.getUTCMonth()]));
    [['pan', 'var(--b-pan)'], ['morena', 'var(--b-mor)']].forEach(([f, c]) => {
      svg.selectAll('circle.' + f).data(rows).join('circle').attr('class', f).attr('cx', (r) => x(ts(r.fecha))).attr('cy', (r) => y(r[f])).attr('r', (r) => (/acenta/i.test(r.casa) ? 6 : 4) + 3 * Math.min(1, r.peso)).style('fill', c).style('opacity', (r) => /acenta/i.test(r.casa) ? 1 : 0.75).style('stroke', (r) => /acenta/i.test(r.casa) ? 'var(--bi-yellow)' : null).style('stroke-width', (r) => /acenta/i.test(r.casa) ? 3 : null)
        .on('pointerenter pointermove', (ev, r) => { const b = e.getBoundingClientRect(); tip.style('display', 'block').style('left', Math.min(ev.clientX - b.left + 10, b.width - 240) + 'px').style('top', (ev.clientY - b.top + 10) + 'px').text(r.casa + ' · ' + BI.fecha(r.fecha) + ': PAN ' + f1(r.pan) + '%, Morena ' + f1(r.morena) + '%. Peso en el promedio: ' + f1(r.peso * 100) + '.'); })
        .on('pointerleave', () => tip.style('display', 'none'));
    });
    const ag = a.status === 'ok' && a.data[0];
    if (ag) [['pan', 'var(--b-pan)'], ['morena', 'var(--b-mor)']].forEach(([f, c]) => {
      svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(ag[f])).attr('y2', y(ag[f])).style('stroke', c).style('stroke-width', 2).style('stroke-dasharray', '6 4');
      svg.append('text').attr('x', w - m.r).attr('y', y(ag[f]) - 5).attr('text-anchor', 'end').style('font-size', '12px').style('font-weight', 600).style('fill', c).text('Promedio ' + (f === 'pan' ? 'PAN' : 'Morena') + ': ' + f1(ag[f]) + '%');
    });
  });

  dash.draw('tb_polls', (tb) => {
    const s = dash.data('enc_polls'); if (s.status !== 'ok') return; tb.replaceChildren();
    s.data.forEach((r) => { const tr = tb.insertRow(); tr.setAttribute('data-key', r.clave); if (/acenta/i.test(r.casa)) tr.className = 'sel';
      [r.casa, BI.fecha(r.fecha), r.muestra ? BI.nf.format(r.muestra) : 's/d', f1(r.pan) + '%', f1(r.morena) + '%', '+' + f1(r.margen), f1(r.peso * 100)].forEach((v) => { tr.insertCell().textContent = v; });
      const c = tr.insertCell(); const a = lnk(r.fuente_url, 'Fuente'); if (a) c.append(a); });
  });

  /* --- Encuesta propia: Acenta-Radiogrupo, destacada --- */
  dash.draw('enc_acenta', (e) => {
    const s = dash.data('encuestas'); if (!biStatus(e, s.status)) return; e.replaceChildren();
    const A = s.data.filter((r) => /acenta/i.test(String(r.casa || '')));
    if (!A.length) { e.append(el('p', 'bi-muted', 'Todavía no hay mediciones de Acenta-Radiogrupo registradas para 2027.')); return; }
    const grupos = d3.groups(A, (r) => r.fecha + '|' + r.escenario).sort((a, b) => (a[0] < b[0] ? 1 : -1));
    const [, rows] = grupos[0], r0 = rows[0];
    const hd = el('div', 'ac-head'); hd.append(el('span', 'ac-sello', 'Encuesta Acenta · Radiogrupo'), el('span', 'bi-muted', BI.fecha(r0.fecha) + ' · ' + r0.escenario)); e.append(hd);
    const bars = el('div', 'ac-bars');
    const top = rows.slice().sort((a, b) => N(b.valor) - N(a.valor)); const max = d3.max(top, (r) => N(r.valor)) || 1;
    top.forEach((r) => {
      const row = el('div', 'ac-row'); const lab = el('span', 'ac-lab', r.opcion);
      const lg = window.biLogo && r.partido ? window.biLogo(r.partido) : null; if (lg) { const im = el('img', 'ac-logo'); im.src = lg; im.alt = ''; lab.prepend(im); }
      const tr = el('span', 'ac-track'); const fi = el('span', 'ac-fill'); fi.style.width = (N(r.valor) / max * 100) + '%'; fi.style.background = window.biPC ? window.biPC(r) : 'var(--b-otr)'; tr.append(fi);
      row.append(lab, tr, el('b', 'ac-val', f1(N(r.valor)) + '%')); bars.append(row);
    });
    e.append(bars);
    const p = el('p', 'bi-muted'); p.append((r0.metodologia || '') + '. Acenta levanta esta serie para Radiogrupo, grupo de medios de Bi Noticias. ');
    const a = lnk(r0.fuente_url, 'Ver la nota en Bi Noticias →'); if (a) { a.target = '_blank'; a.rel = 'noopener'; p.append(a); }
    e.append(p);
    if (grupos.length > 1) { const ul = el('ul', 'ac-prev'); grupos.slice(1).forEach(([k, rs]) => { const li = el('li'); const l = lnk(rs[0].fuente_url, BI.fecha(rs[0].fecha) + ' · ' + rs[0].escenario); li.append(l || (BI.fecha(rs[0].fecha) + ' · ' + rs[0].escenario)); ul.append(li); }); e.append(el('div', 'ac-prevt', 'Mediciones anteriores de Acenta-Radiogrupo'), ul); }
  });

  dash.draw('cand_bars', (e) => {
    const s = dash.data('candidatos'); if (!biStatus(e, s.status)) return;
    if (!s.data.length) { e.textContent = 'Sin careos con nombres.'; return; }
    hbars(e, s.data.map((r) => ({label: r.aspirante + ' (' + r.partido + ')', pct: r.promedio, color: r.color || BI.COL[r.bloque] || 'var(--b-otr)', tip: r.aspirante + ': ' + f1(r.promedio) + '% en promedio, ' + r.menciones + ' escenario(s); último ' + BI.fecha(r.ultima)})), {aria: 'Porcentaje promedio de cada aspirante en los careos estatales'});
  });

  dash.draw('mapa_est', (e) => {
    const s = dash.data('estim_mun'), g = dash.data('geo_municipios'); if (!biStatus(e, s.status) || !biStatus(e, g.status)) return;
    const gj = window.biGeo ? biGeo(g) : null; if (!gj) { e.textContent = 'Sin cartografía.'; return; }
    e.replaceChildren(); const rows = new Map(s.data.map((r) => [r.municipio, r]));
    const w = Math.max(280, e.clientWidth || 320), h = Math.round(w * 0.95), proj = d3.geoMercator().fitExtent([[4, 4], [w - 4, h - 4]], gj), path = d3.geoPath(proj);
    const svg = d3.select(e).append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', 'Estimación de quién va adelante en la gubernatura en cada municipio');
    const tip = d3.select(e).append('div').attr('class', 'bi-tip').style('display', 'none');
    svg.selectAll('path').data(gj.features).join('path').attr('d', path).attr('class', 'bi-mun').style('stroke', '#fff').style('stroke-width', 0.75).style('stroke-linejoin', 'round')
      .style('fill', (f) => { const r = rows.get(f.properties.municipio); return r ? BI.COL[r.adelante] : 'var(--b-otr)'; })
      .style('fill-opacity', (f) => { const r = rows.get(f.properties.municipio); return r ? 0.35 + 0.65 * Math.min(1, Math.abs(r.margen_est) / 40) : 0.3; })
      .on('pointerenter pointermove', (ev, f) => { const r = rows.get(f.properties.municipio); const b = e.getBoundingClientRect(); tip.style('display', 'block').style('left', Math.min(ev.clientX - b.left + 10, b.width - 240) + 'px').style('top', (ev.clientY - b.top + 10) + 'px').text(r ? r.municipio + ': ' + (r.adelante === 'PAN y aliados' ? 'PAN' : 'Morena') + ' adelante por ' + f1(Math.abs(r.margen_est)) + ' pts (estimación). En 2022, el PAN tuvo ' + f1(r.pan2p_2022) + '% del voto PAN+Morena.' : f.properties.municipio); })
      .on('pointerleave', () => tip.style('display', 'none'));
    svg.selectAll('text').data(gj.features).join('text').attr('transform', (f) => 'translate(' + path.centroid(f) + ')').attr('text-anchor', 'middle').attr('class', 'bi-maplab').style('font-size', Math.max(10, w / 46) + 'px')
      .text((f) => { const r = rows.get(f.properties.municipio); return r ? (r.margen_est >= 0 ? '+' : '−') + Math.abs(Math.round(r.margen_est)) : ''; });
  });
  dash.draw('tb_est', (tb) => {
    const s = dash.data('estim_mun'); if (s.status !== 'ok') return; tb.replaceChildren();
    s.data.forEach((r) => { const tr = tb.insertRow(); tr.setAttribute('data-key', r.municipio);
      const c = tr.insertCell(); const d = el('i', 'bi-dot'); d.style.background = BI.COL[r.adelante]; c.append(d, r.municipio);
      [r.adelante === 'PAN y aliados' ? 'PAN' : 'Morena', f1(Math.abs(r.margen_est)) + ' pts', r.lectura, f1(r.pan2p_2022) + '%', f1(r.pan2p_est) + '%'].forEach((v) => { tr.insertCell().textContent = v; }); });
  });

  dash.draw('claves', (e) => {
    const g = dash.data('ganadores'), k = dash.data('kpi'), st = dash.data('estatal'); if (!biStatus(e, g.status)) return;
    if (k.status !== 'ok' || st.status !== 'ok' || !k.data[0]) return;
    e.replaceChildren(); const kk = k.data[0], ul = el('ol', 'bi-claves');
    const a24 = g.data.filter((r) => r.eleccion_id === 'ayu2024'), g22 = g.data.filter((r) => r.eleccion_id === 'gob2022');
    const close = a24.slice().sort((a, b) => a.margen - b.margen)[0];
    const mor22 = st.data.filter((r) => r.eleccion_id === 'gob2022' && r.bloque === 'Morena y aliados').reduce((s, r) => s + r.pct, 0);
    const morBest = g22.slice().sort((a, b) => a.margen - b.margen)[0];
    const items = [
      ['Gubernatura 2022: ', 'el PAN y sus aliados ganaron con ' + BI.pf(kk.gob22_pct) + ' y ' + f1(kk.gob22_margen) + ' puntos de ventaja; ganaron en los ' + g22.filter((r) => r.bloque === 'PAN y aliados').length + ' municipios.'],
      ['Morena fue segundo en 2022 ', 'con ' + BI.pf(mor22) + ' del voto estatal; su municipio más cerrado fue ' + morBest.municipio + ' (perdió por ' + f1(morBest.margen) + ' puntos).'],
      ['Ayuntamientos 2024: ', 'PAN y aliados ganaron ' + kk.ayu24_pan + ' de 11 municipios y Morena ' + kk.ayu24_mor + '; ' + kk.ayu24_otros + ' quedó en manos de otra fuerza.'],
      ['La elección más cerrada de 2024 ', 'fue ' + close.municipio + ': ' + close.ganador + ' ganó por ' + f1(close.margen) + ' puntos.'],
      ['La capital pesa mucho: ', 'concentró ' + BI.pf(a24.find((r) => r.municipio === 'Aguascalientes').votacion_total / kk.ayu24_votos * 100) + ' de los votos de 2024.']];
    items.forEach(([b, t]) => { const li = el('li'); li.append(el('b', null, b), t); ul.append(li); });
    e.append(ul);
  });

  window.BI_PROPIA = (r) => /bi ?noticias|radio ?bi\b|bitv|radiogrupo/i.test(String((r && r.medio) || '')) || /binoticias\.com/i.test(String((r && r.fuente_url) || ''));
  /* Medios que la redacción decidió no usar: no se muestran aunque alguien los registre. */
  window.BI_EXCLUIDO = (r) => /jlm ?noticias|hidroc[aá]lido|noticen/i.test(String((r && r.medio) || '')) || /jlmnoticias\.com|hidrocalidodigital\.com|elhidrocalido|noticen\.com\.mx/i.test(String((r && r.fuente_url) || ''));
  function newsRows() { const b = dash.data('bitacora'); return b.status === 'ok' ? b.data.filter((r) => !window.BI_EXCLUIDO(r)).sort((x, y) => (String(x.fecha) < String(y.fecha) ? 1 : -1)) : null; }
  /* --- Noticias en tarjetas con imagen (estilo portada, colores Bi Noticias) --- */
  const NW_ICO = {
    'Aspirantes': '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    'Partidos': '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    'Autoridad electoral': '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    'Encuestas': '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    'Transparencia': '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    'PREP / resultados': '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    _: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>'};
  const nwSvg = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s; };
  function nwImagen(r) {
    const v = String(r.imagen || '');
    if (/^[A-Za-z0-9_-]{6,80}$/.test(v)) return {src: '/_blob/' + v, tipo: 'foto'};
    if (/^\/_blob\/[A-Za-z0-9_-]{6,80}$/.test(v)) return {src: v, tipo: 'foto'};
    const who = String(r.aspirantes || '').split(';').map((s) => s.trim()).filter(Boolean);
    for (const n of who) { const u = window.biFoto ? window.biFoto(n) : null; if (u) return {src: u, tipo: 'retrato'}; }
    return null;
  }
  function nwThumb(r) {
    const box = el('div', 'nw-img'); const im = nwImagen(r);
    if (im) { const i = el('img'); i.src = im.src; i.alt = ''; i.loading = 'lazy'; box.append(i); box.classList.add(im.tipo === 'retrato' ? 'es-retrato' : 'es-foto'); }
    else { box.classList.add('es-vacia'); box.append(nwSvg(NW_ICO[r.etiqueta] || NW_ICO._)); }
    return box;
  }
  function nwChips(r) {
    const chips = el('div', 'chips');
    String(r.aspirantes || '').split(';').map((s) => s.trim()).filter(Boolean).forEach((n) => { const c = el('button', 'chip', n); c.type = 'button'; c.addEventListener('click', () => window.biOpenFicha && window.biOpenFicha(n)); chips.append(c); });
    return chips.children.length ? chips : null;
  }
  function nwMeta(r) {
    const propia = window.BI_PROPIA(r); const m = el('div', 'nw-meta');
    if (propia) m.append(el('span', 'bi-sello', 'Bi Noticias'), ' ');
    m.append(BI.fecha(r.fecha) + (r.medio && !propia ? ' · ' + r.medio : ''));
    return m;
  }
  function nwTitulo(r, tag) {
    const t = el(tag || 'h3', 'nw-ttl'); const a = lnk(r.fuente_url, r.titulo);
    if (a) { a.target = '_blank'; a.rel = 'noopener'; t.append(a); } else t.textContent = r.titulo;
    return t;
  }
  function newsCard(r, big) {
    const c = el('article', 'nw-card' + (big ? ' nw-big' : '') + (window.BI_PROPIA(r) ? ' propia' : ''));
    const top = el('div', 'nw-top'); top.append(el('span', 'nw-tag', r.etiqueta || 'Proceso'), nwThumb(r)); c.append(top);
    const body = el('div', 'nw-body'); body.append(nwMeta(r), nwTitulo(r, big ? 'h2' : 'h3'));
    if (big && r.detalle) body.append(el('p', 'nw-det', r.detalle));
    const ch = nwChips(r); if (ch) body.append(ch);
    c.append(body); return c;
  }
  function newsItem(r) {
    const it = el('div', 'nw-item' + (window.BI_PROPIA(r) ? ' propia' : ''));
    it.append(nwThumb(r));
    const tx = el('div', 'nw-tx'); const tg = el('span', 'nw-tag sm', r.etiqueta || 'Proceso');
    tx.append(tg, nwTitulo(r, 'div'), nwMeta(r));
    if (r.detalle) tx.append(el('div', 'nw-det', r.detalle));
    const ch = nwChips(r); if (ch) tx.append(ch);
    it.append(tx); return it;
  }
  dash.draw('news_hoy', (e) => {
    const r = newsRows(); if (!biStatus(e, dash.data('bitacora').status) || !r) return; e.replaceChildren();
    if (!r.length) { e.textContent = 'Sin noticias todavía.'; return; }
    e.append(newsCard(r[0], true)); r.slice(1, 4).forEach((x) => e.append(newsItem(x)));
  });
  dash.draw('feed', (e) => {
    const r = newsRows(); if (!biStatus(e, dash.data('bitacora').status) || !r) return; e.replaceChildren();
    const f = BI.sel.news || ''; const rows = f ? r.filter((x) => (f === '_proceso' ? !x.aspirantes : (f === '_bi' ? window.BI_PROPIA(x) : (f === '_otros' ? !window.BI_PROPIA(x) : String(x.aspirantes || '').includes(f))))) : r;
    if (!rows.length) { e.textContent = 'Sin noticias para este filtro.'; return; }
    const h = el('h2', 'nw-seccion', 'Lo destacado'); e.append(h);
    const dest = el('div', 'nw-destacado'); dest.append(newsCard(rows[0], true));
    const lado = el('div', 'nw-lado'); rows.slice(1, 3).forEach((x) => lado.append(newsCard(x))); if (lado.children.length) dest.append(lado);
    e.append(dest);
    const mid = rows.slice(3, 9);
    if (mid.length) { const g = el('div', 'nw-grid'); mid.forEach((x) => g.append(newsCard(x))); e.append(g); }
    const rest = rows.slice(9);
    if (rest.length) { e.append(el('h2', 'nw-seccion', 'Más del proceso')); const l = el('div', 'nw-lista'); rest.forEach((x) => l.append(newsItem(x))); e.append(l); }
  });
  dash.draw('sel_news', (s) => {
    const p = dash.data('asp_perfil'); if (p.status !== 'ok') return; const L = Array.isArray(p.data) ? p.data : [];
    s.replaceChildren(el('option', null, 'Todas las noticias'), el('option', null, 'Solo notas de Bi Noticias'), el('option', null, 'Solo otros medios'), el('option', null, 'Solo proceso y autoridades'));
    s.options[0].value = ''; s.options[1].value = '_bi'; s.options[2].value = '_otros'; s.options[3].value = '_proceso';
    L.forEach((o) => { const op = el('option', null, o.nombre.replace(/[“”"]/g, '')); op.value = TOK[o.clave] || o.nombre; s.append(op); });
    s.value = BI.sel.news || '';
    if (!s.dataset.bound) { s.dataset.bound = '1'; s.addEventListener('change', () => { BI.sel.news = s.value; dash.draw('feed'); }); }
  });

  window.biOpenFicha = function (name) {
    const k = Object.keys(TOK).find((c) => String(name).includes(TOK[c])); if (!k) return;
    BI.sel.ficha = k;
    document.querySelectorAll('#sel-ficha').forEach((s) => { s.value = k; });
    const t = document.querySelector('[data-tab="aspirantes"]'); if (t && t.getAttribute('aria-selected') !== 'true') t.click();
    document.querySelectorAll('#asp-lista').forEach((x) => { x.hidden = true; });
    document.querySelectorAll('#asp-ficha').forEach((x) => { x.hidden = false; });
    const redraw = () => ['sel_ficha', 'ficha'].forEach((n) => { try { dash.draw(n); } catch (e) { /* drawn when shown */ } });
    redraw(); requestAnimationFrame(redraw); setTimeout(redraw, 300);
    const f = document.getElementById('aspirantes'); if (f) f.scrollIntoView({behavior: 'smooth', block: 'start'});
  };
  document.querySelectorAll('[data-asp-back]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('#asp-ficha').forEach((x) => { x.hidden = true; });
    document.querySelectorAll('#asp-lista').forEach((x) => { x.hidden = false; });
  }));
  const J = (v, d) => { if (typeof v === 'string') { try { return JSON.parse(v); } catch (e) { return d; } } return v == null ? d : v; };
  dash.draw('sel_ficha', (s) => {
    const p = dash.data('asp_perfil'); if (p.status !== 'ok') return; const L = Array.isArray(p.data) ? p.data : [];
    if (!BI.sel.ficha) BI.sel.ficha = L[0] && L[0].clave;
    s.replaceChildren(...L.map((o) => { const op = el('option', null, o.nombre.replace(/[“”"]/g, '') + ' · ' + o.partido.split(' (')[0]); op.value = o.clave; return op; }));
    s.value = BI.sel.ficha;
    if (!s.dataset.bound) { s.dataset.bound = '1'; s.addEventListener('change', () => { BI.sel.ficha = s.value; dash.draw('ficha'); }); }
  });
  function sec(root, title, cls) { const c = el('section', 'bi-card fsec' + (cls ? ' ' + cls : '')); c.append(el('h3', null, title)); root.append(c); return c; }
  let FU = [];
  function refsTo(node, urls) { (urls || []).forEach((u) => { const i = FU.findIndex((f) => f[1] === u); const a = lnk(u, i >= 0 ? '[' + (i + 1) + ']' : '[↗]', 'ref'); if (a) { a.title = i >= 0 ? FU[i][0] : 'Fuente'; node.append(' ', a); } }); }
  const money = (v) => v == null ? '—' : '$' + BI.nf.format(Math.round(v));
  dash.draw('ficha', (root) => {
    try { fichaBody(root); }
    catch (err) { root.replaceChildren(el('p', 'bi-note', 'No se pudo mostrar esta ficha (' + (err && err.message ? err.message : err) + ').')); }
  });
  function fichaBody(root) {
    const p = dash.data('asp_perfil'); if (!biStatus(root, p.status)) return;
    const L = Array.isArray(p.data) ? p.data : []; const o0 = L.find((x) => x.clave === BI.sel.ficha) || L[0]; if (!o0) return;
    const o = Object.assign({}, o0, {datos: J(o0.datos, []), resumen: J(o0.resumen, []), logros: J(o0.logros, []), ideo: J(o0.ideo, []), segui: J(o0.segui, []), pendientes: J(o0.pendientes, []), fuentes: J(o0.fuentes, []), patrimonio: J(o0.patrimonio, {})});
    const tok = TOK[o.clave]; FU = o.fuentes || [];
    root.replaceChildren();
    const hd = el('div', 'bi-card fhead'); const av = el('div', 'bi-avatar lg', o.nombre.replace(/[“”"]/g, '').split(' ').filter((w) => /^[A-ZÁÉÍÓÚÑ]/.test(w)).slice(0, 2).map((w) => w[0]).join('')); av.style.setProperty('--pc', PCOL[PARTY_OF[o.clave]] || 'var(--b-ind)'); av.setAttribute('aria-hidden', 'true'); if (window.biAvatarFoto) biAvatarFoto(av, o.nombre); hd.append(av, el('span', 'bi-pill', o.etiqueta), el('h2', null, o.nombre.replace(/[“”"]/g, '"')), el('div', 'bi-muted', o.partido), el('p', null, o.actual)); root.append(hd);
    const grid = el('div', 'fgrid'); root.append(grid);
    const r = sec(grid, 'En 30 segundos', 'wide'); const ul = el('ul'); o.resumen.forEach((t) => ul.append(el('li', null, t))); r.append(ul);
    if (o.datos.length) { const d = sec(grid, 'Datos'); const dl = el('dl'); o.datos.forEach(([k, v]) => { dl.append(el('dt', null, k)); const dd = el('dd'); const m = String(v).replace(/\s*\[(\d+)\]/g, ''); dd.append(m); refsTo(dd, [...String(v).matchAll(/\[(\d+)\]/g)].map((x) => (o.fuentes[+x[1] - 1] || [])[1])); dl.append(dd); }); d.append(dl); }
    const as = dash.data('aspirantes'); const ar = as.status === 'ok' ? as.data.find((x) => x.nombre.includes(tok)) : null;
    const pt = sec(grid, 'Patrimonio declarado', 'wide');
    if (ar) { const big = el('div', 'pat', ar.patrimonio_declarado === '' || ar.patrimonio_declarado == null ? 'Sin valores públicos' : money(+ar.patrimonio_declarado)); pt.append(big, el('div', 'bi-muted', 'Valor de adquisición de bienes en la declaración pública más reciente. ' + (ar.patrimonio_detalle || ''))); const a = lnk(ar.declaracion_url, 'Ver declaración oficial →'); if (a) pt.append(a); }
    const P = o.patrimonio || {};
    if (P.declaraciones && P.declaraciones.length) {
      pt.append(el('h4', null, 'Historial de declaraciones'));
      const tw = el('div', 'bi-tablewrap'), t = el('table'); const th = t.createTHead().insertRow(); ['Fecha', 'Tipo', 'Cargo', 'Ingreso del cargo', 'Inmuebles', 'Vehículos', 'Adeudos'].forEach((x) => th.append(el('th', null, x)));
      const tb = t.createTBody(); P.declaraciones.forEach((d) => { const tr = tb.insertRow(); [d.fecha, d.tipo, d.cargo, money(d.ingreso_cargo), money(d.inmuebles), money(d.vehiculos), money(d.adeudos)].forEach((v) => { tr.insertCell().textContent = v; }); });
      tw.append(t); pt.append(tw);
    }
    if (P.detalle && P.detalle.length) { const u2 = el('ul'); P.detalle.forEach((x) => u2.append(el('li', null, x))); pt.append(u2); }
    if (P.fuente) pt.append(el('div', 'bi-muted', 'Fuente: ' + P.fuente));
    const a2 = lnk(P.url, 'Consultar en la Plataforma Digital Nacional →', 'bi-muted'); if (a2) pt.append(a2);
    if (P.intereses && P.intereses.length) { const s2 = sec(grid, 'Intereses declarados'); const dl = el('dl'); P.intereses.forEach(([k, v]) => { dl.append(el('dt', null, k), el('dd', null, v)); }); s2.append(dl); }
    if (P.inconsistencias && P.inconsistencias.length) { const s3 = sec(grid, 'Por aclarar'); s3.append(el('p', 'bi-muted', 'Datos de sus declaraciones que no cuadran. Bi Noticias se los pregunta a la persona, que puede responder. No son acusaciones.')); const u3 = el('ul'); P.inconsistencias.forEach((x) => u3.append(el('li', null, x))); s3.append(u3); }
    const tr = dash.data('asp_trayectoria'); if (tr.status === 'ok') { const rows = tr.data.filter((x) => x.nombre.includes(tok)); if (rows.length) { const s4 = sec(grid, 'Qué ha hecho: trayectoria', 'wide'); const tl = el('ol', 'tline'); rows.forEach((x) => { const li = el('li'); li.append(el('b', null, x.periodo + ' · '), x.cargo, el('span', 'bi-muted', ' (' + x.via + (x.declaracion ? '; declaración: ' + x.declaracion : '') + ')')); refsTo(li, [x.fuente_url]); tl.append(li); }); s4.append(tl); } }
    if (o.logros.length) { const s5 = sec(grid, 'Logros y resultados'); const u5 = el('ul'); o.logros.forEach(([t, n, u]) => { const li = el('li'); li.append(t, el('span', 'bi-muted', ' · nivel ' + n)); refsTo(li, u); u5.append(li); }); s5.append(u5); }
    const ct = dash.data('asp_controversias'); if (ct.status === 'ok') { const rows = ct.data.filter((x) => x.nombre.includes(tok)); const s6 = sec(grid, 'Controversias y procedimientos'); const u6 = el('ul'); rows.forEach((x) => { const li = el('li'); li.append(el('b', null, x.fecha + ' · '), x.hecho, el('div', 'bi-muted', 'Estado: ' + x.estado + (x.nivel_evidencia && x.nivel_evidencia !== '—' ? ' · nivel ' + x.nivel_evidencia : ''))); refsTo(li, [x.fuente_url]); u6.append(li); }); s6.append(u6, el('p', 'bi-muted', 'Sin sentencia firme no hay culpable.')); }
    if (o.ideo.length) { const s7 = sec(grid, 'Posicionamiento'); const u7 = el('ul'); o.ideo.forEach(([t, u]) => { const li = el('li', null, t); refsTo(li, u); u7.append(li); }); s7.append(u7); }
    if (window.biPropFicha) biPropFicha(grid, tok, sec);
    const en = dash.data('encuestas'); if (en.status === 'ok') { const rows = en.data.filter((x) => String(x.opcion).includes(tok)).sort((a, b) => (String(a.fecha) < String(b.fecha) ? 1 : -1)); const s8 = sec(grid, 'En las encuestas'); if (!rows.length) s8.append(el('p', 'bi-muted', 'No aparece con nombre en las encuestas registradas.')); else { const u8 = el('ul'); rows.slice(0, 8).forEach((x) => { const li = el('li'); li.append(el('b', null, f1(+x.valor) + '% '), x.casa + ' · ' + x.escenario + ' · ' + BI.fecha(x.fecha) + (/capital/i.test(x.ambito || '') ? ' (solo capital)' : '')); refsTo(li, [x.fuente_url]); u8.append(li); }); s8.append(u8); } }
    const s9 = sec(grid, 'Últimas noticias sobre ' + o.nombre.split(' ')[0], 'wide'); const nf = el('div', 'bi-feed'); const nr = newsRows() || []; const mine = nr.filter((x) => String(x.aspirantes || '').includes(tok) || String(x.aspirantes || '').includes(o.nombre));
    if (!mine.length) nf.append(el('p', 'bi-muted', 'Sin noticias registradas todavía.')); mine.slice(0, 8).forEach((x) => nf.append(newsItem(x))); s9.append(nf);
    if (o.segui.length) { const u9 = el('ul'); o.segui.forEach(([fch, t, u]) => { const li = el('li'); li.append(el('b', null, fch + ' · '), t); refsTo(li, u); u9.append(li); }); s9.append(el('h4', null, 'Seguimiento de Participativos'), u9); }
    if (o.pendientes.length) { const s10 = sec(grid, 'Lo que falta saber'); const u10 = el('ul'); o.pendientes.forEach((x) => u10.append(el('li', null, x))); s10.append(u10); }
    const s11 = sec(grid, 'Fuentes de esta ficha', 'wide'); const u11 = el('ol', 'bi-muted'); o.fuentes.forEach(([t, u]) => { const li = el('li'); const a = lnk(u, t); li.append(a || t); u11.append(li); }); s11.append(u11);
  }

  /* Paleta de la red: botones de la pestaña Red */
  document.querySelectorAll('[data-gpal]').forEach((b) => b.addEventListener('click', () => { BI.sel.gpal = b.dataset.gpal; document.querySelectorAll('[data-gpal]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); dash.draw('grafo'); }));
})();
