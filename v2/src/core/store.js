// Persistencia local (en el propio móvil). Guarda el último Excel cargado ya convertido a JSON.
import { cargarExcel, VERSION_MODELO } from './model.js';

const CLAVE = 'misSeries.datos.v2'; // distinta de la v1: ambas pueden convivir en el mismo dominio

export function guardarLocal(datos) {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); return true; } catch { return false; }
}
export function leerLocal() {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    return d && d.version === VERSION_MODELO ? d : null;
  } catch { return null; }
}
export function borrarLocal() { try { localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } }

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
  const datos = await cargarExcel(await file.arrayBuffer(), opciones);
  datos.fuente.archivo = file.name;
  guardarLocal(datos);
  return datos;
}
