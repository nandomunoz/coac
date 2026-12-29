# ¿Quién canta hoy en el COAC?

Web estática que muestra qué agrupaciones cantan en cada sesión del COAC
(Concurso Oficial de Agrupaciones Carnavalescas de Cádiz), con horario estimado
por agrupación, buscador de autores y enlace al directo.

Vite + React 18 + TypeScript + [Luz](https://github.com/nandomunoz/luz)
(`@luz-ds/*`, sistema de diseño en CSS) + CSS propio. Sin router, sin estado global, sin
backend: todo se sirve estático desde GitHub Pages. Comandos y cambio de fase
(3 pasos): [README.md](README.md). Lo que queda por hacer y lo que se probó y se
descartó: [.claude/plans/PENDIENTE.md](.claude/plans/PENDIENTE.md); el refactor en
curso: [.claude/plans/PLAN-REFACTOR.md](.claude/plans/PLAN-REFACTOR.md). Los planes
ya cumplidos (Luz, optimización, animaciones, SEO) están en la etiqueta
`archivo/pre-refactor`. Los colores se inspiran en el Gran Teatro Falla (fotos en
`.claude/inspiracion-falla/`).

## Verificar un cambio

```bash
pnpm run lint && pnpm run typecheck && pnpm run test && pnpm run build
pnpm run check:contrast && pnpm run lint:luz   # tras tocar estilos (lint:luz lee dist/)
pnpm run check:prerender   # tras el build: lo que Google lee y lo que no puede cambiar por horas
pnpm run test:visual   # si tocas UI: capturas, modos de color y axe
```

`test:visual` falla ante cualquier diferencia visual. Si el cambio de aspecto es
intencionado, `pnpm run test:visual:compare` genera imágenes antes | después |
diferencias en `tests/visual/compare/` para revisarlas a ojo, y luego
`pnpm run test:visual:update`. Las capturas son de Linux y no se ejecutan en CI.

## Reglas

- Todo el texto visible está en español. Los identificadores en inglés, salvo
  los campos del JSON (`modalidad`, `autor`, `nombre`, `ciudad`).
- **No cambies el formato ni el contenido de `src/data/COAC_*.json`** sin que
  te lo pidan: se copian del listado oficial. Si ves algo raro, avisa.
- **Zona horaria**: toda hora de sesión es `SITE.timeZone` (`Europe/Madrid`),
  nunca la del navegador ni la del build. No uses `new Date().getHours()` ni
  similares: usa `domain/schedule.ts`, que recibe `now` como parámetro.
- **Estilos**: Luz + CSS propio, sin Tailwind ni ninguna otra utilidad.
  - Solo clases de los `classes.json` de `@luz-ds/*` (las del selector de modo)
    o propias con prefijo `coac-` (BEM: `coac-session__title`). Nunca inventes
    clases `luz-*`. Las variantes por dato van en atributos (`data-ranking`,
    `data-modalidad`, `data-status`).
  - Colores y tamaños con tokens: `--luz-*` (espacios `--luz-space-*`, texto
    `--luz-text-*`) o `--coac-*` (`src/styles/coac-tokens.css`). Nunca un hex
    suelto en un componente: tiene que funcionar en los tres modos.
  - Los colores de cada modo se definen en `src/styles/theme-coac.css` (tokens
    de Luz) y `coac-tokens.css` (propios), con los mismos selectores de modo.
  - Cada componente importa su `.css` (uno por `.tsx`); el CSS propio no va en
    ningún `@layer`, así gana siempre a Luz.
  - `@luz-ds/*` está fijado a una versión exacta y está en beta: lee su
    CHANGELOG antes de subirla y comprueba las capturas.
- **Modos de color** (claro = fachada del Falla: cal, marino y cobalto; oscuro = azul noche con oro): claro, oscuro y alto contraste (`ThemeModeSwitch`, el
  botón flotante de Luz sobre el menú). Los tres cumplen WCAG AA, sin
  excepciones (lo vigilan `check:contrast`, `src/styles/coac-tokens.test.ts` y
  axe). Al añadir un color, añade su pareja de contraste al test.
- **Sin degradados**: todo color sólido (títulos en tinta, acento de marca
  `--coac-accent` / `--coac-on-header-accent`). Los únicos degradados son
  desvanecidos (`mask-image`, solo transparencia): el del índice de días en
  móvil, que avisa de que hay más, y la base de la fachada de marca de agua de
  la tarjeta de estado, que se funde con su fondo. Los títulos de sección son etiquetas en mayúsculas
  con una línea fina.
- **Movimiento**: todo desplazamiento, escala o recorte va dentro de
  `@media (prefers-reduced-motion: no-preference)`; con «reducir movimiento» solo
  quedan cambios de borde y sombra de 160 ms y el fondo del `::backdrop`. Duraciones,
  desplazamientos y curvas son tokens `--coac-dur-*`, `--coac-shift-*` y
  `--coac-ease-*` (`coac-tokens.css`); nada fuera de la escala. El texto nunca pasa
  por opacidad intermedia ni por una transición de `color` (ni de `background-color`
  si el texto cambia de color con el estado). Solo `src/lib/motion.ts` lanza
  View Transitions o `element.animate`. Lo descartado y por qué:
  [.claude/plans/PENDIENTE.md](.claude/plans/PENDIENTE.md) (el plan completo, en
  `archivo/pre-refactor`); pruebas: `pnpm run test:motion`.
- **Semáforo del ranking**: `top` verde, `ok` amarillo, `standar` neutro (nunca
  rojo: se leería como «malo»). El color no es la única señal: hay una
  leyenda encima del programa y un texto oculto para lectores de pantalla. «EN DIRECTO» es
  siempre rojo de emisión, en pastilla con icono, y se marca con un anillo
  (`coac-live-ring`) en vez de parpadear: un texto que se desvanece pierde
  contraste a media animación. Las modalidades usan azul, violeta, rosa y gris
  pizarra: nada de verdes ni amarillos, que son del semáforo.
- **Scrolls**: la clase `coac-scrollbar` (`global.css`) da la barra fina y
  redondeada, con color por modo (`--coac-scroll-thumb`, 3:1 como mínimo);
  `coac-scrollbar--on-header` es para el panel oscuro. Los iconos son SVG
  (`ui/icons.tsx`), no emojis.
- La app se sirve en la raíz de `https://coac.com.es/` (`base: "/"` en
  `vite.config.ts`): GitHub Pages con dominio propio, publicado por el workflow
  de Deploy (en Settings → Pages, la fuente es «GitHub Actions», no la rama
  `gh-pages`, que es una compilación antigua). Si cambia el dominio, cambia la
  base y las URL de `site.ts`, `robots.txt` y `site.webmanifest`.
- No renombres los ids del DOM (`siteHeader`, `siteMain`, `searchAuthor`,
  `session-present|future|past`, las fechas y los ids de agrupación): son
  anclas del menú y del buscador.
- No dejes dos archivos con el mismo nombre base en `.ts` y `.tsx`: esbuild
  resuelve `.tsx` primero y el build se rompió así.
- El deploy es por GitHub Actions al hacer push a `main`. `pnpm run deploy`
  solo relanza ese workflow (`gh workflow run`); no publica desde la máquina.
  Es cosa del usuario: no lo ejecutes (y `pnpm deploy` sin `run` es otro
  comando de pnpm).
- Si pnpm dice `ERR_PNPM_UNEXPECTED_STORE`, el `node_modules` se instaló con
  otro store: usa `pnpm install` o pasa `--store-dir` al del error.

## Requisitos funcionales

Los cumple la app (`src/app/App.tsx`, que monta `main.tsx`); el HTML estático
del build es la propia app prerenderizada (ver «SEO con prerender»). La app
anterior y los prototipos C y D se borraron: siguen en la etiqueta
`archivo/pre-refactor` (`git checkout archivo/pre-refactor -- <ruta>`). Los
tests visuales de Playwright (`tests/visual/`) siguen escritos para la app
anterior y hay que rehacerlos; los de movimiento (`tests/motion/`) sí prueban
la app. En local, la app está en `localhost:5173/`. El favicon (`public/favicon.*`, iconos) es la
fachada de `FallaLogo` con los colores de la cabecera en modo claro.

- **Estados de sesión**: siempre se distingue a simple vista la sesión de hoy,
  la de mañana, las próximas y las ya celebradas. Orden: hoy, mañana, las
  próximas y, **al final**, las celebradas. «Hoy» y «Mañana» llevan etiqueta
  propia; las celebradas van apagadas (en gris, borde discontinuo, sin
  semáforo) con la etiqueta «Celebrada». El color nunca es la única señal.
- **Quién está actuando**: según la hora estimada (`isLive` de
  `buildSchedule`), en la sesión de hoy cada agrupación es «Ya actuó» (en
  gris), «Actuando ahora» (marco y barra rojos, franja horaria y progreso del
  turno), «A continuación» o pendiente. Un acceso lleva a la que está
  actuando (en móvil, una tira «En directo» bajo la cabecera fija), aunque se
  esté viendo una búsqueda u otro día. Nada parpadea: solo late el punto.
- **Semáforo en las tarjetas**: solo la franja de color del borde, sin el
  texto «Imprescindible» / «Recomendada» a la vista. Ese texto va en una
  leyenda discreta encima del programa y, oculto, para lectores de pantalla.
- **Fases**: preliminares, cuartos, semifinales y final. El pie lista las
  cuatro con sus fechas y su estado (celebrada, en curso, próximamente). La
  portada es siempre la fase de `season.ts`, y el logo y el título de la
  cabecera llevan a ella (y la dejan sin búsqueda ni día elegido). Las fases
  ya celebradas tienen que poder abrirse desde el pie; falta decidir cómo
  (hoy se archivan en ramas).
- **Cabecera fija solo en móvil**, con el logo, el título, la fase y «Buscar».
  En escritorio, la columna izquierda fija hace ese papel.
- **Pie**: las fases, el botón del modo de color (claro, oscuro y alto
  contraste), «Quiénes somos» y «Privacidad», la promesa «Gratis y sin
  publicidad» (en tarjeta, con enlace al repo), el aviso de web no oficial y, lo
  último, los créditos (Luz, autor, MIT), que dejan libre el hueco del botón del
  modo de color. La nota de horas estimadas no va en el pie: va bajo el
  programa, antes de «Imprime tu horario», a la derecha y en cursiva.
- **Favoritas**: la estrella de cada tarjeta guarda la agrupación en `localStorage`
  (`coac-favorites`, lista de ids; `hooks/useFavorites.ts`, solo en el navegador). El
  acceso «Favoritas» abre un modal (`dialogs/favorites/`) con sus datos, la hora
  estimada y una cuenta atrás hasta su turno (primero la que actúa, luego las que
  faltan y al final las que ya actuaron; lógica en `domain/favorites.ts`). En el
  prerender no hay ninguna. Los ids dependen del año y del autor: las guardadas que
  no cantan en la fase se ofrecen para quitar.
- **Privacidad**: la web no usa cookies y su único recurso de terceros es Cloudflare
  Web Analytics (`ANALYTICS` en `site.ts`; `vite-plugin-seo.ts` lo mete al final del
  `<body>` solo en el build de producción, no en desarrollo ni en `e2e`). No guarda nada
  en el navegador, así que no se pide consentimiento. Una franja fina y discreta abajo del todo (sin
  bloquear, se cierra con «Lo entiendo») lo cuenta una vez y enlaza a la página de privacidad (modal en `#privacidad`,
  se puede enlazar y «Atrás» la cierra). Los dos textos se escriben para que
  los entienda cualquiera, de 15 a 90 años: frases cortas y sin tecnicismos.
  Si se añade algo que guarde o envíe datos (otras estadísticas, un vídeo embebido,
  una fuente de un CDN), se actualiza la página y `PRIVACY_VERSION`, y el
  aviso vuelve a salir.

## Modelo de datos

`src/data/COAC_<año>_<FASE>.json`: fechas de sesión `dd/mm/yyyy` →
agrupaciones **en orden de actuación**.

```json
{
  "30/01/2026": [
    {
      "ranking": "top | ok | standar",
      "modalidad": "CORO | COMPARSA | CHIRIGOTA | CUARTETO",
      "nombre": "Nombre de la agrupación",
      "autor": "Autores",
      "2025": "Agrupación del año anterior (o 'Nueva agrupación')",
      "ciudad": "Cádiz"
    }
  ]
}
```

- La clave del año anterior cambia cada año (`SEASON.previousYear`).
- Las fechas de cada sesión no se declaran en ningún otro sitio.
- Los datos solo entran en la app por `domain/loadSessions.ts` (tipado + ids).
  `domain/validate.ts` los valida en el build y en los tests;
  `src/data/coac-session.schema.json` da lo mismo en el editor.
- Las sesiones empiezan a `SEASON.sessionStartTime` y hasta
  `SEASON.sessionEndTime` de la madrugada siguiente se sigue considerando la
  sesión del día anterior.
- Las temporadas pasadas se archivan en ramas (`2025_COAC_PRE`, `coac2024`…).
- `src/data/plantillas/`: JSON de las próximas fases con las fechas ya puestas
  y listas vacías. No se validan ni se importan; se rellenan y se mueven a
  `src/data/` al llegar la fase. El calendario está comentado en `season.ts`.
- Los tests visuales (build `e2e`) sustituyen el JSON por
  `tests/fixtures/sessions.json` y `season.ts` por `tests/fixtures/season.ts`,
  así que cambiar de fase no altera las capturas.

## Estructura

- `src/config/season.ts` — **único archivo que se toca al cambiar de fase**.
  `src/config/site.ts` — constantes que no cambian con la fase.
- `src/main.tsx` — entrada del navegador. `src/prerender.tsx` — entrada del
  build (la usa `vite-plugin-seo.ts`).
- `src/app/` — la app: `App.tsx` y `App.css` (cabecera, columna, filtro,
  programa y pie), `useProgramme.ts` (qué se ve: hoy, un día o la búsqueda),
  `useShell.ts` (modales, portada y navegación), `AppDialogs.tsx` (monta los
  modales) y `prerenderContext.ts` (avisa a la app de que la prerenderizan).
- `src/components/` — piezas visuales: `status/` (`Countdown`), `programme/`
  (`PreviousNote`), `filters/` (`ModalidadFilter`), `layout/`
  (`ThemeModeSwitch`) y `ui/` (`icons`, `FallaLogo`, `facade`). Solo pintan; no
  calculan fechas. Cada uno con su `.css`.
- `src/dialogs/` — los modales, cada uno con su lógica: `about/` («Quiénes
  somos»), `info/` (base de los modales de texto), `privacy/` (página y aviso),
  `print/` (imprimir horario y porra, en imagen y PDF) y `dialog-motion.css`.
- `src/domain/` — lógica pura y testeada (`*.test.ts`): `schedule.ts`
  (`buildSchedule`: sesión activa, hora estimada, agrupación en directo),
  `loadSessions.ts`, `validate.ts`, `ids.ts`, `filterByAuthor.ts`, `phases.ts`
  (fases del concurso y su estado) y `sessionBrief.ts` (resumen de una sesión).
- `src/lib/` — utilidades sin reglas del COAC (`dates.ts`, `youtube.ts`,
  `motion.ts`).
- `src/hooks/` — `useNow.ts` (hora actual refrescada cada 30 s y al volver a la
  pestaña), `useGhostMark.ts` y `useReached.ts`.
- `src/styles/` — `index.css` (orden de carga: tokens y base de Luz, selector
  de modo, tema propio, tokens propios, global), `theme-coac.css` (tema de Luz,
  3 modos), `coac-tokens.css`, `global.css` (neutraliza lo que Luz añade a las
  etiquetas HTML).
- `src/types.ts` — tipos compartidos.
- `vite-plugin-seo.ts` — en cada build valida los datos, prerenderiza la app dentro
  de `#root` (`src/prerender.tsx`, con `ssrLoadModule`), escribe metadatos,
  JSON-LD de eventos (al final del `<body>`) y `sitemap.xml`, y mete los scripts
  en línea del arranque. `src/app/prerenderContext.ts` es el contexto con el que
  la app sabe que la están prerenderizando. `scripts/check-prerender.mjs`
  (`pnpm run check:prerender`) comprueba `dist/index.html`; `public/404.html`
  es la página de error, estática y sin bundle.
- `tests/` — Playwright (capturas y comportamiento con reloj simulado) contra
  un build en modo `e2e` que sustituye el JSON por `tests/fixtures/`.
- `public/` — favicon, iconos, `og-image.jpg` (1200 × 630, < 300 kB por WhatsApp; nombra la fase, así que se rehace desde `src/assets/cardseo-optima.png` al cambiar de fase), `robots.txt`, manifest.

## Decisiones vigentes

- **SEO con prerender**: el build pinta la app entera en `#root` con
  `renderToStaticMarkup` (mismo código que ve el usuario, mismos ids y mismo
  CSS) y React la sustituye con `createRoot`; no hay hidratación (el estado de
  `localStorage` y `<luz-theme-mode>` obligarían a repintarla entera). Así el
  primer pintado ya es la app y no hay destello de una lista antigua. Se
  prerenderiza a las **12:00 de Madrid del día del build**, con `PrerenderContext`:
  «Hoy», «Mañana», «Celebrada» y el orden valen todo el día y ninguna actuación
  sale empezada. Todo lo que cambia por horas se neutraliza (nada de «Ya
  actuó», «Actuando ahora», «A continuación», tira «En directo», barras de
  avance, «Aún no ha empezado», cuenta atrás con «--» del ancho de dos cifras
  y sin su texto accesible; el aviso de privacidad no se prerenderiza). Si
  añades algo que dependa de la hora, o que lea `window`/`document` al
  renderizar, hay que neutralizarlo o protegerlo en el prerender.
  `COAC_PRERENDER_DATE=aaaa-mm-dd` fija el día para probar un build.
- **Rebuild diario**: `deploy.yml` corre a diario a las 03:15 UTC (04:15 en
  Madrid en invierno, tras `sessionEndTime`) para que «Hoy» y «Mañana» sigan
  siendo ciertos; GitHub puede retrasarlo y desactiva los cron de un repo sin
  actividad en 60 días. Guarda por si falla: `<html data-built>` lleva la fecha
  del build y un script en línea del `<head>` pone `html[data-stale]` si
  difiere de la del día de sesión de hoy; el CSS esconde solo las etiquetas
  «Hoy», «Mañana» y «Próxima sesión» del prerender hasta que monte React.
- **Primer pintado sin saltos**: otro script del `<head>` decide la entrada
  (`html[data-intro]`, que la app lee y suelta) para que la fachada espere en su
  pose inicial; uno tras la tira de días quita las flechas si todo cabe y
  lleva hoy a la vista; `html` y `body` llevan el fondo de la app en los tres
  modos y `luz-theme-mode:not(:defined)` pinta el círculo vacío del botón. Lo
  escrito en el buscador y el ancla de la URL sobreviven al cambio. **La prueba
  del destello son los filmstrips** (capturas de pantalla cada pocos ms con red
  y CPU lentas), no el CLS: sustituir nodos no mueve nada y el CLS no lo ve.
  Orden del `<head>`: charset, `theme-boot` de Luz, el script de arranque,
  metadatos (title, description, canonical, OG, Twitter), el módulo y, por fin,
  el `<style>` en línea.
- `vite-plugin-seo.ts` está en `tsconfig.json` y reutiliza el dominio de `src/`.
  Carga la app con un servidor de Vite en modo middleware (`ssrLoadModule`)
  porque esbuild no carga CSS ni alias al leer `vite.config.ts`; durante el
  prerender `NODE_ENV` pasa a `development` (el JSX sale como `jsxDEV`) y se
  restaura. Mete en línea `theme-boot` de Luz al principio del `<head>`.
- **CSS en línea**: un segundo plugin de `vite-plugin-seo.ts` mete el CSS del
  build en un `<style>` del `index.html` (FCP 580 → 264 ms en móvil lento).
  No pruebes `content-visibility` en las sesiones: la altura estimada descuadra
  el scroll y las anclas.
- `<luz-theme-mode>` es un elemento personalizado de Luz que añade su propio
  botón al DOM: se renderiza una vez (`memo`) y React no debe volver a tocarlo.
  Luz no escribe textos propios; los de `ThemeModeSwitch` son los del lector de
  pantalla.
- **Layout de la app**: en escritorio, columna izquierda fija
  (`.coac-app__rail`: título con la fase, tarjeta de estado, accesos) y, a su
  derecha, el programa con el filtro (buscador, modalidades y días) fijo arriba;
  en móvil, cabecera fija que se esconde al bajar. `useStickyHeights` mide la
  cabecera y el filtro (todo lo que lea el DOM va antes de lo que escribe) y
  publica `--coac-app-top-h`/`--coac-app-filters-h` en el elemento que los usa. El `<h1>` es
  `.coac-app__brand-text` (título y fase), cada sesión es una `<section id="dd/mm/aaaa">`
  con su `<time>` y la tarjeta de estado y la cuenta atrás llevan `data-nosnippet`.
  Las clases de la app son `coac-app` y `coac-app__*` (BEM), sus variables
  `--coac-app-*` (los colores de cada modo, que heredan los modales, más las
  medidas y sombras propias) y sus transiciones `coac-*`. Antes se llamaban
  `coac-ve`, `--ve-*` y `--vc-*` (de «variante E» y «variante C»).
- **Cuenta atrás** (`components/status/Countdown.tsx`): va en la tarjeta de estado hacia
  `schedule.upcomingSession`: la sesión de hoy si aún no ha empezado, si no la
  siguiente (también de madrugada). Sin agrupación en directo y con sesión por
  venir siempre hay cuenta atrás. Las cifras ruedan (sin opacidad intermedia),
  van `aria-hidden` y el texto accesible cambia solo por minutos. La app no usa
  fuentes web ni hace peticiones a terceros, salvo la analítica de Cloudflare.
- Las horas de la UI son estimaciones (`SEASON.minutesPerGroup` por
  agrupación, actuación + montaje).
