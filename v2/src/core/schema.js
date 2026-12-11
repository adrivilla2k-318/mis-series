// Catálogos y reglas fijas del proyecto (ver instrucciones del proyecto).

export const PLATAFORMAS = ['Netflix', 'Disney+', 'Apple TV', 'Prime Video', 'HBO Max', 'Paramount+'];
export const PLATAFORMA_DESCONOCIDA = '?';

export const GENEROS = ['Thriller', 'Drama', 'Ciencia ficción', 'Comedia', 'Crimen / Policíaca',
  'Superhéroes', 'Fantasía', 'Acción', 'Otros'];

/** Estados calculados de una serie vista (mismo orden de prioridad que la fórmula del Excel). */
export const ESTADOS = {
  confirmar: { codigo: 'confirmar', etiqueta: 'Confirmar', icono: '❓' },
  faltan: { codigo: 'faltan', etiqueta: 'Te faltan', icono: '⚠️' },
  completa: { codigo: 'completa', etiqueta: 'Completa', icono: '✅' },
  aldia: { codigo: 'aldia', etiqueta: 'Al día', icono: '✅' },
  abandonada: { codigo: 'abandonada', etiqueta: 'Abandonada', icono: '⏹️' },
};

export const HOJAS = { stats: 'stats', vistas: 'vistas', porVer: 'por ver' };

/**
 * Columnas por clave interna → alias aceptados del encabezado (normalizados con norm()).
 * Se localizan por nombre, no por posición: reordenar columnas en el Excel no rompe nada.
 */
export const COLUMNAS_VISTAS = {
  serie: ['serie'],
  plataforma: ['plataforma (italia)', 'plataforma'],
  categoria: ['categoria'],
  vistas: ['vistas', 'temporadas vistas'],
  total: ['total temp.', 'total temp', 'total temporadas', 'total'],
  teFaltan: ['te faltan'],
  estadoExcel: ['estado'],
  terminada: ['¿terminada?', 'terminada', 'terminada?'],
  notas: ['notas'],
  genero: ['genero'],
  episodios: ['episodios vistos', 'episodios'],
  horas: ['horas vistas', 'horas'],
  pais: ['pais de origen', 'pais'],
  favorita: ['favorita', 'favorito', 'favorite'], // v2, opcional (Sí/No)
  abandonada: ['abandonada', 'abandonado', 'dropped'], // v2, opcional (Sí/No)
  tmdb: ['tmdb', 'tmdb id', 'id tmdb'], // v2, opcional: fuerza la serie de TMDB si la coincidencia automática falla
};
export const OBLIGATORIAS_VISTAS = ['serie', 'vistas', 'total'];

export const COLUMNAS_POR_VER = {
  serie: ['serie'],
  plataforma: ['plataforma (italia)', 'plataforma'],
  categoria: ['categoria'],
  temporadas: ['temporadas', 'total temp.', 'total temporadas'],
  prioridad: ['prioridad'],
  notas: ['notas'],
  pais: ['pais de origen', 'pais'],
  genero: ['genero'], // hoy no existe en Por ver; si se añade, se lee
  favorita: ['favorita', 'favorito', 'favorite'], // v2, opcional (Sí/No)
  tmdb: ['tmdb', 'tmdb id', 'id tmdb'],
};
export const OBLIGATORIAS_POR_VER = ['serie'];

/** Minúsculas, sin acentos ni espacios repetidos. Para comparar textos y encabezados. */
export function norm(s) {
  return String(s ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/\s+/g, ' ').trim();
}
