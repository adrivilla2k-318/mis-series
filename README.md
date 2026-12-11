# Mis series · núcleo de datos

App web personal (móvil) que lee el Excel «Mis series». Este directorio contiene el **núcleo de datos**
(sin dependencias, ES modules, sin paso de compilación) y una **UI provisional** solo para probarlo.
El diseño visual definitivo se decide en el hilo de Diseño.

## Estructura
```
src/core/
  xlsx-reader.js  Lector .xlsx propio (ZIP + XML). Navegador (Safari iOS ≥16.4) y Node ≥18.
  schema.js       Catálogos fijos: plataformas de Italia, 9 géneros, estados, alias de columnas.
  model.js        Excel → modelo normalizado + avisos de calidad de datos.
  query.js        Búsqueda (sin acentos/mayúsculas), filtros combinables, orden, facetas.
  stats.js        Estadísticas calculadas (réplica de la pestaña Stats, mismos redondeos).
  store.js        Persistencia en el móvil (localStorage) y carga inicial.
  index.js        API pública: la UI solo importa de aquí.
data/snapshot.json  Copia de los datos incluida en la app (generada, no editar a mano).
tools/snapshot.mjs  Regenera snapshot.json desde el Excel.
tests/run.test.mjs  Comprueba el núcleo contra los valores que calculó el propio Excel.
index.html          UI provisional de prueba.
```

## Comandos
```
npm test                                  # 16 pruebas (se omiten si no está el Excel); compara con la pestaña Stats
node tools/snapshot.mjs "../Mis series.xlsx"
```

## Modelo de una serie
| Campo | Vistas | Por ver | Origen |
|---|---|---|---|
| id | ✓ | ✓ | slug del nombre (único) |
| lista | 'vista' | 'porver' | pestaña |
| serie / original / alternativo | ✓ | ✓ | «Bytet (A Couple of Lies)» → original «Bytet», alternativo «A Couple of Lies» |
| plataforma, categoria, pais, notas | ✓ | ✓ | columnas del Excel |
| genero | ✓ | vacío (la pestaña no tiene Género) | columna |
| vistas, total | ✓ | total = temporadas | columnas |
| teFaltan, estado | **calculados** | null | réplica de las fórmulas F y G |
| terminada | 'si' / 'en_emision' / 'desconocido' | null | ¿Terminada? normalizada (texto original en terminadaTexto) |
| episodios, horas | ✓ | null | TVmaze (horas infladas en cadenas de EE. UU.) |
| temporadas, prioridad | — | ✓ | columnas |
| origen | ✓ | ✓ | {hoja, fila} para trazar cada dato al Excel |

### Reglas
- Columnas localizadas **por nombre de encabezado**, no por posición.
- `Te faltan` y `Estado` se **recalculan** siempre; si difieren de lo guardado en el Excel se genera un aviso `calculo`.
- Estado (igual que el Excel): ❓ Confirmar si falta Vistas o Total → ⚠️ Te faltan N si N>0 → ✅ Completa si ¿Terminada? = «Sí» → ✅ Al día en cualquier otro caso (incluye «?»).
- Opción `asumirPrimeraTemporada` (regla del proyecto «sin nº de temporadas = solo vi la primera»): desactivada por defecto para coincidir con el Excel; si se activa, se marca como aviso `supuesto`.
- Avisos: columnas que faltan, plataforma fuera de la lista de Italia, género fuera de los 9, Vistas > Total, sin país/género/episodios, duplicados dentro y entre pestañas.
- Estadísticas: nunca escritas a mano; `calcularStats()` admite cualquier subconjunto filtrado.

## Verificación (11/12/2026, Excel de 36,5 KB)
Todas las cifras de la pestaña Stats coinciden exactamente: 211 series, 457 temporadas vistas, 77 pendientes (86 %),
5.248 episodios, 4.232 h (176 días), 142 completas / 34 al día / 35 con pendientes, 26 por ver; desglose por
plataforma, género y los 22 países; top 10 de pendientes en el mismo orden. 0 avisos.

## Versión para otra persona (sin tus datos)
La copia incluida es opcional: si `data/snapshot.json` no existe, la app arranca vacía y pide «Cargar Excel».
Para dar la app a otra persona, publica los mismos archivos **sin** `data/snapshot.json`. Funciona con la
plantilla en blanco de `compartir/` (probado: 0 series, sin errores) y con una rellena.
El botón «Olvidar el Excel cargado» solo aparece tras cargar un Excel y vuelve a la copia incluida (o a vacío si no la hay).

## Publicación (GitHub Pages)
La app se sirve desde la raíz de la rama `main` (Settings → Pages → Deploy from a branch → `main` / root).
El repositorio es público pero **no contiene datos**: `data/` y `*.xlsx` están en `.gitignore`.
La app arranca vacía; la primera vez se toca «Cargar Excel» y los datos quedan solo en ese móvil (localStorage).
En cada publicación, sube la versión de `CACHE` en `sw.js` para que el móvil descargue la versión nueva.
