// Genera data/snapshot.json (copia incluida en la app) a partir del Excel.
// Uso: node tools/snapshot.mjs ["/ruta/Mis series.xlsx"]
import { readFile, writeFile } from 'node:fs/promises';
import { cargarExcel } from '../src/core/index.js';
const ruta = process.argv[2] || new URL('../../Mis series.xlsx', import.meta.url);
const datos = await cargarExcel(await readFile(ruta));
datos.fuente.archivo = 'Mis series.xlsx';
await writeFile(new URL('../data/snapshot.json', import.meta.url), JSON.stringify(datos));
console.log(`snapshot: ${datos.vistas.length} vistas, ${datos.porVer.length} por ver, ${datos.avisos.length} avisos`);
