// «Descargar Excel actualizado»: añade filas a una copia del Excel original sin tocar nada más.
// - Las columnas se localizan por su encabezado (como al leer), no por posición.
// - Las fórmulas (Te faltan, Estado) se copian de la última fila con datos, con su nº de fila ajustado.
// - El formato condicional que llegaba hasta la última fila se alarga a las nuevas.
// - Las demás partes del archivo (Stats, gráficos, estilos, pestaña oculta) se copian byte a byte.
// - Excel recalcula al abrir (fullCalcOnLoad).
import { COLUMNAS_VISTAS, COLUMNAS_POR_VER, HOJAS, norm } from './schema.js';
import { decodeXml } from './xlsx-reader.js';

const td = new TextDecoder('utf-8'), te = new TextEncoder();

// ---------- ZIP
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

async function inflateRaw(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/** Entradas del ZIP en bruto (sin descomprimir), en su orden. */
function leerZip(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('El Excel guardado no es un .xlsx válido.');
  const n = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const out = [];
  for (let k = 0; k < n; k++) {
    const method = dv.getUint16(p + 10, true), time = dv.getUint16(p + 12, true), date = dv.getUint16(p + 14, true);
    const crc = dv.getUint32(p + 16, true), csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    const lho = dv.getUint32(p + 42, true);
    const nombre = td.decode(u8.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + xlen + clen;
    const ini = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
    out.push({ nombre, method, time, date, crc, csize, usize, data: u8.subarray(ini, ini + csize) });
  }
  return out;
}
async function textoDe(e) { return td.decode(e.method === 8 ? await inflateRaw(e.data) : e.data); }

function escribirZip(entradas) {
  const partes = [], central = [];
  let off = 0;
  for (const e of entradas) {
    const nom = te.encode(e.nombre);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, e.method, true);
    h.setUint16(10, e.time, true); h.setUint16(12, e.date, true); h.setUint32(14, e.crc, true);
    h.setUint32(18, e.data.length, true); h.setUint32(22, e.usize, true); h.setUint16(26, nom.length, true); h.setUint16(28, 0, true);
    partes.push(new Uint8Array(h.buffer), nom, e.data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, e.method, true);
    c.setUint16(12, e.time, true); c.setUint16(14, e.date, true); c.setUint32(16, e.crc, true);
    c.setUint32(20, e.data.length, true); c.setUint32(24, e.usize, true); c.setUint16(28, nom.length, true);
    c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nom);
    off += 30 + nom.length + e.data.length;
  }
  const tamCentral = central.reduce((a, x) => a + x.length, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, entradas.length, true); fin.setUint16(10, entradas.length, true);
  fin.setUint32(12, tamCentral, true); fin.setUint32(16, off, true);
  const todo = [...partes, ...central, new Uint8Array(fin.buffer)];
  const u8 = new Uint8Array(todo.reduce((a, x) => a + x.length, 0));
  let p = 0; for (const x of todo) { u8.set(x, p); p += x.length; }
  return u8;
}
function reemplazar(e, texto) {
  const data = te.encode(texto);
  return { ...e, method: 0, crc: crc32(data), csize: data.length, usize: data.length, data };
}

// ---------- hoja
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = (tag, n) => { const m = tag.match(new RegExp(`\\s${n}="([^"]*)"`)); return m ? decodeXml(m[1]) : null; };
const letra = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const indice = (ref) => { let n = 0; for (const ch of ref.match(/^[A-Z]+/)[0]) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
const resolver = (base, t) => { if (t.startsWith('/')) return t.slice(1); const p = base.split('/').slice(0, -1); for (const s of t.split('/')) { if (s === '..') p.pop(); else if (s !== '.') p.push(s); } return p.join('/'); };

function celdas(rowXml) {
  const m = new Map();
  for (const c of rowXml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) m.set(indice(attr(c[1], 'r')), { tag: c[1], body: c[2] || '', xml: c[0] });
  return m;
}
function valorCelda(c, shared) {
  if (!c) return null;
  const t = attr(c.tag, 't');
  const v = c.body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
  if (t === 's') return v == null ? null : shared[Number(v)];
  if (t === 'inlineStr') return decodeXml((c.body.match(/<t[^>]*>([\s\S]*?)<\/t>/) || [])[1] || '');
  return v == null ? null : decodeXml(v);
}

/**
 * Añade filas a una hoja. valores: Array<{clave: valor}> con las claves de COLUMNAS_*.
 * Devuelve el XML nuevo.
 */
function anadirFilas(xml, shared, columnas, valores) {
  const sd = xml.match(/<sheetData[^>]*>([\s\S]*?)<\/sheetData>|<sheetData[^>]*\/>/);
  const cuerpo = sd?.[1] || '';
  const filas = [...cuerpo.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)].map((m) => ({ r: Number(attr(m[1], 'r')), xml: m[0], tag: m[1], cel: celdas(m[2] || '') }));
  const cab = filas.find((f) => f.r === 1);
  if (!cab) throw new Error('La hoja no tiene encabezados.');
  const col = {};
  for (const [i, c] of cab.cel) { const h = norm(valorCelda(c, shared)); for (const [k, alias] of Object.entries(columnas)) if (alias.includes(h) && !(k in col)) col[k] = i; }
  if (!('serie' in col)) throw new Error('No encuentro la columna «Serie».');
  // Sin columna «TMDB»: se añade al final de los encabezados para guardar el id (así no hay que volver a buscarla).
  let cabXml = null;
  if (columnas.tmdb && !('tmdb' in col) && valores.some((v) => v.tmdb)) {
    const i = Math.max(...cab.cel.keys()) + 1;
    col.tmdb = i;
    const s = attr(cab.cel.get(col.serie).tag, 's');
    cab.cel.set(i, { xml: `<c r="${letra(i)}1"${s ? ` s="${s}"` : ''} t="inlineStr"><is><t>TMDB</t></is></c>` });
    cabXml = `<row${cab.tag}>${[...cab.cel.entries()].sort((x, y) => x[0] - y[0]).map(([, c]) => c.xml).join('')}</row>`;
  }
  const conDatos = filas.filter((f) => f.r > 1 && valorCelda(f.cel.get(col.serie), shared));
  const ultima = conDatos.length ? conDatos[conDatos.length - 1] : null;
  let siguiente = ultima ? ultima.r + 1 : 2;
  const porFila = new Map(filas.map((f) => [f.r, f]));
  if (cabXml) porFila.set(1, { r: 1, xml: cabXml });
  for (const vals of valores) {
    const r = siguiente++;
    const existente = porFila.get(r);
    const cel = new Map(existente ? existente.cel : []);
    // Fórmulas y estilos de la plantilla (última fila con datos) en las columnas que no rellenamos.
    if (ultima) for (const [i, c] of ultima.cel) {
      const f = c.body.match(/<f>([\s\S]*?)<\/f>/);
      if (f && !cel.has(i)) {
        const formula = f[1].replace(/(\$?[A-Z]{1,3})(\d+)\b/g, (m, a, n) => (Number(n) === ultima.r ? a + r : m));
        const s = attr(c.tag, 's');
        cel.set(i, { xml: `<c r="${letra(i)}${r}"${s ? ` s="${s}"` : ''}><f>${formula}</f></c>` });
      }
    }
    for (const [k, v] of Object.entries(vals)) {
      if (!(k in col) || v == null || v === '') continue;
      const i = col[k];
      const s = ultima?.cel.get(i) ? attr(ultima.cel.get(i).tag, 's') : null;
      const st = s ? ` s="${s}"` : '';
      cel.set(i, { xml: typeof v === 'number' ? `<c r="${letra(i)}${r}"${st}><v>${v}</v></c>` : `<c r="${letra(i)}${r}"${st} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>` });
    }
    const tagFila = existente ? existente.tag : ` r="${r}"`;
    const nueva = { r, xml: `<row${tagFila}>${[...cel.entries()].sort((a, b) => a[0] - b[0]).map(([, c]) => c.xml).join('')}</row>` };
    porFila.set(r, nueva);
  }
  const ultimaNueva = siguiente - 1;
  const nuevoCuerpo = [...porFila.values()].sort((a, b) => a.r - b.r).map((f) => f.xml).join('');
  let out = sd ? xml.replace(sd[0], `<sheetData>${nuevoCuerpo}</sheetData>`) : xml;
  // Alarga formato condicional / validaciones que terminaban en la última fila con datos.
  if (ultima) out = out.replace(/sqref="([^"]*)"/g, (m, refs) => `sqref="${refs.split(' ').map((rg) => rg.replace(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/, (x, a, n1, b, n2) => (Number(n2) === ultima.r ? `${a}${n1}:${b}${ultimaNueva}` : x))).join(' ')}"`);
  out = out.replace(/<dimension ref="([A-Z]+\d+):([A-Z]+)(\d+)"\/>/, (m, a, b, n) => `<dimension ref="${a}:${b}${Math.max(Number(n), ultimaNueva)}"/>`);
  return out;
}

/**
 * Cambia celdas de filas existentes y quita filas (las de debajo suben). Sin fórmulas en las columnas tocadas.
 * cambios: Array<{fila, valores}>; quitar: Array<fila>
 */
function editarFilas(xml, shared, columnas, cambios = [], quitar = []) {
  const sd = xml.match(/<sheetData[^>]*>([\s\S]*?)<\/sheetData>/);
  if (!sd) return xml;
  let filas = [...sd[1].matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)].map((m) => ({ r: Number(attr(m[1], 'r')), tag: m[1], cel: celdas(m[2] || ''), xml: m[0] }));
  const cab = filas.find((f) => f.r === 1);
  const col = {};
  for (const [i, c] of cab.cel) { const h = norm(valorCelda(c, shared)); for (const [k, alias] of Object.entries(columnas)) if (alias.includes(h) && !(k in col)) col[k] = i; }
  for (const { fila, valores } of cambios) {
    const f = filas.find((x) => x.r === fila);
    if (!f) continue;
    for (const [k, v] of Object.entries(valores)) {
      if (!(k in col)) continue;
      const i = col[k], prev = f.cel.get(i), st = prev && attr(prev.tag, 's') ? ` s="${attr(prev.tag, 's')}"` : '';
      if (prev && /<f>/.test(prev.body)) continue; // nunca pisar fórmulas
      f.cel.set(i, { xml: v == null || v === '' ? `<c r="${letra(i)}${fila}"${st}/>` : typeof v === 'number' ? `<c r="${letra(i)}${fila}"${st}><v>${v}</v></c>` : `<c r="${letra(i)}${fila}"${st} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>` });
    }
    f.xml = `<row${f.tag}>${[...f.cel.entries()].sort((a, b2) => a[0] - b2[0]).map(([, c]) => c.xml).join('')}</row>`;
  }
  if (quitar.length) {
    const q = new Set(quitar);
    filas = filas.filter((f) => !q.has(f.r));
    const sube = (r) => r - quitar.filter((x) => x < r).length;
    filas = filas.map((f) => {
      const n = sube(f.r);
      if (n === f.r) return f;
      return { ...f, r: n, xml: f.xml.replace(/(<row\b[^>]*\sr=")(\d+)"/, `$1${n}"`).replace(/(<c\b[^>]*\sr="[A-Z]+)(\d+)"/g, `$1${n}"`) };
    });
  }
  return xml.replace(sd[0], `<sheetData>${filas.map((f) => f.xml).join('')}</sheetData>`);
}

/**
 * @param {ArrayBuffer|Uint8Array} original  el .xlsx tal como se cargó
 * @param {{vistas: object[], porVer: object[]}} filas  valores por clave de COLUMNAS_VISTAS / COLUMNAS_POR_VER
 * @returns {Promise<Uint8Array>}
 */
export async function exportarExcel(original, filas) {
  const ents = leerZip(original);
  const porNombre = new Map(ents.map((e, i) => [e.nombre, i]));
  const wbPath = 'xl/workbook.xml';
  const wb = await textoDe(ents[porNombre.get(wbPath)]);
  const rels = await textoDe(ents[porNombre.get('xl/_rels/workbook.xml.rels')]);
  const rel = {}; for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) rel[attr(m[0], 'Id')] = { t: attr(m[0], 'Target'), ty: attr(m[0], 'Type') || '' };
  const sstRel = Object.values(rel).find((r) => r.ty.endsWith('/sharedStrings'));
  const sstPath = sstRel ? resolver(wbPath, sstRel.t) : 'xl/sharedStrings.xml';
  const sst = porNombre.has(sstPath) ? await textoDe(ents[porNombre.get(sstPath)]) : '';
  const shared = [...sst.matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map((m) => (m[1] || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').match(/<t[^>]*>([\s\S]*?)<\/t>/g)?.map((t) => decodeXml(t.replace(/<[^>]+>/g, ''))).join('') ?? '');
  const hoja = (clave) => { for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) if (norm(attr(m[0], 'name')) === clave) return resolver(wbPath, rel[attr(m[0], 'r:id')].t); return null; };
  const act = filas.actualizar || {}, quit = filas.quitar || {};
  for (const [clave, cols, vals, k] of [[HOJAS.vistas, COLUMNAS_VISTAS, filas.vistas || [], 'vistas'], [HOJAS.porVer, COLUMNAS_POR_VER, filas.porVer || [], 'porVer']]) {
    const cambios = act[k] || [], quitar = quit[k] || [];
    if (!vals.length && !cambios.length && !quitar.length) continue;
    const ruta = hoja(clave);
    if (!ruta || !porNombre.has(ruta)) throw new Error(`No encuentro la pestaña «${clave}» en el Excel guardado.`);
    const i = porNombre.get(ruta);
    let xml = await textoDe(ents[i]);
    if (cambios.length || quitar.length) xml = editarFilas(xml, shared, cols, cambios, quitar);
    if (vals.length) xml = anadirFilas(xml, shared, cols, vals);
    ents[i] = reemplazar(ents[i], xml);
  }
  if (!/fullCalcOnLoad="1"/.test(wb)) {
    const nuevo = /<calcPr\b/.test(wb) ? wb.replace(/<calcPr\b/, '<calcPr fullCalcOnLoad="1"') : wb.replace('</workbook>', '<calcPr fullCalcOnLoad="1"/></workbook>');
    ents[porNombre.get(wbPath)] = reemplazar(ents[porNombre.get(wbPath)], nuevo);
  }
  // Sin calcChain: Excel lo regenera (evita avisos de «contenido ilegible» con fórmulas nuevas).
  const cc = porNombre.get('xl/calcChain.xml');
  let lista = ents;
  if (cc != null) {
    lista = ents.filter((e) => e.nombre !== 'xl/calcChain.xml');
    const ct = lista.findIndex((e) => e.nombre === '[Content_Types].xml');
    lista[ct] = reemplazar(lista[ct], (await textoDe(lista[ct])).replace(/<Override[^>]*calcChain[^>]*\/>/, ''));
    const wr = lista.findIndex((e) => e.nombre === 'xl/_rels/workbook.xml.rels');
    lista[wr] = reemplazar(lista[wr], (await textoDe(lista[wr])).replace(/<Relationship[^>]*calcChain[^>]*\/>/, ''));
  }
  return escribirZip(lista);
}

/** Entrada añadida (anadidas.js) → valores por columna para el Excel. */
export function valoresExcel(a) {
  const nota = 'Añadida desde la app con datos de TMDB.' + (a.lista === 'vista' ? ' Género por completar; episodios y horas estimados con TMDB.' : '');
  if (a.lista === 'porver') return { serie: a.serie, plataforma: a.plataforma === '?' ? '' : a.plataforma, temporadas: a.total ?? '', notas: nota, pais: a.pais, tmdb: a.tmdbId };
  return {
    serie: a.serie, plataforma: a.plataforma === '?' ? '' : a.plataforma, vistas: a.vistas, total: a.total,
    terminada: a.terminada === 'si' ? 'Sí' : 'En emisión', notas: nota, episodios: a.episodios, horas: a.horas, pais: a.pais, tmdb: a.tmdbId,
  };
}
