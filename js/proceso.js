/* ---------- Proceso 2027 ---------- */
(function () {
  const JORNADA = Date.UTC(2027, 5, 6);
  const today = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); };
  const ts = (v) => { const p = String(v || '').split('-').map(Number); return p.length === 3 ? Date.UTC(p[0], p[1] - 1, p[2]) : NaN; };
  const ECOL = {'Preparación': 'var(--b-ind)', 'Precampañas': 'var(--bi-green-d)', 'Registro': 'var(--b-mc)', 'Campañas': 'var(--bi-green)', 'Jornada': 'var(--b-pri)', 'Resultados': 'var(--b-pan)', 'Toma de posesión': 'var(--b-mor)'};
  function link(td, u) { const s = BI.safeUrl(u); if (s) { const a = document.createElement('a'); a.href = s; a.textContent = 'Ver fuente'; td.append(a); } else td.textContent = '—'; }

  dash.draw('cuenta', (el) => {
    const s = dash.data('proceso_2027');
    if (!biStatus(el, s.status)) return;
    const d = Math.round((JORNADA - today()) / 864e5);
    el.textContent = d > 0 ? BI.nf.format(d) : (d === 0 ? 'Hoy' : 'Concluida');
  });
  function actual(rows) {
    const t = today();
    const on = rows.filter((r) => ts(r.fecha_inicio) <= t && t <= ts(r.fecha_fin));
    const past = rows.filter((r) => ts(r.fecha_fin) < t).sort((a, b) => ts(b.fecha_fin) - ts(a.fecha_fin));
    const next = rows.filter((r) => ts(r.fecha_inicio) > t).sort((a, b) => ts(a.fecha_inicio) - ts(b.fecha_inicio));
    return {on, past, next};
  }
  dash.draw('etapa_actual', (el) => {
    const s = dash.data('proceso_2027');
    if (!biStatus(el, s.status)) return;
    const a = actual(s.data);
    el.textContent = a.on.length ? a.on[0].etapa : (a.past.length ? a.past[0].etapa : 'Antes del inicio');
  });
  dash.draw('etapa_sig', (el) => {
    const s = dash.data('proceso_2027');
    if (!biStatus(el, s.status)) return;
    const n = actual(s.data).next[0];
    el.textContent = n ? 'Sigue: ' + n.actividad + ' (' + BI.fecha(n.fecha_inicio) + ')' : 'Sin actividades pendientes';
  });
  dash.draw('cargos_total', (el) => {
    const s = dash.data('cargos_2027');
    if (!biStatus(el, s.status)) return;
    el.textContent = BI.nf.format(s.data.reduce((t, r) => t + BI.N(r.cantidad), 0));
  });
  dash.draw('tb_cargos', (tb) => {
    const s = dash.data('cargos_2027');
    if (s.status !== 'ok') return;
    tb.replaceChildren();
    s.data.forEach((r) => { const tr = tb.insertRow(); tr.setAttribute('data-key', r.cargo); tr.insertCell().textContent = r.cargo; const c = tr.insertCell(); c.textContent = BI.nf.format(BI.N(r.cantidad)); c.style.textAlign = 'right'; });
  });
  dash.draw('tb_proc', (tb) => {
    const s = dash.data('proceso_2027');
    if (s.status !== 'ok') return;
    tb.replaceChildren();
    const t = today();
    s.data.slice().sort((a, b) => ts(a.fecha_inicio) - ts(b.fecha_inicio)).forEach((r) => {
      const tr = tb.insertRow(); tr.setAttribute('data-key', r.actividad);
      if (ts(r.fecha_inicio) <= t && t <= ts(r.fecha_fin)) tr.className = 'sel';
      tr.insertCell().textContent = BI.fecha(r.fecha_inicio);
      tr.insertCell().textContent = r.fecha_fin === r.fecha_inicio ? '—' : BI.fecha(r.fecha_fin);
      tr.insertCell().textContent = r.etapa; tr.insertCell().textContent = r.actividad; tr.insertCell().textContent = r.nota || '';
      link(tr.insertCell(), r.fuente_url);
    });
  });
  dash.draw('cal_proc', (el) => {
    const s = dash.data('proceso_2027');
    if (!biStatus(el, s.status)) return;
    el.replaceChildren();
    const rows = s.data.slice().sort((a, b) => ts(a.fecha_inicio) - ts(b.fecha_inicio));
    const w = Math.max(300, el.clientWidth || 320), rowH = 22, labW = Math.min(230, w * 0.42), top = 22, h = top + rows.length * rowH + 8;
    const x = d3.scaleUtc().domain([Date.UTC(2026, 8, 1), Date.UTC(2027, 9, 31)]).range([labW, w - 8]);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', 'Línea de tiempo del proceso electoral 2026-2027, de septiembre de 2026 a octubre de 2027');
    const tip = d3.select(el).append('div').attr('class', 'bi-tip').style('display', 'none');
    const mes = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    x.ticks(d3.utcMonth.every(2)).forEach((d) => {
      svg.append('line').attr('x1', x(d)).attr('x2', x(d)).attr('y1', top - 4).attr('y2', h).style('stroke', 'var(--color-border-line)');
      svg.append('text').attr('x', x(d) + 2).attr('y', 12).style('font-size', '11px').style('fill', 'var(--color-fg-muted)').text(mes[d.getUTCMonth()] + ' ' + String(d.getUTCFullYear()).slice(2));
    });
    const g = svg.selectAll('g.r').data(rows).join('g').attr('class', 'r').attr('transform', (d, i) => `translate(0,${top + i * rowH})`);
    g.append('text').attr('x', 0).attr('y', rowH / 2 + 4).style('font-size', '11px').style('fill', 'var(--color-fg)').text((d) => { const t = d.actividad; const m = Math.floor(labW / 5.4); return t.length > m ? t.slice(0, m - 1) + '…' : t; });
    g.append('rect').attr('x', (d) => x(ts(d.fecha_inicio))).attr('y', 4).attr('height', rowH - 8).attr('rx', 3)
      .attr('width', (d) => Math.max(5, x(ts(d.fecha_fin) + 864e5) - x(ts(d.fecha_inicio)))).style('fill', (d) => ECOL[d.etapa] || 'var(--b-otr)');
    g.on('pointerenter pointermove', (ev, d) => { const r = el.getBoundingClientRect(); tip.style('display', 'block').style('left', Math.min(ev.clientX - r.left + 10, r.width - 240) + 'px').style('top', (ev.clientY - r.top + 10) + 'px').text(d.actividad + ': ' + BI.fecha(d.fecha_inicio) + (d.fecha_fin !== d.fecha_inicio ? ' al ' + BI.fecha(d.fecha_fin) : '') + '. Fuente: ' + d.fuente + (d.nota ? '. ' + d.nota : '')); })
      .on('pointerleave', () => tip.style('display', 'none'));
    const t = today();
    if (t >= x.domain()[0] && t <= x.domain()[1]) {
      svg.append('line').attr('x1', x(t)).attr('x2', x(t)).attr('y1', top - 6).attr('y2', h).style('stroke', 'var(--bi-yellow)').style('stroke-width', 3);
      svg.append('text').attr('x', x(t) + 4).attr('y', h - 4).style('font-size', '11px').style('font-weight', 600).style('fill', 'var(--color-fg)').text('Hoy');
    }
  });

  /* ---------- Aspirantes: mapa por partido, trayectoria, controversias ---------- */
  const STC = {designada: 'var(--bi-green)', perfilada: 'var(--b-mc)', aspirante: 'var(--b-pan)', fuera: 'var(--b-ind)'};
  const STL = {designada: 'DESIGNADA', perfilada: 'PERFILADO/A', aspirante: 'ASPIRANTE', fuera: 'FUERA'};
  dash.draw('asp_tree', (el) => {
    const s = dash.data('asp_mapa');
    if (!biStatus(el, s.status)) return;
    el.replaceChildren();
    const wrap = document.createElement('div'); wrap.className = 'bi-tree'; el.append(wrap);
    const parties = [...new Set(s.data.map((r) => r.partido))].sort((a, b) => a.localeCompare(b));
    parties.forEach((p) => {
      const col = document.createElement('div'); col.className = 'col';
      const h = document.createElement('h4'); h.textContent = p; col.append(h);
      s.data.filter((r) => r.partido === p).forEach((r) => {
        const c = document.createElement('div'); c.className = 'p' + (r.estatus === 'fuera' ? ' fuera' : ''); c.style.borderLeft = '4px solid ' + (STC[r.estatus] || 'var(--b-otr)');
        const st = document.createElement('span'); st.className = 'st'; st.textContent = r.etiqueta || STL[r.estatus] || r.estatus; st.style.color = STC[r.estatus] || 'inherit';
        const b = document.createElement('b'); b.textContent = r.nombre;
        const d = document.createElement('div'); d.className = 'bi-muted'; d.textContent = r.claves;
        const fu = window.biFoto ? biFoto(r.nombre) : null;
        if (fu) { const im = document.createElement('img'); im.className = 'bi-tree-foto'; im.src = fu; im.alt = ''; im.loading = 'lazy'; c.append(im); }
        c.append(st, b, d);
        const u = BI.safeUrl(r.fuente_url); if (u) { const a = document.createElement('a'); a.href = u; a.textContent = 'Fuente'; a.className = 'bi-muted'; c.append(a); }
        if (r.estatus !== 'fuera') { c.style.cursor = 'pointer'; c.title = 'Ver ficha completa'; c.addEventListener('click', (ev) => { if (ev.target.tagName === 'A') return; if (window.biOpenFicha) biOpenFicha(r.nombre); }); }
        col.append(c);
      });
      wrap.append(col);
    });
  });
  function names() { const s = dash.data('asp_trayectoria'); return s.status === 'ok' ? [...new Set(s.data.map((r) => r.nombre))].sort((a, b) => a.localeCompare(b)) : []; }
  dash.draw('sel_asp', (el) => {
    const n = names(); if (!n.length) return;
    if (!BI.sel.asp || !n.includes(BI.sel.asp)) BI.sel.asp = n[0];
    el.replaceChildren(...n.map((x) => { const o = document.createElement('option'); o.value = x; o.textContent = x; return o; }));
    el.value = BI.sel.asp;
    if (!el.dataset.bound) { el.dataset.bound = '1'; el.addEventListener('change', () => { BI.sel.asp = el.value; ['tb_tray', 'tb_contro'].forEach((k) => dash.draw(k)); }); }
  });
  dash.draw('tb_tray', (tb) => {
    const s = dash.data('asp_trayectoria'); if (s.status !== 'ok') return;
    if (!BI.sel.asp) BI.sel.asp = names()[0];
    tb.replaceChildren();
    s.data.filter((r) => r.nombre === BI.sel.asp).forEach((r) => {
      const tr = tb.insertRow(); tr.setAttribute('data-key', r.periodo);
      tr.insertCell().textContent = r.periodo; tr.insertCell().textContent = r.cargo; tr.insertCell().textContent = r.via; tr.insertCell().textContent = r.declaracion;
      link(tr.insertCell(), r.fuente_url);
    });
  });
  dash.draw('tb_contro', (tb) => {
    const s = dash.data('asp_controversias'); if (s.status !== 'ok') return;
    if (!BI.sel.asp) BI.sel.asp = names()[0];
    tb.replaceChildren();
    const rows = s.data.filter((r) => r.nombre === BI.sel.asp);
    if (!rows.length) { const tr = tb.insertRow(); const c = tr.insertCell(); c.colSpan = 5; c.textContent = 'Sin registros.'; return; }
    rows.forEach((r) => {
      const tr = tb.insertRow(); tr.setAttribute('data-key', r.hecho);
      tr.insertCell().textContent = r.fecha; tr.insertCell().textContent = r.hecho; tr.insertCell().textContent = r.estado; tr.insertCell().textContent = r.nivel_evidencia;
      link(tr.insertCell(), r.fuente_url);
    });
  });
})();
