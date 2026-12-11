// Búsqueda, filtros, orden y facetas. Funciones puras: no tocan la UI.
import { norm, PLATAFORMAS, PLATAFORMA_DESCONOCIDA, GENEROS } from './schema.js';

/**
 * @typedef {Object} Filtro
 * @property {'vistas'|'porver'|'todas'} [lista='todas']
 * @property {string}   [texto]        búsqueda libre (sin acentos ni mayúsculas) en título, título alternativo y categoría
 * @property {string[]} [plataformas]  vacío = todas
 * @property {string[]} [generos]
 * @property {string[]} [paises]
 * @property {string[]} [estados]      códigos: 'completa' | 'aldia' | 'faltan' | 'confirmar' | 'porver'
 * @property {'nombre'|'pendientes'|'horas'|'episodios'|'temporadas'|'fila'} [orden='nombre']
 * @property {boolean}  [desc]
 */

export function todas(datos) { return [...datos.vistas, ...datos.porVer]; }

/** Código de estado para filtrar; las series de Por ver tienen 'porver'. */
export const codigoEstado = (s) => (s.lista === 'porver' ? 'porver' : s.estado.codigo);

function textoBuscable(s) {
  return s._busca ??= norm(`${s.serie} ${s.categoria}`);
}

const PREDICADOS = {
  lista: (f) => (s) => !f.lista || f.lista === 'todas' || (f.lista === 'vistas' ? s.lista === 'vista' : s.lista === 'porver'),
  texto: (f) => {
    const palabras = norm(f.texto).split(' ').filter(Boolean);
    return (s) => palabras.every((p) => textoBuscable(s).includes(p));
  },
  plataformas: (f) => (s) => f.plataformas.includes(s.plataforma),
  generos: (f) => (s) => f.generos.includes(s.genero),
  paises: (f) => (s) => f.paises.includes(s.pais),
  estados: (f) => (s) => f.estados.includes(codigoEstado(s)),
};
const activo = (f, k) => (k === 'lista' ? true : k === 'texto' ? !!norm(f.texto) : Array.isArray(f[k]) && f[k].length > 0);

function predicado(f, excluir) {
  const ps = Object.keys(PREDICADOS).filter((k) => k !== excluir && activo(f, k)).map((k) => PREDICADOS[k](f));
  return (s) => ps.every((p) => p(s));
}

const comparadorNombre = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
const ORDENES = {
  nombre: (a, b) => comparadorNombre.compare(a.serie, b.serie),
  pendientes: (a, b) => (a.teFaltan ?? -1) - (b.teFaltan ?? -1),
  horas: (a, b) => (a.horas ?? -1) - (b.horas ?? -1),
  episodios: (a, b) => (a.episodios ?? -1) - (b.episodios ?? -1),
  temporadas: (a, b) => (a.vistas ?? a.temporadas ?? -1) - (b.vistas ?? b.temporadas ?? -1),
  fila: (a, b) => (a.lista === b.lista ? a.origen.fila - b.origen.fila : a.lista === 'vista' ? -1 : 1),
};

/** Aplica filtro y orden. Devuelve un array nuevo. */
export function filtrar(datos, f = {}) {
  const cmp = ORDENES[f.orden || 'nombre'] || ORDENES.nombre;
  const dir = f.desc ? -1 : 1;
  return todas(datos).filter(predicado(f)).sort((a, b) => dir * cmp(a, b) || ORDENES.nombre(a, b));
}

/**
 * Recuento por valor de cada dimensión, aplicando el resto de filtros activos
 * (lo habitual en chips de filtro: el número indica cuántas quedarían al marcarlo).
 * @returns {{plataformas: Array<{valor, n}>, generos: [...], paises: [...], estados: [...]}}
 */
export function facetas(datos, f = {}) {
  const base = todas(datos);
  const dims = {
    plataformas: { clave: (s) => s.plataforma, orden: [...PLATAFORMAS, PLATAFORMA_DESCONOCIDA] },
    generos: { clave: (s) => s.genero, orden: GENEROS },
    paises: { clave: (s) => s.pais, orden: null },
    estados: { clave: codigoEstado, orden: ['completa', 'aldia', 'faltan', 'confirmar', 'porver'] },
  };
  const out = {};
  for (const [dim, { clave, orden }] of Object.entries(dims)) {
    const cnt = new Map();
    for (const s of base.filter(predicado(f, dim))) {
      const v = clave(s);
      if (!v) continue;
      cnt.set(v, (cnt.get(v) || 0) + 1);
    }
    let lista = [...cnt].map(([valor, n]) => ({ valor, n }));
    if (orden) {
      for (const v of orden) if (!cnt.has(v) && dim !== 'estados') lista.push({ valor: v, n: 0 });
      const pos = (v) => { const i = orden.indexOf(v); return i < 0 ? 999 : i; };
      lista.sort((a, b) => pos(a.valor) - pos(b.valor) || comparadorNombre.compare(a.valor, b.valor));
    } else {
      lista.sort((a, b) => b.n - a.n || comparadorNombre.compare(a.valor, b.valor));
    }
    // Paramount+ y demás valores con 0 se mantienen para que la UI pueda mostrarlos desactivados.
    out[dim] = lista;
  }
  return out;
}

export function buscarPorId(datos, id) {
  return todas(datos).find((s) => s.id === id) || null;
}
