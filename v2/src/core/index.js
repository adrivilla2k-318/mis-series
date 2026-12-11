// API pública del núcleo de datos. La UI solo debería importar desde aquí.
export { cargarExcel, construirDatos, calcularEstado, separarTitulo, VERSION_MODELO } from './model.js';
export { readXlsx } from './xlsx-reader.js';
export { filtrar, facetas, buscarPorId, todas, codigoEstado } from './query.js';
export { calcularStats, METRICAS } from './stats.js';
export { PLATAFORMAS, GENEROS, ESTADOS, norm } from './schema.js';
export { guardarLocal, leerLocal, borrarLocal, cargarInicial, importarArchivo } from './store.js';
export { aplicarTmdb, actualizarTmdb, necesitaActualizar, leerCache, guardarCache, borrarCache, GENEROS_TMDB, ORDEN_GENEROS_TMDB } from './tmdb.js';
