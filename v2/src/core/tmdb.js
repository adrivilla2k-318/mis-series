// Fase 2: datos automáticos de TMDB (The Movie Database).
// «This product uses the TMDB API but is not endorsed or certified by TMDB.»
// Disponibilidad por país: TMDB la recibe de JustWatch (hay que citarlo; sin enlaces directos).
//
// Qué se toma de TMDB (si hay coincidencia) y qué se queda del Excel:
//  - Total de temporadas: temporadas YA ESTRENADAS en TMDB (sin «especiales»).
//  - ¿Terminada?: estado de TMDB (Ended/Canceled = terminada; el resto = en emisión).
//  - Plataforma: la que ofrece la serie en tu país (suscripción, gratis o con anuncios), entre las 6 de la app.
//  - Género: los géneros de TMDB tal cual; el primero es el que cuenta en estadísticas y filtros.
//  - Horas que faltan: episodios de las temporadas que te faltan × duración media de episodio de TMDB.
//  - Próximo estreno: fecha del próximo episodio anunciado.
//  Del Excel se quedan siempre: vistas, episodios y horas vistas (TVmaze), país, notas, favorita, abandonada.
import { norm, PLATAFORMAS, PLATAFORMA_DESCONOCIDA, ESTADOS } from './schema.js';
import { calcularEstado } from './model.js';

// Clave de API v3 (solo lectura). En una web estática siempre queda visible: si alguien abusara de ella,
// se regenera gratis en themoviedb.org → Ajustes → API y se cambia aquí.
export const TMDB_KEY = 'a20a3740f3bfd715c4cecd627dfa92b8';
const API = 'https://api.themoviedb.org/3';
const CLAVE_CACHE = 'misSeries.tmdb.v2';
const VIGENCIA_MS = 3 * 24 * 3600 * 1000; // fichas de más de 3 días se vuelven a pedir

// Géneros de series de TMDB (id → nombre en inglés, que es la clave interna; la UI los traduce).
export const GENEROS_TMDB = {
  10759: 'Action & Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime', 99: 'Documentary', 18: 'Drama',
  10751: 'Family', 10762: 'Kids', 9648: 'Mystery', 10763: 'News', 10764: 'Reality', 10765: 'Sci-Fi & Fantasy',
  10766: 'Soap', 10767: 'Talk', 10768: 'War & Politics', 37: 'Western',
};
export const ORDEN_GENEROS_TMDB = Object.values(GENEROS_TMDB);

// Proveedores de TMDB/JustWatch → las 6 plataformas de la app. Se ignoran los «Channel» (canales dentro de otra tienda).
const PROVEEDORES = [
  [/^netflix/, 'Netflix'], [/^disney/, 'Disney+'], [/^apple tv/, 'Apple TV'],
  [/^amazon prime video|^prime video/, 'Prime Video'], [/^hbo max|^max$/, 'HBO Max'], [/^paramount/, 'Paramount+'],
];
export function plataformaDeProveedor(nombre) {
  const n = norm(nombre);
  if (n.includes('channel')) return null;
  for (const [re, p] of PROVEEDORES) if (re.test(n)) return p;
  return null;
}

// ---------- caché local
export function leerCache() {
  try { const c = JSON.parse(localStorage.getItem(CLAVE_CACHE) || 'null'); if (c && c.series) return c; } catch { /* nada */ }
  return { pais: 'IT', activo: true, actualizado: null, series: {} };
}
export function guardarCache(c) { try { localStorage.setItem(CLAVE_CACHE, JSON.stringify(c)); return true; } catch { return false; } }
export function borrarCache() { try { localStorage.removeItem(CLAVE_CACHE); } catch { /* nada */ } }

// ---------- coincidencias
// Se ignora el prefijo «Marvel's» y se normalizan superíndices (² = 2).
const plano = (s) => norm(String(s ?? '').normalize('NFKD')).replace(/^marvel'?s\s+/, '').replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, '');

/** Puntúa un resultado de búsqueda frente a la serie del Excel. maxPop: popularidad del más popular de la lista. */
export function puntuar(r, serie, iso, maxPop = 0) {
  const nombres = [r.name, r.original_name].map(plano);
  const buscados = [serie.original, serie.alternativo, serie.serie].filter(Boolean).map(plano);
  const exacto = buscados.some((b) => nombres.includes(b));
  const paisOk = !!iso && (r.origin_country || []).includes(iso);
  // «Título (2015)»: un año entre paréntesis ayuda a elegir entre homónimas.
  const anio = (serie.alternativo || '').match(/\b(19|20)\d{2}\b/)?.[0];
  const anioOk = anio && (r.first_air_date || '').startsWith(anio);
  // Entre homónimas del mismo país gana la más popular.
  const pop = maxPop > 0 ? (2 * (r.popularity || 0)) / maxPop : 0;
  return { exacto, paisOk, puntos: (exacto ? 10 : 0) + (paisOk ? 4 : 0) + (anioOk ? 3 : 0) + pop };
}

/**
 * Elige el mejor resultado. Devuelve {r, aprox} o null.
 * Un título que no coincide exactamente solo se acepta si además coincide el país de origen:
 * mejor «no encontrada» que una serie equivocada.
 */
export function elegir(resultados, serie, iso) {
  const maxPop = Math.max(0, ...resultados.map((r) => r.popularity || 0));
  let mejor = null;
  for (const r of resultados) {
    const p = puntuar(r, serie, iso, maxPop);
    if (!mejor || p.puntos > mejor.p.puntos) mejor = { r, p };
  }
  if (!mejor || (!mejor.p.exacto && iso && !mejor.p.paisOk)) return null;
  // Título exacto pero de otro país: se acepta, marcada como dudosa para que la revises.
  return { r: mejor.r, aprox: !mejor.p.exacto || (!!iso && !mejor.p.paisOk) };
}

/** Ficha de TMDB → forma compacta que se guarda en el móvil. */
export function compactar(d, pais) {
  const prov = d['watch/providers']?.results?.[pais] || {};
  const ofertas = [...(prov.flatrate || []), ...(prov.free || []), ...(prov.ads || [])]
    .sort((a, b) => (a.display_priority ?? 99) - (b.display_priority ?? 99));
  const vistos = new Set();
  const proveedores = ofertas.map((o) => o.provider_name).filter((n) => !vistos.has(n) && vistos.add(n));
  const rt = (d.episode_run_time || []).filter((x) => x > 0);
  return {
    id: d.id, nombre: d.name, original: d.original_name, estado: d.status, inicio: d.first_air_date || '',
    paises: d.origin_country || [], generos: (d.genres || []).map((g) => g.id),
    temporadas: (d.seasons || []).filter((s) => s.season_number > 0).map((s) => [s.season_number, s.episode_count || 0, s.air_date || '']),
    duracion: rt.length ? Math.round(rt.reduce((a, b) => a + b, 0) / rt.length) : (d.last_episode_to_air?.runtime || d.next_episode_to_air?.runtime || null),
    proximo: d.next_episode_to_air ? { fecha: d.next_episode_to_air.air_date || '', t: d.next_episode_to_air.season_number, e: d.next_episode_to_air.episode_number } : null,
    proveedores, poster: d.poster_path || null,
  };
}

// ---------- aplicar (puro: no toca la red)
const hoyISO = () => new Date().toISOString().slice(0, 10);
const r1 = (x) => Math.round(x * 10) / 10;

/**
 * Mezcla los datos del Excel con la caché de TMDB. No modifica `datos`.
 * @param {{vistas, porVer, avisos}} datos  datos tal como salen del Excel
 * @param {object} cache  leerCache()
 * @param {{iso?: (pais:string)=>string|undefined, hoy?: string}} [opc]
 */
export function aplicarTmdb(datos, cache, opc = {}) {
  if (!cache?.activo) return datos;
  const hoy = opc.hoy || hoyISO();
  const avisos = [];
  const aviso = (s, mensaje) => avisos.push({ tipo: 'tmdb', mensaje, hoja: s.origen.hoja, fila: s.origen.fila, serie: s.serie });
  let conTmdb = 0;
  // Dos filas del Excel que caen en la misma ficha de TMDB (TMDB a veces junta dos series
  // como temporadas de una sola): se respetan las temporadas del Excel en ambas.
  const usos = new Map();
  for (const s of [...datos.vistas, ...datos.porVer]) { const id = cache.series[norm(s.serie)]?.d?.id; if (id) usos.set(id, (usos.get(id) || 0) + 1); }
  // «Serie B (Serie A T3)»: una fila que se declara temporada N de otra serie hace que esa otra
  // cuente solo hasta la N−1, aunque TMDB las junte.
  const reclamadas = new Map();
  for (const s of [...datos.vistas, ...datos.porVer]) {
    const m = (s.alternativo || '').match(/^(.*\S)\s+T(\d+)$/);
    if (m) { const k = plano(m[1]); reclamadas.set(k, Math.min(reclamadas.get(k) ?? 99, Number(m[2]))); }
  }
  const mezclar = (s) => {
    const c = cache.series[norm(s.serie)];
    if (!c || !c.d) return { ...s, tmdb: c && c.sin ? { sin: true } : null };
    const compartida = usos.get(c.d.id) > 1;
    const corte = /\sT\d+$/.test(s.alternativo || '') ? null : reclamadas.get(plano(s.alternativo)) ?? reclamadas.get(plano(c.d.original)) ?? null;
    conTmdb++;
    const d = c.d;
    const estrenadas = d.temporadas.filter(([n, , f]) => f && f <= hoy && (corte == null || n < corte));
    const nEstrenadas = estrenadas.length;
    const out = { ...s, tmdb: { id: d.id, nombre: d.nombre, original: d.original, aprox: !!c.aprox, inicio: d.inicio, proveedores: d.proveedores, estado: d.estado, duracion: d.duracion, poster: d.poster } };
    if (c.aprox) aviso(s, `«${s.serie}»: coincidencia aproximada en TMDB («${d.nombre}»${d.inicio ? `, ${d.inicio.slice(0, 4)}` : ''}). Revisa que sea la misma serie.`);

    // Géneros
    const gens = d.generos.map((id) => GENEROS_TMDB[id]).filter(Boolean);
    if (gens.length) { out.generos = gens; out.generoExcel = s.genero; out.genero = gens[0]; }

    // Plataforma en el país elegido
    const disponibles = [...new Set(d.proveedores.map(plataformaDeProveedor).filter(Boolean))];
    out.tmdb.plataformas = disponibles;
    if (disponibles.length) {
      out.plataformaExcel = s.plataforma;
      out.plataforma = disponibles.includes(s.plataforma) ? s.plataforma : disponibles[0];
    }

    // Terminada
    const terminada = compartida || corte != null || !d.estado ? s.terminada : d.estado === 'Ended' || d.estado === 'Canceled' ? 'si' : 'en_emision';

    // Próximo estreno (solo fechas futuras)
    if (d.proximo?.fecha && d.proximo.fecha >= hoy && (corte == null || d.proximo.t < corte)) out.proximo = { ...d.proximo, nueva: d.proximo.t > nEstrenadas || d.proximo.e === 1 };

    if (s.lista === 'porver') {
      if (nEstrenadas > 0 && !compartida) { out.temporadas = nEstrenadas; out.total = nEstrenadas; }
      out.terminada = terminada;
      return out;
    }

    // Vistas: total de temporadas estrenadas, salvo que contradiga lo que ya has visto
    let total = s.total;
    if (compartida) aviso(s, `«${s.serie}»: comparte ficha de TMDB con otra fila del Excel; se mantienen sus temporadas del Excel.`);
    else if (nEstrenadas > 0) {
      if (s.vistas != null && s.vistas > nEstrenadas) aviso(s, `«${s.serie}»: has visto ${s.vistas} temporadas y TMDB solo tiene ${nEstrenadas} estrenadas. Se mantiene el total del Excel (${s.total ?? '—'}).`);
      else { if (s.total != null && s.total !== nEstrenadas) out.totalExcel = s.total; total = nEstrenadas; }
    }
    const calc = calcularEstado(s.vistas, total, terminada);
    out.total = total; out.temporadas = total; out.teFaltan = calc.teFaltan; out.terminada = terminada;
    out.estado = s.abandonada ? { ...ESTADOS.abandonada, texto: '⏹️ Abandonada' } : calc.estado;

    // Horas que faltan con la duración real
    if (calc.teFaltan > 0 && d.duracion && s.vistas != null) {
      const eps = estrenadas.filter(([n]) => n > s.vistas && n <= total).reduce((a, [, e]) => a + e, 0);
      if (eps > 0) { out.horasFaltan = r1((eps * d.duracion) / 60); out.horasFaltanEstimadas = false; out.horasFuente = 'tmdb'; out.episodiosFaltan = eps; }
    } else if (calc.teFaltan === 0) { out.horasFaltan = 0; out.horasFuente = 'tmdb'; }
    if (out.horasFuente !== 'tmdb' && calc.teFaltan > 0) {
      // Sin duración en TMDB: se recalcula la estimación del Excel con el nuevo nº de temporadas
      out.horasFaltan = s.horas != null && s.vistas > 0 ? r1((s.horas / s.vistas) * calc.teFaltan) : null;
      out.horasFaltanEstimadas = out.horasFaltan != null;
    }
    return out;
  };
  const vistas = datos.vistas.map(mezclar);
  const porVer = datos.porVer.map(mezclar);
  const total = vistas.length + porVer.length;
  const cambios = vistas.filter((s) => s.totalExcel != null).length;
  return {
    ...datos, vistas, porVer,
    avisos: [...datos.avisos, ...avisos],
    generosOrden: conTmdb ? ORDEN_GENEROS_TMDB : undefined,
    tmdbInfo: { conTmdb, total, sinCoincidencia: total - conTmdb, cambiosTotal: cambios, actualizado: cache.actualizado, pais: cache.pais },
  };
}

// ---------- red
async function pedir(ruta, params = {}, intento = 0) {
  const q = new URLSearchParams({ api_key: TMDB_KEY, ...params });
  const r = await fetch(`${API}${ruta}?${q}`);
  if (r.status === 429 && intento < 4) { await new Promise((ok) => setTimeout(ok, 1000 * (intento + 1))); return pedir(ruta, params, intento + 1); }
  if (!r.ok) throw new Error(`TMDB ${r.status}`);
  return r.json();
}

const pedirFicha = (id) => pedir(`/tv/${id}`, { language: 'en-US', append_to_response: 'watch/providers' });
export const fichaTmdb = pedirFicha;
/** Buscador de «Añadir serie»: primera página de resultados de TMDB. */
export async function buscarTmdb(q) {
  const j = await pedir('/search/tv', { query: q, include_adult: 'false', language: 'en-US' });
  return j.results || [];
}
export const imagenTmdb = (ruta, ancho = 'w92') => (ruta ? `https://image.tmdb.org/t/p/${ancho}${ruta}` : null);
const estrenadasDe = (d, hoy) => (d.seasons || []).filter((x) => x.season_number > 0 && x.air_date && x.air_date <= hoy).length;

/**
 * Busca la serie. Si hay varias homónimas exactas (remakes con el mismo título), mira sus fichas
 * y se queda con la que cuadra con tu Excel: al menos tantas temporadas como has visto y el total más parecido.
 * @returns {Promise<{r, aprox, d?}|null>}  d = ficha ya descargada (para no pedirla dos veces)
 */
async function buscar(serie, iso, pais = 'IT') {
  const consultas = [...new Set([serie.original, serie.alternativo].filter(Boolean))];
  let res = [];
  for (const q of consultas) {
    // Títulos muy comunes: hasta 3 páginas buscando la del país de origen.
    for (let pag = 1; pag <= 3; pag++) {
      const j = await pedir('/search/tv', { query: q, include_adult: 'false', language: 'en-US', page: String(pag) });
      res = res.concat(j.results || []);
      const e = elegir(res, serie, iso);
      if ((e && !e.aprox) || pag >= (j.total_pages || 1)) break;
    }
    const e = elegir(res, serie, iso);
    if (e && !e.aprox) break;
  }
  const e = elegir(res, serie, iso);
  if (!e || e.aprox) return e;
  const maxPop = Math.max(0, ...res.map((r) => r.popularity || 0));
  const exactas = res.map((r) => ({ r, p: puntuar(r, serie, iso, maxPop) })).filter((x) => x.p.exacto)
    .filter((x, i, a) => a.findIndex((y) => y.r.id === x.r.id) === i)
    .sort((a, b) => b.p.puntos - a.p.puntos);
  const mismoPais = exactas.filter((x) => x.p.paisOk);
  const dudosas = (mismoPais.length ? mismoPais : exactas).slice(0, 3);
  if (dudosas.length < 2 || serie.total == null) return e;
  const hoy = new Date().toISOString().slice(0, 10);
  const fichas = await Promise.all(dudosas.map((x) => pedirFicha(x.r.id).then((d) => ({ ...x, d, n: estrenadasDe(d, hoy) }))));
  const vistas = serie.vistas ?? 0;
  // Desempate: la que está en la plataforma que pone tu Excel .
  const enTuPlataforma = (x) => (compactar(x.d, pais).proveedores.map(plataformaDeProveedor).includes(serie.plataforma) ? 1 : 0);
  fichas.sort((a, b) => (b.n >= vistas) - (a.n >= vistas) || Math.abs(a.n - serie.total) - Math.abs(b.n - serie.total)
    || enTuPlataforma(b) - enTuPlataforma(a) || b.p.puntos - a.p.puntos);
  return { r: fichas[0].r, aprox: false, d: fichas[0].d };
}

/**
 * Descarga lo que falte o haya caducado y lo guarda en la caché.
 * @param {{vistas, porVer}} datos  datos del Excel (sin mezclar)
 * @param {{forzar?: boolean, pais?: string, iso?: Function, alProgreso?: (hechas:number, total:number)=>void}} opc
 * @returns {Promise<{cache, errores:number}>}
 */
export async function actualizarTmdb(datos, opc = {}) {
  const cache = leerCache();
  const pais = opc.pais || cache.pais || 'IT';
  const cambioPais = cache.pais !== pais;
  cache.pais = pais;
  const ahora = Date.now();
  const lista = [...datos.vistas, ...datos.porVer];
  const pendientes = lista.filter((s) => {
    const c = cache.series[norm(s.serie)];
    if (s.tmdbId && c?.id !== s.tmdbId) return true;
    return opc.forzar || cambioPais || !c || (c.id && (!c.d || ahora - (c.t || 0) > VIGENCIA_MS)) || (c.sin && ahora - (c.t || 0) > VIGENCIA_MS);
  });
  let hechas = 0, errores = 0;
  opc.alProgreso?.(0, pendientes.length);
  const cola = pendientes.slice();
  const trabajador = async () => {
    for (let s = cola.shift(); s; s = cola.shift()) {
      const k = norm(s.serie);
      try {
        let c = cache.series[k];
        if (s.tmdbId && (!c || c.id !== s.tmdbId)) c = { id: s.tmdbId, aprox: false };
        if (!c || !c.id || c.sin) {
          const e = await buscar(s, opc.iso?.(s.pais), pais);
          c = e ? { id: e.r.id, aprox: e.aprox, ficha: e.d } : { sin: true, t: Date.now() };
          cache.series[k] = c;
        }
        if (c.id) {
          const d = c.ficha || await pedirFicha(c.id);
          cache.series[k] = { id: c.id, aprox: c.aprox, t: Date.now(), d: compactar(d, pais) };
        }
      } catch { errores++; if (cache.series[k]?.ficha) delete cache.series[k].ficha; }
      opc.alProgreso?.(++hechas, pendientes.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, trabajador));
  // Limpia series que ya no están en el Excel
  const vivas = new Set(lista.map((s) => norm(s.serie)));
  for (const k of Object.keys(cache.series)) if (!vivas.has(k)) delete cache.series[k];
  if (pendientes.length && errores < pendientes.length) cache.actualizado = new Date().toISOString();
  guardarCache(cache);
  return { cache, errores, pedidas: pendientes.length };
}

/** ¿Toca actualizar? (alguna serie sin datos o fichas caducadas) */
export function necesitaActualizar(datos, cache) {
  if (!cache.activo) return false;
  const ahora = Date.now();
  return [...datos.vistas, ...datos.porVer].some((s) => {
    const c = cache.series[norm(s.serie)];
    return !c || ahora - (c.t || 0) > VIGENCIA_MS;
  });
}
