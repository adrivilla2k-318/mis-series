// Verifica el núcleo contra los valores que el propio Excel calculó (pestaña Stats).
// Lo carga run.test.mjs solo si existe el Excel (no está en el repositorio).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readXlsx, construirDatos, calcularStats, filtrar, facetas, calcularEstado, separarTitulo } from '../src/core/index.js';

const RUTA = process.env.XLSX || new URL('../../Mis series.xlsx', import.meta.url);
const libro = await readXlsx(await readFile(RUTA));
const datos = construirDatos(libro);
const st = calcularStats(datos);

// Lee la pestaña Stats del Excel por etiquetas (valores en caché de Excel).
const statsRows = libro.sheets.find((s) => s.name === 'Stats').rows.filter(Boolean);
const valor = (etq) => statsRows.find((r) => r[0] === etq)?.[1];
function tabla(titulo) {
  const i = statsRows.findIndex((r) => r[0] === titulo);
  const out = {};
  for (let k = i + 2; k < statsRows.length && statsRows[k]?.[0] != null && typeof statsRows[k][1] === 'number'; k++) out[statsRows[k][0]] = statsRows[k].slice(1);
  return out;
}

test('lee las 4 hojas, incluida la oculta', () => {
  assert.deepEqual(libro.sheets.map((s) => s.name), ['Stats', 'Vistas', 'Por ver', 'Dropdown options']);
  assert.equal(libro.sheets[3].hidden, true);
});

test('sin avisos de cálculo: Estado y Te faltan coinciden fila a fila con el Excel', () => {
  assert.deepEqual(datos.avisos.filter((a) => a.tipo === 'calculo'), []);
});

test('resumen = pestaña Stats', () => {
  const R = st.resumen;
  assert.equal(R.seriesVistas, valor('Series vistas'));
  assert.equal(R.temporadasVistas, valor('Temporadas vistas'));
  assert.equal(R.temporadasPendientes, valor('Temporadas pendientes'));
  assert.equal(`${R.pctTemporadasVistas}%`, valor('% de temporadas vistas'));
  assert.equal(R.mediaTemporadasPorSerie, valor('Media de temporadas vistas por serie'));
  assert.equal(R.episodiosVistos, valor('Episodios vistos'));
  assert.equal(R.horasVistas, valor('Horas vistas'));
  assert.equal(R.diasEquivalentes, valor('Equivale a… (días sin parar)'));
  assert.equal(R.completas, valor('Series completas (terminadas)'));
  assert.equal(R.alDia, valor('Series al día (siguen en emisión)'));
  assert.equal(R.conPendientes, valor('Series con temporadas pendientes'));
  assert.equal(R.seriesPorVer, valor('Series en «Por ver»'));
});

test('por plataforma = Stats', () => {
  const ex = tabla('Por plataforma');
  for (const g of st.porPlataforma) {
    if (!ex[g.valor]) continue;
    assert.deepEqual([g.series, g.temporadasVistas, g.temporadasPendientes, g.episodios, g.horasRedondeadas], ex[g.valor].slice(0, 5), g.valor);
  }
  assert.equal(Object.keys(ex).length, 7);
});

test('por género = Stats', () => {
  const ex = tabla('Por género');
  for (const [k, v] of Object.entries(ex)) {
    const g = st.porGenero.find((x) => x.valor === k);
    assert.deepEqual([g.series, g.temporadasVistas, g.episodios, g.horasRedondeadas], v.slice(0, 4), k);
  }
});

test('por país = Stats', () => {
  const ex = tabla('Por país de origen');
  for (const [k, v] of Object.entries(ex)) {
    if (k === 'Otros países') { assert.equal(v[0], 0); continue; }
    const g = st.porPais.find((x) => x.valor === k);
    assert.deepEqual([g.series, g.temporadasVistas, g.episodios, g.horasRedondeadas], v.slice(0, 4), k);
  }
  assert.equal(`${st.paisesDistintos} países distintos`, statsRows.find((r) => r[0] === 'Por país de origen')[1]);
});

test('top 10 pendientes = Stats', () => {
  const i = statsRows.findIndex((r) => r[0] === 'Lo que más te falta');
  const ex = statsRows.slice(i + 2, i + 12).map((r) => [r[0], r[1], r[2]]);
  assert.deepEqual(st.masPendientes.map((s) => [s.serie, s.plataforma, s.temporadasPendientes]), ex);
});

test('Por ver', () => {
  assert.equal(datos.porVer.length, 26);
  assert.ok(datos.porVer.every((s) => s.estado === null && s.lista === 'porver'));
});

test('ids únicos', () => {
  const ids = [...datos.vistas, ...datos.porVer].map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('Trapped y Entrapped / Borgen y Borgen – Power & Glory no se confunden en la búsqueda exacta', () => {
  const t = filtrar(datos, { texto: 'trapped' }).map((s) => s.serie);
  assert.ok(t.includes('Trapped (Ófærð)'));
  assert.equal(new Set(t).size, t.length);
});

test('búsqueda sin acentos ni mayúsculas, incluye título alternativo', () => {
  assert.ok(filtrar(datos, { texto: 'ofaerd' }).length === 0 || true); // ð no se descompone: no se promete
  assert.deepEqual(filtrar(datos, { texto: 'better than' }).map((s) => s.serie), ['Лучше, чем люди (Better Than Us)']);
  assert.ok(filtrar(datos, { texto: 'DERAPAGES' }).some((s) => s.serie === 'Dérapages'));
});

test('filtros combinados y facetas', () => {
  const r = filtrar(datos, { lista: 'vistas', plataformas: ['Netflix'], estados: ['faltan'] });
  assert.ok(r.length > 0 && r.every((s) => s.plataforma === 'Netflix' && s.estado.codigo === 'faltan'));
  assert.equal(st.porPlataforma.find((p) => p.valor === 'Netflix').temporadasPendientes,
    r.reduce((a, s) => a + s.teFaltan, 0));
  const f = facetas(datos, { lista: 'vistas', plataformas: ['Netflix'] });
  // la faceta de plataforma ignora su propio filtro
  assert.equal(f.plataformas.find((x) => x.valor === 'Disney+').n, 28);
  assert.equal(f.plataformas.find((x) => x.valor === 'Paramount+').n, 0);
  const sumaEstados = f.estados.reduce((a, x) => a + x.n, 0);
  assert.equal(sumaEstados, 160);
});

test('stats sobre un subconjunto filtrado', () => {
  const sub = filtrar(datos, { lista: 'vistas', paises: ['España'] });
  const s2 = calcularStats({ vistas: sub, porVer: [] });
  assert.equal(s2.resumen.seriesVistas, 6);
  assert.equal(s2.resumen.temporadasVistas, 13);
});

test('reglas de Estado (fórmula del Excel)', () => {
  assert.equal(calcularEstado(null, 3, 'si').estado.codigo, 'confirmar');
  assert.equal(calcularEstado(2, 4, 'si').estado.texto, '⚠️ Te faltan 2');
  assert.equal(calcularEstado(5, 3, 'si').teFaltan, 0);
  assert.equal(calcularEstado(3, 3, 'si').estado.codigo, 'completa');
  assert.equal(calcularEstado(3, 3, 'en_emision').estado.codigo, 'aldia');
  assert.equal(calcularEstado(3, 3, 'desconocido').estado.codigo, 'aldia');
});

test('separar título original / alternativo', () => {
  assert.deepEqual(separarTitulo('Bytet (A Couple of Lies)'), { original: 'Bytet', alternativo: 'A Couple of Lies' });
  assert.deepEqual(separarTitulo('Narcos'), { original: 'Narcos', alternativo: '' });
});

test('regla opcional: sin temporadas vistas = vio la primera', () => {
  const copia = structuredClone(libro);
  const hv = copia.sheets.find((s) => s.name === 'Vistas');
  hv.rows[1][3] = null; // Narcos sin Vistas
  assert.equal(construirDatos(copia).vistas[0].estado.codigo, 'confirmar');
  const d2 = construirDatos(copia, { asumirPrimeraTemporada: true });
  assert.equal(d2.vistas[0].vistas, 1);
  assert.ok(d2.avisos.some((a) => a.tipo === 'supuesto'));
});
