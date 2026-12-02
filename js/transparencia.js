/* ---------- Transparencia: solicitudes, respuestas y acuses ---------- */
(function () {
  const ESTADOS = ['En proceso', 'Prórroga', 'Respondida', 'Respondida parcialmente', 'Negada o inexistente', 'Recurso de revisión'];
  const okId = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{6,80}$/.test(v);
  const ts = (v) => { const p = String(v || '').split('-').map(Number); return p.length === 3 && p[0] ? Date.UTC(p[0], p[1] - 1, p[2]) : NaN; };
  const hoy = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const doc = (id, txt) => { const a = el('a', null, txt); a.href = '/_blob/' + id; a.target = '_blank'; a.rel = 'noopener'; return a; };
  const respondida = (e) => /^Respondida|Negada/.test(e || '');

  dash.calc('sol_resumen', {inputs: ['solicitudes'], title: 'Resumen de solicitudes',
    description: 'Total de solicitudes, cuántas ya tienen respuesta, cuántas siguen en proceso y cuántas pasaron su plazo sin respuesta.',
    fn: (solicitudes) => {
      const t = hoy();
      const resp = solicitudes.filter((r) => respondida(r.estado)).length;
      const venc = solicitudes.filter((r) => !respondida(r.estado) && ts(r.fecha_limite) < t).length;
      return [{total: solicitudes.length, respondidas: resp, en_proceso: solicitudes.length - resp, vencidas: venc}];
    }});

  const kpi = (f) => (e) => { const s = dash.data('sol_resumen'); if (!biStatus(e, s.status)) return; e.textContent = s.data[0] ? String(s.data[0][f]) : '—'; };
  dash.draw('tr_total', kpi('total'));
  dash.draw('tr_resp', kpi('respondidas'));
  dash.draw('tr_pend', kpi('en_proceso'));
  dash.draw('tr_venc', kpi('vencidas'));

  dash.draw('tb_sol', (tb) => {
    const s = dash.data('solicitudes'); tb.replaceChildren();
    if (s.status !== 'ok') { const td = tb.insertRow().insertCell(); td.colSpan = 7; td.textContent = s.status === 'error' ? 'No se pudo cargar.' : 'Cargando…'; return; }
    const t = hoy();
    const rows = s.data.slice().sort((a, b) => (respondida(b.estado) - respondida(a.estado)) || String(a.institucion).localeCompare(String(b.institucion)));
    if (!rows.length) { const td = tb.insertRow().insertCell(); td.colSpan = 7; td.textContent = 'Aún no hay solicitudes registradas.'; return; }
    rows.forEach((r) => {
      const tr = tb.insertRow(); tr.setAttribute('data-key', r.folio);
      tr.insertCell().textContent = r.folio;
      tr.insertCell().textContent = r.institucion;
      tr.insertCell().textContent = r.tema;
      tr.insertCell().textContent = r.fecha_presentacion ? BI.fecha(r.fecha_presentacion) : '—';
      const lim = tr.insertCell(); lim.textContent = r.fecha_limite ? BI.fecha(r.fecha_limite) : 'Por confirmar';
      const ec = tr.insertCell(); const pill = el('span', 'tr-estado', r.estado || 'En proceso');
      pill.dataset.estado = respondida(r.estado) ? 'ok' : (ts(r.fecha_limite) < t ? 'vencida' : 'proceso'); ec.append(pill);
      if (r.fecha_respuesta) ec.append(el('div', 'bi-muted', 'Respuesta: ' + BI.fecha(r.fecha_respuesta)));
      const rc = tr.insertCell();
      if (r.resumen) rc.append(el('div', 'tr-resumen', r.resumen));
      const links = el('div', 'tr-docs');
      if (okId(r.respuesta_id)) links.append(doc(r.respuesta_id, 'Ver respuesta (PDF)'));
      if (okId(r.acuse_id)) links.append(doc(r.acuse_id, 'Ver acuse'));
      if (links.children.length) rc.append(links);
      if (!rc.children.length) rc.append(el('span', 'bi-muted', 'Sin respuesta aún'));
    });
  });

  dash.draw('sel_sol', (sel) => {
    const s = dash.data('solicitudes'); const prev = sel.value;
    const rows = s.status === 'ok' ? s.data.slice().sort((a, b) => String(a.institucion).localeCompare(String(b.institucion))) : [];
    sel.replaceChildren(...rows.map((r) => { const o = el('option', null, r.institucion + ' · ' + r.folio); o.value = r.folio; return o; }));
    if (prev && rows.some((r) => r.folio === prev)) sel.value = prev;
  });

  /* --- edición: solo para quien puede editar el tablero --- */
  let ASSETS = null, DB = null;
  const show = (sel, on) => document.querySelectorAll(sel).forEach((x) => { x.hidden = !on; });
  Promise.all([claude.use('assets'), claude.use('db')]).then(([a, d]) => { ASSETS = a; DB = d; show('#tr-editor', !!(a && d)); show('#tr-lector', !(a && d)); }).catch(() => show('#tr-lector', true));

  async function subir(file) {
    if (!file || !file.size) return '';
    if (!ASSETS) throw new Error('sin permiso para subir archivos');
    const r = await ASSETS.upload(file);
    return r && r.id ? r.id : '';
  }
  function aviso(form, estado) {
    form.querySelectorAll('[data-msg]').forEach((p) => { p.hidden = p.dataset.msg !== estado; });
  }
  function bloquear(form, on) { form.querySelectorAll('button, input, select, textarea').forEach((x) => { x.disabled = on; }); }

  document.querySelectorAll('#form-respuesta').forEach((f) => f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const d = new FormData(f); const folio = String(d.get('folio') || '');
    if (!/^[0-9A-Za-z-]{4,40}$/.test(folio) || !DB) { aviso(f, 'err'); return; }
    bloquear(f, true); aviso(f, 'busy');
    try {
      const cambios = {estado: String(d.get('estado') || 'Respondida')};
      if (d.get('fecha_respuesta')) cambios.fecha_respuesta = String(d.get('fecha_respuesta'));
      const resumen = String(d.get('resumen') || '').trim(); if (resumen) cambios.resumen = resumen;
      const file = d.get('archivo');
      if (file && file.size) { cambios.respuesta_id = await subir(file); cambios.respuesta_nombre = file.name.slice(0, 120); }
      await DB.doc('data/team/solicitudes/' + folio).update(cambios);
      bloquear(f, false); f.reset(); aviso(f, 'ok');
    } catch (err) { bloquear(f, false); aviso(f, 'err'); }
  }));

  document.querySelectorAll('#form-solicitud').forEach((f) => f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const d = new FormData(f); const folio = String(d.get('folio') || '').trim();
    if (!/^[0-9A-Za-z-]{4,40}$/.test(folio) || !DB) { aviso(f, 'err'); return; }
    bloquear(f, true); aviso(f, 'busy');
    try {
      const row = {folio, institucion: String(d.get('institucion') || '').trim(), tema: String(d.get('tema') || '').trim(),
        fecha_presentacion: String(d.get('fecha_presentacion') || ''), fecha_limite: String(d.get('fecha_limite') || ''),
        estado: 'En proceso', fuente_url: 'https://www.plataformadetransparencia.org.mx/', fecha_respuesta: '', respuesta_id: '', respuesta_nombre: '', resumen: '', acuse_id: ''};
      const file = d.get('archivo'); if (file && file.size) row.acuse_id = await subir(file);
      await DB.doc('data/team/solicitudes/' + folio).set(row);
      bloquear(f, false); f.reset(); aviso(f, 'ok');
    } catch (err) { bloquear(f, false); aviso(f, 'err'); }
  }));
  window.BI_ESTADOS_SOL = ESTADOS;
})();
