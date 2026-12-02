/* ---------- Mi boleta, comparador, militancias anteriores y lista de la red ---------- */
(function () {
  const TOK = window.BI_TOK || {};
  const tokDe = (nombre) => Object.values(TOK).find((t) => String(nombre || '').includes(t)) || String(nombre || '');
  const mias = (rows, nombre) => { const t = tokDe(nombre); return rows.filter((r) => String(r.nombre || '').includes(t)); };
  const el = (tag, cls, txt) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; };
  const ok = (d) => d && d.status === 'ok';
  const red = () => (window.biRedDatos ? window.biRedDatos() : {status: 'loading'});
  BI.sel.boleta = BI.sel.boleta || 'Aguascalientes';

  /* ----- Mi boleta ----- */
  document.querySelectorAll('#sel-boleta').forEach((s) => {
    s.value = BI.sel.boleta;
    s.addEventListener('change', () => { BI.sel.boleta = s.value; ['boleta_cargos', 'boleta_voto'].forEach((n) => dash.draw(n)); });
  });
  dash.draw('boleta_cargos', (ul) => {
    const g = dash.data('ganadores_dist');
    ul.replaceChildren();
    if (!ok(g)) return;
    const m = BI.sel.boleta;
    const ds = [...new Set(g.data.filter((r) => String(r.municipios).split(',').map((x) => x.trim()).includes(m)).map((r) => +r.distrito))].sort((a, b) => a - b);
    ul.append(el('li', null, 'Gubernatura del estado'));
    ul.append(el('li', null, 'Ayuntamiento de ' + m + ' (presidencia municipal, sindicatura y regidurías)'));
    if (ds.length) ul.append(el('li', null, ds.length === 1 ? 'Diputación local del distrito ' + ds[0] : 'Diputación local de uno de los distritos ' + ds.join(', ') + ', según tu sección electoral'));
    ul.append(el('li', null, 'Diputación federal, en la elección que organiza el INE el mismo día'));
  });
  dash.draw('boleta_voto', (ul) => {
    const g = dash.data('ganadores');
    ul.replaceChildren();
    if (!ok(g)) return;
    ['gob2022', 'ayu2024'].forEach((id) => {
      const r = g.data.find((x) => x.eleccion_id === id && x.municipio === BI.sel.boleta); if (!r) return;
      const li = el('li'); li.append(el('b', null, BI.ELEC[id] + ': '), 'ganó ' + BI.short(r.ganador) + ' con ' + BI.pf(r.pct_ganador) + (r.segundo ? ', ' + r.margen + ' puntos sobre ' + BI.short(r.segundo) : '') + '.');
      ul.append(li);
    });
  });
  dash.draw('boleta_fechas', (ul) => {
    const p = dash.data('proceso_2027');
    ul.replaceChildren();
    if (!ok(p)) return;
    p.data.filter((r) => /^(Registro|Campañas|Jornada)$/.test(String(r.etapa))).sort((a, b) => String(a.fecha_inicio).localeCompare(String(b.fecha_inicio))).forEach((r) => {
      const li = el('li'); const f = BI.fecha(r.fecha_inicio) + (r.fecha_fin && r.fecha_fin !== r.fecha_inicio ? ' – ' + BI.fecha(r.fecha_fin) : '');
      li.append(el('b', null, f + ': '), String(r.actividad || '')); ul.append(li);
    });
  });

  /* ----- Selectores de aspirante (comparador y red) ----- */
  function selector(name, key, source, idx, vacio, redraw) {
    dash.draw(name, (sel) => {
      const a = dash.data(source), rows = ok(a) ? a.data.filter((r) => r.estatus !== 'fuera') : [];
      const opts = rows.map((r) => new Option(r.nombre + ' (' + r.partido + ')', r.nombre));
      if (vacio) opts.unshift(new Option(vacio, ''));
      sel.replaceChildren(...opts);
      if (BI.sel[key] == null) BI.sel[key] = idx == null ? '' : (rows[idx] ? rows[idx].nombre : '');
      sel.value = BI.sel[key];
      sel.onchange = () => { BI.sel[key] = sel.value; redraw.forEach((n) => dash.draw(n)); };
    });
  }
  const CMP = ['cmp_tabla', 'cmp_h_a', 'cmp_h_b'];
  selector('cmp_a', 'cmpA', 'aspirantes', 0, null, CMP);
  selector('cmp_b', 'cmpB', 'aspirantes', 1, null, CMP);
  selector('red_sel_a', 'redA', 'asp_mapa', 0, null, ['red_lista']);
  selector('red_sel_b', 'redB', 'asp_mapa', null, 'Todas sus conexiones', ['red_lista']);

  /* ----- Comparador ----- */
  const elegido = (key, idx) => { const a = dash.data('aspirantes'); if (!ok(a)) return null; return a.data.find((r) => r.nombre === BI.sel[key]) || a.data[idx] || null; };
  dash.draw('cmp_h_a', (th) => { const r = elegido('cmpA', 0); th.textContent = r ? r.nombre : '—'; });
  dash.draw('cmp_h_b', (th) => { const r = elegido('cmpB', 1); th.textContent = r ? r.nombre : '—'; });
  const partidosDe = (nombre, actual) => {
    const R = red(); if (R.status !== 'ok') return actual;
    const n = R.nodes.find((x) => x.type === 'asp' && x.nombre.includes(tokDe(nombre))); if (!n) return actual;
    const prev = R.links.filter((l) => l.tipos.has('militancia') && (l.source === n.id || l.target === n.id)).map((l) => R.map.get(l.source === n.id ? l.target : l.source).label);
    return prev.length ? actual + ' (antes: ' + prev.join(', ') + ')' : actual + ' (sin militancia anterior registrada)';
  };
  dash.draw('cmp_tabla', (tb) => {
    const A = elegido('cmpA', 0), B = elegido('cmpB', 1), tr = dash.data('asp_trayectoria'), ct = dash.data('asp_controversias');
    tb.replaceChildren();
    if (!A || !B) return;
    const pat = (r) => (r.patrimonio_declarado === null || r.patrimonio_declarado === '') ? 'Sin valores públicos' : '$' + BI.nf.format(+r.patrimonio_declarado);
    const filas = [
      ['Partido y estatus', (r) => r.partido + ' · ' + r.estatus],
      ['Cargo actual', (r) => r.cargo_actual],
      ['Patrimonio declarado (valor de adquisición)', pat],
      ['3de3', (r) => r.tres_de_tres],
      ['Trayectoria electoral', (r) => r.trayectoria_electoral],
      ['Partidos en su trayectoria', (r) => partidosDe(r.nombre, r.partido)],
      ['Cargos y etapas registrados', (r) => ok(tr) ? String(mias(tr.data, r.nombre).length) : '—'],
      ['Controversias y procedimientos registrados', (r) => ok(ct) ? String(mias(ct.data, r.nombre).length) : '—'],
      ['Por aclarar', (r) => r.pregunta_publica]];
    filas.forEach(([lab, fn]) => { const row = tb.insertRow(); row.insertCell().textContent = lab; row.insertCell().textContent = fn(A) || '—'; row.insertCell().textContent = fn(B) || '—'; });
  });

  /* ----- Militancias anteriores ----- */
  dash.draw('militancias', (e) => {
    const R = red();
    if (!biStatus(e, R.status)) return;
    e.replaceChildren();
    R.nodes.filter((n) => n.type === 'asp' && !n.fuera).map((n) => ({n, prev: R.links.filter((l) => l.tipos.has('militancia') && (l.source === n.id || l.target === n.id)).map((l) => ({p: R.map.get(l.source === n.id ? l.target : l.source).label, motivo: l.motivos[0] || ''}))}))
      .sort((a, b) => (b.prev.length - a.prev.length) || a.n.nombre.localeCompare(b.n.nombre))
      .forEach(({n, prev}) => {
        const c = el('div', 'red-puente'); const h = el('div', 'ttl'); h.append(el('b', null, n.nombre), ' · hoy en ' + n.partido); c.append(h);
        if (!prev.length) { c.append(el('div', 'bi-muted', 'Sin militancia anterior registrada.')); }
        else { const ul = el('ul'); prev.forEach((p) => { const li = el('li'); li.append(el('span', null, 'Antes: ' + p.p), el('span', 'bi-muted', p.motivo ? ' — ' + p.motivo : '')); ul.append(li); }); c.append(ul); }
        e.append(c);
      });
  });

  /* ----- La red como lista: conexiones de un perfil o lo que une a dos ----- */
  dash.draw('red_lista', (ul) => {
    const R = red();
    ul.replaceChildren();
    if (R.status !== 'ok') return;
    const asps = R.nodes.filter((n) => n.type === 'asp');
    const A = R.map.get('a:' + BI.sel.redA) || asps[0], B = BI.sel.redB ? R.map.get('a:' + BI.sel.redB) : null;
    if (!A) return;
    const vec = (n) => { const m = new Map(); R.links.forEach((l) => { if (l.source === n.id) m.set(l.target, l); else if (l.target === n.id) m.set(l.source, l); }); return m; };
    const dice = (l) => [...l.tipos].map((t) => R.tipos[t]).join(', ') + (l.motivos[0] ? ': ' + l.motivos[0] : '');
    const vA = vec(A);
    if (!B || B === A) {
      [...vA.entries()].map(([id, l]) => ({o: R.map.get(id), l})).sort((x, y) => x.o.label.localeCompare(y.o.label)).forEach(({o, l}) => { const li = el('li'); li.append(el('b', null, o.label), el('span', 'bi-muted', ' — ' + dice(l))); ul.append(li); });
      if (!vA.size) ul.append(el('li', 'bi-muted', 'Sin conexiones registradas.'));
      return;
    }
    const vB = vec(B); let n = 0;
    if (vA.has(B.id)) { const li = el('li'); li.append(el('b', null, 'Vínculo directo'), el('span', 'bi-muted', ' — ' + dice(vA.get(B.id)))); ul.append(li); n++; }
    [...vA.keys()].filter((id) => vB.has(id)).map((id) => R.map.get(id)).sort((x, y) => x.label.localeCompare(y.label)).forEach((o) => {
      const li = el('li'); li.append(el('b', null, o.label));
      const sub = el('ul'); [[A, vA], [B, vB]].forEach(([p, v]) => { const s = el('li'); s.append(el('span', null, p.nombre), el('span', 'bi-muted', ' — ' + dice(v.get(o.id)))); sub.append(s); });
      li.append(sub); ul.append(li); n++;
    });
    if (!n) ul.append(el('li', 'bi-muted', 'No hay puntos en común con los datos registrados.'));
  });
})();
