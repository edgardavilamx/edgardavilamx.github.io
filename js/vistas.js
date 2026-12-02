/* ---------- distritos: tabla (la gráfica se dibuja en extras.js) ---------- */
dash.draw('tb_dist', (tb) => {
  const g = dash.data('ganadores_dist');
  tb.replaceChildren();
  if (g.status !== 'ok') { const td = tb.insertRow().insertCell(); td.colSpan = 7; td.textContent = g.status === 'error' ? 'No se pudieron cargar los resultados.' : 'Cargando…'; return; }
  for (const r of g.data.filter((x) => x.eleccion_id === BI.sel.distrito).sort((a, b) => a.distrito - b.distrito)) {
    const tr = tb.insertRow(); tr.setAttribute('data-key', r.clave);
    tr.insertCell().textContent = r.distrito;
    tr.insertCell().textContent = r.municipios;
    const c = tr.insertCell(); const dot = document.createElement('i'); dot.className = 'bi-dot'; dot.style.background = BI.COL[r.bloque]; c.append(dot, r.ganador);
    tr.insertCell().textContent = BI.pf(r.pct_ganador);
    tr.insertCell().textContent = r.margen.toLocaleString('es-MX', {minimumFractionDigits: 1});
    tr.insertCell().textContent = BI.nf.format(r.votacion_total);
    const f = tr.insertCell(); const u = BI.safeUrl(r.fuente_url); if (u) { const a = document.createElement('a'); a.href = u; a.textContent = 'IEE'; f.append(a); }
  }
});

/* ---------- histórico ---------- */
dash.draw('ch_hist', (el) => {
  const s = dash.data('bloques');
  if (!biStatus(el, s.status)) return;
  el.replaceChildren();
  const blocs = ['PAN y aliados', 'Morena y aliados', 'PRI y aliados', 'MC'];
  const xs = BI.ORDER;
  const w = Math.max(280, el.clientWidth || 320), h = 280, m = {l: 40, r: 120, t: 12, b: 34};
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', 'Líneas con el porcentaje estatal de cada bloque en 2016, 2021, 2022 y 2024');
  const x = d3.scalePoint().domain(xs).range([m.l, w - m.r]).padding(0.3);
  const y = d3.scaleLinear().domain([0, 70]).range([h - m.b, m.t]);
  svg.append('g').attr('transform', `translate(0,${h - m.b})`).call(d3.axisBottom(x).tickFormat((d) => ({gob2016: 'Gob. 2016', ayu2021: 'Ayunt. 2021', gob2022: 'Gob. 2022', ayu2024: 'Ayunt. 2024'})[d])).call((g) => g.select('.domain').style('stroke', 'var(--cds-chart-axis)'));
  svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat((d) => d + '%')).call((g) => g.select('.domain').remove()).call((g) => g.selectAll('line').attr('x2', w - m.l - m.r).style('stroke', 'var(--cds-chart-grid)'));
  const tip = d3.select(el).append('div').attr('class', 'bi-tip').style('display', 'none');
  blocs.forEach((b) => {
    const pts = xs.map((e) => s.data.find((r) => r.eleccion_id === e && r.bloque === b)).filter(Boolean);
    if (!pts.length) return;
    svg.append('path').datum(pts).attr('fill', 'none').style('stroke', BI.COL[b]).attr('stroke-width', 2.5).attr('d', d3.line().x((d) => x(d.eleccion_id)).y((d) => y(d.pct)));
    svg.selectAll(null).data(pts).join('circle').attr('cx', (d) => x(d.eleccion_id)).attr('cy', (d) => y(d.pct)).attr('r', 4.5).style('fill', BI.COL[b])
      .on('pointerenter pointermove', (ev, d) => { const r = el.getBoundingClientRect(); tip.style('display', 'block').style('left', Math.min(ev.clientX - r.left + 10, r.width - 240) + 'px').style('top', (ev.clientY - r.top + 10) + 'px').text(d.eleccion + ' · ' + b + ': ' + BI.pf(d.pct) + ' (' + BI.nf.format(d.votos) + ' votos)'); })
      .on('pointerleave', () => tip.style('display', 'none'));
    const last = pts[pts.length - 1];
    svg.append('text').attr('x', x(last.eleccion_id) + 8).attr('y', y(last.pct) + 4).style('fill', BI.COL[b]).style('font-weight', 600).text(b + ' ' + BI.pf(last.pct));
  });
});
dash.draw('tb_cambios', (tb) => {
  const c = dash.data('cambios');
  tb.replaceChildren();
  if (c.status !== 'ok') { const td = tb.insertRow().insertCell(); td.colSpan = 4; td.textContent = c.status === 'error' ? 'No se pudo calcular.' : 'Cargando…'; return; }
  for (const r of c.data) { const tr = tb.insertRow(); tr.setAttribute('data-key', r.municipio); [r.municipio, r.ganador_2021, r.ganador_2024, r.cambio].forEach((v) => { tr.insertCell().textContent = v; }); if (r.cambio === 'Sí') tr.className = 'sel'; }
});

/* ---------- aspirantes ---------- */
dash.draw('asp_cards', (el) => {
  const a = dash.data('aspirantes');
  if (!biStatus(el, a.status)) return;
  el.replaceChildren();
  const rows = a.data.slice().sort((x, y) => x.partido.localeCompare(y.partido) || x.nombre.localeCompare(y.nombre));
  rows.forEach((r, i) => {
    const c = document.createElement('article'); c.className = 'bi-card'; c.id = 'asp-' + i; el.append(c);
    const add = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; c.append(e); return e; };
    const av = add('div', 'bi-avatar', r.nombre.split(' ').filter((w) => /^[A-ZÁÉÍÓÚÑ]/.test(w)).slice(0, 2).map((w) => w[0]).join('')); av.style.setProperty('--pc', window.biPC ? biPC({opcion: r.nombre}) : 'var(--b-ind)'); av.setAttribute('aria-hidden', 'true'); if (window.biAvatarFoto) biAvatarFoto(av, r.nombre);
    add('span', 'bi-pill', r.partido + ' · ' + r.estatus);
    add('div', 'name', r.nombre);
    add('div', 'bi-muted', r.cargo_actual);
    const v = r.patrimonio_declarado === null || r.patrimonio_declarado === '' ? null : +r.patrimonio_declarado;
    add('div', 'bi-muted', 'Patrimonio declarado (valor de adquisición)');
    add('div', 'pat', v == null ? 'Sin valores públicos' : '$' + BI.nf.format(v));
    add('div', 'bi-muted', r.patrimonio_detalle);
    const u = BI.safeUrl(r.declaracion_url);
    if (u) { const l = add('a', null, 'Ver declaración oficial →'); l.href = u; }
    add('div', null, '3de3: ' + r.tres_de_tres + ' · ' + r.trayectoria_electoral);
    if (r.pregunta_publica) { const q = add('div', 'q'); q.append(Object.assign(document.createElement('b'), {textContent: 'Por aclarar'}), document.createElement('br'), String(r.pregunta_publica)); const s = document.createElement('small'); s.className = 'q-nota'; s.textContent = 'Dato de su declaración que no cuadra. Bi Noticias se lo pregunta; puede responder.'; q.append(s); }
    const fb = document.createElement('button'); fb.type = 'button'; fb.className = 'bi-btn'; fb.textContent = 'Ver ficha completa'; fb.addEventListener('click', () => { if (window.biOpenFicha) biOpenFicha(r.nombre); }); c.append(fb);
    const u2 = BI.safeUrl(r.fuente_perfil_url);
    if (u2) { const l2 = add('a', 'bi-muted', 'Fuente del perfil'); l2.href = u2; }
  });
});

/* ---------- encuestas (versión pública: sin botón de eliminar) ---------- */
dash.draw('polls', (el) => {
  const e = dash.data('encuestas');
  if (!biStatus(el, e.status)) return;
  el.replaceChildren();
  if (!e.data.length) { el.textContent = 'Aún no hay encuestas registradas.'; return; }
  const esAc = (k) => /acenta/i.test(k);
  const groups = d3.groups(e.data, (r) => r.fecha + '|' + r.casa + '|' + r.escenario).sort((a, b) => (esAc(b[0]) - esAc(a[0])) || (a[0] < b[0] ? 1 : -1));
  for (const [k, rows] of groups) {
    const r0 = rows[0];
    const c = document.createElement('div'); c.className = 'bi-card bi-poll' + (esAc(k) ? ' es-acenta' : '');
    if (esAc(k)) { const s = document.createElement('span'); s.className = 'ac-sello'; s.textContent = 'Acenta · Radiogrupo'; c.append(s); }
    const wm = document.createElement('div'); wm.className = 'bi-wm'; wm.setAttribute('aria-hidden', 'true'); wm.textContent = r0.casa; c.append(wm);
    const h = document.createElement('h3'); h.textContent = r0.escenario; c.append(h);
    const m = document.createElement('div'); m.className = 'bi-muted'; m.textContent = r0.casa + ' · ' + BI.fecha(r0.fecha) + (r0.ambito && r0.ambito !== 'Estatal' ? ' · solo ' + String(r0.ambito).toLowerCase() : '') + (r0.metodologia ? ' · ' + r0.metodologia : ''); c.append(m);
    rows.slice().sort((a, b) => (+b.valor) - (+a.valor)).forEach((r) => {
      const b = document.createElement('div'); b.className = 'bi-bar';
      const l = document.createElement('span'); l.textContent = r.opcion;
      const t = document.createElement('div'); t.className = 'track'; const f = document.createElement('div'); f.className = 'fill'; f.style.width = Math.min(100, +r.valor) + '%'; f.style.background = window.biPC ? biPC(r) : 'var(--b-otr)'; t.append(f);
      const v = document.createElement('span'); v.textContent = (+r.valor).toLocaleString('es-MX', {maximumFractionDigits: 1}) + '%';
      b.append(l, t, v); c.append(b);
    });
    const u = BI.safeUrl(r0.fuente_url);
    const foot = document.createElement('div'); foot.className = 'bi-pollfoot';
    if (u) { const a = document.createElement('a'); a.href = u; a.className = 'bi-muted'; a.textContent = 'Fuente original'; foot.append(a); }
    c.append(foot);
    el.append(c);
  }
});
