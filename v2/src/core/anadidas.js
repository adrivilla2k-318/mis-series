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
