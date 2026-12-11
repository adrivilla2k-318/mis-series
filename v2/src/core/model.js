// Excel (filas crudas) → modelo de datos normalizado de la app.
import { readXlsx } from './xlsx-reader.js';
import {
  PLATAFORMAS, PLATAFORMA_DESCONOCIDA, GENEROS, ESTADOS, HOJAS,
  COLUMNAS_VISTAS, OBLIGATORIAS_VISTAS, COLUMNAS_POR_VER, OBLIGATORIAS_POR_VER, norm,
} from './schema.js';

export const VERSION_MODELO = 2; // v2: favorita, abandonada, horasFaltan

const txt = (v) => (v == null ? '' : String(v).trim());
const num = (v) => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v.replace(',', '.')))) return Number(v.replace(',', '.'));
  return null;
};

/** "Лучше, чем люди (Better Than Us)" → {original:"Лучше, чем люди", alternativo:"Better Than Us"} */
export function separarTitulo(serie) {
  const m = serie.match(/^(.*\S)\s*\(([^()]+)\)\s*$/);
  return m ? { original: m[1], alternativo: m[2] } : { original: serie, alternativo: '' };
}

function slug(s) {
  return norm(s).replace(/[^a-z0-9Ѐ-ӿ぀-鿿가-힯]+/g, '-').replace(/^-|-$/g, '') || 'serie';
}

/** Sí/No del Excel → booleano (vacío = no). */
export const siNo = (v) => v === true || ['si', 'yes', 'x', '1', 'true'].includes(norm(v));

/** ¿Terminada? del Excel → 'si' | 'en_emision' | 'desconocido' */
export function normTerminada(v) {
  const n = norm(v);
  if (n === 'si' || n === 'sí' || n === 'yes' || v === true) return 'si';
  if (n.startsWith('en emision') || n === 'no') return 'en_emision';
  return 'desconocido';
}

/**
 * Réplica exacta de las fórmulas F (Te faltan) y G (Estado) del Excel:
 *  F = SI(Vistas y Total numéricos; MAX(Total−Vistas;0); "")
 *  G = "❓ Confirmar" si falta alguno; "⚠️ Te faltan N" si N>0; "✅ Completa" si ¿Terminada?="Sí"; si no "✅ Al día"
 */
export function calcularEstado(vistas, total, terminada) {
  if (vistas == null || total == null) return { teFaltan: null, estado: { ...ESTADOS.confirmar, texto: '❓ Confirmar' } };
  const teFaltan = Math.max(total - vistas, 0);
  if (teFaltan > 0) return { teFaltan, estado: { ...ESTADOS.faltan, n: teFaltan, texto: `⚠️ Te faltan ${teFaltan}` } };
  if (terminada === 'si') return { teFaltan, estado: { ...ESTADOS.completa, texto: '✅ Completa' } };
  return { teFaltan, estado: { ...ESTADOS.aldia, texto: '✅ Al día' } };
}

function buscarHoja(sheets, clave) {
  return sheets.find((s) => norm(s.name) === clave) || null;
}

function mapearColumnas(header, columnas, obligatorias, hoja) {
  const idx = {};
  const h = header.map((c) => norm(c));
  for (const [clave, alias] of Object.entries(columnas)) {
    const i = h.findIndex((c) => alias.includes(c));
    if (i >= 0) idx[clave] = i;
  }
  const faltan = obligatorias.filter((k) => !(k in idx));
  if (faltan.length) throw new Error(`La pestaña «${hoja}» no tiene las columnas: ${faltan.join(', ')}.`);
  return idx;
}

function filasDeDatos(rows) {
  const out = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.every((v) => v == null || txt(v) === '')) continue;
    out.push({ fila: r + 1, row });
  }
  return out;
}

/**
 * Construye el conjunto de datos a partir de las hojas leídas.
 * @param {{sheets: Array<{name, hidden, rows}>}} libro
 * @param {{asumirPrimeraTemporada?: boolean}} opciones
 *   asumirPrimeraTemporada: regla del proyecto "si una serie no tiene nº de temporadas es que solo vi
 *   la primera". Por defecto false para coincidir con el Excel (que muestra "❓ Confirmar").
 */
export function construirDatos(libro, opciones = {}) {
  const avisos = [];
  const aviso = (tipo, mensaje, ref = {}) => avisos.push({ tipo, mensaje, ...ref });

  const hV = buscarHoja(libro.sheets, HOJAS.vistas);
  if (!hV) throw new Error('No encuentro la pestaña «Vistas».');
  const hP = buscarHoja(libro.sheets, HOJAS.porVer);
  if (!hP) aviso('estructura', 'No encuentro la pestaña «Por ver»; la lista de pendientes quedará vacía.');

  const usados = new Map();
  const idUnico = (base) => {
    const n = (usados.get(base) || 0) + 1; usados.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  };

  // ---- Vistas
  const cV = mapearColumnas(hV.rows[0] || [], COLUMNAS_VISTAS, OBLIGATORIAS_VISTAS, hV.name);
  const vistas = [];
  for (const { fila, row } of filasDeDatos(hV.rows)) {
    const g = (k) => (k in cV ? row[cV[k]] : null);
    const serie = txt(g('serie'));
    const ref = { hoja: hV.name, fila, serie };
    if (!serie) { aviso('dato', `Fila ${fila} sin nombre de serie: ignorada.`, ref); continue; }
    let vistasN = num(g('vistas'));
    const total = num(g('total'));
    if (vistasN == null && opciones.asumirPrimeraTemporada) {
      vistasN = 1;
      aviso('supuesto', `«${serie}»: sin nº de temporadas vistas; se asume 1 (regla del proyecto).`, ref);
    }
    const terminadaTxt = txt(g('terminada'));
    const terminada = normTerminada(terminadaTxt);
    const calc = calcularEstado(vistasN, total, terminada);
    const { teFaltan } = calc;
    const abandonada = siNo(g('abandonada'));
    // Abandonada (v2) tiene prioridad sobre el estado calculado; Te faltan se conserva.
    const estado = abandonada ? { ...ESTADOS.abandonada, texto: '⏹️ Abandonada' } : calc.estado;
    const horasNum = num(g('horas'));
    // Estimación: horas por temporada vista × temporadas que faltan. Se sustituirá por la duración real (TMDB).
    const horasFaltan = teFaltan > 0 && horasNum != null && vistasN > 0 ? Math.round((horasNum / vistasN) * teFaltan * 10) / 10 : (teFaltan === 0 ? 0 : null);
    const plataforma = txt(g('plataforma')) || PLATAFORMA_DESCONOCIDA;
    const genero = txt(g('genero'));
    const s = {
      id: idUnico(slug(serie)), lista: 'vista', serie, ...separarTitulo(serie),
      plataforma, categoria: txt(g('categoria')), genero, pais: txt(g('pais')), notas: txt(g('notas')),
      vistas: vistasN, total, teFaltan, estado,
      terminada, terminadaTexto: terminadaTxt,
      episodios: num(g('episodios')), horas: horasNum,
      horasFaltan, horasFaltanEstimadas: horasFaltan > 0,
      favorita: siNo(g('favorita')), abandonada, tmdbId: num(g('tmdb')),
      temporadas: total, prioridad: '',
      origen: { hoja: hV.name, fila },
    };
    if (vistasN == null || total == null) aviso('dato', `«${serie}»: faltan Vistas o Total temp.`, ref);
    if (vistasN != null && total != null && vistasN > total) aviso('dato', `«${serie}»: Vistas (${vistasN}) mayor que Total temp. (${total}).`, ref);
    if (plataforma !== PLATAFORMA_DESCONOCIDA && !PLATAFORMAS.includes(plataforma)) aviso('catalogo', `«${serie}»: plataforma «${plataforma}» fuera de la lista de Italia.`, ref);
    if (!genero) aviso('dato', `«${serie}»: sin género.`, ref);
    else if (!GENEROS.includes(genero)) aviso('catalogo', `«${serie}»: género «${genero}» no está entre los 9 definidos.`, ref);
    if (!s.pais) aviso('dato', `«${serie}»: sin país de origen.`, ref);
    if (s.episodios == null || s.horas == null) aviso('dato', `«${serie}»: sin episodios u horas (TVmaze).`, ref);
    const ex = txt(g('estadoExcel'));
    if (ex && !abandonada && norm(ex) !== norm(estado.texto)) aviso('calculo', `«${serie}»: el Excel dice «${ex}» y el cálculo da «${estado.texto}».`, ref);
    vistas.push(s);
  }

  // ---- Por ver
  const porVer = [];
  if (hP) {
    const cP = mapearColumnas(hP.rows[0] || [], COLUMNAS_POR_VER, OBLIGATORIAS_POR_VER, hP.name);
    for (const { fila, row } of filasDeDatos(hP.rows)) {
      const g = (k) => (k in cP ? row[cP[k]] : null);
      const serie = txt(g('serie'));
      const ref = { hoja: hP.name, fila, serie };
      if (!serie) { aviso('dato', `Fila ${fila} sin nombre de serie: ignorada.`, ref); continue; }
      const plataforma = txt(g('plataforma')) || PLATAFORMA_DESCONOCIDA;
      const temporadas = num(g('temporadas'));
      porVer.push({
        id: idUnico(slug(serie)), lista: 'porver', serie, ...separarTitulo(serie),
        plataforma, categoria: txt(g('categoria')), genero: txt(g('genero')), pais: txt(g('pais')), notas: txt(g('notas')),
        temporadas, prioridad: txt(g('prioridad')),
        vistas: null, total: temporadas, teFaltan: null, estado: null, terminada: null, terminadaTexto: '',
        episodios: null, horas: null, horasFaltan: null, horasFaltanEstimadas: false,
        favorita: siNo(g('favorita')), abandonada: false, tmdbId: num(g('tmdb')),
        origen: { hoja: hP.name, fila },
      });
      if (plataforma !== PLATAFORMA_DESCONOCIDA && !PLATAFORMAS.includes(plataforma)) aviso('catalogo', `«${serie}»: plataforma «${plataforma}» fuera de la lista de Italia.`, ref);
      if (!txt(g('pais'))) aviso('dato', `«${serie}»: sin país de origen.`, ref);
    }
  }

  // ---- Duplicados (dentro de cada pestaña y entre pestañas)
  const visto = new Map();
  for (const s of [...vistas, ...porVer]) {
    const k = norm(s.serie);
    const prev = visto.get(k);
    if (prev) aviso('duplicado', `«${s.serie}» aparece en ${prev.origen.hoja} (fila ${prev.origen.fila}) y en ${s.origen.hoja} (fila ${s.origen.fila}).`, { hoja: s.origen.hoja, fila: s.origen.fila, serie: s.serie });
    else visto.set(k, s);
  }

  return {
    version: VERSION_MODELO,
    vistas, porVer,
    avisos,
    fuente: { hojas: libro.sheets.map((s) => s.name), cargadoEn: new Date().toISOString() },
  };
}

/** Atajo: ArrayBuffer del .xlsx → conjunto de datos. */
export async function cargarExcel(buf, opciones) {
  const libro = await readXlsx(buf);
  return construirDatos(libro, opciones);
}
