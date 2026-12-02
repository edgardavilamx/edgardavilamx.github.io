/* ---------- Opinión y análisis: columnistas y especialistas ---------- */
(function () {
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const okId = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{6,80}$/.test(v);
  const TIPOS = ['Columna', 'Análisis', 'Entrevista a especialista'];
  const propia = (r) => /bi ?noticias|radiogrupo/i.test(String(r.medio || '')) || /binoticias\.com/i.test(String(r.fuente_url || ''));
  const excluido = (r) => (window.BI_EXCLUIDO ? window.BI_EXCLUIDO(r) : false);
  BI.sel.opTipo = BI.sel.opTipo || '';
  function rows() {
    const s = dash.data('opinion'); if (s.status !== 'ok') return null;
    return s.data.filter((r) => r && r.titulo && !excluido(r)).sort((a, b) => (propia(b) - propia(a)) || (String(a.fecha) < String(b.fecha) ? 1 : -1));
  }
  const iniciales = (n) => String(n || '').replace(/[«»"“”]/g, '').split(/\s+/).filter((w) => /^[A-ZÁÉÍÓÚÑ]/.test(w)).slice(0, 2).map((w) => w[0]).join('') || '·';
  function card(r) {
    const c = el('article', 'op-card' + (propia(r) ? ' propia' : ''));
    const hd = el('header', 'op-head');
    const av = el('div', 'op-av'); if (okId(r.foto_autor)) { const im = el('img'); im.src = '/_blob/' + r.foto_autor; im.alt = ''; im.loading = 'lazy'; av.append(im); } else av.textContent = iniciales(r.autor);
    const who = el('div'); who.append(el('div', 'op-autor', r.autor || 'Sin firma'), el('div', 'op-medio', (r.medio || '') + (r.fecha ? ' · ' + BI.fecha(r.fecha) : '')));
    hd.append(av, who); c.append(hd);
    const tags = el('div', 'op-tags'); tags.append(el('span', 'op-tipo', r.tipo || 'Columna')); if (propia(r)) tags.append(el('span', 'bi-sello', 'Bi Noticias')); c.append(tags);
    const t = el('h3', 'op-ttl'); const u = BI.safeUrl(r.fuente_url);
    if (u) { const a = el('a', null, r.titulo); a.href = u; a.target = '_blank'; a.rel = 'noopener'; t.append(a); } else t.textContent = r.titulo;
    c.append(t);
    if (r.resumen) c.append(el('p', 'op-res', r.resumen));
    const ch = el('div', 'chips'); String(r.aspirantes || '').split(';').map((s) => s.trim()).filter(Boolean).forEach((n) => { const b = el('button', 'chip', n); b.type = 'button'; b.addEventListener('click', () => window.biOpenFicha && window.biOpenFicha(n)); ch.append(b); });
    if (ch.children.length) c.append(ch);
    if (u) { const a = el('a', 'op-leer', 'Leer completo →'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; c.append(a); }
    return c;
  }
  document.querySelectorAll('[data-optipo]').forEach((b) => b.addEventListener('click', () => {
    BI.sel.opTipo = b.dataset.optipo;
    document.querySelectorAll('[data-optipo]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.optipo === BI.sel.opTipo ? 'true' : 'false'));
    dash.draw('op_lista');
  }));
  dash.draw('op_lista', (e) => {
    const R = rows(); if (!biStatus(e, dash.data('opinion').status) || !R) return;
    e.replaceChildren();
    const V = BI.sel.opTipo ? R.filter((r) => (r.tipo || 'Columna') === BI.sel.opTipo) : R;
    if (!V.length) { e.append(el('p', 'bi-note', 'Aún no hay textos de este tipo registrados.')); return; }
    V.forEach((r) => e.append(card(r)));
  });
  dash.draw('op_n', (e) => { const R = rows(); e.textContent = R ? String(R.length) : '—'; });
  document.querySelectorAll('#form-opinion').forEach((f) => f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const aviso = (k) => f.querySelectorAll('[data-msg]').forEach((p) => { p.hidden = p.dataset.msg !== k; });
    const fd = new FormData(f); const foto = fd.get('foto'); fd.delete('foto');
    const d = Object.fromEntries(fd.entries()); Object.keys(d).forEach((k) => { d[k] = String(d[k]).trim(); });
    if (!/^https?:\/\//.test(d.fuente_url || '') || !d.titulo || !d.autor) { aviso('err'); return; }
    if (!TIPOS.includes(d.tipo)) d.tipo = 'Columna';
    aviso('busy');
    try {
      if (foto && foto.size) { const a = await claude.use('assets'); const up = a ? await a.upload(foto) : null; if (up && up.id) d.foto_autor = up.id; }
      const db = await claude.use('db'); if (!db) throw new Error('sin db');
      await db.collection('data/team/opinion').add(d);
      f.reset(); aviso('ok');
    } catch (err) { aviso('err'); }
  }));
})();
