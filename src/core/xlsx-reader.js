// Lector .xlsx mínimo, sin dependencias. Funciona en navegador (Safari iOS 16.4+)
// y en Node 18+. Solo lee: nombres de hoja, estado (oculta) y valores de celda
// (para fórmulas, el último valor calculado que guardó Excel).

const td = new TextDecoder('utf-8');

/** Descomprime una entrada ZIP (store o deflate). */
async function inflateRaw(bytes) {
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Lee el directorio central del ZIP y devuelve {nombre: Uint8Array}. */
async function unzip(buf) {
  const u8 = new Uint8Array(buf);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('No es un archivo .xlsx válido (ZIP sin directorio central).');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const files = {};
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('ZIP dañado.');
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    const lho = dv.getUint32(p + 42, true);
    const name = td.decode(u8.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + xlen + clen;
    const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
    const data = u8.subarray(start, start + csize);
    if (method !== 0 && method !== 8) throw new Error(`Compresión ZIP no soportada (${method}) en ${name}`);
    files[name] = { method, data };
  }
  return {
    has: (k) => k in files,
    async text(k) {
      const f = files[k];
      if (!f) return null;
      return td.decode(f.method === 8 ? await inflateRaw(f.data) : f.data);
    },
  };
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
export function decodeXml(s) {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, e) =>
    e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e]);
}
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? decodeXml(m[1]) : null;
};
/** Texto de un <si> o <is>: concatena todos los <t>, ignora fonética (<rPh>). */
function richText(xml) {
  xml = xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
  let out = '';
  for (const m of xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g)) out += m[1] ? decodeXml(m[1]) : '';
  return out;
}
function colIndex(ref) {
  const letters = ref.match(/^[A-Z]+/)[0];
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}
function resolvePath(base, target) {
  if (target.startsWith('/')) return target.slice(1);
  const parts = base.split('/').slice(0, -1);
  for (const seg of target.split('/')) {
    if (seg === '..') parts.pop(); else if (seg !== '.') parts.push(seg);
  }
  return parts.join('/');
}

function parseSheet(xml, shared) {
  const rows = [];
  const sd = xml.match(/<sheetData[^>]*>([\s\S]*)<\/sheetData>/);
  if (!sd) return rows;
  let autoRow = 0;
  for (const rm of sd[1].matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>|<row\b[^>]*\/>/g)) {
    const rAttr = rm[1] ? attr(rm[1], 'r') : null;
    const ri = rAttr ? Number(rAttr) - 1 : autoRow;
    autoRow = ri + 1;
    if (!rm[2]) continue;
    const row = [];
    let autoCol = 0;
    for (const cm of rm[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = attr(cm[1], 'r');
      const ci = ref ? colIndex(ref) : autoCol;
      autoCol = ci + 1;
      const t = attr(cm[1], 't') || 'n';
      const body = cm[2] || '';
      const vm = body.match(/<v>([\s\S]*?)<\/v>/);
      const v = vm ? decodeXml(vm[1]) : null;
      let val = null;
      if (t === 's') val = v == null ? null : shared[Number(v)];
      else if (t === 'inlineStr') { const im = body.match(/<is>([\s\S]*?)<\/is>/); val = im ? richText(im[1]) : null; }
      else if (t === 'str') val = v;
      else if (t === 'b') val = v == null ? null : v === '1';
      else if (t === 'e') val = null; // #N/A, #DIV/0!… → vacío
      else val = v == null || v === '' ? null : Number(v);
      row[ci] = val;
    }
    rows[ri] = row;
  }
  return rows;
}

/**
 * Lee un .xlsx (ArrayBuffer/Uint8Array).
 * @returns {Promise<{sheets: Array<{name:string, hidden:boolean, rows:any[][]}>}>}
 */
export async function readXlsx(buf) {
  const zip = await unzip(buf);
  const wbPath = 'xl/workbook.xml';
  const wb = await zip.text(wbPath);
  if (!wb) throw new Error('El archivo no parece un libro de Excel (.xlsx).');
  const relsXml = (await zip.text('xl/_rels/workbook.xml.rels')) || '';
  const rels = {};
  for (const m of relsXml.matchAll(/<Relationship\b[^>]*>/g)) rels[attr(m[0], 'Id')] = { target: attr(m[0], 'Target'), type: attr(m[0], 'Type') || '' };
  const sstRel = Object.values(rels).find((r) => r.type.endsWith('/sharedStrings'));
  const sstXml = (await zip.text(sstRel ? resolvePath(wbPath, sstRel.target) : 'xl/sharedStrings.xml')) || '';
  const shared = [...sstXml.matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map((m) => (m[1] ? richText(m[1]) : ''));
  const sheets = [];
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const name = attr(m[0], 'name');
    const rid = attr(m[0], 'r:id');
    const state = attr(m[0], 'state');
    const rel = rels[rid];
    if (!rel) continue;
    const xml = await zip.text(resolvePath(wbPath, rel.target));
    sheets.push({ name, hidden: state === 'hidden' || state === 'veryHidden', rows: xml ? parseSheet(xml, shared) : [] });
  }
  return { sheets };
}
