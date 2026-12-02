window.BI = (function () {
  const COL = {'PAN y aliados':'var(--b-pan)','Morena y aliados':'var(--b-mor)','PRI y aliados':'var(--b-pri)','MC':'var(--b-mc)','Independiente':'var(--b-ind)','Otros':'var(--b-otr)'};
  const nf = new Intl.NumberFormat('es-MX');
  const pf = (v) => (v == null || isNaN(v)) ? '—' : v.toLocaleString('es-MX',{minimumFractionDigits:1,maximumFractionDigits:1}) + '%';
  const N = (v) => +v || 0;
  const safeUrl = (u) => (typeof u === 'string' && /^https?:\/\//.test(u)) ? u : null;
  const ELEC = {gob2016:'Gubernatura 2016', ayu2021:'Ayuntamientos 2021', gob2022:'Gubernatura 2022', ayu2024:'Ayuntamientos 2024', dip2024:'Diputaciones locales 2024'};
  const ORDER = ['gob2016','ayu2021','gob2022','ayu2024'];
  const short = (c) => String(c || '').split(' · ')[0];
  const fecha = (v) => { if (/^\d{4}-\d{2}$/.test(String(v))) { return new Date(v + '-01').toLocaleDateString('es-MX', {month: 'long', year: 'numeric', timeZone: 'UTC'}); } const d = new Date(v); return isNaN(d) ? String(v || '') : d.toLocaleDateString('es-MX', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'}); };
  return {COL, nf, pf, N, safeUrl, ELEC, ORDER, short, fecha, sel: {eleccion:'ayu2024', distrito:'dip2024', municipio:'Aguascalientes'}};
})();

/* ---------- fotos de aspirantes (proporcionadas por la redacción) ---------- */
window.biFoto = (function () {
  const F = [[['anayeli', 'munoz moreno'], '0fa76909d5659fe747e44419e79d5b12'], [['ambriz'], 'd2e9f47f02903724fe0f82caf2aa5d81'], [['kendor', 'macias martinez'], '9ee08d96cda03c631ae96f2371fd60f5'],
    [['montanez'], 'a80365fbecbc2a395b25def5b2a9a9fd'], [['olivares'], '3d44c2485ab6fdd9418bd9b131c22a5c'], [['lorena'], '05b8ae4b3dae9d2edbedc736dbf47ab8'],
    [['ruvalcaba'], '7929df4a914a9612f816ccc7bfabcd78'], [['martin del campo'], '124415d4d77a66b5dd88174deca44f2d']];
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return (nombre) => { const n = norm(nombre); const hit = F.filter(([ks]) => ks.some((k) => n.includes(k))); return hit.length === 1 ? '/_blob/' + hit[0][1] : null; };
})();
/* Pone la foto dentro de un .bi-avatar si existe; si no, deja las iniciales. Llamar solo dentro de un dash.draw. */
window.biAvatarFoto = (av, nombre) => { const u = window.biFoto(nombre); if (!u || !av) return av; av.textContent = ''; const im = document.createElement('img'); im.src = u; im.alt = ''; im.loading = 'lazy'; av.append(im); av.classList.add('con-foto'); return av; };

/* ---------- calcs ---------- */
function rankBy(rows, keyFn, extra) {
  const N = (v) => +v || 0;
  const groups = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  const out = [];
  for (const [k, g] of groups) {
    g.sort((a, b) => N(b.votos) - N(a.votos));
    const tot = N(g[0].votacion_total);
    const p1 = tot ? N(g[0].votos) / tot * 100 : 0;
    const p2 = g[1] && tot ? N(g[1].votos) / tot * 100 : 0;
    out.push(Object.assign({clave: k, eleccion_id: g[0].eleccion_id, eleccion: g[0].eleccion,
      ganador: g[0].contendiente, bloque: g[0].bloque, votos_ganador: N(g[0].votos),
      pct_ganador: +p1.toFixed(1), segundo: g[1] ? g[1].contendiente : '', bloque_segundo: g[1] ? g[1].bloque : '',
      margen: +(p1 - p2).toFixed(1), votacion_total: tot, fuente_url: g[0].fuente_url}, extra(g[0])));
  }
  return out;
}
window.rankBy = rankBy;

dash.calc('ganadores', {inputs: ['res_mun'], title: 'Ganador por municipio y elección',
  description: 'Para cada elección y municipio: la candidatura con más votos, su porcentaje sobre la votación total y la diferencia con el segundo lugar.',
  fn: (res_mun) => window.rankBy(res_mun.filter((r) => !/sin equivalencia/.test(r.municipio)), (r) => r.eleccion_id + '|' + r.municipio, (r) => ({municipio: r.municipio}))});

dash.calc('ganadores_dist', {inputs: ['res_dist'], title: 'Ganador por distrito local',
  description: 'Para cada elección y distrito local: la candidatura con más votos, su porcentaje y la diferencia con el segundo lugar.',
  fn: (res_dist) => window.rankBy(res_dist, (r) => r.eleccion_id + '|' + r.distrito, (r) => ({distrito: +r.distrito, municipios: r.municipios}))});

dash.calc('estatal', {inputs: ['res_mun'], title: 'Totales estatales por candidatura',
  description: 'Suma de todos los municipios por elección y candidatura; porcentaje sobre la votación total estatal.',
  fn: (res_mun) => {
    const N = (v) => +v || 0, tot = new Map(), seen = new Set(), m = new Map();
    for (const r of res_mun) { const k = r.eleccion_id + '|' + r.municipio; if (!seen.has(k)) { seen.add(k); tot.set(r.eleccion_id, (tot.get(r.eleccion_id) || 0) + N(r.votacion_total)); } }
    for (const r of res_mun) { const k = r.eleccion_id + '|' + r.contendiente; const o = m.get(k) || {clave: k, eleccion_id: r.eleccion_id, contendiente: r.contendiente, bloque: r.bloque, votos: 0}; o.votos += N(r.votos); m.set(k, o); }
    return [...m.values()].map((o) => Object.assign(o, {votacion_total: tot.get(o.eleccion_id), pct: +(o.votos / tot.get(o.eleccion_id) * 100).toFixed(2)}));
  }});

dash.calc('bloques', {inputs: ['res_mun'], title: 'Porcentaje estatal por bloque',
  description: 'Votos de cada bloque (PAN y aliados, Morena y aliados, PRI y aliados, MC, independientes, otros) en el estado, sobre la votación total.',
  fn: (res_mun) => {
    const N = (v) => +v || 0, tot = new Map(), seen = new Set(), m = new Map();
    for (const r of res_mun) { const k = r.eleccion_id + '|' + r.municipio; if (!seen.has(k)) { seen.add(k); tot.set(r.eleccion_id, (tot.get(r.eleccion_id) || 0) + N(r.votacion_total)); } }
    for (const r of res_mun) { const k = r.eleccion_id + '|' + r.bloque; const o = m.get(k) || {clave: k, eleccion_id: r.eleccion_id, eleccion: r.eleccion, anio: +r.anio, bloque: r.bloque, votos: 0}; o.votos += N(r.votos); m.set(k, o); }
    return [...m.values()].map((o) => Object.assign(o, {pct: +(o.votos / tot.get(o.eleccion_id) * 100).toFixed(1)}));
  }});

dash.calc('kpi', {inputs: ['ganadores', 'estatal'], title: 'Indicadores principales',
  description: 'Porcentaje y ventaja de la gubernatura 2022; votos y municipios ganados por bloque en los ayuntamientos de 2024.',
  fn: (ganadores, estatal) => {
    const g22 = estatal.filter((r) => r.eleccion_id === 'gob2022').sort((a, b) => b.votos - a.votos);
    const a24 = ganadores.filter((r) => r.eleccion_id === 'ayu2024');
    const cnt = (b) => a24.filter((r) => r.bloque === b).length;
    return [{gob22_pct: g22[0] ? g22[0].pct : null, gob22_margen: g22[1] ? +(g22[0].pct - g22[1].pct).toFixed(1) : null,
      ayu24_votos: a24.reduce((s, r) => s + r.votacion_total, 0), ayu24_pan: cnt('PAN y aliados'), ayu24_mor: cnt('Morena y aliados'),
      ayu24_otros: a24.length - cnt('PAN y aliados') - cnt('Morena y aliados')}];
  }});

dash.calc('cambios', {inputs: ['ganadores'], title: 'Cambio de bloque ganador 2021 → 2024',
  description: 'Compara el bloque ganador de cada ayuntamiento en 2021 y 2024.',
  fn: (ganadores) => {
    const a = new Map(ganadores.filter((r) => r.eleccion_id === 'ayu2021').map((r) => [r.municipio, r]));
    return ganadores.filter((r) => r.eleccion_id === 'ayu2024').map((r) => {
      const p = a.get(r.municipio);
      return {municipio: r.municipio, ganador_2021: p ? p.ganador + ' (' + p.bloque + ')' : '', ganador_2024: r.ganador + ' (' + r.bloque + ')', cambio: p && p.bloque !== r.bloque ? 'Sí' : 'No'};
    }).sort((x, y) => (y.cambio === 'Sí') - (x.cambio === 'Sí') || x.municipio.localeCompare(y.municipio));
  }});

/* ---------- tabs ---------- */
(function () {
  function show(id) {
    document.querySelectorAll('[data-panel]').forEach((s) => { s.hidden = s.getAttribute('data-panel') !== id; });
    document.querySelectorAll('.bi-tab').forEach((b) => { b.setAttribute('aria-selected', b.getAttribute('data-tab') === id ? 'true' : 'false'); });
    if (window.dash && dash.setLink) dash.setLink(id);
  }
  document.querySelectorAll('.bi-tab').forEach((b) => b.addEventListener('click', () => show(b.getAttribute('data-tab'))));
  const h = (location.hash || '').slice(1);
  if (h && document.querySelector('[data-panel="' + h + '"]')) show(h);
  document.querySelectorAll('#sel-eleccion').forEach((s) => s.addEventListener('change', () => { BI.sel.eleccion = s.value; ['tilemap','tb_mun','det_titulo','det_chart','det_fuente'].forEach((n) => dash.draw(n)); }));
  document.querySelectorAll('#sel-distrito').forEach((s) => s.addEventListener('change', () => { BI.sel.distrito = s.value; ['ch_dist','tb_dist'].forEach((n) => dash.draw(n)); }));
  window.addEventListener('beforeprint', () => document.querySelectorAll('[data-panel]').forEach((s) => { s.hidden = false; }));
})();

/* ---------- small helpers ---------- */
function biStatus(el, st, msg) {
  el.classList.toggle('dash-skeleton', st === 'loading');
  if (st === 'ok') return true;
  el.textContent = st === 'error' ? (msg || 'No se pudo cargar este dato.') : (st === 'loading' ? '' : '—');
  return false;
}
window.biStatus = biStatus;

function hbars(el, items, opt) {
  // items: [{label, value, color, pct, tip}]
  el.replaceChildren();
  const w = Math.max(260, el.clientWidth || 300), rowH = 30, labW = Math.min(170, w * 0.42);
  const h = items.length * rowH + 8;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', opt.aria);
  const x = d3.scaleLinear().domain([0, d3.max(items, (d) => d.pct) || 1]).range([0, w - labW - 70]);
  const tip = d3.select(el).append('div').attr('class', 'bi-tip').style('display', 'none');
  const g = svg.selectAll('g').data(items).join('g').attr('transform', (d, i) => `translate(0,${i * rowH + 4})`);
  g.append('text').attr('x', labW - 8).attr('y', 15).attr('text-anchor', 'end').text((d) => d.label.length > 26 ? d.label.slice(0, 25) + '…' : d.label);
  g.append('rect').attr('x', labW).attr('y', 4).attr('height', 16).attr('rx', 3).attr('width', (d) => Math.max(1, x(d.pct))).style('fill', (d) => d.color)
    .on('pointerenter pointermove', (ev, d) => { const r = el.getBoundingClientRect(); tip.style('display', 'block').style('left', Math.min(ev.clientX - r.left + 10, r.width - 240) + 'px').style('top', (ev.clientY - r.top + 10) + 'px').text(d.tip); })
    .on('pointerleave', () => tip.style('display', 'none'));
  g.append('text').attr('x', (d) => labW + x(d.pct) + 6).attr('y', 16).style('fill', 'var(--color-fg)').text((d) => BI.pf(d.pct));
}
window.hbars = hbars;

/* ---------- takeaway + KPIs ---------- */
function kv(field, fmt) {
  return (el) => {
    const k = dash.data('kpi');
    if (!biStatus(el, k.status)) return;
    el.classList.remove('dash-skeleton');
    const v = k.data[0] ? k.data[0][field] : null;
    el.textContent = v == null ? '—' : fmt(v);
  };
}
dash.draw('t_pan', kv('ayu24_pan', (v) => String(v)));
dash.draw('t_mor', kv('ayu24_mor', (v) => String(v)));
dash.draw('t_gob', kv('gob22_pct', BI.pf));
dash.draw('t_mar', kv('gob22_margen', (v) => v.toLocaleString('es-MX', {maximumFractionDigits: 1})));
dash.draw('k_gob', kv('gob22_pct', BI.pf));
dash.draw('k_mar', kv('gob22_margen', (v) => '+' + v.toLocaleString('es-MX', {maximumFractionDigits: 1})));
dash.draw('k_vot', kv('ayu24_votos', (v) => BI.nf.format(v)));
dash.draw('k_mun', kv('ayu24_pan', (v) => v + ' de 11'));
dash.draw('k_mun_sub', (el) => {
  const k = dash.data('kpi');
  if (k.status !== 'ok' || !k.data[0]) { el.textContent = '—'; return; }
  const d = k.data[0];
  el.textContent = 'para PAN y aliados; ' + d.ayu24_mor + ' para Morena y ' + d.ayu24_otros + ' para otras fuerzas';
});

dash.draw('ch_gob22', (el) => {
  const s = dash.data('estatal');
  if (!biStatus(el, s.status)) return;
  const rows = s.data.filter((r) => r.eleccion_id === 'gob2022').sort((a, b) => b.votos - a.votos);
  hbars(el, rows.map((r) => ({label: r.contendiente, pct: r.pct, color: BI.COL[r.bloque], tip: r.contendiente + ': ' + BI.nf.format(r.votos) + ' votos (' + BI.pf(r.pct) + ')'})), {aria: 'Barras con el porcentaje de cada candidatura a la gubernatura 2022'});
});
dash.draw('ch_ayu24', (el) => {
  const s = dash.data('bloques');
  if (!biStatus(el, s.status)) return;
  const rows = s.data.filter((r) => r.eleccion_id === 'ayu2024').sort((a, b) => b.votos - a.votos);
  hbars(el, rows.map((r) => ({label: r.bloque, pct: r.pct, color: BI.COL[r.bloque], tip: r.bloque + ': ' + BI.nf.format(r.votos) + ' votos (' + BI.pf(r.pct) + ')'})), {aria: 'Barras con el porcentaje estatal de cada bloque en los ayuntamientos 2024'});
});

/* ---------- tile map + detail + table ---------- */
function biGeo(s) { const d = s && s.data; if (!d) return null; if (d.features) return d; if (Array.isArray(d) && d[0] && d[0].features) return d[0]; if (Array.isArray(d) && d[0] && d[0].geometry) return {type: 'FeatureCollection', features: d}; return null; }
window.biGeo = biGeo;
dash.draw('tilemap', (el) => {
  const g = dash.data('ganadores'), s = dash.data('geo_municipios');
  if (!biStatus(el, g.status)) return;
  if (!biStatus(el, s.status)) return;
  const gj = biGeo(s);
  if (!gj) { el.textContent = 'No se pudo leer la cartografía.'; return; }
  el.replaceChildren();
  const rows = new Map(g.data.filter((r) => r.eleccion_id === BI.sel.eleccion).map((r) => [r.municipio, r]));
  const w = Math.max(280, el.clientWidth || 320), h = Math.round(w * 0.95);
  const proj = d3.geoMercator().fitExtent([[4, 4], [w - 4, h - 4]], gj), path = d3.geoPath(proj);
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', 'Mapa de los 11 municipios de Aguascalientes coloreados por el bloque ganador en ' + BI.ELEC[BI.sel.eleccion]);
  const tip = d3.select(el).append('div').attr('class', 'bi-tip').style('display', 'none');
  const feats = gj.features.slice().sort((a, b) => (a.properties.municipio === BI.sel.municipio) - (b.properties.municipio === BI.sel.municipio));
  const p = svg.selectAll('path').data(feats).join('path').attr('d', path)
    .attr('class', 'bi-mun').classed('is-sel', (f) => f.properties.municipio === BI.sel.municipio).style('fill', (f) => { const r = rows.get(f.properties.municipio); return r ? BI.COL[r.bloque] : 'var(--b-otr)'; })
    .style('fill-opacity', (f) => { const r = rows.get(f.properties.municipio); return r ? 0.45 + 0.55 * Math.min(1, r.margen / 40) : 0.3; })
    .style('stroke', (f) => f.properties.municipio === BI.sel.municipio ? 'var(--bi-yellow)' : '#fff').style('stroke-linejoin', 'round')
    .style('stroke-width', (f) => f.properties.municipio === BI.sel.municipio ? 2.5 : 0.75).style('cursor', 'pointer');
  svg.selectAll('text').data(gj.features).join('text').attr('transform', (f) => 'translate(' + path.centroid(f) + ')').attr('text-anchor', 'middle')
    .attr('class', 'bi-maplab').style('font-size', Math.max(10, w / 48) + 'px')
    .text((f) => { const n = f.properties.municipio; return ({'San Francisco de los Romo': 'S. Francisco', 'San José de Gracia': 'S. José de G.', 'Pabellón de Arteaga': 'Pabellón', 'Rincón de Romos': 'Rincón'})[n] || n; });
  p.on('click', (ev, f) => { BI.sel.municipio = f.properties.municipio; ['tilemap', 'det_titulo', 'det_chart', 'det_fuente', 'tb_mun'].forEach((n) => dash.draw(n)); })
   .on('pointerenter pointermove', (ev, f) => { const d = rows.get(f.properties.municipio); const r = el.getBoundingClientRect(); tip.style('display', 'block').style('left', Math.min(ev.clientX - r.left + 10, r.width - 240) + 'px').style('top', (ev.clientY - r.top + 10) + 'px').text(d ? d.municipio + ': ganó ' + d.ganador + ' con ' + BI.pf(d.pct_ganador) + '; segundo ' + BI.short(d.segundo) + '. Margen ' + d.margen + ' pts.' : f.properties.municipio + ': sin dato'); })
   .on('pointerleave', () => tip.style('display', 'none'));
});
dash.draw('det_titulo', (el) => { el.textContent = BI.sel.municipio + ' · ' + BI.ELEC[BI.sel.eleccion]; });
dash.draw('det_chart', (el) => {
  const s = dash.data('res_mun');
  if (!biStatus(el, s.status)) return;
  const rows = s.data.filter((r) => r.eleccion_id === BI.sel.eleccion && r.municipio === BI.sel.municipio).sort((a, b) => BI.N(b.votos) - BI.N(a.votos));
  if (!rows.length) { el.textContent = 'Sin datos para esta combinación.'; return; }
  const tot = BI.N(rows[0].votacion_total);
  hbars(el, rows.map((r) => ({label: r.contendiente, pct: BI.N(r.votos) / tot * 100, color: BI.COL[r.bloque], tip: r.contendiente + ': ' + BI.nf.format(BI.N(r.votos)) + ' votos'})), {aria: 'Votos por candidatura en ' + BI.sel.municipio});
});
dash.draw('det_fuente', (el) => {
  const s = dash.data('res_mun');
  el.replaceChildren();
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  const r = s.data.find((x) => x.eleccion_id === BI.sel.eleccion && x.municipio === BI.sel.municipio);
  if (!r) { el.textContent = '—'; return; }
  el.append('Votación total: ' + BI.nf.format(BI.N(r.votacion_total)) + ' · nulos: ' + BI.nf.format(BI.N(r.nulos)) + (r.casillas ? ' · casillas: ' + r.casillas : '') + '. ');
  const u = BI.safeUrl(r.fuente_url);
  if (u) { const a = document.createElement('a'); a.href = u; a.textContent = 'Archivo oficial del IEE'; el.append(a); }
});
dash.draw('tb_mun', (tb) => {
  const g = dash.data('ganadores');
  tb.replaceChildren();
  if (g.status !== 'ok') { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 7; td.textContent = g.status === 'error' ? 'No se pudieron cargar los resultados.' : 'Cargando…'; return; }
  for (const r of g.data.filter((x) => x.eleccion_id === BI.sel.eleccion).sort((a, b) => b.votacion_total - a.votacion_total)) {
    const tr = tb.insertRow(); tr.setAttribute('data-key', r.clave); if (r.municipio === BI.sel.municipio) tr.className = 'sel';
    tr.insertCell().textContent = r.municipio;
    const c = tr.insertCell(); const dot = document.createElement('i'); dot.className = 'bi-dot'; dot.style.background = BI.COL[r.bloque]; c.append(dot, r.ganador);
    tr.insertCell().textContent = BI.pf(r.pct_ganador);
    tr.insertCell().textContent = r.segundo;
    tr.insertCell().textContent = r.margen.toLocaleString('es-MX', {minimumFractionDigits: 1});
    tr.insertCell().textContent = BI.nf.format(r.votacion_total);
    const f = tr.insertCell(); const u = BI.safeUrl(r.fuente_url); if (u) { const a = document.createElement('a'); a.href = u; a.textContent = 'IEE'; f.append(a); }
  }
});
