// UI «Cinemateca» (diseño v2 aprobado). Solo presenta: los datos y cálculos vienen de src/core.
import {
  cargarInicial, importarArchivo, borrarLocal, filtrar, facetas, calcularStats, buscarPorId, norm,
} from '../core/index.js';

// ---------- utilidades
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Miles con punto también en 4 cifras (4.232), como en el diseño; un decimal con coma.
const fmt = (n) => {
  if (n == null) return '—';
  const [i, d] = String(Math.round(n * 10) / 10).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + d : '');
};
const plural = (n, a, b) => `${fmt(n)} ${n === 1 ? a : b}`;

// Colores por género: [fondo, texto]. Mismos en claro y oscuro.
const G = {
  'Thriller': ['#FF5A36', '#0A0A0C'], 'Drama': ['#F4C430', '#0A0A0C'], 'Ciencia ficción': ['#3D6BFF', '#FFFFFF'],
  'Comedia': ['#FF8FC8', '#0A0A0C'], 'Crimen / Policíaca': ['#19C3A6', '#0A0A0C'], 'Superhéroes': ['#C6F432', '#0A0A0C'],
  'Fantasía': ['#9B6BFF', '#0A0A0C'], 'Acción': ['#FF9A1F', '#0A0A0C'], 'Otros': ['#B9B3A8', '#0A0A0C'],
};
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
const CODIGOS = { 'EE. UU.': 'EEUU', 'Reino Unido': 'UK', 'Alemania': 'DE', 'Suecia': 'SE', 'España': 'ES', 'Francia': 'FR', 'Australia': 'AU',
  'Noruega': 'NO', 'Islandia': 'IS', 'Dinamarca': 'DK', 'Italia': 'IT', 'Bélgica': 'BE', 'Japón': 'JP', 'Corea del Sur': 'KR', 'Canadá': 'CA',
  'Brasil': 'BR', 'Israel': 'IL', 'Polonia': 'PL', 'Rusia': 'RU', 'Turquía': 'TR', 'Argentina': 'AR', 'México': 'MX', 'Países Bajos': 'NL' };
const codigo = (p) => CODIGOS[p] || (p ? p.slice(0, 3).toUpperCase() : '—');
const platTxt = (p) => (p === '?' ? 'Sin confirmar' : p);
// Tamaño de letra para que la palabra más larga quepa sin partirse (ancho medio ≈ 0,6 em en Bricolage 800).
const ajusta = (txt, base, ancho) => {
  const larga = Math.max(...String(txt).split(/\s+/).map((w) => w.length), 1);
  return Math.max(10, Math.min(base, Math.floor(ancho / (larga * 0.6))));
};
const circ = (i, w = 120) => `<i class="blob" style="width:${w}px;height:${w}px;left:${(i * 37) % 90 - 40}px;top:${(i * 53) % 110 - 20}px"></i>`;

// ---------- estado
let datos = null, origen = null, stats = null;
const ui = {
  tab: 'faltan', q: '', sel: { generos: [], plataformas: [], paises: [] },
  metrica: 0, pick: 0, cortas: false, todosPaises: false,
};

// ---------- componentes
function poster(s, i, size = 'm') {
  const [bg, fg] = colorDe(s);
  let segs = '';
  if (s.lista === 'vista' && s.total) {
    const tot = Math.max(s.total, 1), n = Math.min(tot, 9);
    const llenas = Math.round(((s.vistas ?? 0) / tot) * n);
    for (let k = 1; k <= n; k++) segs += `<span class="seg${k <= llenas ? ' on' : ''}"></span>`;
  }
  const pie = size === 'shelf'
    ? `<b class="big">−${fmt(s.teFaltan)}</b><small>${s.teFaltan === 1 ? 'temporada' : 'temporadas'}</small>`
    : (s.lista === 'porver' ? `<small>${plural(s.temporadas ?? 1, 'temporada', 'temporadas')}</small>` : `<span class="segs">${segs}</span>`);
  return `<a class="poster ${size}" href="#serie-${encodeURIComponent(s.id)}" style="--pbg:${bg};--pfg:${fg}">${circ(i, size === 'shelf' ? 150 : 120)}
    <span class="plat">${esc(platTxt(s.plataforma).toUpperCase())}</span><span class="pname" style="font-size:${ajusta(s.serie, size === 'shelf' ? 23 : 17, size === 'shelf' ? 108 : size === 's' ? 92 : 88)}px">${esc(s.serie)}</span><span class="pfoot">${pie}</span></a>`;
}
const vacio = (msg) => `<div class="empty"><p>${esc(msg)}</p></div>`;

// ---------- pantallas
function vistaBienvenida() {
  return `<section class="welcome">
    <div class="brand">MIS SERIES</div>
    <h1>Tu cinemateca,<br><span class="mute">en el bolsillo.</span></h1>
    <p>Carga tu Excel «Mis series» para empezar. Los datos se quedan solo en este dispositivo.</p>
    <label class="btn primary">Cargar Excel<input type="file" accept=".xlsx" data-file hidden></label>
    <p class="hint" id="err"></p>
  </section>`;
}

function vistaExplorar() {
  const R = stats.resumen;
  const faltan = datos.vistas.filter((s) => s.estado.codigo === 'faltan');
  // «Sigue con»: la serie a la que menos le falta; en empate, en la que llevas más temporadas.
  const hero = faltan.slice().sort((a, b) => a.teFaltan - b.teFaltan || b.vistas - a.vistas || a.origen.fila - b.origen.fila)[0];
  let heroHtml = '';
  if (hero) {
    const [bg, fg] = colorDe(hero);
    const sig = hero.vistas + 1;
    let barras = '';
    for (let k = 1; k <= Math.min(hero.total, 12); k++) barras += `<span class="hseg${k <= hero.vistas ? ' on' : ''}"></span>`;
    heroHtml = `<section class="pad"><div class="eyebrow">SIGUE CON</div>
      <a class="hero" href="#serie-${encodeURIComponent(hero.id)}" style="--pbg:${bg};--pfg:${fg}"><i class="blob" style="width:260px;height:260px;right:-70px;top:-60px"></i><i class="ring"></i>
        <span class="plat">${esc(platTxt(hero.plataforma).toUpperCase())} · ${esc(hero.pais.toUpperCase())}</span>
        <span class="htitle" style="font-size:${ajusta(hero.original, 50, Math.min(innerWidth, 560) - 80)}px">${esc(hero.original)}</span>
        <span class="hfoot"><span class="hsegs">${barras}</span><b>${hero.teFaltan === 1 ? `Te falta la T${sig}` : `Te faltan ${hero.teFaltan} temporadas`}</b></span></a></section>`;
  }
  const shelf = stats.masPendientes.map((t, i) => poster(buscarPorId(datos, t.id), i, 'shelf')).join('');
  const generos = stats.porGenero.filter((g) => g.series > 0).sort((a, b) => b.series - a.series)
    .map((g) => `<a class="gtile" href="#biblioteca" data-genero="${esc(g.valor)}" style="--pbg:${(G[g.valor] || G.Otros)[0]};--pfg:${(G[g.valor] || G.Otros)[1]}"><span>${esc(g.valor)}</span><b>${fmt(g.series)}</b></a>`).join('');
  const paises = stats.porPais.filter((p) => p.series > 0)
    .map((p) => `<a class="ctile" href="#biblioteca" data-pais="${esc(p.valor)}"><b>${esc(codigo(p.valor))}</b><span><strong>${fmt(p.series)}</strong><small>${esc(p.valor)}</small></span></a>`).join('');
  const pv = datos.porVer.slice(0, 3).map(colorDe);
  return `<header class="top"><span class="brand">MIS SERIES</span><a class="iconbtn" href="#biblioteca" data-focus-search aria-label="Buscar">${ICON.search}</a></header>
    <h1 class="mega">${fmt(R.horasVistas)} horas.<br><span class="mute">${plural(R.seriesVistas, 'serie', 'series')}.</span><br><span class="mute2">${plural(stats.paisesDistintos, 'país', 'países')}.</span></h1>
    ${heroHtml}
    ${shelf ? `<section><div class="h2row pad"><h2>Lo que más te falta</h2><a class="mute" href="#biblioteca" data-tab="faltan">${fmt(R.conPendientes)}</a></div><div class="hscroll">${shelf}</div></section>` : ''}
    <section class="pad"><h2>Explora por género</h2><div class="grid2">${generos}</div></section>
    <section><h2 class="pad">Vuelta al mundo</h2><p class="sub pad">Series vistas por país de origen</p><div class="hscroll">${paises}</div></section>
    <section class="pad"><a class="pila" href="#porver"><span class="stack">${pv.map((c, i) => `<i style="background:${c[0]};--r:${[-8, 2, 10][i]}deg;--x:${i * 14}px;--y:${[10, 4, 0][i]}px"></i>`).join('')}</span>
      <span class="grow"><b>${fmt(datos.porVer.length)} en la pila</b><small>¿Qué ves esta noche?</small></span>${ICON.chev}</a></section>`;
}

function filtroBiblioteca() {
  return { lista: 'vistas', texto: ui.q, estados: ui.tab === 'all' ? [] : [ui.tab], ...ui.sel,
    orden: ui.tab === 'faltan' ? 'pendientes' : 'nombre', desc: ui.tab === 'faltan' };
}
function vistaBiblioteca() {
  const f = filtroBiblioteca();
  const fc = facetas(datos, { ...f, estados: [] });
  const n = (c) => fc.estados.find((e) => e.valor === c)?.n ?? 0;
  const total = fc.estados.reduce((a, e) => a + (e.valor === 'porver' ? 0 : e.n), 0);
  const tabs = [['faltan', `Te faltan · ${n('faltan')}`], ['aldia', `Al día · ${n('aldia')}`], ['completa', `Completas · ${n('completa')}`], ['all', `Todas · ${total}`]];
  if (n('confirmar')) tabs.push(['confirmar', `Confirmar · ${n('confirmar')}`]);
  const nSel = ui.sel.generos.length + ui.sel.plataformas.length + ui.sel.paises.length;
  return `<header class="top col"><div class="row"><h1 class="h1">Biblioteca</h1>
      <a class="iconbtn${nSel ? ' dot' : ''}" href="#filtros" aria-label="Filtros${nSel ? ` (${nSel} activos)` : ''}">${ICON.filter}</a></div>
    <label class="search">${ICON.search}<input type="search" id="q" placeholder="Busca entre ${fmt(datos.vistas.length)} series" aria-label="Buscar" value="${esc(ui.q)}" autocomplete="off"></label>
    <div class="chips hscroll0">${tabs.map(([id, l]) => `<button class="chip${ui.tab === id ? ' on' : ''}" data-tab="${id}">${esc(l)}</button>`).join('')}</div>
    ${nSel ? `<div class="active">${[...ui.sel.generos, ...ui.sel.plataformas.map(platTxt), ...ui.sel.paises].map((x) => `<span>${esc(x)}</span>`).join('')}<button data-clear>Quitar filtros</button></div>` : ''}
    <div class="sub" id="count"></div></header>
    <div class="pgrid pad" id="grid"></div>`;
}
function pintarGrid() {
  const r = filtrar(datos, filtroBiblioteca());
  $('#count').textContent = `${plural(r.length, 'serie', 'series')}${ui.tab === 'faltan' && r.length ? ', las que más te faltan primero' : ''}`;
  $('#grid').innerHTML = r.length ? r.map((s, i) => poster(s, i)).join('') : vacio('Ninguna serie con estos filtros.');
}

function vistaFiltros() {
  const f = filtroBiblioteca();
  const fc = facetas(datos, f);
  const chip = (dim, x, label, col) => {
    const on = ui.sel[dim].includes(x.valor);
    const st = col ? `--cbg:${col[0]};--cfg:${col[1]}` : '';
    return `<button class="fchip${on ? ' on' : ''}${col ? ' col' : ''}" style="${st}" data-dim="${dim}" data-v="${esc(x.valor)}" aria-pressed="${on}" ${x.n || on ? '' : 'disabled'}>${esc(label)}<span>${fmt(x.n)}</span></button>`;
  };
  const paises = ui.todosPaises ? fc.paises : fc.paises.slice(0, 8);
  const r = filtrar(datos, f).length;
  return `<div class="sheet" role="dialog" aria-label="Filtrar"><div class="grab"></div>
    <div class="row sheethead"><h1 class="h1s">Filtrar</h1><button class="link" data-clear>Limpiar</button></div>
    <div class="sheetbody">
      <section><h2 class="eyebrow">GÉNERO</h2><div class="wrap">${fc.generos.map((x) => chip('generos', x, x.valor, G[x.valor] || G.Otros)).join('')}</div></section>
      <section><h2 class="eyebrow">PLATAFORMA</h2><div class="wrap">${fc.plataformas.map((x) => chip('plataformas', x, platTxt(x.valor))).join('')}</div></section>
      <section><h2 class="eyebrow">PAÍS DE ORIGEN</h2><div class="wrap">${paises.map((x) => chip('paises', x, x.valor)).join('')}
        ${fc.paises.length > 8 ? `<button class="link" data-paises>${ui.todosPaises ? 'Ver menos' : `+${fc.paises.length - 8} países`}</button>` : ''}</div></section>
    </div>
    <div class="sheetfoot"><a class="btn primary" href="#biblioteca">Ver ${plural(r, 'resultado', 'resultados')}</a></div></div>`;
}

function vistaFicha(id) {
  const s = buscarPorId(datos, id);
  if (!s) return `<div class="pad top">${vacio('No encuentro esa serie.')}<a class="btn" href="#biblioteca">Volver</a></div>`;
  const [bg, fg] = colorDe(s);
  const etiquetaG = (s.genero || s.categoria || '').toUpperCase();
  const estadoTxt = s.lista === 'porver' ? 'POR VER' : s.terminada === 'si' ? 'TERMINADA' : s.terminada === 'en_emision' ? 'EN EMISIÓN' : 'EMISIÓN SIN CONFIRMAR';
  const tam = ajusta(s.original, s.original.length > 28 ? 44 : s.original.length > 16 ? 58 : 82, Math.min(innerWidth, 560) - 44);
  const total = s.lista === 'vista' ? s.total : s.temporadas;
  let temps = '';
  for (let k = 1; k <= (total || 0); k++) temps += `<div class="tbox${s.lista === 'vista' && k <= s.vistas ? ' on' : ''}" style="--acc:${bg}"><span>T</span><b>${k}</b></div>`;
  const estadoLinea = s.lista === 'porver' ? `${plural(total ?? 1, 'temporada', 'temporadas')} por ver`
    : s.estado.codigo === 'faltan' ? (s.teFaltan === 1 ? 'Te falta 1' : `Te faltan ${s.teFaltan}`)
      : s.estado.codigo === 'confirmar' ? 'Por confirmar' : s.estado.etiqueta;
  const verificado = /verificad/i.test(s.notas);
  const parecidas = (() => {
    const pool = [...datos.vistas, ...datos.porVer].filter((x) => x.id !== s.id && colorDe(x)[0] === bg);
    const mismoPais = pool.filter((x) => x.pais === s.pais);
    const lista = (mismoPais.length >= 3 ? mismoPais : pool).slice(0, 8);
    return { lista, titulo: mismoPais.length >= 3 ? `Más ${(s.genero || 'así').toLowerCase()} de ${s.pais}` : `Más ${(s.genero || 'así').toLowerCase()}` };
  })();
  return `<header class="fhead" style="--pbg:${bg};--pfg:${fg}"><i class="blob" style="width:420px;height:420px;right:-190px;top:-120px"></i><i class="ring big"></i>
      <div class="row"><button class="back" data-back aria-label="Volver">${ICON.back}</button><span class="plat">${esc(etiquetaG)}</span></div>
      <div class="fbot"><div class="plat">${esc(platTxt(s.plataforma).toUpperCase())} · ${esc((s.pais || '—').toUpperCase())} · ${estadoTxt}</div>
      <h1 style="font-size:${tam}px">${esc(s.original)}</h1>
      ${s.alternativo ? `<div class="alt">${esc(s.alternativo)}</div>` : ''}<div class="fcat">${esc(s.categoria)}</div></div></header>
    <div class="pad fbody">
      ${total ? `<section><div class="h2row"><h2>Temporadas</h2><b style="color:${s.estado?.codigo === 'faltan' ? 'var(--accent)' : 'inherit'}">${esc(estadoLinea)}</b></div><div class="tgrid">${temps}</div></section>` : ''}
      ${s.lista === 'vista' ? `<section class="grid3"><div class="card"><b>${fmt(s.episodios)}</b><small>episodios</small></div><div class="card"><b>${fmt(s.horas)}</b><small>horas</small></div><div class="card"><b>${esc(codigo(s.pais))}</b><small>origen</small></div></section>` : ''}
      ${s.notas ? `<section class="card note"><div class="row"><span class="eyebrow">NOTA</span>${verificado ? '<span class="badge">Verificado</span>' : ''}</div><p>${esc(s.notas)}</p></section>` : ''}
      ${s.prioridad ? `<section class="card note"><span class="eyebrow">PRIORIDAD</span><p>${esc(s.prioridad)}</p></section>` : ''}
      ${parecidas.lista.length ? `<section><h2>${esc(parecidas.titulo)}</h2><div class="hscroll flush">${parecidas.lista.map((x, i) => poster(x, i, 's')).join('')}</div></section>` : ''}
      <p class="foot">${s.lista === 'vista' ? 'Episodios y horas: TVmaze. ' : ''}En tu Excel: ${esc(s.origen.hoja)}, fila ${s.origen.fila}.</p>
    </div>`;
}

function vistaPorVer() {
  const pv = datos.porVer;
  if (!pv.length) return `<header class="top col"><h1 class="h1">La pila</h1></header><div class="pad">${vacio('Tu lista «Por ver» está vacía.')}</div>`;
  const pool = pv.filter((s) => !ui.cortas || (s.temporadas ?? 1) === 1);
  const p = pool.length ? pool[ui.pick % pool.length] : null;
  let pick = '';
  if (p) {
    const [bg, fg] = colorDe(p);
    const t = p.temporadas ?? 1;
    pick = `<a class="pick" href="#serie-${encodeURIComponent(p.id)}" style="--pbg:${bg};--pfg:${fg}"><i class="blob" style="width:300px;height:300px;right:-110px;top:-90px"></i><i class="ring"></i>
      <span class="plat">${esc(platTxt(p.plataforma).toUpperCase())} · ${esc((p.pais || '').toUpperCase())}</span>
      <span class="ptitle" style="font-size:${ajusta(p.original, 44, Math.min(innerWidth, 560) - 80)}px">${esc(p.original)}</span><span class="pcat">${esc(p.categoria)}</span>
      <span class="pfoot2"><small>${esc(p.notas)}</small><span class="tcount"><b>${fmt(t)}</b><small>${t === 1 ? 'TEMPORADA' : 'TEMPORADAS'}</small></span></span></a>`;
  }
  const filas = pv.map((s) => `<a class="lrow" href="#serie-${encodeURIComponent(s.id)}"><i style="background:${colorDe(s)[0]}"></i>
    <span class="grow"><b>${esc(s.serie)}</b><small>${esc([s.categoria, s.pais].filter(Boolean).join(' · '))}</small></span><strong>${fmt(s.temporadas ?? 1)}</strong></a>`).join('');
  return `<header class="top col"><h1 class="h1">La pila</h1><p class="sub">${plural(pv.length, 'serie', 'series')} por ver · ${plural(stats.resumen.temporadasPorVer, 'temporada', 'temporadas')}</p></header>
    <section class="pad"><div class="eyebrow">¿QUÉ VEO ESTA NOCHE?</div>${pick || vacio('No hay series cortas en la pila.')}
      <div class="grid2 gap10"><button class="btn primary" data-otra>${ICON.shuffle}Otra</button><button class="btn${ui.cortas ? ' on' : ''}" data-cortas aria-pressed="${ui.cortas}">Solo cortas</button></div></section>
    <section class="pad"><h2>Todas</h2>${filas}</section>`;
}

const METRICAS = [['series', 'Series'], ['temporadasVistas', 'Temp.'], ['episodios', 'Episodios'], ['horasRedondeadas', 'Horas']];
function vistaNumeros() {
  const R = stats.resumen, mk = METRICAS[ui.metrica][0];
  const tot = R.temporadasVistas + R.temporadasPendientes;
  const cuadros = tot <= 900 ? Array.from({ length: tot }, (_, i) => `<span${i < R.temporadasVistas ? ' class="on"' : ''}></span>`).join('') : '';
  const gen = stats.porGenero.filter((g) => g[mk] > 0).sort((a, b) => b[mk] - a[mk]);
  const tile = (g) => `<div class="tm" style="flex-grow:${Math.max(g[mk], 1)};--pbg:${(G[g.valor] || G.Otros)[0]};--pfg:${(G[g.valor] || G.Otros)[1]}"><span>${esc(g.valor)}</span><b>${fmt(g[mk])}</b></div>`;
  const plat = stats.porPlataforma.filter((p) => p.series > 0).sort((a, b) => b[mk] - a[mk])
    .map((p) => `<div class="prow"><b>${fmt(p[mk])}</b><span>${esc(platTxt(p.valor))}</span></div>`).join('');
  const paises = stats.porPais.filter((p) => p.series > 0).sort((a, b) => b[mk] - a[mk]);
  const max = paises[0]?.[mk] || 1;
  const verP = ui.todosPaises ? paises : paises.slice(0, 8);
  const barras = verP.map((p) => `<div class="brow"><span>${esc(p.valor)}</span><i><em style="width:${Math.max((p[mk] / max) * 100, 3).toFixed(1)}%"></em></i><b>${fmt(p[mk])}</b></div>`).join('');
  const top = stats.masPendientes.map((t, i) => `<a class="trow" href="#serie-${encodeURIComponent(t.id)}"><small>${i + 1}</small><span>${esc(t.serie)}</span><b>−${fmt(t.temporadasPendientes)}</b></a>`).join('');
  const f = datos.fuente;
  return `<header class="top col"><h1 class="h1">Números</h1></header>
    <section class="bigcard inv"><div class="eyebrow">EQUIVALE A</div><div class="giant">${fmt(R.diasEquivalentes)}</div><div class="h3">días sin parar viendo series.</div>
      <div class="grid3 rule"><div><b>${fmt(R.horasVistas)}</b><small>horas</small></div><div><b>${fmt(R.episodiosVistos)}</b><small>episodios</small></div><div><b>${fmt(R.seriesVistas)}</b><small>series</small></div></div></section>
    ${R.pctTemporadasVistas != null ? `<section class="bigcard" style="--pbg:#F4C430;--pfg:#0A0A0C;background:var(--pbg);color:var(--pfg)"><div class="row end"><div class="giant2">${R.pctTemporadasVistas}%</div><div class="right">de tus temporadas<br>ya están vistas</div></div>
      ${cuadros ? `<div class="squares" aria-hidden="true">${cuadros}</div>` : ''}<div class="row small"><span>${fmt(R.temporadasVistas)} vistas</span><span>${fmt(R.temporadasPendientes)} te faltan</span></div></section>` : ''}
    <section class="bigcard card2"><div class="eyebrow">ESTADO DE TUS ${fmt(R.seriesVistas)} SERIES</div>
      <div class="grid3"><a href="#biblioteca" data-tab="completa"><b class="n44">${fmt(R.completas)}</b><small>completas</small></a><a href="#biblioteca" data-tab="aldia"><b class="n44">${fmt(R.alDia)}</b><small>al día</small></a><a href="#biblioteca" data-tab="faltan"><b class="n44 acc">${fmt(R.conPendientes)}</b><small>con pendientes</small></a></div>
      ${R.porConfirmar ? `<p class="sub">Y ${plural(R.porConfirmar, 'serie', 'series')} por confirmar.</p>` : ''}</section>
    <div class="metrics pad" role="group" aria-label="Medir por">${METRICAS.map(([, l], i) => `<button class="chip${i === ui.metrica ? ' on' : ''}" data-metrica="${i}" aria-pressed="${i === ui.metrica}">${l}</button>`).join('')}</div>
    <section class="padsm"><h2 class="pad8">Tu mapa de géneros</h2><div class="tmrow r1">${gen.slice(0, 4).map(tile).join('')}</div><div class="tmrow r2">${gen.slice(4).map(tile).join('')}</div></section>
    <section class="pad"><h2>Plataformas</h2>${plat}</section>
    <section class="pad"><h2>De dónde vienen</h2>${barras}
      ${paises.length > 8 ? `<button class="link" data-paises>${ui.todosPaises ? 'Ver menos' : `Y ${plural(paises.length - 8, 'país', 'países')} más`}</button>` : ''}</section>
    ${top ? `<section class="bigcard" style="--pbg:#FF5A36;--pfg:#0A0A0C;background:var(--pbg);color:var(--pfg)"><h2>Lo que más te falta</h2>${top}</section>` : ''}
    <p class="foot pad">Episodios y horas de TVmaze. En series de cadenas de EE. UU. cuenta 60 min por episodio con anuncios, así que las horas están algo infladas.</p>
    <section class="pad datos"><h2>Tus datos</h2>
      <p class="sub">${esc(f.archivo || 'Excel')} · leído el ${esc(new Date(f.cargadoEn).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }))}${origen === 'incluida' ? ' · copia incluida en la app' : ''}</p>
      <div class="grid2 gap10"><label class="btn primary">Actualizar Excel<input type="file" accept=".xlsx" data-file hidden></label>
      ${origen === 'local' ? '<button class="btn" data-olvidar>Olvidar datos</button>' : ''}</div><p class="hint" id="err"></p>
      ${datos.avisos.length ? `<details class="card"><summary>${plural(datos.avisos.length, 'aviso', 'avisos')} en el Excel</summary><ul>${datos.avisos.map((a) => `<li>${esc(a.mensaje)}</li>`).join('')}</ul></details>` : '<p class="sub">Sin avisos: el Excel cumple las reglas de datos.</p>'}
    </section>`;
}

// ---------- iconos (trazo)
const sv = (d, w = 20) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  search: sv('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  filter: sv('<path d="M4 7h16M7 12h10M10 17h4"/>'),
  chev: sv('<path d="M9 5l7 7-7 7"/>'),
  back: sv('<path d="M15 5l-7 7 7 7"/>'),
  shuffle: sv('<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>', 18),
};

// ---------- enrutado (#explorar, #biblioteca, #filtros, #porver, #numeros, #serie-<id>)
const TABS = [['explorar', 'Explorar'], ['biblioteca', 'Biblioteca'], ['porver', 'Por ver'], ['numeros', 'Números']];
let ultimaTab = 'explorar';
const scrolls = {};
function ruta() { return decodeURIComponent(location.hash.slice(1)) || 'explorar'; }

function render() {
  const main = $('#main'), nav = $('#nav');
  let r = ruta();
  if (!datos) { main.innerHTML = vistaBienvenida(); nav.hidden = true; return; }
  nav.hidden = false;
  const esFicha = r.startsWith('serie-');
  const esFiltros = r === 'filtros';
  if (!esFicha && !esFiltros && !TABS.some(([t]) => t === r)) r = 'explorar';
  const tabActual = esFicha || esFiltros ? ultimaTab : r;
  if (!esFicha && !esFiltros) ultimaTab = r;
  document.body.dataset.view = esFicha ? 'ficha' : r;
  nav.innerHTML = TABS.map(([t, l]) => `<a href="#${t}"${t === tabActual ? ' aria-current="page"' : ''}>${l}</a>`).join('');
  if (esFiltros) { $('#sheet').innerHTML = vistaFiltros(); $('#sheet').hidden = false; if (!$('#grid')) { main.innerHTML = vistaBiblioteca(); pintarGrid(); } return; }
  $('#sheet').hidden = true; $('#sheet').innerHTML = '';
  main.innerHTML = esFicha ? vistaFicha(r.slice(6)) : r === 'biblioteca' ? vistaBiblioteca() : r === 'porver' ? vistaPorVer() : r === 'numeros' ? vistaNumeros() : vistaExplorar();
  if (r === 'biblioteca') pintarGrid();
  window.scrollTo(0, esFicha ? 0 : scrolls[r] || 0);
}

// ---------- eventos
async function cargarArchivo(input) {
  const file = input.files[0];
  if (!file) return;
  try {
    datos = await importarArchivo(file); origen = 'local'; stats = calcularStats(datos);
    location.hash = 'explorar'; render();
  } catch (e) {
    const el = $('#err'); if (el) el.textContent = `No he podido leer el Excel: ${e.message}`;
  }
  input.value = '';
}
document.addEventListener('change', (e) => { if (e.target.matches('[data-file]')) cargarArchivo(e.target); });
document.addEventListener('input', (e) => { if (e.target.id === 'q') { ui.q = e.target.value; pintarGrid(); } });
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button, a');
  if (!t) return;
  const d = t.dataset;
  if (d.genero || d.pais) { ui.sel = { generos: d.genero ? [d.genero] : [], plataformas: [], paises: d.pais ? [d.pais] : [] }; ui.tab = 'all'; ui.q = ''; }
  if (d.tab && t.tagName === 'A') { ui.tab = d.tab; ui.sel = { generos: [], plataformas: [], paises: [] }; ui.q = ''; }
  if (d.focusSearch !== undefined) { ui.tab = 'all'; setTimeout(() => $('#q')?.focus(), 50); }
  if (t.tagName !== 'BUTTON') return;
  if (d.back !== undefined) { history.length > 1 ? history.back() : (location.hash = ultimaTab); }
  else if (d.tab) { ui.tab = d.tab; render(); }
  else if (d.dim) {
    const arr = ui.sel[d.dim]; const i = arr.indexOf(d.v);
    i < 0 ? arr.push(d.v) : arr.splice(i, 1); render();
  } else if (d.clear !== undefined) { ui.sel = { generos: [], plataformas: [], paises: [] }; render(); }
  else if (d.paises !== undefined) { ui.todosPaises = !ui.todosPaises; render(); }
  else if (d.metrica) { ui.metrica = Number(d.metrica); const y = scrollY; render(); scrollTo(0, y); }
  else if (d.otra !== undefined) { ui.pick += 1 + Math.floor(Math.random() * Math.max(datos.porVer.length - 1, 1)); const y = scrollY; render(); scrollTo(0, y); }
  else if (d.cortas !== undefined) { ui.cortas = !ui.cortas; ui.pick = 0; const y = scrollY; render(); scrollTo(0, y); }
  else if (d.olvidar !== undefined) {
    borrarLocal(); ({ datos, origen } = await cargarInicial()); stats = datos ? calcularStats(datos) : null;
    location.hash = 'explorar'; render();
  }
});
$('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') location.hash = 'biblioteca'; });
addEventListener('scroll', () => { const r = ruta(); if (!r.startsWith('serie-') && r !== 'filtros') scrolls[r] = scrollY; }, { passive: true });
addEventListener('hashchange', render);

// ---------- arranque
({ datos, origen } = await cargarInicial());
stats = datos ? calcularStats(datos) : null;
render();
