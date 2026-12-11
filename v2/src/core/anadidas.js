// Series añadidas desde la app (buscadas en TMDB) que todavía no están en el Excel.
// Se guardan en el móvil y se mezclan con los datos del Excel. «Descargar Excel actualizado» las escribe
// en una copia del Excel original; al volver a cargar ese Excel, desaparecen de aquí porque ya están en él.
import { ESTADOS, norm } from './schema.js';
import { calcularEstado, separarTitulo } from './model.js';

const CLAVE = 'misSeries.anadidas.v2';

export function leerAnadidas() {
  try { const a = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
export function guardarAnadidas(lista) { try { localStorage.setItem(CLAVE, JSON.stringify(lista)); return true; } catch { return false; } }

/**
 * Nombre para el Excel según la regla del proyecto: nombre original y, si ayuda, el inglés entre paréntesis
 * (no hace falta en español, francés o italiano). En alfabetos no latinos ni cirílicos (coreano, japonés…)
 * se usa el título en inglés, como en el resto del Excel.
 */
export function nombreParaExcel(d) {
  const orig = (d.original_name || d.name || '').trim(), en = (d.name || '').trim();
  if (!orig) return en;
  const latinOCirilico = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{N}\p{P}\p{S}\s]+$/u.test(orig);
  if (!latinOCirilico) return en || orig;
  if (!en || norm(en) === norm(orig) || ['es', 'fr', 'it'].includes(d.original_language)) return orig;
  return `${orig} (${en})`;
}

/**
 * Crea la entrada a partir de la ficha de TMDB.
 * @param {object} d  ficha /tv/{id} de TMDB (con watch/providers)
 * @param {{lista:'vista'|'porver', vistas?:number, plataforma:string, pais:string, hoy?:string}} o
 */
export function nuevaAnadida(d, o) {
  const hoy = o.hoy || new Date().toISOString().slice(0, 10);
  const temps = (d.seasons || []).filter((s) => s.season_number > 0 && s.air_date && s.air_date <= hoy);
  const total = temps.length || null;
  const rt = (d.episode_run_time || []).filter((x) => x > 0);
  const dur = rt.length ? rt.reduce((a, b) => a + b, 0) / rt.length : (d.last_episode_to_air?.runtime || null);
  const vistas = o.lista === 'vista' ? Math.max(0, Math.min(o.vistas ?? total ?? 1, total ?? 99)) : null;
  const episodios = vistas != null ? temps.filter((s) => s.season_number <= vistas).reduce((a, s) => a + (s.episode_count || 0), 0) : null;
  return {
    clave: `tmdb-${d.id}`, tmdbId: d.id, lista: o.lista, serie: nombreParaExcel(d),
    plataforma: o.plataforma || '?', pais: o.pais || '', vistas, total,
    terminada: d.status === 'Ended' || d.status === 'Canceled' ? 'si' : 'en_emision',
    episodios, horas: episodios != null && dur ? Math.round((episodios * dur) / 6) / 10 : null,
    anadidaEn: new Date().toISOString(),
  };
}

/** Entrada guardada → fila con la misma forma que las del Excel (model.js). */
export function filaDesdeAnadida(a) {
  const base = {
    id: a.clave, lista: a.lista, serie: a.serie, ...separarTitulo(a.serie),
    plataforma: a.plataforma || '?', categoria: '', genero: '', pais: a.pais || '', notas: '',
    favorita: false, abandonada: false, tmdbId: a.tmdbId, anadida: true, prioridad: '',
    origen: { hoja: 'App', fila: 0 },
  };
  if (a.lista === 'porver') {
    return { ...base, temporadas: a.total, total: a.total, vistas: null, teFaltan: null, estado: null, terminada: null, terminadaTexto: '',
      episodios: null, horas: null, horasFaltan: null, horasFaltanEstimadas: false };
  }
  const { teFaltan, estado } = calcularEstado(a.vistas, a.total, a.terminada);
  return { ...base, vistas: a.vistas, total: a.total, temporadas: a.total, teFaltan, estado: { ...estado }, terminada: a.terminada, terminadaTexto: '',
    episodios: a.episodios, horas: a.horas, horasFaltan: teFaltan === 0 ? 0 : null, horasFaltanEstimadas: false };
}

/** ¿Esta serie ya está en el Excel? (mismo nombre o mismo id de TMDB en la columna «TMDB») */
export function yaEnExcel(datosExcel, a) {
  const n = norm(a.serie);
  return [...datosExcel.vistas, ...datosExcel.porVer].some((s) => norm(s.serie) === n || (s.tmdbId && s.tmdbId === a.tmdbId));
}

/** Excel + añadidas pendientes. Devuelve también la lista depurada (sin las que ya están en el Excel). */
export function mezclarAnadidas(datosExcel, anadidas) {
  const pendientes = anadidas.filter((a) => !yaEnExcel(datosExcel, a));
  if (!pendientes.length) return { datos: datosExcel, pendientes };
  const filas = pendientes.map(filaDesdeAnadida);
  return {
    datos: { ...datosExcel, vistas: [...datosExcel.vistas, ...filas.filter((f) => f.lista === 'vista')], porVer: [...datosExcel.porVer, ...filas.filter((f) => f.lista === 'porver')] },
    pendientes,
  };
}

export { ESTADOS };

// ---------- Temporadas marcadas en la ficha (v2.2)
// cambios: { [norm(serie)]: { de: 'vista'|'porver', vistas: n, en: ISO } } para filas del Excel.
const CLAVE_CAMBIOS = 'misSeries.cambios.v2';
export function leerCambios() { try { const c = JSON.parse(localStorage.getItem(CLAVE_CAMBIOS) || '{}'); return c && typeof c === 'object' ? c : {}; } catch { return {}; } }
export function guardarCambios(c) { try { localStorage.setItem(CLAVE_CAMBIOS, JSON.stringify(c)); return true; } catch { return false; } }

/** Episodios y horas de las temporadas 1..n según la ficha compacta de TMDB (o null). */
export function estimarVisto(d, n) {
  if (!d || !n) return { episodios: null, horas: null };
  const eps = d.temporadas.filter(([k]) => k <= n).reduce((a, [, e]) => a + e, 0);
  return { episodios: eps || null, horas: eps && d.duracion ? Math.round((eps * d.duracion) / 6) / 10 : null };
}

/**
 * Aplica las temporadas marcadas a los datos del Excel. Quita los cambios que el Excel ya refleja.
 * @param {object} datosExcel
 * @param {object} cambios  leerCambios()
 * @param {(serie:string)=>object|null} fichaDe  ficha compacta de TMDB de una serie (caché), para pasar de Por ver a Vistas
 * @returns {{datos, cambios}}
 */
export function aplicarCambios(datosExcel, cambios, fichaDe = () => null) {
  const vigentes = {};
  const vistas = [], porVer = [], movidas = [];
  for (const s of datosExcel.vistas) {
    const c = cambios[norm(s.serie)];
    if (!c || c.de !== 'vista' || c.vistas === s.vistas) { vistas.push(s); continue; }
    vigentes[norm(s.serie)] = c;
    const { teFaltan, estado } = calcularEstado(c.vistas, s.total, s.terminada);
    // Episodios y horas: los del Excel ± lo que suman/restan las temporadas marcadas (estimado con TMDB).
    const d = fichaDe(s.serie);
    let { episodios, horas } = s;
    if (d && s.vistas != null) {
      const a0 = estimarVisto(d, s.vistas), a1 = estimarVisto(d, c.vistas);
      if (a0.episodios != null && a1.episodios != null && episodios != null) episodios = Math.max(0, episodios + a1.episodios - a0.episodios);
      if (a0.horas != null && a1.horas != null && horas != null) horas = Math.max(0, Math.round((horas + a1.horas - a0.horas) * 10) / 10);
    }
    vistas.push({ ...s, vistas: c.vistas, vistasExcel: s.vistas, episodios, horas, teFaltan, estado: s.abandonada ? { ...ESTADOS.abandonada, texto: '⏹️ Abandonada' } : { ...estado }, marcada: true });
  }
  for (const s of datosExcel.porVer) {
    const c = cambios[norm(s.serie)];
    if (!c || c.de !== 'porver') { porVer.push(s); continue; }
    vigentes[norm(s.serie)] = c;
    const d = fichaDe(s.serie);
    const total = s.temporadas ?? (d ? d.temporadas.length : null) ?? c.vistas;
    const terminada = d ? (d.estado === 'Ended' || d.estado === 'Canceled' ? 'si' : 'en_emision') : 'desconocido';
    const { teFaltan, estado } = calcularEstado(c.vistas, Math.max(total, c.vistas), terminada);
    const est = estimarVisto(d, c.vistas);
    movidas.push({ ...s, lista: 'vista', vistas: c.vistas, total: Math.max(total, c.vistas), temporadas: Math.max(total, c.vistas), teFaltan, estado: { ...estado },
      terminada, episodios: est.episodios, horas: est.horas, horasFaltan: teFaltan === 0 ? 0 : null, horasFaltanEstimadas: false, marcada: true, desdePorVer: true });
  }
  return { datos: { ...datosExcel, vistas: [...vistas, ...movidas], porVer }, cambios: vigentes };
}
