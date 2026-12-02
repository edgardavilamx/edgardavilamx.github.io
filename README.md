# Inteligencia Electoral Aguascalientes 2027 · Bi Noticias

Versión pública y estática del tablero. Funciona en GitHub Pages o en cualquier hosting de archivos estáticos (Netlify, Vercel, un servidor propio). No necesita servidor, base de datos ni compilación.

Corte de datos: **2 de diciembre de 2026**.

## Publicar en GitHub Pages

1. Crea un repositorio, por ejemplo `inteligencia-electoral-2027`, y sube **todo el contenido de esta carpeta** a la raíz, incluido el archivo oculto `.nojekyll`.
2. En el repositorio entra a **Settings → Pages**.
3. En *Source* elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guarda.
4. En uno o dos minutos el sitio queda en `https://<tu-usuario>.github.io/inteligencia-electoral-2027/`.

Para un dominio propio (por ejemplo `elecciones.binoticias.com`), escríbelo en *Settings → Pages → Custom domain* y crea en tu DNS un registro CNAME que apunte a `<tu-usuario>.github.io`.

Para probarlo en tu computadora antes de subirlo, abre una terminal en esta carpeta y ejecuta `python3 -m http.server`, luego visita `http://localhost:8000`. Abrir `index.html` con doble clic no funciona: el navegador bloquea la lectura de los archivos de datos.

## Qué hay en cada carpeta

| Carpeta | Contenido |
|---|---|
| `index.html` | La página: las 13 pestañas del tablero |
| `css/` | `tablero.css` (estilos del tablero) y `base.css` (variables que en Claude aporta la plataforma) |
| `js/` | El código del tablero, uno por sección, más `dash-shim.js` y `assets-map.js` |
| `data/` | Todos los datos: resultados, aspirantes, encuestas, noticias, propuestas, opinión, transparencia |
| `assets/` | Logo, fotos de aspirantes, logotipos de partidos, foto de columnista y el PDF de la respuesta de transparencia |
| `vendor/` | D3 v7.9.2, incluido para no depender de un CDN |

`js/dash-shim.js` es la capa que reemplaza las funciones de Claude (`dash.draw`, `dash.data`, `dash.calc`, `claude.use`): lee los archivos de `data/`, calcula los promedios y dibuja cada sección. Las rutas `/_blob/<id>` del original se redirigen a `assets/`.

## Qué funciona y qué no

Funciona igual que en Claude: todas las pestañas, gráficas, mapa, red de relaciones, fichas de aspirantes, comparador, filtros, propuestas, encuestas con el promedio ponderado (se recalcula con la fecha del día en que se abre), noticias, opinión y transparencia. Se adapta a teléfono y respeta el modo oscuro del sistema.

No incluido, a propósito:

- **Formularios de la redacción** (agregar encuestas, noticias, propuestas, columnas, relaciones, respuestas de transparencia, cambiar fotos). Un sitio estático no puede guardar datos.
- **Actualización automática.** La revisión diaria de noticias sigue escribiendo en el tablero de Claude, no en este sitio.

## Cómo actualizar los datos

Los datos viven en `data/`. Hay dos caminos:

1. **Editar a mano:** abre el archivo en GitHub (por ejemplo `data/bitacora.json` o `data/encuestas.json`), agrega la fila con el mismo formato y guarda. El sitio se actualiza solo en uno o dos minutos.
2. **Exportar de nuevo desde Claude:** pide una nueva exportación del tablero y reemplaza la carpeta `data/` (y `assets/` si hay fotos nuevas).

Formato de una noticia en `bitacora.json`:

```json
{"id":"a2026120201","fecha":"2026-12-02","etiqueta":"Partidos","titulo":"…","detalle":"…","medio":"Bi Noticias","aspirantes":"Nombre completo;Otro nombre","fuente_url":"https://…","imagen":""}
```

Para una foto de nota, copia la imagen a `assets/`, agrégala a `js/assets-map.js` con un id y pon ese id en `imagen`.

## Diferencias con la versión en Claude

- **Encuesta «Participativos» (25 nov 2026) no incluida.** Sus cuatro filas (Martín del Campo 30, Ruvalcaba 25, Muñoz 15, No sabe 30; enlace genérico a participativos.org) parecen una captura de prueba y movían el promedio. Si es real, agrégala a `data/encuestas.json` con su enlace a la publicación.
- **Límites municipales** regenerados desde la misma fuente (INEGI 2022 vía PhantomInsights), simplificados a ~100 m. Pueden diferir en detalle de trazo del mapa original; los municipios y los resultados son los mismos.
- En la ficha de aspirante, la barra superior ya no queda fija al hacer scroll, para no encimarse con las pestañas.

## Pendientes antes de publicar

- Verificar los sitios oficiales de Morena, PT, PRD, PAZ, Somos, PAS, APA y MLA en `data/partidos_2027.csv`.
- Confirmar créditos o permisos de uso de las fotos de aspirantes y de la foto del columnista.
- El PDF de transparencia es una versión pública oficial; revisa que no tenga datos personales sin testar antes de publicarlo.

## Fuentes

Cada fila de datos conserva su enlace al documento original (IEE, INE, Senado, Cámara de Diputados, Plataforma Digital Nacional y medios). La lista completa está en la pestaña Metodología.
