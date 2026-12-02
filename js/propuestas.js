/* ---------- Propuestas de los aspirantes: comparador por tema ---------- */
(function () {
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const ASP = [['Ruvalcaba', 'Nora Ruvalcaba', 'Morena'], ['Martín del Campo', 'Toño Martín del Campo', 'PAN'], ['Montañez', 'Leo Montañez', 'PAN'], ['Muñoz', 'Anayeli Muñoz', 'MC'],
    ['Lorena Martínez', 'Lorena Martínez', 'Sin partido'], ['Ambriz', 'Humberto Ambriz', 'PRI'], ['Olivares', 'Leticia Olivares', 'PRI'], ['Macías', 'Kendor Macías', 'PRI']];
  const TEMAS = ['Seguridad y justicia', 'Agua', 'Salud', 'Economía y empleo', 'Educación y ciencia', 'Social y cuidados', 'Movilidad', 'Medio ambiente', 'Gobierno y política'];
  const TICO = {
    'Seguridad y justicia': '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    'Agua': '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
    'Salud': '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    'Economía y empleo': '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.5c-.4-.9-1.4-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1.1 0-2.1-.6-2.5-1.5M12 6.5v11"/>',
    'Educación y ciencia': '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
    'Social y cuidados': '<circle cx="9" cy="8" r="3"/><path d="M3 20c1-3 3.5-5 6-5s5 2 6 5"/><path d="M16 11a3 3 0 1 0 0-6M21 20c-.5-2-2-3.5-4-4.3"/>',
    'Movilidad': '<rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16M8 21v-4M16 21v-4"/>',
    'Medio ambiente': '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19l8-8"/>',
    'Gobierno y política': '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>'};
  const icoTema = (t) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'prop-ico'); s.innerHTML = TICO[t] || ''; return s; };
  const TIPOS = ['Rumbo a 2027', 'Trabajo legislativo', 'Campaña anterior'];
  const TKEY = {'Rumbo a 2027': 'hoy', 'Trabajo legislativo': 'leg', 'Campaña anterior': 'ant'};
  const S = {tema: '', asp: '', tipos: new Set(TIPOS)};
  const fecha = (v) => { v = String(v || ''); if (!v) return 'sin fecha'; if (/^\d{4}$/.test(v)) return v; return BI.fecha(v); };
  const color = (p) => (window.biPC ? biPC({partido: p, opcion: p}) : 'var(--b-ind)');
  const avatar = (a, cls) => { const av = el('div', 'bi-avatar' + (cls ? ' ' + cls : ''), a[1].split(' ').filter((w) => /^[A-ZÁÉÍÓÚÑ]/.test(w)).slice(0, 2).map((w) => w[0]).join('')); av.style.setProperty('--pc', color(a[2])); av.setAttribute('aria-hidden', 'true'); if (window.biAvatarFoto) biAvatarFoto(av, a[1]); return av; };
  function rows() {
    const s = dash.data('propuestas'); if (s.status !== 'ok') return null;
    return s.data.filter((r) => r && r.propuesta && ASP.some((a) => a[0] === r.aspirante));
  }
  const pasa = (r) => (!S.tema || r.tema === S.tema) && (!S.asp || r.aspirante === S.asp) && S.tipos.has(TIPOS.includes(r.tipo) ? r.tipo : 'Rumbo a 2027');
  const orden = (a, b) => (TIPOS.indexOf(a.tipo) - TIPOS.indexOf(b.tipo)) || (String(a.fecha) < String(b.fecha) ? 1 : -1);
  function item(r) {
    const li = el('li', 'prop-item');
    li.append(el('div', 'prop-txt', r.propuesta));
    const m = el('div', 'prop-meta'); const pill = el('span', 'prop-tipo', TIPOS.includes(r.tipo) ? r.tipo : 'Rumbo a 2027'); pill.dataset.tipo = TKEY[r.tipo] || 'hoy';
    m.append(pill, el('span', null, (r.contexto ? r.contexto + ' · ' : '') + fecha(r.fecha)));
    const u = BI.safeUrl(r.fuente_url); if (u) { const a = el('a', null, r.medio ? 'Fuente: ' + r.medio : 'Fuente'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; m.append(a); }
    li.append(m); return li;
  }
  function sync() {
    document.querySelectorAll('[data-ptema]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.ptema === S.tema ? 'true' : 'false'));
    document.querySelectorAll('[data-ptipo]').forEach((b) => b.setAttribute('aria-pressed', S.tipos.has(b.dataset.ptipo) ? 'true' : 'false'));
    document.querySelectorAll('#sel-prop-asp').forEach((s) => { s.value = S.asp; });
    ['prop_matriz', 'prop_lista', 'prop_resumen'].forEach((n) => dash.draw(n));
  }
  document.querySelectorAll('[data-ptema]').forEach((b) => b.addEventListener('click', () => { S.tema = b.dataset.ptema; sync(); }));
  document.querySelectorAll('[data-ptipo]').forEach((b) => b.addEventListener('click', () => { const t = b.dataset.ptipo; if (S.tipos.has(t) && S.tipos.size > 1) S.tipos.delete(t); else S.tipos.add(t); sync(); }));
  document.querySelectorAll('#sel-prop-asp').forEach((s) => s.addEventListener('change', () => { S.asp = s.value; sync(); }));
  document.querySelectorAll('[data-prop-reset]').forEach((b) => b.addEventListener('click', () => { S.tema = ''; S.asp = ''; S.tipos = new Set(TIPOS); sync(); }));

  dash.draw('prop_resumen', (e) => {
    const R = rows(); if (!biStatus(e, dash.data('propuestas').status) || !R) return;
    const hoy = R.filter((r) => r.tipo === 'Rumbo a 2027').length, con = new Set(R.map((r) => r.aspirante)).size;
    e.replaceChildren();
    e.append(el('b', null, R.length + ' propuestas y posturas registradas'), ' de ' + con + ' de los ' + ASP.length + ' aspirantes. Solo ', el('b', null, String(hoy)), ' se plantearon rumbo a 2027: todavía no hay candidaturas ni plataformas registradas, así que la mayoría viene de su trabajo legislativo o de campañas anteriores, y así se marca en cada una.');
  });

  dash.draw('prop_matriz', (tb) => {
    const R = rows(); tb.replaceChildren();
    if (!R) { const td = tb.insertRow().insertCell(); td.colSpan = TEMAS.length + 2; td.textContent = dash.data('propuestas').status === 'error' ? 'No se pudieron cargar las propuestas.' : 'Cargando…'; return; }
    const V = R.filter((r) => S.tipos.has(TIPOS.includes(r.tipo) ? r.tipo : 'Rumbo a 2027'));
    const max = Math.max(1, ...ASP.map((a) => Math.max(0, ...TEMAS.map((t) => V.filter((r) => r.aspirante === a[0] && r.tema === t).length))));
    ASP.forEach((a) => {
      const tr = tb.insertRow(); tr.setAttribute('data-key', a[0]);
      const c0 = tr.insertCell(); c0.className = 'prop-quien'; const nb = el('button', 'prop-nombre', a[1]); nb.type = 'button'; nb.title = 'Ver solo sus propuestas'; nb.addEventListener('click', () => { S.asp = S.asp === a[0] ? '' : a[0]; S.tema = ''; sync(); });
      c0.append(avatar(a, 'sm'), nb, el('span', 'bi-muted', a[2]));
      let tot = 0;
      TEMAS.forEach((t) => {
        const n = V.filter((r) => r.aspirante === a[0] && r.tema === t).length; tot += n;
        const td = tr.insertCell(); td.className = 'prop-c';
        if (!n) { td.append(el('span', 'prop-vacio', '·')); return; }
        const b = el('button', 'prop-cell', String(n)); b.type = 'button'; b.style.setProperty('--k', String(Math.round(18 + 52 * n / max)) + '%');
        b.setAttribute('aria-label', a[1] + ', ' + t + ': ' + n + (n === 1 ? ' propuesta' : ' propuestas')); b.setAttribute('aria-pressed', S.asp === a[0] && S.tema === t ? 'true' : 'false');
        b.addEventListener('click', () => { const same = S.asp === a[0] && S.tema === t; S.asp = same ? '' : a[0]; S.tema = same ? '' : t; sync(); document.querySelectorAll('#prop-detalle').forEach((x) => x.scrollIntoView({behavior: 'smooth', block: 'start'})); });
        td.append(b);
      });
      const tt = tr.insertCell(); tt.className = 'prop-c'; tt.append(tot ? el('b', null, String(tot)) : el('span', 'bi-muted', 'Sin registro'));
    });
  });

  dash.draw('prop_lista', (e) => {
    const R = rows(); if (!biStatus(e, dash.data('propuestas').status) || !R) return;
    e.replaceChildren();
    const V = R.filter(pasa);
    if (!V.length) { e.append(el('p', 'bi-note', 'No hay propuestas registradas con este filtro. Prueba con otro tema u otro aspirante, o quita los filtros.')); return; }
    TEMAS.concat([...new Set(V.map((r) => r.tema))].filter((t) => !TEMAS.includes(t))).forEach((t) => {
      const rt = V.filter((r) => r.tema === t); if (!rt.length) return;
      const sec = el('section', 'prop-tema'); const h = el('h3', 'prop-h'); h.append(icoTema(t), t); h.append(el('span', 'bi-muted', ' · ' + rt.length + (rt.length === 1 ? ' propuesta' : ' propuestas') + ' de ' + new Set(rt.map((r) => r.aspirante)).size + ' aspirante(s)')); sec.append(h);
      const grid = el('div', 'prop-grid');
      ASP.forEach((a) => {
        const ra = rt.filter((r) => r.aspirante === a[0]).sort(orden); if (!ra.length) return;
        const c = el('article', 'bi-card prop-card'); c.style.setProperty('--pc', color(a[2]));
        const hd = el('header', 'prop-head'); const nb = el('button', 'prop-nombre', a[1]); nb.type = 'button'; nb.title = 'Abrir su ficha'; nb.addEventListener('click', () => { if (window.biOpenFicha) biOpenFicha(a[0]); });
        const who = el('div'); who.append(nb, el('div', 'bi-muted', a[2])); hd.append(avatar(a), who); c.append(hd);
        const ul = el('ul', 'prop-items'); ra.forEach((r) => ul.append(item(r))); c.append(ul); grid.append(c);
      });
      sec.append(grid);
      const faltan = ASP.filter((a) => !rt.some((r) => r.aspirante === a[0]));
      if (!S.asp && faltan.length) sec.append(el('p', 'bi-muted prop-faltan', 'Sin propuesta registrada en este tema: ' + faltan.map((a) => a[1]).join(', ') + '.'));
      e.append(sec);
    });
  });

  /* Bloque dentro de la ficha de cada aspirante (se llama desde el dibujo de la ficha). */
  window.biPropFicha = (grid, tok, sec) => {
    const R = rows(); if (!R) return;
    const mine = R.filter((r) => r.aspirante === tok).sort(orden);
    const s = sec(grid, 'Propuestas y posturas registradas', 'wide');
    if (!mine.length) { s.append(el('p', 'bi-muted', 'Aún no hay propuestas públicas registradas para este perfil.')); return; }
    const ul = el('ul', 'prop-items'); mine.forEach((r) => { const li = item(r); const p = el('span', 'bi-pill prop-pill'); p.append(icoTema(r.tema), r.tema); li.prepend(p); ul.append(li); }); s.append(ul);
    const b = el('button', 'bi-del', 'Comparar con los demás aspirantes →'); b.type = 'button'; b.addEventListener('click', () => { document.querySelectorAll('[data-tab="propuestas"]').forEach((t) => t.click()); window.scrollTo({top: 0, behavior: 'smooth'}); }); s.append(b);
  };
})();
