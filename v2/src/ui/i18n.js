// Textos de la interfaz en 5 idiomas. Solo se traduce la app: los títulos, categorías y notas
// salen tal cual del Excel. Los géneros (9 fijos) y los países (vía Intl) sí se traducen.

export const IDIOMAS = [['es', 'Español'], ['en', 'English'], ['tr', 'Türkçe'], ['it', 'Italiano'], ['fr', 'Français']];

// Sustantivos con plural: [singular, plural]
const W = {
  es: { serie: ['serie', 'series'], temporada: ['temporada', 'temporadas'], pais: ['país', 'países'], hora: ['hora', 'horas'], resultado: ['resultado', 'resultados'], aviso: ['aviso', 'avisos'] },
  en: { serie: ['show', 'shows'], temporada: ['season', 'seasons'], pais: ['country', 'countries'], hora: ['hour', 'hours'], resultado: ['result', 'results'], aviso: ['warning', 'warnings'] },
  tr: { serie: ['dizi', 'dizi'], temporada: ['sezon', 'sezon'], pais: ['ülke', 'ülke'], hora: ['saat', 'saat'], resultado: ['sonuç', 'sonuç'], aviso: ['uyarı', 'uyarı'] },
  it: { serie: ['serie', 'serie'], temporada: ['stagione', 'stagioni'], pais: ['paese', 'paesi'], hora: ['ora', 'ore'], resultado: ['risultato', 'risultati'], aviso: ['avviso', 'avvisi'] },
  fr: { serie: ['série', 'séries'], temporada: ['saison', 'saisons'], pais: ['pays', 'pays'], hora: ['heure', 'heures'], resultado: ['résultat', 'résultats'], aviso: ['avertissement', 'avertissements'] },
};

export const GENERO_TXT = {
  es: { 'Action & Adventure': 'Acción y aventura', 'Animation': 'Animación', 'Comedy': 'Comedia', 'Crime': 'Crimen', 'Documentary': 'Documental', 'Drama': 'Drama', 'Family': 'Familia', 'Kids': 'Infantil', 'Mystery': 'Misterio', 'News': 'Noticias', 'Reality': 'Reality', 'Sci-Fi & Fantasy': 'Ciencia ficción y fantasía', 'Soap': 'Telenovela', 'Talk': 'Entrevistas', 'War & Politics': 'Bélica y política', 'Western': 'Western' },
  en: { 'Thriller': 'Thriller', 'Drama': 'Drama', 'Ciencia ficción': 'Sci-fi', 'Comedia': 'Comedy', 'Crimen / Policíaca': 'Crime', 'Superhéroes': 'Superhero', 'Fantasía': 'Fantasy', 'Acción': 'Action', 'Otros': 'Other' },
  tr: { 'Thriller': 'Gerilim', 'Drama': 'Dram', 'Ciencia ficción': 'Bilim kurgu', 'Comedia': 'Komedi', 'Crimen / Policíaca': 'Suç / Polisiye', 'Superhéroes': 'Süper kahraman', 'Fantasía': 'Fantastik', 'Acción': 'Aksiyon', 'Otros': 'Diğer' , 'Action & Adventure': 'Aksiyon ve macera', 'Animation': 'Animasyon', 'Comedy': 'Komedi', 'Crime': 'Suç', 'Documentary': 'Belgesel', 'Drama': 'Dram', 'Family': 'Aile', 'Kids': 'Çocuk', 'Mystery': 'Gizem', 'News': 'Haber', 'Reality': 'Realite', 'Sci-Fi & Fantasy': 'Bilim kurgu ve fantastik', 'Soap': 'Pembe dizi', 'Talk': 'Talk şov', 'War & Politics': 'Savaş ve politika', 'Western': 'Western' },
  it: { 'Thriller': 'Thriller', 'Drama': 'Drammatico', 'Ciencia ficción': 'Fantascienza', 'Comedia': 'Commedia', 'Crimen / Policíaca': 'Crime / Poliziesco', 'Superhéroes': 'Supereroi', 'Fantasía': 'Fantasy', 'Acción': 'Azione', 'Otros': 'Altro' , 'Action & Adventure': 'Azione e avventura', 'Animation': 'Animazione', 'Comedy': 'Commedia', 'Crime': 'Crime', 'Documentary': 'Documentario', 'Drama': 'Dramma', 'Family': 'Famiglia', 'Kids': 'Bambini', 'Mystery': 'Mistero', 'News': 'Notizie', 'Reality': 'Reality', 'Sci-Fi & Fantasy': 'Fantascienza e fantasy', 'Soap': 'Soap', 'Talk': 'Talk show', 'War & Politics': 'Guerra e politica', 'Western': 'Western' },
  fr: { 'Thriller': 'Thriller', 'Drama': 'Drame', 'Ciencia ficción': 'Science-fiction', 'Comedia': 'Comédie', 'Crimen / Policíaca': 'Policier', 'Superhéroes': 'Super-héros', 'Fantasía': 'Fantasy', 'Acción': 'Action', 'Otros': 'Autres' , 'Action & Adventure': 'Action et aventure', 'Animation': 'Animation', 'Comedy': 'Comédie', 'Crime': 'Crime', 'Documentary': 'Documentaire', 'Drama': 'Drame', 'Family': 'Familial', 'Kids': 'Enfants', 'Mystery': 'Mystère', 'News': 'Actualités', 'Reality': 'Téléréalité', 'Sci-Fi & Fantasy': 'Science-fiction et fantastique', 'Soap': 'Feuilleton', 'Talk': 'Talk-show', 'War & Politics': 'Guerre et politique', 'Western': 'Western' },
};

// País tal como está en el Excel → código ISO (para traducir el nombre con Intl.DisplayNames).
export const ISO = { 'EE. UU.': 'US', 'Reino Unido': 'GB', 'Alemania': 'DE', 'Suecia': 'SE', 'España': 'ES', 'Francia': 'FR', 'Australia': 'AU',
  'Noruega': 'NO', 'Islandia': 'IS', 'Dinamarca': 'DK', 'Italia': 'IT', 'Bélgica': 'BE', 'Japón': 'JP', 'Corea del Sur': 'KR', 'Canadá': 'CA',
  'Brasil': 'BR', 'Israel': 'IL', 'Polonia': 'PL', 'Rusia': 'RU', 'Turquía': 'TR', 'Argentina': 'AR', 'México': 'MX', 'Países Bajos': 'NL',
  'Irlanda': 'IE', 'Finlandia': 'FI', 'India': 'IN', 'China': 'CN', 'Colombia': 'CO', 'Chile': 'CL', 'Austria': 'AT', 'Suiza': 'CH', 'Portugal': 'PT', 'Nueva Zelanda': 'NZ', 'Sudáfrica': 'ZA' };

const T = {
  es: {
    markT: 'Marcar hasta la T{n}', tapT: 'Toca una temporada para marcarla como vista.', tapPV: 'Toca una temporada cuando empieces a verla: la serie pasará a Vistas.', undoT: 'Deshacer', backPV: 'Devolver a Por ver', movedV: 'Pasada a Vistas', markedT: 'Vista hasta la T{n}', nMarked: '{s} con temporadas marcadas', xMoved: 'Pasada de Por ver a Vistas en la app (episodios y horas estimados con TMDB).', xMarked: 'Temporadas vistas {a} → {b} marcadas en la app (episodios y horas ajustados con TMDB).',
    addSerie: 'Añadir serie', add: 'Añadir', close: 'Cerrar', tmdbRes: 'Resultados de TMDB', searchHint: 'Busca por título original o en inglés', inVistas: 'En Vistas', inPorVer: 'En Por ver', results: 'Resultados', howMany: '¿Cuántas temporadas has visto?', addV: 'Añadir a Vistas', addP: 'Añadir a Por ver', addedV: 'Añadida a Vistas', addedP: 'Añadida a Por ver', addedApp: 'Añadida en la app', remove: 'Quitar de la app', dl: 'Descargar Excel actualizado', nAdded: '{s} añadidas desde la app', dlNeedExcel: 'Vuelve a cargar tu Excel una vez (Actualizar Excel) para poder descargarlo con las series nuevas.', dlDone: 'Excel descargado. Las series nuevas ya forman parte de él.', start: 'Empezar sin Excel', startHint: 'También puedes empezar de cero: añade series buscándolas en TMDB y descarga tu Excel cuando quieras.', noExcel: 'Sin Excel (empezaste desde la app)', firstAdd: 'Añade tu primera serie.', firstAddSub: 'Búscala en TMDB y elige si ya la has visto o la tienes pendiente.', searching: 'Buscando…', noRes: 'Sin resultados en TMDB.', netErr: 'No hay conexión con TMDB.',
    syncing: 'Actualizando con TMDB…', syncErr: '{n} series no se pudieron actualizar (¿sin conexión?). Se reintentará.', hTmdb: '{e} episodios × {m} min de media (TMDB)', NEWSEASON: 'TEMPORADA {n} · ESTRENO', NEXTEP: 'PRÓXIMO: T{t} E{e}', WHERE: 'DÓNDE VERLA EN {p}', noStream: 'Ahora mismo no está en ninguna plataforma de suscripción.', jw: 'Disponibilidad: JustWatch, vía TMDB.', totDiff: 'Tu Excel dice {x}; TMDB tiene {y} estrenadas.', platDiff: 'Tu Excel dice {x}; ahora está en {y}.', aprox: 'Coincidencia aproximada: «{n}» ({a}). Si no es esta serie, pon su id de TMDB en una columna «TMDB» del Excel.', fromTmdb: 'Temporadas, géneros y plataformas: TMDB.', seeTmdb: 'Ver en TMDB', noTmdb: 'No encontrada en TMDB: datos solo del Excel.', upcoming: 'Próximos estrenos', sN: 'Temporada {n}', sEp: 'T{t} · E{e}', hTmdbShort: 'duración real de TMDB', tmdbStats: 'Temporadas, géneros, plataformas y horas que faltan: TMDB.', tmdbAbout: 'Fichas de las series (temporadas, estado, géneros, duración y próximos estrenos) de TMDB. Disponibilidad por país de JustWatch, vía TMDB.', tmdbOff: 'Desactivado: solo datos del Excel.', tmdbState: '{n} de {t} series encontradas', tmdbWhen: 'actualizado el {d}', tmdbNever: 'Sin actualizar todavía.', tmdbH: 'Datos automáticos', tmdbAuto: 'Completar con TMDB', tmdbCountry: 'País de las plataformas', tmdbNow: 'Actualizar ahora', tmdbMiss: '{s} sin encontrar en TMDB: se quedan con los datos del Excel.', tmdbWhat: 'Cambia el total de temporadas, si terminó, la plataforma y los géneros por los de TMDB. Tus temporadas vistas, notas y horas vistas no se tocan. Tu Excel no se modifica.',
    tFav: 'Favoritas', fav: 'Favorita', tAband: 'Abandonadas', ABANDONED: 'ABANDONADA', abandAt: 'Abandonada en la T{n}', sAband: 'abandonadas', without: 'sin {x}', tapHelp: 'Toca una vez para incluir y dos para excluir', byHours: ', las más cortas de terminar primero', hLeftCard: 'para ponerte al día', hEst: 'Estimado: tus horas por temporada × temporadas que faltan', hLeftT: 'te faltan', hDays: '≈ {n} días', hEstShort: 'estimado',
    look: 'Apariencia', auto: 'Auto', light: 'Claro', dark: 'Oscuro', preview: 'ASÍ SE VERÁ', langNote: 'Solo cambia la app. Los nombres, categorías y notas de tu Excel se quedan como están.', watched: 'vistas', toWatch: 'por ver', warnT: 'Avisos del Excel', wPlat: '{s} sin plataforma en Italia', wTerm: '{s} sin saber si terminaron', wTermSub: 'Columna «¿Terminada?» con «?»', otherWarn: 'Otros avisos', version: 'Mis series · versión 2.3',
    brand: 'MIS SERIES', w1: 'Tu cinemateca,', w2: 'en el bolsillo.', wtxt: 'Carga tu Excel «Mis series» para empezar. Los datos se quedan solo en este dispositivo.',
    loadExcel: 'Cargar Excel', readErr: 'No he podido leer el Excel: {e}', search: 'Buscar', settings: 'Ajustes',
    cont: 'SIGUE CON', nextS: 'Te falta la T{n}', leftS: 'Te faltan {n} temporadas', most: 'Lo que más te falta', byGenre: 'Explora por género',
    world: 'Vuelta al mundo', worldSub: 'Series vistas por país de origen', pile: '{n} en la pila', tonightQ: '¿Qué ves esta noche?',
    library: 'Biblioteca', filters: 'Filtros', searchAmong: 'Busca entre {n} series', tFaltan: 'Te faltan', tAldia: 'Al día', tCompleta: 'Completas', tAll: 'Todas', tConfirm: 'Confirmar',
    rmFilters: 'Quitar filtros', mostFirst: ', las que más te faltan primero', noMatch: 'Ninguna serie con estos filtros.',
    filter: 'Filtrar', clear: 'Limpiar', GENRE: 'GÉNERO', PLATFORM: 'PLATAFORMA', COUNTRY: 'PAÍS DE ORIGEN', moreC: '+{n} países', less: 'Ver menos', seeRes: 'Ver {r}',
    unconf: 'Sin confirmar', notFound: 'No encuentro esa serie.', back: 'Volver', TOWATCH: 'POR VER', ENDED: 'TERMINADA', ONAIR: 'EN EMISIÓN', AIRUNK: 'EMISIÓN SIN CONFIRMAR',
    seasonsH: 'Temporadas', toWatchS: '{s} por ver', left1: 'Te falta 1', leftN: 'Te faltan {n}', toConfirm: 'Por confirmar', eCompleta: 'Completa', eAldia: 'Al día',
    episodes: 'episodios', hours: 'horas', origin: 'origen', NOTE: 'NOTA', verified: 'Verificado', PRIORITY: 'PRIORIDAD', moreGP: 'Más {g} de {p}', moreG: 'Más {g}',
    tvmaze: 'Episodios y horas: TVmaze.', inExcel: 'En tu Excel: {h}, fila {f}.',
    pileH: 'La pila', pileEmpty: 'Tu lista «Por ver» está vacía.', pileSub: '{s} por ver · {t}', TONIGHT: '¿QUÉ VEO ESTA NOCHE?', noShort: 'No hay series cortas en la pila.', another: 'Otra', shortOnly: 'Solo cortas',
    numbers: 'Números', EQUALS: 'EQUIVALE A', days: 'días sin parar viendo series.', pct: 'de tus temporadas<br>ya están vistas', seenN: '{n} vistas', leftN2: '{n} te faltan',
    STATE: 'ESTADO DE TUS {n} SERIES', sCompleta: 'completas', sAldia: 'al día', sFaltan: 'con pendientes', andConfirm: 'Y {s} por confirmar.', measure: 'Medir por',
    mSeries: 'Series', mTemp: 'Temp.', mEp: 'Episodios', mH: 'Horas', genreMap: 'Tu mapa de géneros', platforms: 'Plataformas', fromWhere: 'De dónde vienen', andMore: 'Y {p} más',
    tvmazeLong: 'Episodios y horas de TVmaze. En series de cadenas de EE. UU. cuenta 60 min por episodio con anuncios, así que las horas están algo infladas.',
    language: 'Idioma', yourData: 'Tus datos', readOn: 'leído el {d}', bundled: 'copia incluida en la app', update: 'Actualizar Excel', forget: 'Olvidar datos',
    warnings: '{a} en el Excel', noWarn: 'Sin avisos: el Excel cumple las reglas de datos.', onlyApp: 'Solo se traduce la app: los títulos, categorías y notas salen tal cual de tu Excel.',
    nExplore: 'Explorar', nLibrary: 'Biblioteca', nPile: 'Por ver', nNumbers: 'Números',
  },
  en: {
    markT: 'Mark up to S{n}', tapT: 'Tap a season to mark it as watched.', tapPV: 'Tap a season when you start watching: the show moves to Watched.', undoT: 'Undo', backPV: 'Back to To watch', movedV: 'Moved to Watched', markedT: 'Watched up to S{n}', nMarked: '{s} with marked seasons', xMoved: 'Pasada de Por ver a Vistas en la app (episodios y horas estimados con TMDB).', xMarked: 'Temporadas vistas {a} → {b} marcadas en la app (episodios y horas ajustados con TMDB).',
    addSerie: 'Add show', add: 'Add', close: 'Close', tmdbRes: 'Results from TMDB', searchHint: 'Search by original or English title', inVistas: 'In Watched', inPorVer: 'In To watch', results: 'Results', howMany: 'How many seasons have you watched?', addV: 'Add to Watched', addP: 'Add to To watch', addedV: 'Added to Watched', addedP: 'Added to To watch', addedApp: 'Added in the app', remove: 'Remove from the app', dl: 'Download updated Excel', nAdded: '{s} added from the app', dlNeedExcel: 'Load your Excel once more (Update Excel) so it can be downloaded with the new shows.', dlDone: 'Excel downloaded. The new shows are now part of it.', start: 'Start without Excel', startHint: 'You can also start from scratch: add shows by searching TMDB and download your Excel whenever you like.', noExcel: 'No Excel (started in the app)', firstAdd: 'Add your first show.', firstAddSub: 'Find it on TMDB and choose whether you have watched it or want to.', searching: 'Searching…', noRes: 'No results on TMDB.', netErr: 'Cannot reach TMDB.',
    syncing: 'Updating from TMDB…', syncErr: '{n} shows could not be updated (offline?). Will retry.', hTmdb: '{e} episodes × {m} min average (TMDB)', NEWSEASON: 'SEASON {n} · PREMIERE', NEXTEP: 'NEXT: S{t} E{e}', WHERE: 'WHERE TO WATCH IN {p}', noStream: 'Not on any subscription platform right now.', jw: 'Availability: JustWatch, via TMDB.', totDiff: 'Your Excel says {x}; TMDB has {y} aired.', platDiff: 'Your Excel says {x}; it is now on {y}.', aprox: 'Approximate match: “{n}” ({a}). If it is not this show, put its TMDB id in a “TMDB” column in the Excel.', fromTmdb: 'Seasons, genres and platforms: TMDB.', seeTmdb: 'See on TMDB', noTmdb: 'Not found on TMDB: Excel data only.', upcoming: 'Coming up', sN: 'Season {n}', sEp: 'S{t} · E{e}', hTmdbShort: 'real TMDB runtimes', tmdbStats: 'Seasons, genres, platforms and hours left: TMDB.', tmdbAbout: 'Show details (seasons, status, genres, runtime and upcoming premieres) from TMDB. Availability by country from JustWatch, via TMDB.', tmdbOff: 'Off: Excel data only.', tmdbState: '{n} of {t} shows found', tmdbWhen: 'updated {d}', tmdbNever: 'Not updated yet.', tmdbH: 'Automatic data', tmdbAuto: 'Fill in from TMDB', tmdbCountry: 'Platforms country', tmdbNow: 'Update now', tmdbMiss: '{s} not found on TMDB: they keep the Excel data.', tmdbWhat: 'Replaces total seasons, ended status, platform and genres with TMDB data. Your watched seasons, notes and hours are untouched. Your Excel is not modified.',
    tFav: 'Favourites', fav: 'Favourite', tAband: 'Dropped', ABANDONED: 'DROPPED', abandAt: 'Dropped at S{n}', sAband: 'dropped', without: 'not {x}', tapHelp: 'Tap once to include, twice to exclude', byHours: ', quickest to finish first', hLeftCard: 'to catch up', hEst: 'Estimate: your hours per season × seasons left', hLeftT: 'left to watch', hDays: '≈ {n} days', hEstShort: 'estimate',
    look: 'Appearance', auto: 'Auto', light: 'Light', dark: 'Dark', preview: 'PREVIEW', langNote: 'Only the app changes. Titles, categories and notes from your Excel stay as they are.', watched: 'watched', toWatch: 'to watch', warnT: 'Excel warnings', wPlat: '{s} with no platform in Italy', wTerm: '{s} not known to have ended', wTermSub: '“¿Terminada?” column set to “?”', otherWarn: 'Other warnings', version: 'Mis series · version 2.3',
    brand: 'MY SHOWS', w1: 'Your film library,', w2: 'in your pocket.', wtxt: 'Load your «Mis series» Excel to start. Your data stays on this device only.',
    loadExcel: 'Load Excel', readErr: 'Could not read the Excel: {e}', search: 'Search', settings: 'Settings',
    cont: 'CONTINUE WITH', nextS: 'Season {n} left', leftS: '{n} seasons left', most: 'Most left to watch', byGenre: 'Explore by genre',
    world: 'Around the world', worldSub: 'Shows watched by country of origin', pile: '{n} in the pile', tonightQ: 'What are you watching tonight?',
    library: 'Library', filters: 'Filters', searchAmong: 'Search {n} shows', tFaltan: 'Behind', tAldia: 'Up to date', tCompleta: 'Finished', tAll: 'All', tConfirm: 'To confirm',
    rmFilters: 'Clear filters', mostFirst: ', most behind first', noMatch: 'No shows match these filters.',
    filter: 'Filter', clear: 'Clear', GENRE: 'GENRE', PLATFORM: 'PLATFORM', COUNTRY: 'COUNTRY OF ORIGIN', moreC: '+{n} countries', less: 'Show less', seeRes: 'See {r}',
    unconf: 'Unconfirmed', notFound: 'Show not found.', back: 'Back', TOWATCH: 'TO WATCH', ENDED: 'ENDED', ONAIR: 'ON AIR', AIRUNK: 'STATUS UNCONFIRMED',
    seasonsH: 'Seasons', toWatchS: '{s} to watch', left1: '1 left', leftN: '{n} left', toConfirm: 'To confirm', eCompleta: 'Finished', eAldia: 'Up to date',
    episodes: 'episodes', hours: 'hours', origin: 'origin', NOTE: 'NOTE', verified: 'Verified', PRIORITY: 'PRIORITY', moreGP: 'More {g} from {p}', moreG: 'More {g}',
    tvmaze: 'Episodes and hours: TVmaze.', inExcel: 'In your Excel: {h}, row {f}.',
    pileH: 'The pile', pileEmpty: 'Your «To watch» list is empty.', pileSub: '{s} to watch · {t}', TONIGHT: 'WHAT SHOULD I WATCH TONIGHT?', noShort: 'No short shows in the pile.', another: 'Another', shortOnly: 'Short only',
    numbers: 'Numbers', EQUALS: "THAT'S", days: 'days of non-stop TV.', pct: 'of your seasons<br>already watched', seenN: '{n} watched', leftN2: '{n} left',
    STATE: 'STATUS OF YOUR {n} SHOWS', sCompleta: 'finished', sAldia: 'up to date', sFaltan: 'behind', andConfirm: 'Plus {s} to confirm.', measure: 'Measure by',
    mSeries: 'Shows', mTemp: 'Seasons', mEp: 'Episodes', mH: 'Hours', genreMap: 'Your genre map', platforms: 'Platforms', fromWhere: 'Where they come from', andMore: 'And {p} more',
    tvmazeLong: 'Episodes and hours from TVmaze. For US network shows it counts 60 min per episode including ads, so hours are slightly inflated.',
    language: 'Language', yourData: 'Your data', readOn: 'read on {d}', bundled: 'copy bundled with the app', update: 'Update Excel', forget: 'Forget data',
    warnings: '{a} in the Excel', noWarn: 'No warnings: the Excel follows the data rules.', onlyApp: 'Only the app is translated: titles, categories and notes stay as in your Excel.',
    nExplore: 'Explore', nLibrary: 'Library', nPile: 'To watch', nNumbers: 'Numbers',
  },
  tr: {
    markT: '{n}. sezona kadar işaretle', tapT: 'İzlendi olarak işaretlemek için bir sezona dokun.', tapPV: 'İzlemeye başlayınca bir sezona dokun: dizi İzlenenlere geçer.', undoT: 'Geri al', backPV: 'İzleneceklere geri al', movedV: 'İzlenenlere taşındı', markedT: '{n}. sezona kadar izlendi', nMarked: 'sezonu işaretlenen {s}', xMoved: 'Pasada de Por ver a Vistas en la app (episodios y horas estimados con TMDB).', xMarked: 'Temporadas vistas {a} → {b} marcadas en la app (episodios y horas ajustados con TMDB).',
    addSerie: 'Dizi ekle', add: 'Ekle', close: 'Kapat', tmdbRes: 'TMDB sonuçları', searchHint: 'Orijinal ya da İngilizce adla ara', inVistas: 'İzlenenlerde', inPorVer: 'İzlenecekte', results: 'Sonuçlar', howMany: 'Kaç sezon izledin?', addV: 'İzlenenlere ekle', addP: 'İzleneceklere ekle', addedV: 'İzlenenlere eklendi', addedP: 'İzleneceklere eklendi', addedApp: 'Uygulamada eklendi', remove: 'Uygulamadan kaldır', dl: 'Güncel Excel’i indir', nAdded: 'Uygulamadan eklenen {s}', dlNeedExcel: 'Yeni dizilerle indirebilmek için Excel’ini bir kez daha yükle (Excel’i güncelle).', dlDone: 'Excel indirildi. Yeni diziler artık içinde.', start: 'Excel olmadan başla', startHint: 'Sıfırdan da başlayabilirsin: dizileri TMDB’de arayıp ekle, Excel’ini istediğin zaman indir.', noExcel: 'Excel yok (uygulamada başladın)', firstAdd: 'İlk diziyi ekle.', firstAddSub: 'TMDB’de bul ve izledin mi, izleyecek misin seç.', searching: 'Aranıyor…', noRes: 'TMDB’de sonuç yok.', netErr: 'TMDB’ye bağlanılamıyor.',
    syncing: 'TMDB’den güncelleniyor…', syncErr: '{n} dizi güncellenemedi (bağlantı yok mu?). Tekrar denenecek.', hTmdb: '{e} bölüm × ortalama {m} dk (TMDB)', NEWSEASON: '{n}. SEZON · PRÖMİYER', NEXTEP: 'SIRADAKİ: S{t} B{e}', WHERE: '{p} İÇİNDE NEREDE İZLENİR', noStream: 'Şu anda hiçbir abonelik platformunda yok.', jw: 'Erişilebilirlik: JustWatch, TMDB üzerinden.', totDiff: 'Excel’de {x}; TMDB’de {y} sezon yayınlandı.', platDiff: 'Excel’de {x}; şimdi {y} üzerinde.', aprox: 'Yaklaşık eşleşme: «{n}» ({a}). Bu dizi değilse Excel’de «TMDB» sütununa TMDB id’sini yaz.', fromTmdb: 'Sezonlar, türler ve platformlar: TMDB.', seeTmdb: 'TMDB’de gör', noTmdb: 'TMDB’de bulunamadı: yalnızca Excel verisi.', upcoming: 'Yakında', sN: '{n}. sezon', sEp: 'S{t} · B{e}', hTmdbShort: 'TMDB gerçek süreleri', tmdbStats: 'Sezonlar, türler, platformlar ve kalan saatler: TMDB.', tmdbAbout: 'Dizi bilgileri (sezonlar, durum, türler, süre ve yakında çıkacaklar) TMDB’den. Ülkeye göre erişilebilirlik JustWatch’tan, TMDB üzerinden.', tmdbOff: 'Kapalı: yalnızca Excel verisi.', tmdbState: '{t} diziden {n} tanesi bulundu', tmdbWhen: '{d} güncellendi', tmdbNever: 'Henüz güncellenmedi.', tmdbH: 'Otomatik veriler', tmdbAuto: 'TMDB ile tamamla', tmdbCountry: 'Platform ülkesi', tmdbNow: 'Şimdi güncelle', tmdbMiss: '{s} TMDB’de bulunamadı: Excel verisi kalır.', tmdbWhat: 'Toplam sezon, bitip bitmediği, platform ve türleri TMDB verisiyle değiştirir. İzlediğin sezonlar, notlar ve saatler değişmez. Excel dosyan değişmez.',
    tFav: 'Favoriler', fav: 'Favori', tAband: 'Bırakılanlar', ABANDONED: 'BIRAKILDI', abandAt: '{n}. sezonda bırakıldı', sAband: 'bırakıldı', without: '{x} hariç', tapHelp: 'Dahil etmek için bir, hariç tutmak için iki kez dokun', byHours: ', en kısa sürede bitecekler önce', hLeftCard: 'yetişmek için', hEst: 'Tahmin: sezon başına saatlerin × kalan sezonlar', hLeftT: 'kaldı', hDays: '≈ {n} gün', hEstShort: 'tahmini',
    look: 'Görünüm', auto: 'Otomatik', light: 'Açık', dark: 'Koyu', preview: 'ÖNİZLEME', langNote: 'Sadece uygulama değişir. Excel’deki adlar, kategoriler ve notlar olduğu gibi kalır.', watched: 'izlendi', toWatch: 'izlenecek', warnT: 'Excel uyarıları', wPlat: 'İtalya’da platformu olmayan {s}', wTerm: 'Bitip bitmediği bilinmeyen {s}', wTermSub: '“¿Terminada?” sütununda “?”', otherWarn: 'Diğer uyarılar', version: 'Mis series · sürüm 2.3',
    brand: 'DİZİLERİM', w1: 'Cep sinematekin,', w2: 'hep yanında.', wtxt: 'Başlamak için «Mis series» Excel dosyanı yükle. Veriler yalnızca bu cihazda kalır.',
    loadExcel: 'Excel yükle', readErr: 'Excel okunamadı: {e}', search: 'Ara', settings: 'Ayarlar',
    cont: 'DEVAM ET', nextS: '{n}. sezon kaldı', leftS: '{n} sezon kaldı', most: 'En çok eksiğin olanlar', byGenre: 'Türe göre keşfet',
    world: 'Dünya turu', worldSub: 'Yapım ülkesine göre izlenen diziler', pile: 'Listede {n} dizi', tonightQ: 'Bu akşam ne izliyorsun?',
    library: 'Kitaplık', filters: 'Filtreler', searchAmong: '{n} dizi içinde ara', tFaltan: 'Eksik', tAldia: 'Güncel', tCompleta: 'Bitenler', tAll: 'Tümü', tConfirm: 'Doğrulanacak',
    rmFilters: 'Filtreleri kaldır', mostFirst: ', en çok eksik olanlar önce', noMatch: 'Bu filtrelere uyan dizi yok.',
    filter: 'Filtrele', clear: 'Temizle', GENRE: 'TÜR', PLATFORM: 'PLATFORM', COUNTRY: 'YAPIM ÜLKESİ', moreC: '+{n} ülke', less: 'Daha az', seeRes: '{r} göster',
    unconf: 'Belirsiz', notFound: 'Dizi bulunamadı.', back: 'Geri', TOWATCH: 'İZLENECEK', ENDED: 'BİTTİ', ONAIR: 'YAYINDA', AIRUNK: 'YAYIN DURUMU BELİRSİZ',
    seasonsH: 'Sezonlar', toWatchS: '{s} izlenecek', left1: '1 kaldı', leftN: '{n} kaldı', toConfirm: 'Doğrulanacak', eCompleta: 'Bitti', eAldia: 'Güncel',
    episodes: 'bölüm', hours: 'saat', origin: 'ülke', NOTE: 'NOT', verified: 'Doğrulandı', PRIORITY: 'ÖNCELİK', moreGP: 'Daha fazla {g} · {p}', moreG: 'Daha fazla {g}',
    tvmaze: 'Bölüm ve saatler: TVmaze.', inExcel: 'Excel’de: {h}, satır {f}.',
    pileH: 'Liste', pileEmpty: 'İzleme listen boş.', pileSub: '{s} izlenecek · {t}', TONIGHT: 'BU AKŞAM NE İZLESEM?', noShort: 'Listede kısa dizi yok.', another: 'Başka', shortOnly: 'Sadece kısalar',
    numbers: 'Rakamlar', EQUALS: 'TAM TAMINA', days: 'gün aralıksız dizi izlemek.', pct: 'sezonlarının<br>izlendi', seenN: '{n} izlendi', leftN2: '{n} kaldı',
    STATE: '{n} DİZİNİN DURUMU', sCompleta: 'bitti', sAldia: 'güncel', sFaltan: 'eksik', andConfirm: 'Ayrıca {s} doğrulanacak.', measure: 'Ölçüt',
    mSeries: 'Dizi', mTemp: 'Sezon', mEp: 'Bölüm', mH: 'Saat', genreMap: 'Tür haritan', platforms: 'Platformlar', fromWhere: 'Nereden geliyorlar', andMore: 'Ve {p} daha',
    tvmazeLong: 'Bölüm ve saatler TVmaze’den. ABD kanallarının dizilerinde reklamlarla bölüm başına 60 dk sayılır, bu yüzden saatler biraz fazladır.',
    language: 'Dil', yourData: 'Verilerin', readOn: '{d} tarihinde okundu', bundled: 'uygulamaya dahil kopya', update: 'Excel’i güncelle', forget: 'Verileri unut',
    warnings: 'Excel’de {a}', noWarn: 'Uyarı yok: Excel veri kurallarına uyuyor.', onlyApp: 'Yalnızca uygulama çevrilir: dizi adları, kategoriler ve notlar Excel’deki gibi kalır.',
    nExplore: 'Keşfet', nLibrary: 'Kitaplık', nPile: 'İzlenecek', nNumbers: 'Rakamlar',
  },
  it: {
    markT: 'Segna fino alla S{n}', tapT: 'Tocca una stagione per segnarla come vista.', tapPV: 'Tocca una stagione quando inizi a vederla: la serie passa a Viste.', undoT: 'Annulla', backPV: 'Rimetti in Da vedere', movedV: 'Spostata in Viste', markedT: 'Vista fino alla S{n}', nMarked: '{s} con stagioni segnate', xMoved: 'Pasada de Por ver a Vistas en la app (episodios y horas estimados con TMDB).', xMarked: 'Temporadas vistas {a} → {b} marcadas en la app (episodios y horas ajustados con TMDB).',
    addSerie: 'Aggiungi serie', add: 'Aggiungi', close: 'Chiudi', tmdbRes: 'Risultati di TMDB', searchHint: 'Cerca per titolo originale o inglese', inVistas: 'In Viste', inPorVer: 'In Da vedere', results: 'Risultati', howMany: 'Quante stagioni hai visto?', addV: 'Aggiungi a Viste', addP: 'Aggiungi a Da vedere', addedV: 'Aggiunta a Viste', addedP: 'Aggiunta a Da vedere', addedApp: 'Aggiunta nell’app', remove: 'Togli dall’app', dl: 'Scarica Excel aggiornato', nAdded: '{s} aggiunte dall’app', dlNeedExcel: 'Ricarica il tuo Excel una volta (Aggiorna Excel) per poterlo scaricare con le serie nuove.', dlDone: 'Excel scaricato. Le serie nuove ora ne fanno parte.', start: 'Inizia senza Excel', startHint: 'Puoi anche partire da zero: aggiungi serie cercandole su TMDB e scarica il tuo Excel quando vuoi.', noExcel: 'Senza Excel (iniziato dall’app)', firstAdd: 'Aggiungi la tua prima serie.', firstAddSub: 'Cercala su TMDB e scegli se l’hai già vista o è da vedere.', searching: 'Ricerca…', noRes: 'Nessun risultato su TMDB.', netErr: 'Nessuna connessione con TMDB.',
    syncing: 'Aggiornamento da TMDB…', syncErr: '{n} serie non aggiornate (senza connessione?). Riproverò.', hTmdb: '{e} episodi × {m} min di media (TMDB)', NEWSEASON: 'STAGIONE {n} · DEBUTTO', NEXTEP: 'PROSSIMO: S{t} E{e}', WHERE: 'DOVE VEDERLA IN {p}', noStream: 'Al momento non è su nessuna piattaforma in abbonamento.', jw: 'Disponibilità: JustWatch, tramite TMDB.', totDiff: 'Il tuo Excel dice {x}; TMDB ne ha {y} uscite.', platDiff: 'Il tuo Excel dice {x}; ora è su {y}.', aprox: 'Corrispondenza approssimativa: «{n}» ({a}). Se non è questa serie, metti il suo id TMDB in una colonna «TMDB» dell’Excel.', fromTmdb: 'Stagioni, generi e piattaforme: TMDB.', seeTmdb: 'Vedi su TMDB', noTmdb: 'Non trovata su TMDB: solo dati dell’Excel.', upcoming: 'Prossime uscite', sN: 'Stagione {n}', sEp: 'S{t} · E{e}', hTmdbShort: 'durata reale da TMDB', tmdbStats: 'Stagioni, generi, piattaforme e ore mancanti: TMDB.', tmdbAbout: 'Schede delle serie (stagioni, stato, generi, durata e prossime uscite) da TMDB. Disponibilità per paese da JustWatch, tramite TMDB.', tmdbOff: 'Disattivato: solo dati dell’Excel.', tmdbState: '{n} di {t} serie trovate', tmdbWhen: 'aggiornato il {d}', tmdbNever: 'Non ancora aggiornato.', tmdbH: 'Dati automatici', tmdbAuto: 'Completa con TMDB', tmdbCountry: 'Paese delle piattaforme', tmdbNow: 'Aggiorna ora', tmdbMiss: '{s} non trovate su TMDB: restano con i dati dell’Excel.', tmdbWhat: 'Sostituisce totale stagioni, se è conclusa, piattaforma e generi con quelli di TMDB. Le stagioni viste, le note e le ore viste non cambiano. Il tuo Excel non viene modificato.',
    tFav: 'Preferite', fav: 'Preferita', tAband: 'Abbandonate', ABANDONED: 'ABBANDONATA', abandAt: 'Abbandonata alla S{n}', sAband: 'abbandonate', without: 'senza {x}', tapHelp: 'Tocca una volta per includere e due per escludere', byHours: ', prima le più veloci da finire', hLeftCard: 'per metterti in pari', hEst: 'Stima: le tue ore per stagione × stagioni mancanti', hLeftT: 'ti mancano', hDays: '≈ {n} giorni', hEstShort: 'stima',
    look: 'Aspetto', auto: 'Auto', light: 'Chiaro', dark: 'Scuro', preview: 'ANTEPRIMA', langNote: 'Cambia solo l’app. Titoli, categorie e note del tuo Excel restano come sono.', watched: 'viste', toWatch: 'da vedere', warnT: 'Avvisi dell’Excel', wPlat: '{s} senza piattaforma in Italia', wTerm: '{s} senza sapere se sono finite', wTermSub: 'Colonna «¿Terminada?» con «?»', otherWarn: 'Altri avvisi', version: 'Mis series · versione 2.3',
    brand: 'LE MIE SERIE', w1: 'La tua cineteca,', w2: 'in tasca.', wtxt: 'Carica il tuo Excel «Mis series» per iniziare. I dati restano solo su questo dispositivo.',
    loadExcel: 'Carica Excel', readErr: 'Non sono riuscito a leggere l’Excel: {e}', search: 'Cerca', settings: 'Impostazioni',
    cont: 'CONTINUA CON', nextS: 'Ti manca la S{n}', leftS: 'Ti mancano {n} stagioni', most: 'Quello che ti manca di più', byGenre: 'Esplora per genere',
    world: 'Giro del mondo', worldSub: 'Serie viste per paese d’origine', pile: '{n} in pila', tonightQ: 'Cosa guardi stasera?',
    library: 'Libreria', filters: 'Filtri', searchAmong: 'Cerca tra {n} serie', tFaltan: 'Ti mancano', tAldia: 'In pari', tCompleta: 'Complete', tAll: 'Tutte', tConfirm: 'Da confermare',
    rmFilters: 'Togli i filtri', mostFirst: ', prima quelle a cui manca di più', noMatch: 'Nessuna serie con questi filtri.',
    filter: 'Filtra', clear: 'Azzera', GENRE: 'GENERE', PLATFORM: 'PIATTAFORMA', COUNTRY: 'PAESE D’ORIGINE', moreC: '+{n} paesi', less: 'Mostra meno', seeRes: 'Vedi {r}',
    unconf: 'Non confermata', notFound: 'Serie non trovata.', back: 'Indietro', TOWATCH: 'DA VEDERE', ENDED: 'CONCLUSA', ONAIR: 'IN CORSO', AIRUNK: 'STATO DA CONFERMARE',
    seasonsH: 'Stagioni', toWatchS: '{s} da vedere', left1: 'Ti manca 1', leftN: 'Ti mancano {n}', toConfirm: 'Da confermare', eCompleta: 'Completa', eAldia: 'In pari',
    episodes: 'episodi', hours: 'ore', origin: 'origine', NOTE: 'NOTA', verified: 'Verificato', PRIORITY: 'PRIORITÀ', moreGP: 'Altro {g} · {p}', moreG: 'Altro {g}',
    tvmaze: 'Episodi e ore: TVmaze.', inExcel: 'Nel tuo Excel: {h}, riga {f}.',
    pileH: 'La pila', pileEmpty: 'La tua lista «Da vedere» è vuota.', pileSub: '{s} da vedere · {t}', TONIGHT: 'COSA GUARDO STASERA?', noShort: 'Nessuna serie breve in pila.', another: 'Un’altra', shortOnly: 'Solo brevi',
    numbers: 'Numeri', EQUALS: 'EQUIVALE A', days: 'giorni di serie senza sosta.', pct: 'delle tue stagioni<br>sono già viste', seenN: '{n} viste', leftN2: '{n} ti mancano',
    STATE: 'STATO DELLE TUE {n} SERIE', sCompleta: 'complete', sAldia: 'in pari', sFaltan: 'con arretrati', andConfirm: 'E {s} da confermare.', measure: 'Misura per',
    mSeries: 'Serie', mTemp: 'Stag.', mEp: 'Episodi', mH: 'Ore', genreMap: 'La tua mappa dei generi', platforms: 'Piattaforme', fromWhere: 'Da dove vengono', andMore: 'E altri {p}',
    tvmazeLong: 'Episodi e ore da TVmaze. Per le serie delle reti USA conta 60 min a episodio con la pubblicità, quindi le ore sono un po’ gonfiate.',
    language: 'Lingua', yourData: 'I tuoi dati', readOn: 'letto il {d}', bundled: 'copia inclusa nell’app', update: 'Aggiorna Excel', forget: 'Dimentica i dati',
    warnings: '{a} nell’Excel', noWarn: 'Nessun avviso: l’Excel rispetta le regole dei dati.', onlyApp: 'Si traduce solo l’app: titoli, categorie e note restano come nel tuo Excel.',
    nExplore: 'Esplora', nLibrary: 'Libreria', nPile: 'Da vedere', nNumbers: 'Numeri',
  },
  fr: {
    markT: 'Marquer jusqu’à la S{n}', tapT: 'Touche une saison pour la marquer comme vue.', tapPV: 'Touche une saison quand tu commences : la série passe dans Vues.', undoT: 'Annuler', backPV: 'Remettre dans À voir', movedV: 'Passée dans Vues', markedT: 'Vue jusqu’à la S{n}', nMarked: '{s} avec saisons marquées', xMoved: 'Pasada de Por ver a Vistas en la app (episodios y horas estimados con TMDB).', xMarked: 'Temporadas vistas {a} → {b} marcadas en la app (episodios y horas ajustados con TMDB).',
    addSerie: 'Ajouter une série', add: 'Ajouter', close: 'Fermer', tmdbRes: 'Résultats TMDB', searchHint: 'Cherche par titre original ou anglais', inVistas: 'Dans Vues', inPorVer: 'Dans À voir', results: 'Résultats', howMany: 'Combien de saisons as-tu vues ?', addV: 'Ajouter à Vues', addP: 'Ajouter à À voir', addedV: 'Ajoutée à Vues', addedP: 'Ajoutée à À voir', addedApp: 'Ajoutée dans l’app', remove: 'Retirer de l’app', dl: 'Télécharger l’Excel à jour', nAdded: '{s} ajoutées depuis l’app', dlNeedExcel: 'Recharge ton Excel une fois (Mettre à jour l’Excel) pour le télécharger avec les nouvelles séries.', dlDone: 'Excel téléchargé. Les nouvelles séries en font maintenant partie.', start: 'Commencer sans Excel', startHint: 'Tu peux aussi partir de zéro : ajoute des séries en les cherchant sur TMDB et télécharge ton Excel quand tu veux.', noExcel: 'Sans Excel (commencé dans l’app)', firstAdd: 'Ajoute ta première série.', firstAddSub: 'Trouve-la sur TMDB et choisis si tu l’as vue ou si elle est à voir.', searching: 'Recherche…', noRes: 'Aucun résultat sur TMDB.', netErr: 'Pas de connexion à TMDB.',
    syncing: 'Mise à jour depuis TMDB…', syncErr: '{n} séries non mises à jour (hors ligne ?). Nouvel essai plus tard.', hTmdb: '{e} épisodes × {m} min en moyenne (TMDB)', NEWSEASON: 'SAISON {n} · PREMIÈRE', NEXTEP: 'PROCHAIN : S{t} É{e}', WHERE: 'OÙ LA VOIR EN {p}', noStream: 'Sur aucune plateforme par abonnement pour l’instant.', jw: 'Disponibilité : JustWatch, via TMDB.', totDiff: 'Ton Excel indique {x} ; TMDB en a {y} diffusées.', platDiff: 'Ton Excel indique {x} ; elle est maintenant sur {y}.', aprox: 'Correspondance approximative : « {n} » ({a}). Si ce n’est pas cette série, mets son id TMDB dans une colonne « TMDB » de l’Excel.', fromTmdb: 'Saisons, genres et plateformes : TMDB.', seeTmdb: 'Voir sur TMDB', noTmdb: 'Introuvable sur TMDB : données de l’Excel seulement.', upcoming: 'Prochaines sorties', sN: 'Saison {n}', sEp: 'S{t} · É{e}', hTmdbShort: 'durées réelles TMDB', tmdbStats: 'Saisons, genres, plateformes et heures restantes : TMDB.', tmdbAbout: 'Fiches des séries (saisons, statut, genres, durée et prochaines sorties) de TMDB. Disponibilité par pays de JustWatch, via TMDB.', tmdbOff: 'Désactivé : données de l’Excel seulement.', tmdbState: '{n} séries trouvées sur {t}', tmdbWhen: 'mis à jour le {d}', tmdbNever: 'Pas encore mis à jour.', tmdbH: 'Données automatiques', tmdbAuto: 'Compléter avec TMDB', tmdbCountry: 'Pays des plateformes', tmdbNow: 'Mettre à jour', tmdbMiss: '{s} introuvables sur TMDB : elles gardent les données de l’Excel.', tmdbWhat: 'Remplace le total de saisons, le statut, la plateforme et les genres par ceux de TMDB. Tes saisons vues, notes et heures ne changent pas. Ton Excel n’est pas modifié.',
    tFav: 'Favorites', fav: 'Favorite', tAband: 'Abandonnées', ABANDONED: 'ABANDONNÉE', abandAt: 'Abandonnée à la S{n}', sAband: 'abandonnées', without: 'sans {x}', tapHelp: 'Touchez une fois pour inclure, deux fois pour exclure', byHours: ', les plus rapides à finir d’abord', hLeftCard: 'pour vous mettre à jour', hEst: 'Estimation : vos heures par saison × saisons restantes', hLeftT: 'il vous reste', hDays: '≈ {n} jours', hEstShort: 'estimation',
    look: 'Apparence', auto: 'Auto', light: 'Clair', dark: 'Sombre', preview: 'APERÇU', langNote: 'Seule l’app change. Les titres, catégories et notes de ton Excel restent tels quels.', watched: 'vues', toWatch: 'à voir', warnT: 'Alertes de l’Excel', wPlat: '{s} sans plateforme en Italie', wTerm: '{s} dont on ignore si elles sont finies', wTermSub: 'Colonne « ¿Terminada? » à « ? »', otherWarn: 'Autres alertes', version: 'Mis series · version 2.3',
    brand: 'MES SÉRIES', w1: 'Ta cinémathèque,', w2: 'dans la poche.', wtxt: 'Charge ton Excel «Mis series» pour commencer. Les données restent uniquement sur cet appareil.',
    loadExcel: 'Charger l’Excel', readErr: 'Impossible de lire l’Excel : {e}', search: 'Rechercher', settings: 'Réglages',
    cont: 'REPRENDS', nextS: 'Il te manque la S{n}', leftS: 'Il te manque {n} saisons', most: 'Ce qu’il te reste le plus', byGenre: 'Explore par genre',
    world: 'Tour du monde', worldSub: 'Séries vues par pays d’origine', pile: '{n} dans la pile', tonightQ: 'Que regardes-tu ce soir ?',
    library: 'Bibliothèque', filters: 'Filtres', searchAmong: 'Cherche parmi {n} séries', tFaltan: 'À rattraper', tAldia: 'À jour', tCompleta: 'Terminées', tAll: 'Toutes', tConfirm: 'À confirmer',
    rmFilters: 'Retirer les filtres', mostFirst: ', les plus en retard d’abord', noMatch: 'Aucune série avec ces filtres.',
    filter: 'Filtrer', clear: 'Effacer', GENRE: 'GENRE', PLATFORM: 'PLATEFORME', COUNTRY: 'PAYS D’ORIGINE', moreC: '+{n} pays', less: 'Voir moins', seeRes: 'Voir {r}',
    unconf: 'Non confirmée', notFound: 'Série introuvable.', back: 'Retour', TOWATCH: 'À VOIR', ENDED: 'TERMINÉE', ONAIR: 'EN COURS', AIRUNK: 'DIFFUSION À CONFIRMER',
    seasonsH: 'Saisons', toWatchS: '{s} à voir', left1: 'Il t’en manque 1', leftN: 'Il t’en manque {n}', toConfirm: 'À confirmer', eCompleta: 'Terminée', eAldia: 'À jour',
    episodes: 'épisodes', hours: 'heures', origin: 'origine', NOTE: 'NOTE', verified: 'Vérifié', PRIORITY: 'PRIORITÉ', moreGP: 'Plus de {g} · {p}', moreG: 'Plus de {g}',
    tvmaze: 'Épisodes et heures : TVmaze.', inExcel: 'Dans ton Excel : {h}, ligne {f}.',
    pileH: 'La pile', pileEmpty: 'Ta liste «À voir» est vide.', pileSub: '{s} à voir · {t}', TONIGHT: 'QUE REGARDER CE SOIR ?', noShort: 'Aucune série courte dans la pile.', another: 'Une autre', shortOnly: 'Courtes seulement',
    numbers: 'Chiffres', EQUALS: 'ÇA FAIT', days: 'jours de séries sans arrêt.', pct: 'de tes saisons<br>sont déjà vues', seenN: '{n} vues', leftN2: '{n} à rattraper',
    STATE: 'ÉTAT DE TES {n} SÉRIES', sCompleta: 'terminées', sAldia: 'à jour', sFaltan: 'à rattraper', andConfirm: 'Et {s} à confirmer.', measure: 'Mesurer par',
    mSeries: 'Séries', mTemp: 'Saisons', mEp: 'Épisodes', mH: 'Heures', genreMap: 'Ta carte des genres', platforms: 'Plateformes', fromWhere: 'D’où elles viennent', andMore: 'Et {p} de plus',
    tvmazeLong: 'Épisodes et heures de TVmaze. Pour les séries des chaînes américaines, il compte 60 min par épisode avec la pub : les heures sont un peu gonflées.',
    language: 'Langue', yourData: 'Tes données', readOn: 'lu le {d}', bundled: 'copie incluse dans l’app', update: 'Mettre à jour l’Excel', forget: 'Oublier les données',
    warnings: '{a} dans l’Excel', noWarn: 'Aucun avertissement : l’Excel respecte les règles.', onlyApp: 'Seule l’app est traduite : titres, catégories et notes restent comme dans ton Excel.',
    nExplore: 'Explorer', nLibrary: 'Bibliothèque', nPile: 'À voir', nNumbers: 'Chiffres',
  },
};

const CLAVE = 'misSeries.idioma';
function inicial() {
  try { const g = localStorage.getItem(CLAVE); if (g && T[g]) return g; } catch { /* sin almacenamiento */ }
  const nav = (navigator.languages || [navigator.language || 'es']).map((l) => l.slice(0, 2).toLowerCase());
  return nav.find((l) => T[l]) || 'es';
}
export let lang = inicial();
export function setLang(l) {
  if (!T[l]) return;
  lang = l;
  try { localStorage.setItem(CLAVE, l); } catch { /* sin almacenamiento */ }
  document.documentElement.lang = l;
}
document.documentElement.lang = lang;

/** Texto traducido con sustituciones {x}. Si falta en el idioma, cae al español. */
export function t(k, vars = {}) {
  const s = T[lang][k] ?? T.es[k] ?? k;
  return s.replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? '');
}

// Números: separadores según idioma; miles agrupados también con 4 cifras (4.232), como en el diseño.
const SEP = { es: ['.', ','], it: ['.', ','], tr: ['.', ','], fr: [' ', ','], en: [',', '.'] };
export function fmt(n) {
  if (n == null) return '—';
  const [mil, dec] = SEP[lang];
  const [i, d] = String(Math.round(n * 10) / 10).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, mil) + (d ? dec + d : '');
}
/** «211 series», «1 temporada»… */
export const p = (n, palabra) => `${fmt(n)} ${W[lang][palabra][n === 1 ? 0 : 1]}`;

export const genero = (g) => GENERO_TXT[lang][g] || g;
let dn = null, dnLang = null;
export function pais(nombre) {
  const iso = ISO[nombre];
  if (!iso || lang === 'es') return nombre;
  try {
    if (dnLang !== lang) { dn = new Intl.DisplayNames([lang], { type: 'region' }); dnLang = lang; }
    return dn.of(iso) || nombre;
  } catch { return nombre; }
}
/** Código corto para las tarjetas de país. */
export function codigoPais(nombre) {
  const iso = ISO[nombre];
  if (!iso) return nombre ? nombre.slice(0, 3).toUpperCase() : '—';
  if (iso === 'US') return lang === 'es' ? 'EEUU' : lang === 'fr' ? 'USA' : lang === 'it' ? 'USA' : lang === 'tr' ? 'ABD' : 'US';
  if (iso === 'GB') return 'UK';
  return iso;
}
export const fechaCorta = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric' });
export const fecha = (iso) => new Date(iso).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' });
