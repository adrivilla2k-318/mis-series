// API pública del núcleo de datos. La UI solo debería importar desde aquí.
export { cargarExcel, construirDatos, calcularEstado, separarTitulo, VERSION_MODELO } from './model.js';
export { readXlsx } from './xlsx-reader.js';
export { filtrar, facetas, buscarPorId, todas, codigoEstado } from './query.js';
export { calcularStats, METRICAS } from './stats.js';
export { PLATAFORMAS, GENEROS, ESTADOS, norm } from './schema.js';
export { guardarLocal, leerLocal, borrarLocal, cargarInicial, importarArchivo, guardarExcelOriginal, leerExcelOriginal, datosVacios } from './store.js';
export { buscarTmdb, fichaTmdb, imagenTmdb, compactar, plataformaDeProveedor, aplicarTmdb, actualizarTmdb, necesitaActualizar, leerCache, guardarCache, borrarCache, GENEROS_TMDB, ORDEN_GENEROS_TMDB } from './tmdb.js';
export { leerAnadidas, guardarAnadidas, nuevaAnadida, mezclarAnadidas, yaEnExcel, leerCambios, guardarCambios, aplicarCambios, estimarVisto } from './anadidas.js';
export { exportarExcel, valoresExcel } from './xlsx-writer.js';
