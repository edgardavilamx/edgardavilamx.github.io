/* ---------- Red de relaciones: todo lo que conecta a los aspirantes ---------- */
(function () {
  const PAL = {
    radiogrupo: {asp: '#F28C1B', par: '#0B5A8A', tema: '#2F7A2E', casa: '#4F8FBF', medio: '#A9C7DD', hi: '#F28C1B', link: '#CBDAE6'},
    verde: {asp: '#2F7A2E', par: '#009F39', tema: '#F28C1B', casa: '#7CC08A', medio: '#B9DFC0', hi: '#2F7A2E', link: '#D3EAD8'},
    gris: {asp: '#4B5563', par: '#6B7280', tema: '#9CA3AF', casa: '#BFC5CC', medio: '#D5D9DE', hi: '#111827', link: '#DADDE2'}};
  const NAME = {asp: 'Aspirante', par: 'Partido', tema: 'Lugar, institución o tema', casa: 'Casa encuestadora', medio: 'Medio'};
  // Tipos de relación: se pueden prender y apagar desde los botones sobre la red
  const TIPOS = {partido: 'Partido actual', militancia: 'Militancia anterior', cargo: 'Cargos', origen: 'Origen y familia', formacion: 'Estudios y trabajo', intereses: 'Empresas y apoyos', controversia: 'Controversias', dinero: 'Contratos y dinero', equipo: 'Equipo y operadores', familiar: 'Familiares con cargo público', noticia: 'Cobertura en medios', encuesta: 'Mediciones'};
  const DASH = {origen: '2 3', formacion: '2 3', militancia: '6 3', intereses: '6 3', noticia: '1 4', encuesta: '1 4'};
  const TOK = window.BI_TOK || {};
  const PNORM = (p) => { p = String(p || ''); if (/morena/i.test(p)) return 'Morena'; if (/^MC|Movimiento Ciudadano/.test(p)) return 'MC'; if (/^PAN/.test(p)) return 'PAN'; if (/^PRI/.test(p)) return 'PRI'; return p; };
  const J = (v, d) => { if (typeof v === 'string') { try { return JSON.parse(v); } catch (e) { return d; } } return v == null ? d : v; };

  // [patrón, nodo] — lugares e instituciones que pueden compartir varios perfiles
  const MUNI = [
    [/(municipio|ayuntamiento|presidente municipal|presidenta municipal|alcalde|alcaldesa|regidor[a]?) de (la capital|aguascalientes)|alcalde de la capital|exalcaldesa de la capital|secretario del ayuntamiento de aguascalientes/i, 'Municipio de Aguascalientes'],
    [/pabell[oó]n/i, 'Pabellón de Arteaga'], [/tepezal[aá]/i, 'Tepezalá'], [/jes[uú]s mar[ií]a/i, 'Jesús María'],
    [/calvillo/i, 'Calvillo'], [/rinc[oó]n de romos/i, 'Rincón de Romos'], [/\bAsientos\b/, 'Asientos'], [/cos[ií]o/i, 'Cosío'],
    [/el llano/i, 'El Llano'], [/san jos[eé] de gracia/i, 'San José de Gracia'], [/san francisco de los romo/i, 'San Francisco de los Romo']];
  const INST = [
    [/senador|senadora|senado\b/i, 'Senado de la República'],
    [/diputad[oa] federal|c[aá]mara de diputados/i, 'Cámara de Diputados'],
    [/diputad[oa] local|congreso (local|del estado)/i, 'Congreso de Aguascalientes'],
    [/candidat[oa] a gobernador[a]?.*2010|2010.*candidat/i, 'Gubernatura 2010'],
    [/candidat[oa] a gobernador[a]?.*2016|2016.*candidat/i, 'Gubernatura 2016'],
    [/candidat[oa] a gobernador[a]?.*2022|2022.*candidat/i, 'Gubernatura 2022'],
    [/Profeco|\bSEP\b|INDEP|INAH|Programas para el Desarrollo|[Dd]esignaci[oó]n federal/, 'Gobierno federal'],
    [/designaci[oó]n estatal|instituto de educaci[oó]n|gobierno del estado|\(estatal\)|secretar[ií]a de desarrollo econ[oó]mico del estado/i, 'Gobierno estatal'],
    [/concesi[oó]n|repda|conagua/i, 'Concesiones de agua (REPDA)'],
    [/tepjf|teea|tribunal|sala (superior|monterrey)/i, 'Tribunales electorales'],
    [/\biee\b|instituto estatal electoral/i, 'IEE Aguascalientes'],
    [/declaraci[oó]n|3de3|patrimonio/i, 'Transparencia y declaraciones']];
  const ESTUDIOS = [
    [/\bUAA\b|Universidad Aut[oó]noma de Aguascalientes/i, 'UAA'], [/concordia/i, 'Universidad La Concordia'], [/FLACSO/i, 'FLACSO'],
    [/normal superior/i, 'Normal Superior de Aguascalientes'], [/tec(nol[oó]gico)? de monterrey|ITESM/i, 'Tec de Monterrey'],
    [/tecnol[oó]gico nacional|instituto tecnol[oó]gico/i, 'Tecnológico Nacional de México'], [/docente|profesor[a]?/i, 'Docencia']];
  const MILITA = [[/\bPRD\b|perredista/, 'PRD'], [/\bPVEM\b/, 'PVEM'], [/\bPRI\b|priista/, 'PRI'], [/\bPAN\b/, 'PAN'], [/\bPT\b/, 'PT']];
  const militaDe = (txt) => { const out = new Set(); String(txt || '').replace(/\((PRI|PAN|PRD|PVEM|PT|MC)\)/g, (m, p) => out.add(p)).replace(/(militante del|se incorpora a|fundadora? .*? de) (PRI|PAN|PRD|PVEM|PT|Morena|Movimiento Ciudadano)/gi, (m, v, p) => out.add(/movimiento/i.test(p) ? 'MC' : p)); return [...out]; };
  // Un sector no es un vínculo: dos empresas distintas del mismo giro no conectan a sus dueños
  const SECTOR = 'Sector construcción (empresas distintas)';
  const INTERES = [[/construcci[oó]n/i, SECTOR], [/PROCAMPO/i, 'Apoyos al campo (PROCAMPO)'], [/arquitectura/i, SECTOR]];
  const match = (lista, txt) => lista.filter(([re]) => re.test(txt)).map(([, n]) => n);
  const corto = (t) => { t = String(t || '').replace(/\s*\[\d+\]/g, ''); return t.length > 110 ? t.slice(0, 107) + '…' : t; };

  // La cobertura en medios y las mediciones no son relaciones: empiezan apagadas
  BI.sel.redTipos = BI.sel.redTipos || Object.keys(TIPOS).filter((t) => t !== 'noticia' && t !== 'encuesta');
  document.querySelectorAll('[data-rtipo]').forEach((b) => {
    b.setAttribute('aria-pressed', BI.sel.redTipos.includes(b.dataset.rtipo) ? 'true' : 'false');
    b.addEventListener('click', () => {
      const t = b.dataset.rtipo, s = new Set(BI.sel.redTipos);
      if (s.has(t)) s.delete(t); else s.add(t);
      BI.sel.redTipos = [...s]; b.setAttribute('aria-pressed', s.has(t) ? 'true' : 'false');
      dash.draw('grafo'); dash.draw('red_puentes');
    });
  });

  // Construye nodos y relaciones (con su tipo y su motivo) a partir de todos los datos del tablero
  function construir(todo) {
    const am = dash.data('asp_mapa'), pa = dash.data('partidos'), pf = dash.data('asp_perfil'), tr = dash.data('asp_trayectoria'),
      ct = dash.data('asp_controversias'), en = dash.data('encuestas'), bt = dash.data('bitacora'), rl = dash.data('relaciones');
    if (am.status !== 'ok' || pa.status !== 'ok') return {status: am.status !== 'ok' ? am.status : pa.status};
    const on = new Set(todo ? Object.keys(TIPOS).filter((t) => t !== 'noticia' && t !== 'encuesta') : BI.sel.redTipos);
    const nodes = new Map(), pares = new Map();
    const node = (id, label, type, extra) => { if (!nodes.has(id)) nodes.set(id, Object.assign({id, label, type, ph: Math.random() * 6.28}, extra || {})); return nodes.get(id); };
    const rel = (a, b, tipo, motivo) => {
      if (!a || !b || a === b || !on.has(tipo)) return;
      const k = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id;
      const p = pares.get(k) || {source: a.id, target: b.id, tipos: new Set(), motivos: []};
      p.tipos.add(tipo); if (motivo && p.motivos.length < 6 && !p.motivos.includes(motivo)) p.motivos.push(motivo); pares.set(k, p);
    };
    pa.data.forEach((r) => node('p:' + r.siglas, r.siglas, 'par', {title: r.nombre}));
    const asps = am.data.map((r) => node('a:' + r.nombre, r.nombre, 'asp', {title: r.nombre + ' · ' + (r.etiqueta || r.estatus), nombre: r.nombre, fuera: r.estatus === 'fuera', partido: PNORM(r.partido)}));
    asps.forEach((a) => rel(a, nodes.get('p:' + a.partido), 'partido', ''));
    const aspFor = (txt) => asps.filter((n) => String(txt || '').includes(n.nombre) || Object.values(TOK).some((t) => String(txt || '').includes(t) && n.nombre.includes(t)));
    const tema = (name, a, tipo, motivo) => rel(node('t:' + name, name, 'tema', {title: name}), a, tipo, motivo);
    const partido = (sig, a, motivo) => { const p = nodes.get('p:' + sig); if (p && sig !== a.partido) rel(p, a, 'militancia', motivo); };

    if (pf.status === 'ok' && Array.isArray(pf.data)) pf.data.forEach((o) => {
      const a = asps.find((n) => TOK[o.clave] && n.nombre.includes(TOK[o.clave])); if (!a) return;
      J(o.datos, []).forEach(([k, v]) => {
        const txt = k + ': ' + v;
        if (/origen|nacimiento|familia/i.test(k)) match(MUNI, txt).concat(/nacimiento|origen/i.test(k) && /,\s*Aguascalientes\s*(\[|$)/.test(v) ? ['Municipio de Aguascalientes'] : []).forEach((m) => tema(m, a, 'origen', corto(txt)));
        if (/estudio|formaci|profesi|inicio/i.test(k)) { match(ESTUDIOS, v).forEach((m) => tema(m, a, 'formacion', corto(txt))); match(INST, v).forEach((m) => tema(m, a, 'cargo', corto(txt))); }
        if (/partido|militancia/i.test(k)) match(MILITA, v).forEach((s) => partido(s, a, corto(txt)));
      });
      const P = J(o.patrimonio, {}) || {};
      (P.intereses || []).forEach(([k, v]) => match(INTERES, v).forEach((m) => { tema(m, a, 'intereses', corto(k + ': ' + v)); if (m === SECTOR) nodes.get('t:' + m).sector = true; }));
      (P.detalle || []).forEach((v) => match(ESTUDIOS, v).forEach((m) => tema(m, a, 'formacion', corto(v))));
    });
    if (tr.status === 'ok') tr.data.forEach((r) => aspFor(r.nombre).forEach((a) => {
      const txt = [r.cargo, r.via, r.periodo].join(' '), mot = r.periodo + ' · ' + r.cargo;
      match(INST, txt).forEach((m) => tema(m, a, 'cargo', corto(mot)));
      match(MUNI, txt).forEach((m) => tema(m, a, 'cargo', corto(mot)));
      match(ESTUDIOS, txt).forEach((m) => tema(m, a, 'formacion', corto(mot)));
      militaDe(r.cargo).forEach((s) => partido(s === 'Morena' ? 'Morena' : s, a, corto(mot)));
    }));
    if (ct.status === 'ok') ct.data.forEach((r) => aspFor(r.nombre).forEach((a) => {
      const txt = [r.hecho, r.estado].join(' ');
      match(INST, txt).concat(match(MUNI, txt)).forEach((m) => tema(m, a, 'controversia', corto(r.fecha + ' · ' + r.hecho)));
      aspFor(r.hecho).forEach((b) => rel(a, b, 'controversia', corto(r.fecha + ' · ' + r.hecho)));
    }));
    if (en.status === 'ok') en.data.forEach((r) => { const c = node('c:' + r.casa, r.casa, 'casa', {title: 'Casa encuestadora: ' + r.casa}); aspFor(r.opcion).forEach((a) => rel(c, a, 'encuesta', r.escenario + ' · ' + r.fecha)); });
    if (bt.status === 'ok') bt.data.forEach((r) => {
      const who = [...new Set(String(r.aspirantes || '').split(';').map((s) => s.trim()).filter(Boolean).flatMap(aspFor))];
      const mot = corto(r.titulo);
      if (r.medio) { const m = String(r.medio).replace(/\s*\(columna\)/i, ''); const md = node('m:' + m, m, 'medio', {title: 'Medio: ' + m}); who.forEach((a) => rel(md, a, 'noticia', mot)); }
      const txt = [r.titulo, r.detalle].join(' ');
      match(INST, txt).filter((t) => /IEE|Concesiones|Tribunales/.test(t)).forEach((t) => who.forEach((a) => tema(t, a, 'noticia', mot)));
    });
    // Relaciones documentadas por la redacción: solo entran con fuente abrible y evidencia A o B
    if (rl.status === 'ok') rl.data.forEach((r) => {
      if (!TIPOS[r.tipo] || !/^[AB]$/.test(String(r.nivel || '')) || !BI.safeUrl(r.fuente_url)) return;
      const punta = (v) => { v = String(v || '').trim(); if (!v) return null; return aspFor(v)[0] || nodes.get('p:' + v) || node('t:' + v, v, 'tema', {title: v}); };
      rel(punta(r.origen), punta(r.destino), r.tipo, corto((r.descripcion || TIPOS[r.tipo]) + ' (documentada, nivel ' + r.nivel + ')'));
    });
    const links = [...pares.values()];
    nodes.forEach((n) => { n.deg = 0; n.asps = new Set(); });
    links.forEach((l) => { const a = nodes.get(l.source), b = nodes.get(l.target); a.deg++; b.deg++; if (a.type === 'asp') b.asps.add(a.nombre); if (b.type === 'asp') a.asps.add(b.nombre); });
    const N = [...nodes.values()].filter((n) => n.deg > 0 || n.type === 'asp');
    return {status: 'ok', nodes: N, links, map: nodes, tipos: TIPOS};
  }
  // Para las vistas de lista: todas las relaciones, sin cobertura en medios ni mediciones
  window.biRedDatos = () => construir(true);

  dash.draw('grafo', (e) => {
    const R = construir();
    if (!biStatus(e, R.status)) return;
    if (e._sim) e._sim.stop();
    e.replaceChildren();
    const C = PAL[BI.sel.gpal] || PAL.radiogrupo, N = R.nodes, links = R.links.map((l) => Object.assign({}, l));
    const w = Math.max(320, e.clientWidth || 320), h = 560;
    const svg = d3.select(e).append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('class', 'red-svg').attr('role', 'img').attr('aria-label', 'Red de relaciones entre aspirantes, partidos, lugares, instituciones, casas encuestadoras y medios');
    const tip = d3.select(e).append('div').attr('class', 'bi-tip').style('display', 'none');
    const zoomG = svg.append('g');
    const rad = (n) => n.type === 'asp' ? 7 + Math.min(4, n.deg * 0.25) : (n.type === 'par' ? 4.5 + Math.min(3, n.deg * 0.5) : (n.type === 'tema' ? 3 + Math.min(5, n.asps.size * 1.2) : 2.5 + Math.min(2.5, n.deg / 3)));
    const quiet = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t0 = 0;
    const drift = () => { if (quiet) return; t0 += 0.012; N.forEach((n) => { if (n.fx != null) return; n.vx += Math.cos(t0 + n.ph) * 0.03; n.vy += Math.sin(t0 * 0.9 + n.ph) * 0.03; }); };
    const sim = d3.forceSimulation(N)
      .force('link', d3.forceLink(links).id((d) => d.id).distance((l) => (l.source.type === 'asp' && l.target.type === 'asp') ? 110 : (l.source.type === 'par' || l.target.type === 'par') ? 60 : 80).strength(0.3))
      .force('charge', d3.forceManyBody().strength((n) => n.type === 'asp' ? -360 : -110))
      .force('center', d3.forceCenter(w / 2, h / 2))
      .force('collide', d3.forceCollide((n) => rad(n) + ((n.type === 'asp' || n.type === 'par' || n.asps.size > 1) ? 22 : 5)).iterations(2))
      .force('x', d3.forceX(w / 2).strength(w > 900 ? 0.025 : 0.05)).force('y', d3.forceY(h / 2).strength(0.1))
      .force('drift', drift)
      .alphaDecay(0.03).alphaTarget(quiet ? 0 : 0.012);
    e._sim = sim;
    const lk = zoomG.append('g').selectAll('line').data(links).join('line').attr('class', 'red-link').style('stroke', C.link).style('stroke-width', (l) => 0.8 + Math.min(1.4, (l.tipos.size - 1) * 0.6))
      .style('stroke-dasharray', (l) => l.tipos.size === 1 ? (DASH[[...l.tipos][0]] || null) : null);
    const g = zoomG.append('g').selectAll('g').data(N).join('g').attr('class', 'red-node').style('cursor', (n) => (n.type === 'asp' && !n.fuera) ? 'pointer' : 'grab');
    g.append('circle').attr('r', rad).style('fill', (n) => C[n.type]).style('fill-opacity', (n) => n.fuera ? 0.45 : (n.type === 'medio' || n.type === 'casa' ? 0.85 : 1)).style('stroke', (n) => (n.type === 'tema' && n.asps.size > 1) ? C.hi : '#fff').style('stroke-width', (n) => (n.type === 'tema' && n.asps.size > 1) ? 1.5 : 1);
    g.append('text').attr('class', (n) => 'bi-glab' + (n.type === 'asp' ? ' asp' : '')).attr('dy', (n) => rad(n) + 11).attr('text-anchor', 'middle')
      .text((n) => n.type === 'asp' ? n.label.split(' ').slice(0, 2).join(' ') : ((n.type === 'par' || (n.type === 'tema' && n.asps.size > 1) || ((n.type === 'medio' || n.type === 'casa') && n.deg >= 4)) ? n.label : ''));
    const nb = new Map(N.map((n) => [n.id, new Set([n.id])]));
    links.forEach((l) => { const a = l.source.id || l.source, b = l.target.id || l.target; if (nb.has(a)) nb.get(a).add(b); if (nb.has(b)) nb.get(b).add(a); });
    const toca = (l, n) => (l.source.id === n.id || l.target.id === n.id);
    let fijo = null;
    const resaltar = (n) => {
      if (!n) { g.style('opacity', null); lk.style('stroke', C.link).style('opacity', null); return; }
      const s = nb.get(n.id); g.style('opacity', (m) => s.has(m.id) ? 1 : 0.1);
      lk.style('stroke', (l) => toca(l, n) ? C.hi : C.link).style('opacity', (l) => toca(l, n) ? 1 : 0.06);
    };
    const explica = (n) => {
      const mine = links.filter((l) => toca(l, n));
      const lineas = mine.slice(0, 6).map((l) => { const o = l.source.id === n.id ? l.target : l.source; return '• ' + o.label + ' — ' + [...l.tipos].map((t) => TIPOS[t]).join(', ') + (l.motivos[0] ? ': ' + l.motivos[0] : ''); });
      return NAME[n.type] + ': ' + n.title + ' (' + mine.length + ' conexiones)\n' + lineas.join('\n') + (mine.length > 6 ? '\n…' : '') + ((n.type === 'asp' && !n.fuera) ? '\nToca para abrir su ficha.' : '');
    };
    g.on('pointerenter', (ev, n) => { if (!fijo) resaltar(n); const b = e.getBoundingClientRect(); tip.style('display', 'block').style('white-space', 'pre-line').style('max-width', '320px').style('left', Math.min(ev.clientX - b.left + 12, b.width - 330) + 'px').style('top', Math.min(ev.clientY - b.top + 12, h - 160) + 'px').text(explica(n)); })
      .on('pointerleave', () => { if (!fijo) resaltar(null); tip.style('display', 'none'); })
      .on('click', (ev, n) => { if (n.type === 'asp' && !n.fuera && window.biOpenFicha) { biOpenFicha(n.nombre); return; } fijo = fijo === n ? null : n; resaltar(fijo); });
    svg.on('click', (ev) => { if (ev.target === svg.node()) { fijo = null; resaltar(null); } });
    g.call(d3.drag().on('start', (ev, n) => { sim.alphaTarget(0.25).restart(); n.fx = n.x; n.fy = n.y; }).on('drag', (ev, n) => { n.fx = ev.x; n.fy = ev.y; }).on('end', () => { sim.alphaTarget(quiet ? 0 : 0.012); N.forEach((m) => { m.fx = null; m.fy = null; }); }));
    const zoom = d3.zoom().scaleExtent([0.4, 4]).on('zoom', (ev) => zoomG.attr('transform', ev.transform));
    svg.call(zoom).on('dblclick.zoom', () => svg.transition().duration(400).call(zoom.transform, d3.zoomIdentity));
    sim.on('tick', () => {
      if (!e.isConnected || e.offsetParent === null) { sim.stop(); return; }
      N.forEach((n) => { n.x = Math.max(-w * 0.3, Math.min(w * 1.3, n.x)); n.y = Math.max(-h * 0.3, Math.min(h * 1.3, n.y)); });
      lk.attr('x1', (l) => l.source.x).attr('y1', (l) => l.source.y).attr('x2', (l) => l.target.x).attr('y2', (l) => l.target.y);
      g.attr('transform', (n) => `translate(${n.x},${n.y})`);
    });
    const ley = el2('div', 'bi-legend'); Object.keys(NAME).forEach((k) => { const s = el2('span'); const d = el2('i', 'bi-dot'); d.style.background = C[k]; s.append(d, NAME[k]); ley.append(s); });
    ley.append(el2('span', null, 'Contorno resaltado: punto que comparten dos o más aspirantes · línea punteada: origen, estudios, militancia anterior o empresas · rueda para acercar, doble clic para volver'));
    e.append(ley);
  });

  // Hallazgos: lo que comparten dos o más aspirantes
  dash.draw('red_puentes', (e) => {
    const R = construir();
    if (!biStatus(e, R.status)) return;
    e.replaceChildren();
    const puentes = R.nodes.filter((n) => n.type !== 'asp' && n.type !== 'casa' && n.type !== 'medio' && n.asps.size > 1)
      .map((n) => {
        const det = R.links.filter((l) => l.source === n.id || l.target === n.id).map((l) => { const o = R.map.get(l.source === n.id ? l.target : l.source); return o.type === 'asp' ? {quien: o.nombre, por: [...l.tipos].map((t) => TIPOS[t]).join(', '), motivo: l.motivos[0] || ''} : null; }).filter(Boolean);
        const tipos = new Set(det.map((d) => d.por));
        const partidos = new Set(det.map((d) => (R.map.get('a:' + d.quien) || {}).partido));
        const sorpresa = det.some((d) => /Origen|Estudios|Empresas|Militancia/.test(d.por));
        return {n, det, cruza: partidos.size > 1, tipos: tipos.size, sorpresa};
      })
      .filter((p) => !(p.n.type === 'par' && !p.cruza) && !p.n.sector && !/Transparencia y declaraciones/.test(p.n.label))
      .sort((a, b) => (b.cruza - a.cruza) || (b.sorpresa - a.sorpresa) || (b.det.length - a.det.length));
    if (!puentes.length) { e.textContent = 'Con los tipos de relación elegidos no hay puntos compartidos.'; return; }
    puentes.slice(0, 16).forEach((p) => {
      const c = el2('div', 'red-puente');
      const h = el2('div', 'ttl'); h.append(el2('b', null, p.n.label), ' · ' + p.det.length + ' aspirantes'); if (p.cruza) h.append(' ', el2('span', 'bi-pill', 'cruza partidos'));
      c.append(h);
      const ul = el2('ul'); p.det.forEach((d) => { const li = el2('li'); li.append(el2('span', null, d.quien), el2('span', 'bi-muted', ' — ' + d.por + (d.motivo ? ': ' + d.motivo : ''))); ul.append(li); });
      c.append(ul); e.append(c);
    });
  });

  // Registro de relaciones documentadas: cada fila con su documento
  dash.draw('red_docs', (tb) => {
    const rl = dash.data('relaciones');
    tb.replaceChildren();
    if (rl.status !== 'ok') return;
    if (!rl.data.length) { const td = tb.insertRow().insertCell(); td.colSpan = 7; td.className = 'bi-muted'; td.textContent = 'Aún no hay relaciones documentadas.'; return; }
    rl.data.slice().sort((a, b) => String(a.origen).localeCompare(String(b.origen))).forEach((r) => {
      const tr = tb.insertRow(); tr.setAttribute('data-key', r.id);
      tr.insertCell().textContent = r.origen || '';
      tr.insertCell().textContent = TIPOS[r.tipo] || r.tipo || '';
      tr.insertCell().textContent = r.destino || '';
      tr.insertCell().textContent = r.descripcion || '';
      tr.insertCell().textContent = [r.desde, r.hasta].filter(Boolean).join(' – ');
      tr.insertCell().textContent = r.nivel || '';
      const f = tr.insertCell(), u = BI.safeUrl(r.fuente_url);
      if (u) { const a = el2('a', null, 'Documento'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; f.append(a); }
    });
  });
  dash.draw('red_docs_n', (e) => { const rl = dash.data('relaciones'); e.textContent = rl.status === 'ok' ? String(rl.data.length) : '—'; });

  document.querySelectorAll('[data-tab="red"]').forEach((b) => b.addEventListener('click', () => setTimeout(() => dash.draw('grafo'), 60)));
  function el2(tag, cls, txt) { const x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; }
})();
