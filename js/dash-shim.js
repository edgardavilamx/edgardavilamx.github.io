/* ------------------------------------------------------------------
   dash-shim.js — capa de compatibilidad para publicar el tablero fuera
   de Claude (GitHub Pages o cualquier hosting estático).

   Reemplaza las funciones de la plataforma:
     dash.draw / dash.data / dash.calc / dash.setLink  y  claude.use
   Los datos se leen de /data (CSV y JSON exportados) y las imágenes de
   /assets. No hay escritura: los formularios de edición no existen aquí.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  /* Datasets del tablero: nombre -> archivo en /data */
  const DATASETS = {
    res_mun:            {url: 'data/resultados_municipio.csv', fmt: 'csv'},
    res_dist:           {url: 'data/resultados_distrito.csv', fmt: 'csv'},
    aspirantes:         {url: 'data/aspirantes.csv', fmt: 'csv'},
    asp_mapa:           {url: 'data/aspirantes_mapa.csv', fmt: 'csv'},
    asp_trayectoria:    {url: 'data/aspirantes_trayectoria.csv', fmt: 'csv'},
    asp_controversias:  {url: 'data/aspirantes_controversias.csv', fmt: 'csv'},
    asp_perfil:         {url: 'data/asp_perfil.json', fmt: 'json'},
    cargos_2027:        {url: 'data/cargos_2027.csv', fmt: 'csv'},
    proceso_2027:       {url: 'data/proceso_2027.csv', fmt: 'csv'},
    partidos:           {url: 'data/partidos_2027.csv', fmt: 'csv'},
    presupuesto_2027:   {url: 'data/presupuesto_2027.csv', fmt: 'csv'},
    financiamiento_2026:{url: 'data/financiamiento_2026.csv', fmt: 'csv'},
    geo_municipios:     {url: 'data/geo_municipios.json', fmt: 'json'},
    encuestas:          {url: 'data/encuestas.json', fmt: 'json'},
    bitacora:           {url: 'data/bitacora.json', fmt: 'json'},
    opinion:            {url: 'data/opinion.json', fmt: 'json'},
    propuestas:         {url: 'data/propuestas.json', fmt: 'json'},
    relaciones:         {url: 'data/relaciones.json', fmt: 'json'},
    solicitudes:        {url: 'data/solicitudes.json', fmt: 'json'}
  };

  /* Archivos que antes vivían en /_blob/<id>: id -> archivo en /assets */
  const BLOBS = window.BI_ASSETS || {};
  const blob = (v) => {
    const m = /^\/_blob\/([A-Za-z0-9_-]{6,80})$/.exec(String(v || ''));
    return m ? (BLOBS[m[1]] ? 'assets/' + BLOBS[m[1]] : 'assets/' + m[1]) : v;
  };
  // Cualquier src/href que el código arme como /_blob/<id> se redirige a /assets
  [[HTMLImageElement, 'src'], [HTMLAnchorElement, 'href']].forEach(([C, prop]) => {
    const d = Object.getOwnPropertyDescriptor(C.prototype, prop);
    if (!d || !d.set) return;
    Object.defineProperty(C.prototype, prop, {configurable: true, enumerable: d.enumerable, get: d.get, set(v) { d.set.call(this, blob(v)); }});
  });
  const setAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (n, v) { return setAttr.call(this, n, (n === 'src' || n === 'href') ? blob(v) : v); };

  const raw = {};      // name -> {status, data}
  const calcs = {};    // name -> {inputs, fn}
  const memo = {};     // name -> {status, data}
  const draws = {};    // name -> fn

  Object.keys(DATASETS).forEach((k) => { raw[k] = {status: 'loading', data: []}; });

  function data(name) {
    if (raw[name]) return raw[name];
    if (calcs[name]) {
      if (memo[name]) return memo[name];
      const c = calcs[name], ins = c.inputs.map(data);
      const bad = ins.find((s) => s.status !== 'ok');
      if (bad) return {status: bad.status, data: []};
      try { memo[name] = {status: 'ok', data: c.fn.apply(null, ins.map((s) => s.data))}; }
      catch (err) { console.error('[calc ' + name + ']', err); memo[name] = {status: 'error', data: []}; }
      return memo[name];
    }
    return {status: 'error', data: []};
  }

  function run(name, onlyVisible) {
    const fn = draws[name]; if (!fn) return;
    document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => {
      if (onlyVisible && el.offsetParent === null) return;
      try { fn(el); } catch (err) { console.error('[draw ' + name + ']', err); }
    });
  }
  const runAll = (onlyVisible) => Object.keys(draws).forEach((n) => run(n, onlyVisible));

  window.dash = {
    draw(name, fn) { if (typeof fn === 'function') { draws[name] = fn; if (ready) run(name); } else run(name); },
    data,
    calc(name, spec) { calcs[name] = {inputs: spec.inputs || [], fn: spec.fn}; },
    setLink(id) { try { history.replaceState(null, '', '#' + encodeURIComponent(id)); } catch (e) { location.hash = id; } }
  };
  // Sin servicios de la plataforma: base de datos y carga de archivos no existen aquí
  window.claude = {use: () => Promise.resolve(null)};

  let ready = false;
  async function load() {
    await Promise.all(Object.entries(DATASETS).map(async ([k, d]) => {
      try {
        const r = await fetch(d.url, {cache: 'no-cache'});
        if (!r.ok) throw new Error(r.status + ' ' + d.url);
        const t = await r.text();
        raw[k] = {status: 'ok', data: d.fmt === 'csv' ? d3.csvParse(t.replace(/^﻿/, '')) : JSON.parse(t)};
      } catch (err) { console.error('[data ' + k + ']', err); raw[k] = {status: 'error', data: []}; }
    }));
    ready = true;
    runAll(false);
  }

  // Al cambiar de pestaña o de tamaño, se vuelven a dibujar las gráficas visibles
  document.addEventListener('click', (ev) => {
    if (ev.target.closest && ev.target.closest('.bi-tab, [data-goto], .chip, [data-asp-back]')) requestAnimationFrame(() => runAll(true));
  });
  let rt = null;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => runAll(true), 200); });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else setTimeout(load, 0);
})();
