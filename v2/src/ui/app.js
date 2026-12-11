// UI «Cinemateca» (diseño v2 aprobado). Solo presenta: los datos y cálculos vienen de src/core.
import {
  cargarInicial, importarArchivo, borrarLocal, filtrar, facetas, calcularStats, buscarPorId, norm,
  aplicarTmdb, actualizarTmdb, necesitaActualizar, leerCache, guardarCache,
  buscarTmdb, fichaTmdb, imagenTmdb, compactar, plataformaDeProveedor, cargarExcel,
  leerAnadidas, guardarAnadidas, nuevaAnadida, mezclarAnadidas, exportarExcel, valoresExcel, leerCambios, guardarCambios, aplicarCambios, estimarVisto,
  guardarLocal, guardarExcelOriginal, leerExcelOriginal, datosVacios,
} from '../core/index.js';
import { IDIOMAS, lang, setLang, t, fmt, p, genero, pais, codigoPais, fecha, fechaCorta, ISO } from './i18n.js';

// ---------- utilidades
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = encodeURIComponent;

// Colores por género: [fondo, texto]. Mismos en claro y oscuro.
const G = {
  'Thriller': ['#FF5A36', '#0A0A0C'], 'Drama': ['#F4C430', '#0A0A0C'], 'Ciencia ficción': ['#3D6BFF', '#FFFFFF'],
  'Comedia': ['#FF8FC8', '#0A0A0C'], 'Crimen / Policíaca': ['#19C3A6', '#0A0A0C'], 'Superhéroes': ['#C6F432', '#0A0A0C'],
  'Fantasía': ['#9B6BFF', '#0A0A0C'], 'Acción': ['#FF9A1F', '#0A0A0C'], 'Otros': ['#B9B3A8', '#0A0A0C'],
  // Géneros de TMDB (fase 2): misma paleta, los parecidos comparten color.
  'Mystery': ['#FF5A36', '#0A0A0C'], 'Sci-Fi & Fantasy': ['#3D6BFF', '#FFFFFF'], 'Crime': ['#19C3A6', '#0A0A0C'],
  'Action & Adventure': ['#FF9A1F', '#0A0A0C'], 'Animation': ['#C6F432', '#0A0A0C'], 'War & Politics': ['#9B6BFF', '#0A0A0C'],
  'Documentary': ['#B9B3A8', '#0A0A0C'], 'Family': ['#FFB27A', '#0A0A0C'], 'Kids': ['#FFB27A', '#0A0A0C'], 'Reality': ['#B9B3A8', '#0A0A0C'],
  'News': ['#B9B3A8', '#0A0A0C'], 'Soap': ['#FF8FC8', '#0A0A0C'], 'Talk': ['#B9B3A8', '#0A0A0C'], 'Western': ['#D9A066', '#0A0A0C'],
};
const LCOL = { es: ['#FF5A36', '#0A0A0C'], en: ['#3D6BFF', '#FFFFFF'], tr: ['#19C3A6', '#0A0A0C'], it: ['#F4C430', '#0A0A0C'], fr: ['#FF8FC8', '#0A0A0C'] };
// Por ver no tiene Género: el color sale de la Categoría (solo es color, no se guarda como dato).
function colorDe(s) {
  if (s.genero && G[s.genero]) return G[s.genero];
  const c = norm(s.categoria);
  if (c.includes('thriller')) return G['Thriller'];
  if (c.includes('comedia')) return G['Comedia'];
  if (c.includes('polic') || c.includes('crim')) return G['Crimen / Policíaca'];
  if (c.includes('drama')) return G['Drama'];
  if (c.includes('accion')) return G['Acción'];
  if (c.includes('ciencia')) return G['Ciencia ficción'];
  if (c.includes('fantas')) return G['Fantasía'];
  return G['Otros'];
}
const platTxt = (x) => (x === '?' ? t('unconf') : x);
// Tamaño de letra para que la palabra más larga quepa sin partirse (ancho medio ≈ 0,6 em en Bricolage 800).
const ajusta = (txt, base, ancho) => {
  const larga = Math.max(...String(txt).split(/\s+/).map((w) => w.length), 1);
  return Math.max(10, Math.min(base, Math.floor(ancho / (larga * 0.6))));
};
const ancho = () => Math.min(innerWidth, 560);
const circ = (i, w = 120) => `<i class="blob" style="width:${w}px;height:${w}px;left:${(i * 37) % 90 - 40}px;top:${(i * 53) % 110 - 20}px"></i>`;

// ---------- tema (Auto / Claro / Oscuro), recordado en el móvil
const CLAVE_TEMA = 'misSeries.tema';
let tema = (() => { try { return localStorage.getItem(CLAVE_TEMA) || 'auto'; } catch { return 'auto'; } })();
function aplicaTema() {
  if (tema === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = tema;
}
aplicaTema();

// ---------- estado
// datosExcel: tal cual salen del Excel (lo que se guarda). datos: Excel + TMDB (lo que se muestra).
let datosExcel = null, datos = null, origen = null, stats = null;
let cacheT = leerCache();
let anadidas = leerAnadidas();
let cambios = leerCambios(); // temporadas marcadas en la ficha (filas del Excel)
const fichaDe = (serie) => cacheT.series[norm(serie)]?.d || null;
let datosBase = null; // Excel + series añadidas desde la app (sin TMDB)
const sync = { activo: false, hechas: 0, total: 0, error: '' };
function recalcular() {
  if (datosExcel) {
    const ap = aplicarCambios(datosExcel, cambios, fichaDe);
    if (Object.keys(ap.cambios).length !== Object.keys(cambios).length) { cambios = ap.cambios; guardarCambios(cambios); }
    const m = mezclarAnadidas(ap.datos, anadidas);
    if (m.pendientes.length !== anadidas.length) { anadidas = m.pendientes; guardarAnadidas(anadidas); } // ya están en el Excel
    datosBase = m.datos;
  } else datosBase = null;
  datos = datosBase ? aplicarTmdb(datosBase, cacheT) : null;
  stats = datos ? calcularStats(datos) : null;
}
function pintarSync() {
  let el = $('#sync');
  if (!sync.activo) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'sync'; el.className = 'sync'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.innerHTML = `<span>${esc(t('syncing'))}</span><b>${fmt(sync.hechas)}/${fmt(sync.total)}</b><i style="width:${sync.total ? (sync.hechas / sync.total * 100).toFixed(1) : 0}%"></i>`;
}
async function sincronizar(forzar = false) {
  if (!datosBase || sync.activo || !cacheT.activo) return;
  sync.activo = true; sync.error = ''; sync.hechas = 0; sync.total = 0; pintarSync();
  try {
    const r = await actualizarTmdb(datosBase, { forzar, pais: cacheT.pais, iso: (x) => ISO[x], alProgreso: (h, n) => { sync.hechas = h; sync.total = n; pintarSync(); } });
    cacheT = r.cache;
    if (r.errores) sync.error = t('syncErr', { n: fmt(r.errores) });
  } catch (e) { sync.error = t('syncErr', { n: '—' }); }
  sync.activo = false; pintarSync();
  enSitio(recalcular);
}
const VACIO = () => ({ generos: [], plataformas: [], paises: [] });
const ui = { tab: 'faltan', q: '', sel: VACIO(), excl: VACIO(), fav: false, metrica: 0, pick: 0, cortas: false, todosPaises: false };
// «≈ 4,5 h»: un decimal por debajo de 10 h, sin decimales por encima (pautas de Diseño v2).
const fmtH = (h) => `≈ ${h < 10 ? fmt(Math.round(h * 10) / 10).replace(/^(\d+)$/, (m) => m + (lang === 'en' ? '.0' : ',0')) : fmt(Math.round(h))} h`;

// ---------- componentes
function poster(s, i, size = 'm', conHoras = false) {
  const [bg, fg] = colorDe(s);
  let segs = '';
  if (s.lista === 'vista' && s.total) {
    const tot = Math.max(s.total, 1), n = Math.min(tot, 9);
    const llenas = Math.round(((s.vistas ?? 0) / tot) * n);
    for (let k = 1; k <= n; k++) segs += `<span class="seg${k <= llenas ? ' on' : ''}"></span>`;
  }
  const pie = size === 'shelf'
    ? `<b class="big">−${fmt(s.teFaltan)}</b><small>${p(s.teFaltan, 'temporada').replace(/^\S+\s/, '')}</small>`
    : (s.lista === 'porver' ? `<small>${p(s.temporadas ?? 1, 'temporada')}</small>`
      : s.abandonada ? `<span class="abtag">${t('ABANDONED')}</span>`
        : `<span class="segs">${segs}</span>${conHoras && s.horasFaltan > 0 ? `<small class="hleft">${fmtH(s.horasFaltan)}</small>` : ''}`);
  const fav = s.favorita ? `<span class="fav" aria-label="${t('fav')}">${ICON.heartS}</span>` : '';
  return `<a class="poster ${size}${s.abandonada ? ' aband' : ''}${s.anadida ? ' nuevo' : ''}" href="#serie-${enc(s.id)}" style="--pbg:${bg};--pfg:${fg}">${circ(i, size === 'shelf' ? 150 : 120)}${fav}
    <span class="plat">${esc(platTxt(s.plataforma).toUpperCase())}</span>
    <span class="pname" style="font-size:${ajusta(s.serie, size === 'shelf' ? 23 : 17, size === 'shelf' ? 108 : size === 's' ? 92 : 88)}px">${esc(s.serie)}</span><span class="pfoot">${pie}</span></a>`;
}
const vacio = (msg) => `<div class="empty"><p>${esc(msg)}</p></div>`;

// ---------- pantallas
function vistaBienvenida() {
  return `<section class="welcome">
    <div class="row"><span class="brand">${t('brand')}</span><a class="iconbtn" href="#ajustes" aria-label="${t('settings')}">${ICON.gear}</a></div>
    <h1>${esc(t('w1'))}<br><span class="mute">${esc(t('w2'))}</span></h1>
    <p>${esc(t('wtxt'))}</p>
    <label class="btn primary">${esc(t('loadExcel'))}<input type="file" accept=".xlsx" data-file hidden></label>
    <button class="btn" data-empezar>${esc(t('start'))}</button>
    <p class="sub">${esc(t('startHint'))}</p>
    <p class="hint" id="err"></p>
  </section>`;
}

function vistaExplorar() {
  const R = stats.resumen;
  if (!datos.vistas.length && !datos.porVer.length) {
    return `<header class="top"><span class="brand">${t('brand')}</span><a class="iconbtn" href="#ajustes" aria-label="${t('settings')}">${ICON.gear}</a></header>
      <section class="pad welcome2"><h1 class="mega">${esc(t('firstAdd'))}</h1><p class="sub">${esc(t('firstAddSub'))}</p>
      <a class="btn primary" href="#anadir">${ICON.plus}${esc(t('addSerie'))}</a></section>`;
  }
  const faltan = datos.vistas.filter((s) => s.estado.codigo === 'faltan');
  // «Sigue con»: la serie a la que menos le falta; en empate, en la que llevas más temporadas.
  const hero = faltan.slice().sort((a, b) => a.teFaltan - b.teFaltan || b.vistas - a.vistas || a.origen.fila - b.origen.fila)[0];
  let heroHtml = '';
  if (hero) {
    const [bg, fg] = colorDe(hero);
    let barras = '';
    for (let k = 1; k <= Math.min(hero.total, 12); k++) barras += `<span class="hseg${k <= hero.vistas ? ' on' : ''}"></span>`;
    heroHtml = `<section class="pad"><div class="eyebrow">${t('cont')}</div>
      <a class="hero" href="#serie-${enc(hero.id)}" style="--pbg:${bg};--pfg:${fg}"><i class="blob" style="width:260px;height:260px;right:-70px;top:-60px"></i><i class="ring"></i>
        <span class="plat">${esc(platTxt(hero.plataforma).toUpperCase())} · ${esc(pais(hero.pais).toUpperCase())}</span>
        <span class="htitle" style="font-size:${ajusta(hero.original, 50, ancho() - 80)}px">${esc(hero.original)}</span>
        <span class="hfoot"><span class="hsegs">${barras}</span><b>${esc(hero.teFaltan === 1 ? t('nextS', { n: hero.vistas + 1 }) : t('leftS', { n: hero.teFaltan }))}</b></span></a></section>`;
  }
  const shelf = stats.masPendientes.map((x, i) => poster(buscarPorId(datos, x.id), i, 'shelf')).join('');
  const estrenos = [...datos.vistas.filter((s) => !s.abandonada), ...datos.porVer].filter((s) => s.proximo)
    .sort((a, b) => a.proximo.fecha.localeCompare(b.proximo.fecha) || a.serie.localeCompare(b.serie)).slice(0, 12);
  const estrenosHtml = estrenos.length ? `<section><div class="h2row pad"><h2>${t('upcoming')}</h2></div><div class="hscroll">${estrenos.map((s, i) => {
    const [bg, fg] = colorDe(s);
    return `<a class="poster s up" href="#serie-${enc(s.id)}" style="--pbg:${bg};--pfg:${fg}">${circ(i, 110)}<span class="plat">${esc(platTxt(s.plataforma).toUpperCase())}</span>
      <span class="pname" style="font-size:${ajusta(s.serie, 16, 92)}px">${esc(s.serie)}</span><span class="pfoot"><b class="when">${esc(fechaCorta(s.proximo.fecha))}</b><small>${esc(s.proximo.e === 1 ? t('sN', { n: s.proximo.t }) : t('sEp', { t: s.proximo.t, e: s.proximo.e }))}</small></span></a>`;
  }).join('')}</div></section>` : '';
  const generos = stats.porGenero.filter((g) => g.series > 0).sort((a, b) => b.series - a.series)
    .map((g) => { const c = G[g.valor] || G.Otros; return `<a class="gtile" href="#biblioteca" data-genero="${esc(g.valor)}" style="--pbg:${c[0]};--pfg:${c[1]}"><span>${esc(genero(g.valor))}</span><b>${fmt(g.series)}</b></a>`; }).join('');
  const paises = stats.porPais.filter((x) => x.series > 0)
    .map((x) => `<a class="ctile" href="#biblioteca" data-pais="${esc(x.valor)}"><b>${esc(codigoPais(x.valor))}</b><span><strong>${fmt(x.series)}</strong><small>${esc(pais(x.valor))}</small></span></a>`).join('');
  const pv = datos.porVer.slice(0, 3).map(colorDe);
  return `<header class="top"><span class="brand">${t('brand')}</span><span class="row gap8"><a class="iconbtn" href="#biblioteca" data-focus-search aria-label="${t('search')}">${ICON.search}</a><a class="iconbtn" href="#ajustes" aria-label="${t('settings')}">${ICON.gear}</a></span></header>
    <h1 class="mega">${p(R.horasVistas, 'hora')}.<br><span class="mute">${p(R.seriesVistas, 'serie')}.</span><br><span class="mute2">${p(stats.paisesDistintos, 'pais')}.</span></h1>
    ${heroHtml}
    ${estrenosHtml}
    ${shelf ? `<section><div class="h2row pad"><h2>${t('most')}</h2><a class="mute" href="#biblioteca" data-tab="faltan">${fmt(R.conPendientes)}</a></div><div class="hscroll">${shelf}</div></section>` : ''}
    <section class="pad"><h2>${t('byGenre')}</h2><div class="grid2">${generos}</div></section>
    <section><h2 class="pad">${t('world')}</h2><p class="sub pad">${t('worldSub')}</p><div class="hscroll">${paises}</div></section>
    <section class="pad"><a class="pila" href="#porver"><span class="stack">${pv.map((c, i) => `<i style="background:${c[0]};--r:${[-8, 2, 10][i]}deg;--x:${i * 14}px;--y:${[10, 4, 0][i]}px"></i>`).join('')}</span>
      <span class="grow"><b>${esc(t('pile', { n: fmt(datos.porVer.length) }))}</b><small>${t('tonightQ')}</small></span>${ICON.chev}</a></section>`;
}

function filtroBiblioteca() {
  return { lista: 'vistas', texto: ui.q, estados: ui.tab === 'all' ? [] : [ui.tab], ...ui.sel, excluir: ui.excl, favoritas: ui.fav, orden: ui.tab === 'faltan' ? 'horasFaltan' : 'nombre' };
}
function vistaBiblioteca() {
  const f = filtroBiblioteca();
  const fc = facetas(datos, { ...f, estados: [] });
  const n = (c) => fc.estados.find((e) => e.valor === c)?.n ?? 0;
  const total = fc.estados.reduce((a, e) => a + (e.valor === 'porver' ? 0 : e.n), 0);
  const tabs = [['faltan', t('tFaltan'), n('faltan')], ['aldia', t('tAldia'), n('aldia')], ['completa', t('tCompleta'), n('completa')], ['all', t('tAll'), total]];
  if (n('abandonada')) tabs.splice(3, 0, ['abandonada', t('tAband'), n('abandonada')]);
  if (n('confirmar')) tabs.push(['confirmar', t('tConfirm'), n('confirmar')]);
  const nFav = datos.vistas.filter((s) => s.favorita).length;
  const favChip = nFav || ui.fav ? `<button class="chip favc${ui.fav ? ' on' : ''}" data-fav aria-pressed="${ui.fav}">${ICON.heartS}${esc(t('tFav'))} · ${fmt(nFav)}</button>` : '';
  const nEx = ui.excl.generos.length + ui.excl.plataformas.length + ui.excl.paises.length;
  const nSel = ui.sel.generos.length + ui.sel.plataformas.length + ui.sel.paises.length + nEx;
  const resumen = [...ui.sel.generos.map(genero), ...ui.sel.plataformas.map(platTxt), ...ui.sel.paises.map(pais),
    ...ui.excl.generos.map((x) => t('without', { x: genero(x) })), ...ui.excl.plataformas.map((x) => t('without', { x: platTxt(x) })), ...ui.excl.paises.map((x) => t('without', { x: pais(x) }))];
  return `<header class="top col"><div class="row"><h1 class="h1">${t('library')}</h1>
      <span class="row gap8"><a class="iconbtn add" href="#anadir" aria-label="${t('addSerie')}">${ICON.plus}</a><a class="iconbtn${nSel ? ' dot' : ''}" href="#filtros" aria-label="${t('filters')}">${ICON.filter}</a></span></div>
    <label class="search">${ICON.search}<input type="search" id="q" placeholder="${esc(t('searchAmong', { n: fmt(datos.vistas.length) }))}" aria-label="${t('search')}" value="${esc(ui.q)}" autocomplete="off"></label>
    <div class="chips hscroll0">${favChip}${tabs.map(([id, l, c]) => `<button class="chip${ui.tab === id ? ' on' : ''}" data-tab="${id}">${esc(l)} · ${fmt(c)}</button>`).join('')}</div>
    ${nSel ? `<div class="active"><span class="fsum">${esc(resumen.join(' · '))}</span><button data-clear>${t('rmFilters')}</button></div>` : ''}
    <div class="sub" id="count"></div></header>
    <div class="pgrid pad" id="grid"></div>`;
}
function pintarGrid() {
  const r = filtrar(datos, filtroBiblioteca());
  $('#count').textContent = `${p(r.length, 'serie')}${ui.tab === 'faltan' && r.length ? t('byHours') : ''}`;
  $('#grid').innerHTML = r.length ? r.map((s, i) => poster(s, i, 'm', ui.tab === 'faltan')).join('') : vacio(t('noMatch'));
}

function vistaFiltros() {
  const f = filtroBiblioteca();
  const fc = facetas(datos, f);
  // Ciclo de cada chip: nada → incluir → excluir → nada (pautas de Diseño v2).
  const chip = (dim, x, label, col) => {
    const on = ui.sel[dim].includes(x.valor), ex = ui.excl[dim].includes(x.valor);
    const st = col ? `--cbg:${col[0]};--cfg:${col[1]}` : '';
    const estado = on ? 'true' : ex ? 'mixed' : 'false';
    return `<button class="fchip${on ? ' on' : ''}${ex ? ' ex' : ''}${col ? ' col' : ''}" style="${st}" data-dim="${dim}" data-v="${esc(x.valor)}" aria-pressed="${estado}" aria-label="${esc(ex ? t('without', { x: label }) : label)}" ${x.n || on || ex ? '' : 'disabled'}>${ex ? ICON.minus : ''}${esc(label)}<span>${fmt(x.n)}</span></button>`;
  };
  const ayuda = `<p class="fhelp">${esc(t('tapHelp'))}</p>`;
  const paises = ui.todosPaises ? fc.paises : fc.paises.slice(0, 8);
  const r = filtrar(datos, f).length;
  return `<div class="sheet" role="dialog" aria-label="${t('filter')}"><div class="grab"></div>
    <div class="row sheethead"><h1 class="h1s">${t('filter')}</h1><button class="link" data-clear>${t('clear')}</button></div>
    <div class="sheetbody">
      <section><h2 class="eyebrow">${t('GENRE')}</h2>${ayuda}<div class="wrap">${fc.generos.map((x) => chip('generos', x, genero(x.valor), G[x.valor] || G.Otros)).join('')}</div></section>
      <section><h2 class="eyebrow">${t('PLATFORM')}</h2>${ayuda}<div class="wrap">${fc.plataformas.map((x) => chip('plataformas', x, platTxt(x.valor))).join('')}</div></section>
      <section><h2 class="eyebrow">${t('COUNTRY')}</h2>${ayuda}<div class="wrap">${paises.map((x) => chip('paises', x, pais(x.valor))).join('')}
        ${fc.paises.length > 8 ? `<button class="link" data-paises>${ui.todosPaises ? t('less') : t('moreC', { n: fc.paises.length - 8 })}</button>` : ''}</div></section>
    </div>
    <div class="sheetfoot"><a class="btn primary" href="#biblioteca">${esc(t('seeRes', { r: p(r, 'resultado') }))}</a></div></div>`;
}

function vistaFicha(id) {
  const s = buscarPorId(datos, id);
  if (!s) return `<div class="pad top col">${vacio(t('notFound'))}<a class="btn" href="#biblioteca">${t('back')}</a></div>`;
  const [bg, fg] = colorDe(s);
  const etiquetaG = (s.genero ? genero(s.genero) : s.categoria || '').toUpperCase();
  const estadoTxt = s.lista === 'porver' ? t('TOWATCH') : s.terminada === 'si' ? t('ENDED') : s.terminada === 'en_emision' ? t('ONAIR') : t('AIRUNK');
  const tam = ajusta(s.original, s.original.length > 28 ? 44 : s.original.length > 16 ? 58 : 82, ancho() - 44);
  const total = s.lista === 'vista' ? s.total : s.temporadas;
  let temps = '';
  const acc = s.abandonada ? 'var(--mute)' : bg;
  for (let k = 1; k <= (total || 0); k++) temps += `<button class="tbox${s.lista === 'vista' && k <= s.vistas ? ' on' : ''}" style="--acc:${acc}" data-temp="${k}" data-sid="${esc(s.id)}" aria-pressed="${s.lista === 'vista' && k <= s.vistas}" aria-label="${esc(t('markT', { n: k }))}"><span>T</span><b>${k}</b></button>`;
  const estadoLinea = s.lista === 'porver' ? t('toWatchS', { s: p(total ?? 1, 'temporada') })
    : s.abandonada ? t('abandAt', { n: s.vistas ?? '?' })
    : s.estado.codigo === 'faltan' ? (s.teFaltan === 1 ? t('left1') : t('leftN', { n: s.teFaltan }))
      : s.estado.codigo === 'confirmar' ? t('toConfirm') : s.estado.codigo === 'completa' ? t('eCompleta') : t('eAldia');
  const verificado = /verificad/i.test(s.notas);
  const pool = [...datos.vistas, ...datos.porVer].filter((x) => x.id !== s.id && colorDe(x)[0] === bg);
  const mismoPais = pool.filter((x) => x.pais === s.pais);
  const lista = (mismoPais.length >= 3 ? mismoPais : pool).slice(0, 8);
  const g = (s.genero ? genero(s.genero) : '').toLowerCase();
  const titulo = mismoPais.length >= 3 ? t('moreGP', { g, p: pais(s.pais) }) : t('moreG', { g });
  const colorEstado = s.abandonada ? 'var(--mute)' : s.estado?.codigo === 'faltan' ? 'var(--accent)' : 'inherit';
  const horasCard = s.estado?.codigo === 'faltan' && s.horasFaltan > 0
    ? `<section class="hcard"><div><b>${fmtH(s.horasFaltan)}</b><span>${esc(t('hLeftCard'))}</span></div><small>${esc(s.horasFuente === 'tmdb' ? t('hTmdb', { e: fmt(s.episodiosFaltan), m: fmt(s.tmdb.duracion) }) : t('hEst'))}</small></section>` : '';
  const tm = s.tmdb && !s.tmdb.sin ? s.tmdb : null;
  const prox = s.proximo ? `<section class="card next"><span class="eyebrow">${esc(s.proximo.nueva && s.proximo.e === 1 ? t('NEWSEASON', { n: s.proximo.t }) : t('NEXTEP', { t: s.proximo.t, e: s.proximo.e }))}</span><b>${esc(fechaCorta(s.proximo.fecha))}</b></section>` : '';
  const dondeVer = tm ? `<section class="card where"><span class="eyebrow">${esc(t('WHERE', { p: pais(Object.keys(ISO).find((k) => ISO[k] === cacheT.pais) || cacheT.pais).toUpperCase() }))}</span>
      ${tm.proveedores.length ? `<div class="wrap">${tm.proveedores.map((x) => `<span class="pchip">${esc(x)}</span>`).join('')}</div>` : `<p class="sub">${esc(t('noStream'))}</p>`}
      <small>${esc(t('jw'))}</small></section>` : '';
  const gensTmdb = s.generos?.length > 1 ? `<div class="gchips">${s.generos.map((x) => { const c = G[x] || G.Otros; return `<span style="--cbg:${c[0]};--cfg:${c[1]}">${esc(genero(x))}</span>`; }).join('')}</div>` : '';
  const notasTmdb = [
    s.totalExcel != null ? t('totDiff', { x: p(s.totalExcel, 'temporada'), y: s.total }) : '',
    s.plataformaExcel && s.plataformaExcel !== s.plataforma ? t('platDiff', { x: platTxt(s.plataformaExcel), y: s.plataforma }) : '',
    tm?.aprox ? t('aprox', { n: tm.nombre, a: (tm.inicio || '').slice(0, 4) }) : '',
  ].filter(Boolean);
  return `<header class="fhead${s.abandonada ? ' aband' : ''}" style="--pbg:${bg};--pfg:${fg}"><i class="blob" style="width:420px;height:420px;right:-190px;top:-120px"></i><i class="ring big"></i>
      <div class="row"><button class="back" data-back aria-label="${t('back')}">${ICON.back}</button><span class="plat grow">${esc(etiquetaG)}</span>${s.favorita ? `<span class="favbtn" role="img" aria-label="${t('fav')}">${ICON.heart}</span>` : ''}</div>
      <div class="fbot"><div class="plat">${esc(platTxt(s.plataforma).toUpperCase())} · ${esc(pais(s.pais || '—').toUpperCase())} · ${esc(estadoTxt)}</div>
      <h1 style="font-size:${tam}px">${esc(s.original)}</h1>
      ${s.alternativo ? `<div class="alt">${esc(s.alternativo)}</div>` : ''}<div class="fcat">${esc(s.categoria)}</div></div></header>
    <div class="pad fbody">
      ${gensTmdb}${prox}
      ${total ? `<section><div class="h2row"><h2>${t('seasonsH')}</h2><b style="color:${colorEstado}">${esc(estadoLinea)}</b></div><div class="tgrid">${temps}</div>
        <p class="sub thelp">${esc(s.lista === 'porver' ? t('tapPV') : t('tapT'))}${s.marcada || s.desdePorVer ? ` <button class="link" data-deshacer="${esc(s.id)}">${esc(s.desdePorVer ? t('backPV') : t('undoT'))}</button>` : ''}</p></section>` : ''}
      ${horasCard}${dondeVer}
      ${s.lista === 'vista' ? `<section class="grid3"><div class="card"><b>${fmt(s.episodios)}</b><small>${t('episodes')}</small></div><div class="card"><b>${fmt(s.horas)}</b><small>${t('hours')}</small></div><div class="card"><b>${esc(codigoPais(s.pais))}</b><small>${t('origin')}</small></div></section>` : ''}
      ${s.notas ? `<section class="card note"><div class="row"><span class="eyebrow">${t('NOTE')}</span>${verificado ? `<span class="badge">${t('verified')}</span>` : ''}</div><p>${esc(s.notas)}</p></section>` : ''}
      ${s.prioridad ? `<section class="card note"><span class="eyebrow">${t('PRIORITY')}</span><p>${esc(s.prioridad)}</p></section>` : ''}
      ${lista.length ? `<section><h2>${esc(titulo)}</h2><div class="hscroll flush">${lista.map((x, i) => poster(x, i, 's')).join('')}</div></section>` : ''}
      ${s.anadida ? `<section class="row gap8 wrapr"><span class="appchip">${esc(t('addedApp'))}</span><button class="link" data-quitar="${esc(s.id)}">${esc(t('remove'))}</button></section>` : ''}
      ${notasTmdb.length ? `<section class="card note tmdbn"><span class="eyebrow">TMDB</span>${notasTmdb.map((x) => `<p>${esc(x)}</p>`).join('')}</section>` : ''}
      <p class="foot">${s.lista === 'vista' && !s.anadida ? t('tvmaze') + ' ' : ''}${tm ? `${esc(t('fromTmdb'))} <a href="https://www.themoviedb.org/tv/${tm.id}" target="_blank" rel="noopener">${esc(t('seeTmdb'))}</a>. ` : s.tmdb?.sin ? esc(t('noTmdb')) + ' ' : ''}${s.anadida ? '' : esc(t('inExcel', { h: s.origen.hoja, f: s.origen.fila }))}</p>
    </div>`;
}

function vistaPorVer() {
  const pv = datos.porVer;
  const cabPV = (sub) => `<header class="top col"><div class="row"><h1 class="h1">${t('pileH')}</h1><a class="iconbtn add" href="#anadir" aria-label="${t('addSerie')}">${ICON.plus}</a></div>${sub}</header>`;
  if (!pv.length) return `${cabPV('')}<div class="pad">${vacio(t('pileEmpty'))}</div>`;
  const pool = pv.filter((s) => !ui.cortas || (s.temporadas ?? 1) === 1);
  const x = pool.length ? pool[ui.pick % pool.length] : null;
  let pick = '';
  if (x) {
    const [bg, fg] = colorDe(x);
    const n = x.temporadas ?? 1;
    pick = `<a class="pick" href="#serie-${enc(x.id)}" style="--pbg:${bg};--pfg:${fg}"><i class="blob" style="width:300px;height:300px;right:-110px;top:-90px"></i><i class="ring"></i>
      <span class="plat">${esc(platTxt(x.plataforma).toUpperCase())} · ${esc(pais(x.pais || '').toUpperCase())}</span>
      <span class="ptitle" style="font-size:${ajusta(x.original, 44, ancho() - 80)}px">${esc(x.original)}</span><span class="pcat">${esc(x.categoria)}</span>
      <span class="pfoot2"><small>${esc(x.notas)}</small><span class="tcount"><b>${fmt(n)}</b><small>${esc(p(n, 'temporada').replace(/^\S+\s/, '').toUpperCase())}</small></span></span></a>`;
  }
  const filas = pv.map((s) => `<a class="lrow" href="#serie-${enc(s.id)}"><i style="background:${colorDe(s)[0]}"></i>
    <span class="grow"><b>${s.anadida ? '<i class="ndot" aria-hidden="true"></i>' : ''}${esc(s.serie)}</b><small>${esc([s.categoria, pais(s.pais)].filter(Boolean).join(' · '))}</small></span><strong>${fmt(s.temporadas ?? 1)}</strong></a>`).join('');
  return `${cabPV(`<p class="sub">${esc(t('pileSub', { s: p(pv.length, 'serie'), t: p(stats.resumen.temporadasPorVer, 'temporada') }))}</p>`)}
    <section class="pad"><div class="eyebrow">${t('TONIGHT')}</div>${pick || vacio(t('noShort'))}
      <div class="grid2 gap10"><button class="btn primary" data-otra>${ICON.shuffle}${t('another')}</button><button class="btn${ui.cortas ? ' on' : ''}" data-cortas aria-pressed="${ui.cortas}">${t('shortOnly')}</button></div></section>
    <section class="pad"><h2>${t('tAll')}</h2>${filas}</section>`;
}

const METRICAS = [['series', 'mSeries'], ['temporadasVistas', 'mTemp'], ['episodios', 'mEp'], ['horasRedondeadas', 'mH']];
function vistaNumeros() {
  const R = stats.resumen, mk = METRICAS[ui.metrica][0];
  const tot = R.temporadasVistas + R.temporadasPendientes;
  const cuadros = tot <= 900 ? Array.from({ length: tot }, (_, i) => `<span${i < R.temporadasVistas ? ' class="on"' : ''}></span>`).join('') : '';
  const gen = stats.porGenero.filter((g) => g[mk] > 0).sort((a, b) => b[mk] - a[mk]);
  const tile = (g) => { const c = G[g.valor] || G.Otros; return `<div class="tm" style="flex-grow:${Math.max(g[mk], 1)};--pbg:${c[0]};--pfg:${c[1]}"><span>${esc(genero(g.valor))}</span><b>${fmt(g[mk])}</b></div>`; };
  const plat = stats.porPlataforma.filter((x) => x.series > 0).sort((a, b) => b[mk] - a[mk])
    .map((x) => `<div class="prow"><b>${fmt(x[mk])}</b><span>${esc(platTxt(x.valor))}</span></div>`).join('');
  const paises = stats.porPais.filter((x) => x.series > 0).sort((a, b) => b[mk] - a[mk]);
  const max = paises[0]?.[mk] || 1;
  const verP = ui.todosPaises ? paises : paises.slice(0, 8);
  const barras = verP.map((x) => `<div class="brow"><span>${esc(pais(x.valor))}</span><i><em style="width:${Math.max((x[mk] / max) * 100, 3).toFixed(1)}%"></em></i><b>${fmt(x[mk])}</b></div>`).join('');
  const top = stats.masPendientes.map((x, i) => `<a class="trow" href="#serie-${enc(x.id)}"><small>${i + 1}</small><span>${esc(x.serie)}</span><b>−${fmt(x.temporadasPendientes)}</b></a>`).join('');
  return `<header class="top col"><h1 class="h1">${t('numbers')}</h1></header>
    <section class="bigcard inv"><div class="eyebrow">${t('EQUALS')}</div><div class="giant">${fmt(R.diasEquivalentes)}</div><div class="h3">${t('days')}</div>
      <div class="grid3 rule"><div><b>${fmt(R.horasVistas)}</b><small>${t('hours')}</small></div><div><b>${fmt(R.episodiosVistos)}</b><small>${t('episodes')}</small></div><div><b>${fmt(R.seriesVistas)}</b><small>${esc(p(R.seriesVistas, 'serie').replace(/^\S+\s/, ''))}</small></div></div></section>
    ${R.pctTemporadasVistas != null ? `<section class="bigcard" style="background:#F4C430;color:#0A0A0C"><div class="row end"><div class="giant2">${R.pctTemporadasVistas}%</div><div class="right">${t('pct')}</div></div>
      ${cuadros ? `<div class="squares" aria-hidden="true">${cuadros}</div>` : ''}<div class="row small"><span>${t('seenN', { n: fmt(R.temporadasVistas) })}</span><span>${t('leftN2', { n: fmt(R.temporadasPendientes) })}</span></div></section>` : ''}
    ${R.horasFaltan > 0 ? `<section class="bigcard coral"><div class="giant2">${fmtH(R.horasFaltan)}</div><div class="h3">${esc(t('hLeftT'))}</div>
      <div class="row small"><span>${esc(t('hDays', { n: fmt(Math.round(R.horasFaltan / 24)) }))}</span><span>${esc(datos.tmdbInfo?.conTmdb ? t('hTmdbShort') : t('hEstShort'))}</span></div></section>` : ''}
    <section class="bigcard card2"><div class="eyebrow">${t('STATE', { n: fmt(R.seriesVistas) })}</div>
      <div class="${R.abandonadas ? 'grid2 g2x2' : 'grid3'}"><a href="#biblioteca" data-tab="completa"><b class="n44">${fmt(R.completas)}</b><small>${t('sCompleta')}</small></a><a href="#biblioteca" data-tab="aldia"><b class="n44">${fmt(R.alDia)}</b><small>${t('sAldia')}</small></a><a href="#biblioteca" data-tab="faltan"><b class="n44 acc">${fmt(R.conPendientes)}</b><small>${t('sFaltan')}</small></a>${R.abandonadas ? `<a href="#biblioteca" data-tab="abandonada"><b class="n44 quiet">${fmt(R.abandonadas)}</b><small>${t('sAband')}</small></a>` : ''}</div>
      ${R.porConfirmar ? `<p class="sub">${esc(t('andConfirm', { s: p(R.porConfirmar, 'serie') }))}</p>` : ''}</section>
    <div class="metrics pad" role="group" aria-label="${t('measure')}">${METRICAS.map(([, l], i) => `<button class="chip${i === ui.metrica ? ' on' : ''}" data-metrica="${i}" aria-pressed="${i === ui.metrica}">${t(l)}</button>`).join('')}</div>
    <section class="padsm"><h2 class="pad8">${t('genreMap')}</h2><div class="tmrow r1">${gen.slice(0, 4).map(tile).join('')}</div><div class="tmrow r2">${gen.slice(4).map(tile).join('')}</div></section>
    <section class="pad"><h2>${t('platforms')}</h2>${plat}</section>
    <section class="pad"><h2>${t('fromWhere')}</h2>${barras}
      ${paises.length > 8 ? `<button class="link" data-paises>${ui.todosPaises ? t('less') : esc(t('andMore', { p: p(paises.length - 8, 'pais') }))}</button>` : ''}</section>
    ${top ? `<section class="bigcard" style="background:#FF5A36;color:#0A0A0C"><h2>${t('most')}</h2>${top}</section>` : ''}
    <p class="foot pad">${t('tvmazeLong')}${datos.tmdbInfo?.conTmdb ? ' ' + esc(t('tmdbStats')) : ''}</p>`;
}

function vistaAjustes() {
  const c = LCOL[lang];
  const R = stats?.resumen;
  const filasIdioma = IDIOMAS.map(([id, nombre]) => {
    const on = id === lang, [bg, fg] = LCOL[id];
    return `<button class="lrow2${on ? ' on' : ''}" data-lang="${id}" aria-pressed="${on}" style="--lbg:${bg};--lfg:${fg}"><span class="lcode">${id.toUpperCase()}</span><span class="grow">${nombre}</span><span class="check">${on ? ICON.check : ''}</span></button>`;
  }).join('');
  const temas = [['auto', t('auto'), 'linear-gradient(90deg,#F4F1EA 50%,#0A0A0C 50%)'], ['light', t('light'), '#F4F1EA'], ['dark', t('dark'), '#0A0A0C']]
    .map(([id, l, sw]) => `<button class="tcard${tema === id ? ' on' : ''}" data-tema="${id}" aria-pressed="${tema === id}"><span class="sw" style="background:${sw}"><i style="background:#FF5A36"></i><i style="background:#3D6BFF"></i><i style="background:#F4C430"></i></span><span>${esc(l)}</span></button>`).join('');
  let datosHtml = '', avisosHtml = '';
  if (datos) {
    const f = datos.fuente;
    const nA = pendientesExcel();
    const dl = `<button class="btn sm dl${nA ? '' : ' off'}" data-descargar ${nA ? '' : 'disabled'}>${ICON.download}${esc(t('dl'))}</button>
      <p class="sub">${esc(t('nAdded', { s: p(anadidas.length, 'serie') }))}${Object.keys(cambios).length ? ' · ' + esc(t('nMarked', { s: p(Object.keys(cambios).length, 'serie') })) : ''}</p><p class="hint" id="dlmsg">${esc(ui.dlMsg || '')}</p>`;
    datosHtml = `<div class="dcard"><div class="row"><span class="xls">${ICON.sheet}</span><span class="grow"><b>${esc(f.archivo || (f.vacio ? t('noExcel') : 'Excel'))}</b><small>${esc(t('readOn', { d: fecha(f.cargadoEn) }))}${origen === 'incluida' ? ' · ' + esc(t('bundled')) : ''}</small></span></div>
      ${dl}
      <div class="row gap8"><span class="cnt"><b>${fmt(datos.vistas.length)}</b><small>${t('watched')}</small></span><span class="cnt"><b>${fmt(datos.porVer.length)}</b><small>${t('toWatch')}</small></span></div>
      <div class="grid2"><label class="btn primary sm">${t('update')}<input type="file" accept=".xlsx" data-file hidden></label>${origen === 'local' ? `<button class="btn sm danger" data-olvidar>${t('forget')}</button>` : ''}</div><p class="hint" id="err"></p></div>`;
    // Observaciones calculadas de los datos + avisos del núcleo (estos, en el idioma del Excel)
    const sinPlat = [...datos.vistas, ...datos.porVer].filter((s) => s.plataforma === '?');
    const sinFin = datos.vistas.filter((s) => s.terminada === 'desconocido');
    const card = (tit, sub) => `<div class="wcard"><i></i><span><b>${esc(tit)}</b><small>${esc(sub)}</small></span></div>`;
    const cards = [];
    if (sinPlat.length) cards.push(card(t('wPlat', { s: p(sinPlat.length, 'serie') }), sinPlat.map((s) => s.serie).join(' · ')));
    if (sinFin.length) cards.push(card(t('wTerm', { s: p(sinFin.length, 'serie') }), t('wTermSub')));
    if (datos.avisos.length) cards.push(`<details class="wcard"><summary><i></i><b>${esc(t('otherWarn'))} · ${fmt(datos.avisos.length)}</b></summary><ul>${datos.avisos.map((a) => `<li>${esc(a.mensaje)}</li>`).join('')}</ul></details>`);
    avisosHtml = `<section class="pad"><h2>${t('warnT')}</h2>${cards.length ? `<div class="stackc">${cards.join('')}</div>` : `<p class="sub">${t('noWarn')}</p>`}</section>`;
  }
  return `<div class="top"><button class="backlink" data-back>${ICON.back}${t('nExplore')}</button></div>
    <h1 class="h1 pad" style="margin-top:4px">${t('settings')}</h1>
    <section class="preview" style="--pbg:${c[0]};--pfg:${c[1]}"><i class="blob" style="width:230px;height:230px;right:-60px;top:-80px"></i><i class="ring" style="width:110px;height:110px;right:90px"></i>
      <span class="plat">${t('preview')}</span><b>${R ? `${p(R.horasVistas, 'hora')}.<br>${p(stats.paisesDistintos, 'pais')}.` : `${esc(t('w1'))}<br>${esc(t('w2'))}`}</b></section>
    <section class="pad"><h2 style="margin-bottom:4px">${t('language')}</h2><p class="sub" style="margin-bottom:12px">${t('langNote')}</p><div class="langs">${filasIdioma}</div></section>
    <section class="pad"><h2>${t('look')}</h2><div class="grid3" role="group" aria-label="${t('look')}">${temas}</div></section>
    ${datos ? `<section class="pad"><h2>${t('yourData')}</h2>${datosHtml}</section>${vistaTmdb()}${avisosHtml}` : ''}
    <section class="pad"><div class="tvm"><div class="eyebrow">TVMAZE</div><p>${t('tvmazeLong')}</p></div>
      <div class="tvm"><div class="eyebrow">TMDB · JUSTWATCH</div><p>${esc(t('tmdbAbout'))}</p><p lang="en">This product uses the TMDB API but is not endorsed or certified by TMDB.</p></div>
      <p class="foot">${t('version')}</p></section>`;
}

const PAISES_TMDB = ['IT', 'ES', 'FR', 'DE', 'GB', 'US', 'TR', 'MX', 'AR', 'CO', 'CL', 'BR', 'PT', 'NL', 'BE', 'CH', 'AT', 'IE', 'CA', 'AU'];
function vistaTmdb() {
  const info = datos.tmdbInfo;
  const dn = (() => { try { return new Intl.DisplayNames([lang], { type: 'region' }); } catch { return null; } })();
  const opciones = PAISES_TMDB.map((c) => [c, dn?.of(c) || c]).sort((a, b) => a[1].localeCompare(b[1], lang))
    .map(([c, n]) => `<option value="${c}"${c === cacheT.pais ? ' selected' : ''}>${esc(n)}</option>`).join('');
  const estado = !cacheT.activo ? t('tmdbOff')
    : sync.activo ? `${t('syncing')} ${fmt(sync.hechas)}/${fmt(sync.total)}`
      : info ? t('tmdbState', { n: fmt(info.conTmdb), t: fmt(info.total) }) + (cacheT.actualizado ? ' · ' + t('tmdbWhen', { d: fecha(cacheT.actualizado) }) : '') : t('tmdbNever');
  return `<section class="pad"><h2>${t('tmdbH')}</h2><div class="dcard">
    <div class="row"><span class="grow"><b>${esc(t('tmdbAuto'))}</b><small>${esc(estado)}</small></span>
      <button class="switch${cacheT.activo ? ' on' : ''}" data-tmdb-on role="switch" aria-checked="${cacheT.activo}" aria-label="${esc(t('tmdbAuto'))}"><i></i></button></div>
    ${cacheT.activo ? `<label class="selrow"><span>${esc(t('tmdbCountry'))}</span><select data-tmdb-pais>${opciones}</select></label>
      <button class="btn primary sm" data-tmdb-sync ${sync.activo ? 'disabled' : ''}>${esc(t('tmdbNow'))}</button>
      ${info && info.sinCoincidencia ? `<p class="hint">${esc(t('tmdbMiss', { s: p(info.sinCoincidencia, 'serie') }))}</p>` : ''}
      ${sync.error ? `<p class="hint">${esc(sync.error)}</p>` : ''}` : ''}
    <p class="sub">${esc(t('tmdbWhat'))}</p></div></section>`;
}

// ---------- Añadir serie (buscador de TMDB)
const add = { q: '', res: [], estado: '', ficha: null, vistas: 1, msg: '' };
let tBusca = null;
const INV_ISO = Object.fromEntries(Object.entries(ISO).map(([k, v]) => [v, k]));
const paisEs = (iso) => { if (!iso) return ''; if (INV_ISO[iso]) return INV_ISO[iso]; try { return new Intl.DisplayNames(['es'], { type: 'region' }).of(iso); } catch { return iso; } };
const nombrePais = (iso) => { try { return new Intl.DisplayNames([lang], { type: 'region' }).of(iso); } catch { return iso; } };
function dondeEsta(id, nombre) {
  const n = norm(nombre);
  const x = [...datos.vistas, ...datos.porVer].find((s) => s.tmdb?.id === id || s.tmdbId === id || norm(s.original) === n || norm(s.serie) === n);
  return x ? (x.lista === 'vista' ? t('inVistas') : t('inPorVer')) : '';
}
function miniPoster(r, w = 44, h = 64) {
  const img = imagenTmdb(r.poster_path);
  const c = G[GEN_ID[r.genre_ids?.[0] ?? r.genres?.[0]?.id]] || G.Otros;
  return img ? `<img class="mp" src="${img}" width="${w}" height="${h}" alt="" loading="lazy">`
    : `<span class="mp" style="width:${w}px;height:${h}px;background:${c[0]};color:${c[1]}">${esc((r.name || '?')[0])}</span>`;
}
const GEN_ID = { 10759: 'Action & Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime', 99: 'Documentary', 18: 'Drama', 10751: 'Family', 10762: 'Kids', 9648: 'Mystery', 10763: 'News', 10764: 'Reality', 10765: 'Sci-Fi & Fantasy', 10766: 'Soap', 10767: 'Talk', 10768: 'War & Politics', 37: 'Western' };
function resultadosHtml() {
  if (add.estado === 'buscando') return `<p class="sub center">${esc(t('searching'))}</p>`;
  if (add.estado === 'error') return `<p class="hint center">${esc(t('netErr'))}</p>`;
  if (!add.q.trim()) return `<p class="aempty">${esc(t('searchHint'))}</p>`;
  if (!add.res.length) return `<p class="sub center">${esc(t('noRes'))}</p>`;
  return add.res.map((r) => {
    const ya = dondeEsta(r.id, r.original_name || r.name);
    const meta = [(r.first_air_date || '').slice(0, 4), (r.origin_country || []).map(nombrePais).join(', ')].filter(Boolean).join(' · ');
    const alt = r.original_name && r.original_name !== r.name ? ` <span class="sub">(${esc(r.original_name)})</span>` : '';
    return `<button class="ares" data-elegir="${r.id}">${miniPoster(r)}<span class="grow"><b>${esc(r.name)}${alt}</b><small>${esc(meta)}</small></span>${ya ? `<small class="ya">${esc(ya)}</small>` : ICON.chev}</button>`;
  }).join('');
}
function vistaAnadir() {
  const cab = `<div class="grab"></div><div class="row sheethead"><h1 class="h1s">${t('add')}</h1><button class="link" data-cerrar>${t('close')}</button></div>`;
  if (add.ficha) {
    const d = add.ficha, hoy = new Date().toISOString().slice(0, 10);
    const n = (d.seasons || []).filter((x) => x.season_number > 0 && x.air_date && x.air_date <= hoy).length;
    const gen = GEN_ID[d.genres?.[0]?.id]; const [bg, fg] = G[gen] || G.Otros;
    const plats = [...new Set(compactar(d, cacheT.pais).proveedores.map(plataformaDeProveedor).filter(Boolean))];
    const ya = dondeEsta(d.id, d.original_name || d.name);
    let fichas = '';
    for (let k = 1; k <= n; k++) fichas += `<button class="tsel${k <= add.vistas ? ' on' : ''}" data-tsel="${k}" aria-pressed="${k <= add.vistas}">${k}</button>`;
    const img = imagenTmdb(d.poster_path, 'w185');
    return `<div class="sheet" role="dialog" aria-label="${t('addSerie')}">${cab}<div class="sheetbody">
      <button class="link backr" data-volver>${ICON.back}${esc(t('results'))}</button>
      <div class="aposter" style="--pbg:${bg};--pfg:${fg}"><i class="blob" style="width:220px;height:220px;right:-60px;top:-80px"></i>
        <span class="grow"><span class="plat">${esc([plats[0] || t('unconf'), (d.origin_country || []).map(nombrePais).join(', ')].filter(Boolean).join(' · ').toUpperCase())}</span>
        <b style="font-size:${ajusta(d.name, 40, ancho() - 150)}px">${esc(d.name)}</b></span>${img ? `<img src="${img}" width="64" height="92" alt="">` : ''}</div>
      <p class="ameta">${esc([p(n, 'temporada'), (d.first_air_date || '').slice(0, 4)].filter(Boolean).join(' · '))}${d.original_name && d.original_name !== d.name ? ` · ${esc(d.original_name)}` : ''}</p>
      ${ya ? `<p class="hint">${esc(ya)}</p>` : ''}
      ${n ? `<h2 class="h3s">${esc(t('howMany'))}</h2><div class="tselrow">${fichas}</div>` : ''}
      <div class="col gap10"><button class="btn primary big" data-addv ${n ? '' : 'disabled'}>${esc(t('addV'))}</button><button class="btn big outline" data-addp>${esc(t('addP'))}</button></div>
      <p class="foot">${esc(t('fromTmdb'))}</p></div></div>`;
  }
  return `<div class="sheet" role="dialog" aria-label="${t('addSerie')}">${cab}<div class="sheetbody">
    <label class="search">${ICON.search}<input type="search" id="aq" placeholder="${esc(t('searchHint'))}" value="${esc(add.q)}" autocomplete="off" aria-label="${t('search')}"></label>
    <p class="sub">${esc(t('tmdbRes'))}</p><div id="ares">${resultadosHtml()}</div></div></div>`;
}
function buscarAdd(q) {
  add.q = q; clearTimeout(tBusca);
  if (!q.trim()) { add.res = []; add.estado = ''; $('#ares') && ($('#ares').innerHTML = resultadosHtml()); return; }
  tBusca = setTimeout(async () => {
    add.estado = 'buscando'; $('#ares') && ($('#ares').innerHTML = resultadosHtml());
    try { const r = await buscarTmdb(q); if (add.q !== q) return; add.res = r.slice(0, 20); add.estado = ''; } catch { add.estado = 'error'; }
    if ($('#ares')) $('#ares').innerHTML = resultadosHtml();
  }, 350);
}
function toast(msg) {
  let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = msg; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2200);
}
function anadir(lista) {
  const d = add.ficha; if (!d) return;
  const plats = [...new Set(compactar(d, cacheT.pais).proveedores.map(plataformaDeProveedor).filter(Boolean))];
  const a = nuevaAnadida(d, { lista, vistas: add.vistas, plataforma: plats[0] || '?', pais: paisEs((d.origin_country || [])[0]) });
  anadidas = anadidas.filter((x) => x.clave !== a.clave).concat(a); guardarAnadidas(anadidas);
  cacheT.series[norm(a.serie)] = { id: d.id, aprox: false, t: Date.now(), d: compactar(d, cacheT.pais) }; guardarCache(cacheT);
  recalcular(); add.ficha = null;
  toast(lista === 'vista' ? t('addedV') : t('addedP')); render();
}
function marcarTemporada(id, k) {
  const s = buscarPorId(datos, id);
  if (!s) return;
  const key = norm(s.serie);
  if (s.anadida) {
    const a = anadidas.find((x) => x.clave === s.id); if (!a) return;
    if (a.lista === 'porver') { a.lista = 'vista'; a.vistas = k; }
    else a.vistas = k === a.vistas ? Math.max(1, k - 1) : k;
    Object.assign(a, estimarVisto(fichaDe(a.serie), a.vistas));
    guardarAnadidas(anadidas);
  } else if (s.lista === 'porver' || s.desdePorVer) {
    const prev = cambios[key]?.vistas;
    cambios[key] = { de: 'porver', vistas: prev === k ? Math.max(1, k - 1) : k, en: new Date().toISOString() };
    guardarCambios(cambios);
  } else {
    const original = s.vistasExcel ?? s.vistas;
    const nuevo = k === s.vistas ? Math.max(1, k - 1) : k;
    if (nuevo === original) delete cambios[key]; else cambios[key] = { de: 'vista', vistas: nuevo, en: new Date().toISOString() };
    guardarCambios(cambios);
  }
  const antes = s.lista;
  enSitio(recalcular);
  toast(antes === 'porver' ? t('movedV') : t('markedT', { n: buscarPorId(datos, id)?.vistas ?? k }));
}
const juntaNotas = (a, b) => (a ? `${a.trim()}${/[.!?…)]$/.test(a.trim()) ? '' : '.'} ${b}` : b);
const pendientesExcel = () => anadidas.length + Object.keys(cambios).length;
async function descargarExcel() {
  ui.dlMsg = '';
  try {
    let base = leerExcelOriginal();
    if (!base) {
      if (!datosExcel.fuente.vacio) { ui.dlMsg = t('dlNeedExcel'); return enSitio(() => {}); }
      base = new Uint8Array(await (await fetch('plantilla.xlsx')).arrayBuffer());
    }
    // Temporadas marcadas en filas del Excel y series que pasan de Por ver a Vistas
    const actualizar = { vistas: [] }, quitar = { porVer: [] }, movidas = [];
    for (const s of datos.vistas.filter((x) => x.marcada && !x.anadida)) {
      if (s.desdePorVer) {
        quitar.porVer.push(s.origen.fila);
        movidas.push({ serie: s.serie, plataforma: s.plataforma === '?' ? '' : s.plataforma, categoria: s.categoria, vistas: s.vistas, total: s.total,
          terminada: s.terminada === 'si' ? 'Sí' : s.terminada === 'en_emision' ? 'En emisión' : '', notas: juntaNotas(s.notas, t('xMoved')),
          episodios: s.episodios, horas: s.horas, pais: s.pais, favorita: s.favorita ? 'Sí' : '', tmdb: s.tmdb?.id || s.tmdbId });
      } else {
        const base0 = datosExcel.vistas.find((x) => x.id === s.id);
        actualizar.vistas.push({ fila: s.origen.fila, valores: { vistas: s.vistas, total: s.total, episodios: s.episodios, horas: s.horas,
          notas: juntaNotas(base0?.notas, t('xMarked', { a: base0?.vistas ?? '?', b: s.vistas })) } });
      }
    }
    const out = await exportarExcel(base, { vistas: [...movidas, ...anadidas.filter((a) => a.lista === 'vista').map(valoresExcel)], porVer: anadidas.filter((a) => a.lista === 'porver').map(valoresExcel), actualizar, quitar });
    const nombre = datosExcel.fuente.archivo || 'Mis series.xlsx';
    const url = URL.createObjectURL(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const aEl = document.createElement('a'); aEl.href = url; aEl.download = nombre; document.body.append(aEl); aEl.click(); aEl.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    // El Excel descargado pasa a ser el de la app: las añadidas ya forman parte de él.
    const nuevo = await cargarExcel(out.slice().buffer); nuevo.fuente.archivo = nombre;
    datosExcel = nuevo; guardarLocal(nuevo); guardarExcelOriginal(out); origen = 'local';
    anadidas = []; guardarAnadidas(anadidas); cambios = {}; guardarCambios(cambios); ui.dlMsg = t('dlDone');
    enSitio(recalcular);
  } catch (e) { ui.dlMsg = t('readErr', { e: e.message }); enSitio(() => {}); }
}

// ---------- iconos (trazo)
const sv = (d, w = 20, sw = 2.2) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  search: sv('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  filter: sv('<path d="M4 7h16M7 12h10M10 17h4"/>'),
  chev: sv('<path d="M9 5l7 7-7 7"/>'),
  back: sv('<path d="M15 5l-7 7 7 7"/>', 20, 2.4),
  shuffle: sv('<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>', 18),
  gear: sv('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  check: sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 14, 3.2),
  heart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.1 5.2 3 1.6-1.9 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>',
  heartS: '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.1 5.2 3 1.6-1.9 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>',
  minus: sv('<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>', 14, 2.4),
  plus: sv('<path d="M12 5v14M5 12h14"/>', 20, 2.4),
  download: sv('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', 20, 2.4),
  sheet: sv('<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M4 9h16M4 15h16M10 3v18"/>', 22),
};

// ---------- enrutado (#explorar, #biblioteca, #filtros, #porver, #numeros, #ajustes, #serie-<id>)
const TABS = [['explorar', 'nExplore'], ['biblioteca', 'nLibrary'], ['porver', 'nPile'], ['numeros', 'nNumbers']];
let ultimaTab = 'explorar';
const scrolls = {};
function ruta() { return decodeURIComponent(location.hash.slice(1)) || 'explorar'; }

function render() {
  const main = $('#main'), nav = $('#nav');
  let r = ruta();
  if (r === 'ajustes') { main.innerHTML = vistaAjustes(); nav.hidden = true; document.body.dataset.view = 'ajustes'; $('#sheet').hidden = true; window.scrollTo(0, 0); return; }
  if (!datos) { main.innerHTML = vistaBienvenida(); nav.hidden = true; return; }
  nav.hidden = false;
  const esFicha = r.startsWith('serie-');
  const esFiltros = r === 'filtros' || r === 'anadir';
  if (!esFicha && !esFiltros && !TABS.some(([x]) => x === r)) r = 'explorar';
  const tabActual = esFicha || esFiltros ? ultimaTab : r;
  if (!esFicha && !esFiltros) ultimaTab = r;
  document.body.dataset.view = esFicha ? 'ficha' : r;
  nav.innerHTML = TABS.map(([x, l]) => `<a href="#${x}"${x === tabActual ? ' aria-current="page"' : ''}>${t(l)}</a>`).join('');
  if (r === 'anadir') {
    const nuevo = !$('#sheet').querySelector('[aria-label="' + t('addSerie') + '"]');
    $('#sheet').innerHTML = vistaAnadir(); $('#sheet').hidden = false;
    if (!nuevo) $('#sheet .sheet')?.classList.add('quiet');
    if (!main.innerHTML || ultimaTab === 'explorar' && !datos.vistas.length && !datos.porVer.length) main.innerHTML = vistaExplorar();
    else if (!main.dataset.tab || main.dataset.tab !== ultimaTab) { main.innerHTML = ultimaTab === 'porver' ? vistaPorVer() : ultimaTab === 'numeros' ? vistaNumeros() : ultimaTab === 'biblioteca' ? vistaBiblioteca() : vistaExplorar(); main.dataset.tab = ultimaTab; if (ultimaTab === 'biblioteca') pintarGrid(); }
    if (nuevo && !add.ficha) setTimeout(() => $('#aq')?.focus(), 60);
    return;
  }
  if (esFiltros) { $('#sheet').innerHTML = vistaFiltros(); $('#sheet').hidden = false; if (!$('#grid')) { main.innerHTML = vistaBiblioteca(); pintarGrid(); } return; }
  $('#sheet').hidden = true; $('#sheet').innerHTML = '';
  main.dataset.tab = esFicha ? '' : r;
  main.innerHTML = esFicha ? vistaFicha(r.slice(6)) : r === 'biblioteca' ? vistaBiblioteca() : r === 'porver' ? vistaPorVer() : r === 'numeros' ? vistaNumeros() : vistaExplorar();
  if (r === 'biblioteca') pintarGrid();
  window.scrollTo(0, esFicha ? 0 : scrolls[r] || 0);
}
const enSitio = (fn) => { const y = scrollY; fn(); render(); scrollTo(0, y); };

// ---------- eventos
async function cargarArchivo(input) {
  const file = input.files[0];
  if (!file) return;
  try {
    datosExcel = await importarArchivo(file); origen = 'local'; recalcular();
    location.hash = 'explorar'; render(); sincronizar();
  } catch (e) {
    const el = $('#err'); if (el) el.textContent = t('readErr', { e: e.message });
  }
  input.value = '';
}
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-file]')) cargarArchivo(e.target);
  if (e.target.matches('[data-tmdb-pais]')) { cacheT.pais = e.target.value; guardarCache(cacheT); sincronizar(); render(); }
});
document.addEventListener('input', (e) => { if (e.target.id === 'q') { ui.q = e.target.value; pintarGrid(); } if (e.target.id === 'aq') buscarAdd(e.target.value); });
document.addEventListener('click', async (e) => {
  const el = e.target.closest('button, a');
  if (!el) return;
  const d = el.dataset;
  if (d.genero || d.pais) { ui.sel = { generos: d.genero ? [d.genero] : [], plataformas: [], paises: d.pais ? [d.pais] : [] }; ui.excl = VACIO(); ui.fav = false; ui.tab = 'all'; ui.q = ''; }
  if (d.tab && el.tagName === 'A') { ui.tab = d.tab; ui.sel = VACIO(); ui.excl = VACIO(); ui.fav = false; ui.q = ''; }
  if (d.focusSearch !== undefined) { ui.tab = 'all'; setTimeout(() => $('#q')?.focus(), 50); }
  if (el.tagName !== 'BUTTON') return;
  if (d.back !== undefined) { history.length > 1 ? history.back() : (location.hash = ultimaTab); }
  else if (d.tab) { ui.tab = d.tab; render(); }
  else if (d.dim) {
    const inc = ui.sel[d.dim], exc = ui.excl[d.dim];
    const i = inc.indexOf(d.v), j = exc.indexOf(d.v);
    if (i >= 0) { inc.splice(i, 1); exc.push(d.v); } else if (j >= 0) exc.splice(j, 1); else inc.push(d.v);
    enSitio(() => {});
  }
  else if (d.fav !== undefined) { ui.fav = !ui.fav; render(); }
  else if (d.clear !== undefined) { ui.sel = VACIO(); ui.excl = VACIO(); render(); }
  else if (d.paises !== undefined) enSitio(() => { ui.todosPaises = !ui.todosPaises; });
  else if (d.metrica) enSitio(() => { ui.metrica = Number(d.metrica); });
  else if (d.otra !== undefined) enSitio(() => { ui.pick += 1 + Math.floor(Math.random() * Math.max(datos.porVer.length - 1, 1)); });
  else if (d.cortas !== undefined) enSitio(() => { ui.cortas = !ui.cortas; ui.pick = 0; });
  else if (d.lang) enSitio(() => setLang(d.lang));
  else if (d.tema) enSitio(() => { tema = d.tema; try { localStorage.setItem(CLAVE_TEMA, tema); } catch { /* sin almacenamiento */ } aplicaTema(); });
  else if (d.empezar !== undefined) { datosExcel = datosVacios(); guardarLocal(datosExcel); origen = 'local'; recalcular(); location.hash = 'explorar'; render(); }
  else if (d.cerrar !== undefined) { add.ficha = null; location.hash = ultimaTab; }
  else if (d.elegir) {
    const id = Number(d.elegir);
    try { add.ficha = await fichaTmdb(id); const hoy = new Date().toISOString().slice(0, 10); add.vistas = Math.max(1, (add.ficha.seasons || []).filter((x) => x.season_number > 0 && x.air_date && x.air_date <= hoy).length); } catch { add.estado = 'error'; }
    render(); $('#sheet .sheet')?.scrollTo?.(0, 0);
  }
  else if (d.volver !== undefined) { add.ficha = null; render(); }
  else if (d.tsel) enSitio(() => { add.vistas = Number(d.tsel); });
  else if (d.addv !== undefined) anadir('vista');
  else if (d.addp !== undefined) anadir('porver');
  else if (d.quitar) { anadidas = anadidas.filter((a) => a.clave !== d.quitar); guardarAnadidas(anadidas); recalcular(); history.length > 1 ? history.back() : (location.hash = ultimaTab); }
  else if (d.descargar !== undefined) descargarExcel();
  else if (d.temp) marcarTemporada(d.sid, Number(d.temp));
  else if (d.deshacer) { const s = buscarPorId(datos, d.deshacer); if (s) { delete cambios[norm(s.serie)]; guardarCambios(cambios); enSitio(recalcular); } }
  else if (d.tmdbOn !== undefined) { cacheT.activo = !cacheT.activo; guardarCache(cacheT); enSitio(recalcular); if (cacheT.activo) sincronizar(); }
  else if (d.tmdbSync !== undefined) sincronizar(true);
  else if (d.olvidar !== undefined) {
    borrarLocal(); anadidas = []; guardarAnadidas(anadidas); cambios = {}; guardarCambios(cambios); ({ datos: datosExcel, origen } = await cargarInicial()); recalcular();
    location.hash = 'explorar'; render();
  }
});
$('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') { add.ficha = null; location.hash = ruta() === 'anadir' ? ultimaTab : 'biblioteca'; } });
addEventListener('scroll', () => { const r = ruta(); if (!r.startsWith('serie-') && r !== 'filtros') scrolls[r] = scrollY; }, { passive: true });
addEventListener('hashchange', render);

// ---------- arranque
({ datos: datosExcel, origen } = await cargarInicial());
recalcular();
render();
if (datosBase && navigator.onLine !== false && necesitaActualizar(datosBase, cacheT)) sincronizar();
