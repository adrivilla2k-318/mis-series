// Uso: npm test   (o XLSX="/ruta/Mis series.xlsx" npm test)
// Tu Excel personal no se sube al repositorio: sin él, las pruebas se omiten.
import { test } from 'node:test';
import { access } from 'node:fs/promises';
const RUTA = process.env.XLSX || new URL('../../Mis series.xlsx', import.meta.url);
if (await access(RUTA).then(() => true, () => false)) await import('./excel-suite.mjs');
else test('pruebas omitidas: falta el Excel (XLSX=/ruta/al/archivo.xlsx)', { skip: true }, () => {});
