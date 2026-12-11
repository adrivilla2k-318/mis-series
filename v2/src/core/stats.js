// Estadísticas calculadas siempre a partir de los datos (nunca escritas a mano).
// Reproduce la pestaña Stats del Excel, incluidos sus redondeos.
import { PLATAFORMAS, PLATAFORMA_DESCONOCIDA, GENEROS } from './schema.js';

const r = (x, d = 0) => { const f = 10 ** d; return Math.round((x + Number.EPSILON) * f) / f; };
const suma = (arr, k) => arr.reduce((a, s) => a + (typeof s[k] === 'number' ? s[k] : 0), 0);

function grupo(vistas, porVer, clave, ordenFijo) {
  const m = new Map();
  const fila = (v) => {
    if (!m.has(v)) m.set(v, { valor: v, series: 0, temporadasVistas: 0, temporadasPendientes: 0, episodios: 0, horas: 0, porVer: 0, temporadasPorVer: 0 });
    return m.get(v);
  };
  if (ordenFijo) ordenFijo.forEach(fila);
  for (const s of vistas) {
    const g = fila(clave(s) || '(sin dato)');
    g.series++; g.temporadasVistas += s.vistas ?? 0; g.temporadasPendientes += s.teFaltan ?? 0;
    g.episodios += s.episodios ?? 0; g.horas += s.horas ?? 0;
  }
  for (const s of porVer) {
    const v = clave(s);
    if (!v) continue;
    const g = fila(v); g.porVer++; g.temporadasPorVer += s.temporadas ?? 0;
  }
  let filas = [...m.values()].map((g) => ({ ...g, horas: r(g.horas, 1), horasRedondeadas: r(g.horas) }));
  if (!ordenFijo) filas.sort((a, b) => b.series - a.series || b.horas - a.horas || a.valor.localeCompare(b.valor, 'es'));
  return filas;
}

/**
 * @param {{vistas: any[], porVer: any[]}} datos  (puede ser un subconjunto filtrado)
 * @param {{top?: number}} [opc]
 */
export function calcularStats(datos, opc = {}) {
  const { vistas, porVer } = datos;
  const tv = suma(vistas, 'vistas');
  const tp = suma(vistas, 'teFaltan');
  const horas = suma(vistas, 'horas');
  const horasR = r(horas);
  const cuenta = (c) => vistas.filter((s) => s.estado.codigo === c).length;

  const resumen = {
    seriesVistas: vistas.length,
    temporadasVistas: tv,
    temporadasPendientes: tp,
    pctTemporadasVistas: tv + tp ? r((tv / (tv + tp)) * 100) : null,
    mediaTemporadasPorSerie: vistas.length ? r(tv / vistas.length, 1) : null,
    episodiosVistos: suma(vistas, 'episodios'),
    horasVistas: horasR,
    horasVistasExactas: r(horas, 1),
    diasEquivalentes: r(horasR / 24), // como el Excel: ROUND(horas redondeadas / 24)
    completas: cuenta('completa'),
    alDia: cuenta('aldia'),
    conPendientes: cuenta('faltan'),
    porConfirmar: cuenta('confirmar'),
    abandonadas: cuenta('abandonada'),
    favoritas: vistas.filter((s) => s.favorita).length + porVer.filter((s) => s.favorita).length,
    // v2: horas para ponerte al día (sin abandonadas). Estimadas hasta tener la duración real de TMDB.
    horasFaltan: r(vistas.filter((s) => s.estado.codigo === 'faltan').reduce((a, s) => a + (s.horasFaltan ?? 0), 0)),
    seriesSinEstimacion: vistas.filter((s) => s.estado.codigo === 'faltan' && s.horasFaltan == null).length,
    seriesPorVer: porVer.length,
    temporadasPorVer: suma(porVer, 'temporadas'),
  };

  const extraPlat = [...new Set([...vistas, ...porVer].map((s) => s.plataforma))].filter((p) => !PLATAFORMAS.includes(p) && p !== PLATAFORMA_DESCONOCIDA);
  const porPlataforma = grupo(vistas, porVer, (s) => s.plataforma, [...PLATAFORMAS, ...extraPlat, PLATAFORMA_DESCONOCIDA]);
  // Con TMDB activo el catálogo son los 16 géneros de TMDB; sin él, los 9 del Excel.
  const catGen = datos.generosOrden || GENEROS;
  const extraGen = [...new Set(vistas.map((s) => s.genero))].filter((g) => g && !catGen.includes(g));
  const porGenero = grupo(vistas, porVer, (s) => s.genero, [...catGen, ...extraGen]);
  const porPais = grupo(vistas, porVer, (s) => s.pais, null);

  // Top N con más temporadas pendientes; empates en el orden de la hoja (igual que el Excel).
  const top = opc.top ?? 10;
  const masPendientes = vistas
    .filter((s) => (s.teFaltan ?? 0) > 0)
    .map((s, i) => ({ s, i }))
    .sort((a, b) => b.s.teFaltan - a.s.teFaltan || a.s.origen.fila - b.s.origen.fila)
    .slice(0, top)
    .map(({ s }) => ({ id: s.id, serie: s.serie, plataforma: s.plataforma, temporadasPendientes: s.teFaltan }));

  return {
    resumen,
    porPlataforma,
    porGenero,
    porPais,
    paisesDistintos: porPais.filter((p) => p.series > 0).length,
    masPendientes,
  };
}

/** Métricas disponibles para los gráficos (equivale al selector "Gráficos por:" del Excel). */
export const METRICAS = [
  { clave: 'series', etiqueta: 'Series' },
  { clave: 'temporadasVistas', etiqueta: 'Temporadas vistas' },
  { clave: 'episodios', etiqueta: 'Episodios vistos' },
  { clave: 'horas', etiqueta: 'Horas vistas' },
];
