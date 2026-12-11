// Persistencia local (en el propio móvil). Guarda el último Excel cargado ya convertido a JSON.
import { cargarExcel, VERSION_MODELO } from './model.js';

const CLAVE = 'misSeries.datos.v2'; // distinta de la v1: ambas pueden convivir en el mismo dominio
const CLAVE_XLSX = 'misSeries.excel.v2'; // copia del .xlsx original, para «Descargar Excel actualizado»

const aB64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const deB64 = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
export function guardarExcelOriginal(u8) { try { localStorage.setItem(CLAVE_XLSX, aB64(u8)); return true; } catch { return false; } }
export function leerExcelOriginal() { try { const b = localStorage.getItem(CLAVE_XLSX); return b ? deB64(b) : null; } catch { return null; } }

/** Empezar sin Excel: lista vacía, se irá llenando con series añadidas desde la app. */
export function datosVacios() {
  return { version: VERSION_MODELO, vistas: [], porVer: [], avisos: [], fuente: { hojas: [], cargadoEn: new Date().toISOString(), archivo: null, vacio: true } };
}

export function guardarLocal(datos) {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); return true; } catch { return false; }
}
export function leerLocal() {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    return d && d.version === VERSION_MODELO ? d : null;
  } catch { return null; }
}
export function borrarLocal() { try { localStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE_XLSX); } catch { /* sin almacenamiento */ } }

/**
 * Orden de carga: 1) Excel cargado en este móvil, 2) copia incluida en la app (data/snapshot.json).
 * @returns {Promise<{datos, origen: 'local'|'incluida'|null}>}
 */
export async function cargarInicial(urlSnapshot = 'data/snapshot.json') {
  const local = leerLocal();
  if (local) return { datos: local, origen: 'local' };
  try {
    const r = await fetch(urlSnapshot);
    if (r.ok) return { datos: await r.json(), origen: 'incluida' };
  } catch { /* sin copia incluida */ }
  return { datos: null, origen: null };
}

/** Lee un File (input type=file) y lo guarda como datos actuales. */
export async function importarArchivo(file, opciones) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const datos = await cargarExcel(buf.slice().buffer, opciones);
  datos.fuente.archivo = file.name;
  guardarLocal(datos);
  guardarExcelOriginal(buf);
  return datos;
}
