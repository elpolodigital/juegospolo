# Slither (`1slither/`)

## Finalidad y hoja de ruta (26 nov 2026)

**Finalidad.** Slither es un juego de arena con bots pensado para que quien juega **crezca y se sienta uno de los gusanos más grandes**: come, esquiva, hace chocar a los demás y va pasando niveles cada vez más exigentes, hasta metas de decenas de miles de puntos. Tiene niveles (mapa estándar del portal), una **Partida rápida** con récord por dificultad y un **Modo libre**. Hay **dos clases de puntos**: los *puntos del juego* (Largo, monedas, estrellas, récords: se quedan dentro de Slither) y los *puntos del portal*: **1 punto por cada nivel pasado por primera vez** (`encolarNivel("slither")`, ya funciona; estándar sección 12) que sí suman al perfil del jugador.

**Pendiente de implementar** (en este orden aproximado; nada de esto está hecho todavía, salvo donde se indica):
1. **Más tamaños de mapa** (hoy 3: Pequeño 2600 · Mediano 3800 · Grande 5200 de radio). Cada uno trae su cantidad de bots, bolitas y doradas (`MAPAS`). Al agregar uno hay que revisar que los bots nazcan fuera de la vista (`puntoDeAparicion`) y los techos de las metas.
2. **Dos dificultades de bots más** en el Modo libre, **más difíciles que 😈** (pasarían de 5 a 7 en `DIFICULTADES`). Son solo de Modo libre; los niveles seguirían con 😬 😐 😡. Hay que revisar el costo de CPU (😈 ya cuesta ≈ 1.6 × 😡) y probar en celular con el mapa Grande.
3. **Metas hasta 100 000 puntos y límite de tamaño del gusano.** ✅ **(a) hecho el 26 nov 2026: puntaje y tamaño separados.** El puntaje sigue siendo `masa × 10` y **no tiene tope**; lo que tiene tope es el **tamaño del cuerpo** (`rad` y `nseg`, con `R_BASE`, `M_BASE`, `R_TOPE`, `ESCALA_R` y `LARGO_MAX_PX` al inicio de `juego-1slither.js`): hasta 2 680 puntos todo es igual que antes (radio hasta 26 px y 220 segmentos); desde ahí el radio sigue creciendo cada vez más despacio hacia **38 px** (≈ 99 % a 100 000 puntos) y el largo se limita a ≈ 4 400 px (la mitad de las veces menos de 220 segmentos al engordar). Puntos → radio · segmentos · largo: 2 680 → 26 px · 220 · 3 430 px; 10 000 → 28.6 · 220 · 3 775; 50 000 → 35.5 · 206 · 4 390; 100 000 → 37.5 · 195 · 4 390. El rótulo de la partida y del fin pasó de «Largo» a **«Puntos»** (ya no es el largo del cuerpo). **(b) pendiente: cuánto vale cada bolita**: 100 000 puntos son ≈ 10 000 de masa y el mapa Pequeño tiene 1 500 bolitas; habrá que subir el valor de lo que se come o multiplicar el puntaje. Ojo: los gusanos grandes también hacen más difícil esquivar (radio de choque mayor): conviene probarlo con una serpiente de 20 000+ puntos antes de fijar `R_TOPE`.
4. **Metas por nivel.** Decidido por el dueño: nivel 1 = 1 000 (hoy), nivel 2 = 2 000, 3 = 3 000 … nivel 10 = 10 000; del 11 en adelante **de 10 000 hacia arriba, variado**; los **últimos niveles** de 80 000, 90 000 y 100 000; el resto de 70 000 para abajo. **`1slither/planificar-metas-1slither.mjs`** (solo consola, sin conectar al juego) enseña cómo quedaría esa regla para cualquier total de niveles (`node 1slither/planificar-metas-1slither.mjs 3900`): del 11 al 95 % sube de 10 000 a 70 000 con altibajos (≈ 10 % retos, 20 % respiros) y el último 5 % va de 80 000 a 100 000, con el último en 100 000. Con 3 900 niveles, la mediana por décima va de 11 500 a 80 000. Falta decidir el **total de niveles** (3 900 = 195 países × 20 es el estándar actual; antes 22 600) y revisar que cada meta se pueda pasar (hay que **volver a calibrar** con la IA actual de los bots; la `CALIBRACION` vieja ya no vale y llegaba a ~3 700 puntos).
5. **Sorteo (aleatorización) de los niveles**: antes de generar nada, fijar con semilla para cada nivel su **dificultad de bots** (`dificultadDeNivel(n, total)` de `compartido/dificultad-niveles.js`: 50/40/10 % al principio a 25/40/35 % al final; fácil → 😬, normal → 😐, difícil → 😡), su **tamaño de mapa**, su **cantidad de bots**, su **meta** y sus **monedas y estrellas**. Estándar sección 10: no se generan los niveles hasta que el juego cumpla todos los estándares; por eso primero se definen estas reglas y se revisan con un script como el de arriba.
6. **Repartir estrellas y monedas por nivel** (cuántas da cada nivel y con qué condiciones; ver el estándar de monedas/estrellas y `compartido/celebracion-estrellas.js`). Las monedas son la moneda del juego para comprar boosts.
7. **Boosts que se compran con monedas** (menú de tienda; se activan antes de empezar la partida):
   - **Inicio más grande**: empezar la partida con un poco más de tamaño (probable: dos o tres niveles de compra, con un tope para que no rompa las metas).
   - **Portal**: se coloca en una zona del mapa y se queda **toda la partida**; al cruzarlo, transporta a un punto **al azar pero seguro**: reutilizar la lógica de `puntoDeAparicion` (lejos de cualquier cuerpo, ≥ 350 px, y no sobre un bot) y dar un instante de protección al salir, para que casi no haya riesgo de chocar al cruzar.
   - (Faltan ideas; anotar aquí las que surjan.)
8. **Puntos del portal por nivel**: ya existe (`encolarNivel`); al cambiar los niveles revisar que siga dando **exactamente 1 punto por la primera vez** que se pasa cada uno (y que repetirlo no dé).

**Orden recomendado** (para repartir el trabajo en sesiones cortas): 3b (valor de las bolitas) → 4–5 (reglas de niveles y total) → 1–2 (mapas y dificultades) → 6 (monedas y estrellas) → 7 (boosts).

> **29 nov 2026: archivos de `compartido/` fusionados.** Slither ahora importa de `compartido/local.js` (`encolarPuntos`, `encolarNivel` y el panel de copias `abrirPanelCopias`), `compartido/interfaz.js` (`crearMenuPausa`), `compartido/datos-mapa.js` (`crearEtapas`), `compartido/nube.js` (`conectar`, `vaciarPuntos`, sesión con Google; con `import()`, como antes) y `compartido/mapa-niveles.js`. Donde este README diga `jugador.js`, `progreso.js`, `cola-puntos.js`, `menu-pausa.js`, `etapas-mapa.js` o `almacen.js`, hoy es uno de esos. `index-1slither.html` ya no enlaza `inmersivo.css` (viene dentro de `estilos.css`) y abre con la madera oscura por defecto. `sw-1slither.js` pasa a `VERSION = 4` con la lista nueva. La copia de seguridad (`local.js`) ahora también guarda `slither_config` (ajustes del Modo libre) y `slither_nombre`, que antes se quedaban fuera por no terminar en `_v1`.

> **26 nov 2026:** **los bots ya no nacen a la vista del jugador** (`puntoDeAparicion` en `juego-1slither.js`). Antes nacían en cualquier punto de la arena, también encima del jugador, y su cuerpo podía matarlo antes de verse. Ahora un bot que reaparece en plena partida nace (1) fuera del círculo que contiene toda la pantalla según el zoom de ese momento, más `COLCHON_APARICION` = 380 px, (2) con esa misma distancia respecto de la cabeza del jugador y (3) a más de `LEJOS_DE_SERPIENTES` = 350 px del cuerpo de cualquier serpiente. Si en 40 intentos no hay sitio, espera 0.5 s y reintenta. Al armar el mundo (nadie mirando) no se aplica la regla de la vista. Simulación en Node con un jugador moviéndose, 6 min, mapa Pequeño: antes 12–18 reapariciones dentro de la pantalla y la más cercana a 31 px del jugador; ahora 0 y la más cercana a ~1030 px (a zoom lejano, ~1630 px). Sin probar en celular.

> **25 nov 2026 (4.ª tanda):** (1) **Orilla**: cada cuadro, un bot que se acerca a la orilla yendo hacia afuera gira hacia el centro (`guardarOrilla`; el margen crece con su velocidad y con lo mal que gira, `margenOrilla`), no va por comida a menos de 260 px de la orilla (`MARGEN_COMIDA`) y nunca apunta a una presa fuera de la arena. (2) **Bots un poco más difíciles**: 😐 `look` 1.1 · `caza` .75 · `masa` 1.1; 😡 `look` 1.6 · `giro` 1.15 · `vel` 1.06 · `masa` 1.8; 😈 `look` 1.9 · `vel` 1.09 · `masa` 2.5 (los demás parámetros, en `DIFICULTADES`); 😁 y 😬 no cambian (el nivel 1 usa 😬). Esquivan mejor: ven de lado a corta distancia y giran más fuerte cuando el peligro está encima. En simulación sin jugador (8 min, mapa Pequeño) los bots NO mueren por la orilla ni con la IA original (0 muertes) y mueren por choques entre cuerpos 31–45 veces por minuto con 24 bots; esa cifra apenas cambió con el esquive nuevo (dentro del ruido de la medición) y crece con el largo de las serpientes (en los primeros 30 s son ~8 muertes y ~18–22 a partir del 3.er minuto). La vida media del piloto automático no mostró una subida clara de dificultad en esta medición (mucha variación entre corridas): falta probarlo jugando. **La IA y los parámetros cambiaron otra vez: `CALIBRACION` no vale (solo importa cuando vuelvan los niveles generados).** (3) Partida rápida: las 3 dificultades son **tres cuadros en fila** (emoji, nombre y récord) en vez de barras.

> **25 nov 2026 (3.ª tanda):** (1) **⚙️ Ajustes** suma **🎵 Silenciar música** y **🔊 Silenciar sonidos** (se guardan en `slither_ajustes_v1` = `{ musica, sonidos }`, entran en la copia de seguridad). **Slither todavía no tiene sonido**: hoy solo guardan la preferencia; el audio que se agregue debe revisar `ajustes.musica` / `ajustes.sonidos` antes de sonar. (2) **Partida rápida con récord por dificultad**: `slither_progreso_v1` pasa a `{ record, max, hecho, rapida: { 1, 2, 3 } }` (1 😬 · 2 😐 · 3 😡, índices de `DIFICULTADES`; lo guardado antes se lee como 0 y la fusión con la nube se queda con el mayor de cada uno). Cada botón de la ventana enseña su récord, el chip «Récord» de la partida muestra el de esa dificultad y es independiente del récord del Modo libre. El récord no distingue el tamaño del mapa. Al terminar una partida rápida, «Jugar otra vez» repite la misma dificultad y el otro botón es «🚪 Menú principal». (3) Dificultad de los niveles: pendiente; ver la sección 8 de `ESTANDARES-juegos.md` (`compartido/dificultad-niveles.js`).

> **25 nov 2026 (2.ª tanda): pantalla de inicio nueva.** La capa «Comenzar» ahora es una columna: **⚡ Partida rápida** (morado; abre una ventana con 3 dificultades de bots: 😬 Fácil · 😐 Normal · 😡 Difícil, y empieza una partida sin metas ni puntos en el mapa elegido por última vez en el Modo libre) · **▶ Comenzar** · **📋 Niveles** (mapa estándar, `columnas: 5`; los niveles que aún no existen salen con 🚧) · **⚙️ Ajustes** (♾️ Modo libre con sus 5 dificultades y mapas, ℹ️ Cómo se juega, 💾 Copia de seguridad). En esta pantalla **no se muestra ☰** (solo aparece dentro de la partida como «Pausa» y como «Atrás» en Niveles/Modo libre) y sí 👤 Iniciar sesión. «Atrás» y «Menú principal» ahora vuelven a esta pantalla; el menú principal viejo (`#menu`) ya no se usa y queda oculto. `sw-1slither.js` VERSION = 2 (suma `compartido/almacen.js`).

> **25 nov 2026 (cambios):**
> - **Un solo nivel, de momento.** `niveles-1slither.js` ya no genera los 22 600: tiene una lista `NIVELES` con el nivel 1 (bots Fácil, mapa Pequeño, **32 bots**, **meta 1000**). Para agregar niveles se añade una línea a la lista (`TOTAL` se calcula solo). Con `TOTAL = 1` no se muestra «📋 Niveles» (ni en el menú ni en la pausa) y el botón del mapa al terminar dice «🚪 Menú principal». El **progreso guardado se conserva** aunque sea de niveles que hoy no existen (`LIMITE_PROG = 22600`; «Continuar» juega `min(max, TOTAL)`). Todo lo de «Niveles (22 600…)», reparto y calibración de más abajo describe el generador anterior: queda como referencia para cuando vuelva.
> - Un nivel puede traer su propia cantidad de **`bots`** (si no, los del mapa); el mundo se rearma si cambia.
> - **Bots**: ya no dan vueltas. Sin comida cerca **patrullan** (eligen un punto lejano, mejor si tiene comida, y van a revisarlo serpenteando); si giran demasiado sin comer (`ROT_VUELTAS`) se rinden con ese objetivo unos segundos (`evita`/`vaga`) y se van a patrullar. En una prueba simulada en Node (6 min, mapa Pequeño) los intervalos de 6 s sin comer en los que el bot quedó atrapado cerca del mismo sitio bajaron de ~95 % a ~10–28 %. **La IA cambió: la tabla `CALIBRACION` ya no vale tal cual** (solo importa cuando vuelvan los niveles generados; habrá que repetirla).
> - **Arranque sin pantallazo:** `index-1slither.html` ya trae visible la capa «Comenzar» (botón desactivado hasta que carga el juego) y el menú principal oculto; `data-estado="listo"` desde el HTML. `irAListo` además oculta el menú principal (antes no lo hacía).

> **24 nov 2026:** la carpeta pasó de `slither/` a `1slither/` y los archivos llevan ese nombre (`index-1slither.html`, `juego-1slither.js`, `niveles-1slither.js`, `verificar-1slither.mjs`). El **id de puntos sigue siendo `slither`** (y las claves `slither_progreso_v1`, `slither_config`, `slither_nombre`), así que nadie pierde puntos ni progreso. Es el **1.er juego** de la zona «Juegos» (primera línea de `JUEGOS` en `juegos.js`).

Arena redonda con bots: come bolitas para crecer, no toques el cuerpo de otra serpiente ni la orilla. id de puntos: `slither`. Tipo **A) por niveles** del estándar (mapa de México con agua y, al terminarlo, el mundo) más un **♾️ Modo libre**. **Terminado** (zona «Juegos» del portal desde `sw.js` VERSION 189).

## Pantallas (estándar de `ESTANDARES-juegos.md`, secciones 1, 6, 7 y 11)
- **Menú principal** (`#menu`, clases `.pant-menu` de `inmersivo.css`): ♾️ Modo libre · ▶ Continuar · nivel N · 📋 Niveles · ℹ️ Info, y 👤 Iniciar sesión arriba a la derecha (`jugador.js` con `import()`; sin internet dice «Sin conexión»). El ☰ no se ve aquí.
- **Modo libre** (`#inicio`): **5 dificultades de bots** en botones solo con emoji (😁 Muy fácil · 😬 Fácil · 😐 Normal · 😡 Difícil · 😈 Demoníaco; el nombre y una nota salen debajo, estándar 13.7), mapa Pequeño/Mediano/Grande (elegido `b-oro on`, resto `b-cielo`), nombre y ▶ Jugar. Sin metas **ni puntos de perfil** (`PUNTOS_LIBRE = false` en `juego-1slither.js`; ponerlo en `true` devuelve la regla antigua de 1 punto por cada 10 de masa).
- **Niveles**: «📋 Niveles» abre `compartido/mapa-niveles.js` en la etapa del jugador (ya no lleva el botón ♾️). ☰ «Atrás» sale siempre al menú principal.
- **Partida**: ☰ «Pausa» → Continuar · 🔄 Reiniciar nivel · 📋 Niveles · 🚪 Menú principal (en Modo libre: Continuar y «Salir a elegir mapa y bots»).
- **Fin** (`#fin`, `.sobre-tablero`): «Siguiente nivel ▶» (solo al ganar), Reintentar / Repetir nivel / Jugar otra vez, 🗺️ Mapa de niveles o ⚙️ Cambiar mapa y bots. Sin velo oscuro: la arena se sigue viendo.

## Archivos
| Archivo | Qué es |
|---|---|
| `index-1slither.html` | Página: canvas, botones fijos (🎮 Portal de Juegos, ☰, 👤), HUD (Largo y Récord) y las pantallas (menú principal, Modo libre, Info, fin) |
| `juego-1slither.js` | Todo el juego: simulación, bots, dibujo, entrada, menús, progreso y mapa. Al final trae la herramienta de calibración (solo con `#calibrar`) |
| `niveles-1slither.js` | Los **22 600 niveles**: reparto de dificultad y mapas, metas y tabla de calibración. Sin `document` (se prueba en Node) |
| `instalar-1slither.js` | Registra el service worker propio, oculta «🎮 Portal de Juegos» dentro de la app instalada sola y agrega «📲 Instalar solo este juego» al menú principal |
| `manifest-1slither.webmanifest`, `sw-1slither.js`, `iconos-slither/icono-180/192/512-1slither.png` y `iconos-slither/icono-maskable-512-1slither.png` | App instalable SOLO de Slither (estándar 13.9): alcance = esta carpeta, `start_url` con `?app=1`, caché `app-slither-vN` (no empieza con `juegos-`, así `sw.js` del portal no la borra). **Estos cuatro no van en `JUEGOS` de `sw.js`** (son del service worker propio); `instalar-1slither.js` sí |
| `verificar-1slither.mjs`, `package.json` | Solo consola, **no van al service worker**: `node 1slither/verificar-1slither.mjs` comprueba todo el reparto |

## Niveles (22 600 = 226 etapas × 100)
Etapas = los 32 estados de México (Quintana Roo primero, de sur a norte) y los 194 países, con el mapa estándar (`compartido/mapa-niveles.js`). Los niveles se abren en orden; se guarda el nivel más alto abierto y el más alto terminado.

Cada nivel es `{ n, etapa, k, dif, mapa, meta, reto, respiro, techo }` y **es siempre el mismo para todos** (semilla por número de nivel). **Si cambias el generador cuando ya hay jugadores con progreso, verían otro nivel con el mismo número: no lo cambies después de publicar.**

- **Objetivo:** siempre de puntos: llegar a `meta` de **Largo** (el número que se ve) sin que te choquen. Al llegar, ganas; si mueres, reintentas.
- **Dificultad (`dif`)** = bots Fácil / Normal / Difícil. Desde el 24 nov 2026 el Modo libre tiene 5 (`DIFICULTADES` en `juego-1slither.js`), pero **los niveles siguen con estas 3**: `DIF_NIVEL = [1, 2, 3]` las pasa a 😬 😐 😡 y sus parámetros no cambiaron, así que `CALIBRACION`, los techos y las 22 600 metas siguen valiendo igual.
- **Mapa (`mapa`)** = Pequeño / Mediano / Grande (`MAPAS`).

### Reparto de dificultad
Se reparte **etapa por etapa con cuentas exactas** (método del mayor residuo) y el orden dentro de la etapa se sortea con semilla. La mezcla cambia en línea recta:

| | Fácil | Normal | Difícil |
|---|---|---|---|
| Primera etapa (Quintana Roo) | 50 | 40 | 10 |
| Última etapa (último país) | 25 | 35 | 40 |

Por décimas del juego (de `verificar-1slither.mjs`): 49/40/11 → 46/39/15 → 44/39/17 → 41/38/21 → 39/38/23 → 36/37/27 → 34/37/29 → 31/36/33 → 29/36/35 → 26/35/39 (% Fácil/Normal/Difícil). Entre etapas los Fáciles nunca suben ni los Difíciles bajan.

### Reparto de mapas
33/33/34 por etapa (el mapa que recibe el nivel extra rota con `etapa % 3`): **7534 / 7533 / 7533** en total (33.3 % cada uno). La racha más larga con el mismo mapa es de 8 niveles. Mapa y dificultad se sortean por separado.

### Metas (puntos)
- Curva geométrica de **250** (nivel 1) a **2000** (último), con `CURVA = 0.85` (sube un poco más rápido al principio).
- Se sortean con altibajos: ~7 % son **retos** (+20 a +40 %), ~19 % **respiros** (−15 a −30 %) y el resto varía ±10 %. Los primeros 5 niveles no se sortean (no bajan). Mínimo 200.
- Mediana por décima del juego: 290 → 370 → 460 → 580 → 710 → 860 → 1050 → 1200 → 1200 → 1250. Máxima 2300.
- **El nivel 1 es siempre Fácil, mapa Pequeño y de 250 puntos** (única excepción al sorteo, para que nadie empiece contra bots difíciles).
- Pasar un nivel **por primera vez** da **1 punto de perfil** (`encolarNivel("slither")`; estándar, sección 12 de `ESTANDARES-juegos.md`, desde el 21 nov 2026; antes `max(2, meta/40)`, de 6 a 50). Repetirlo no da. (En los niveles no se usa la regla antigua del Juego libre de «1 punto por cada 10 de masa».)
- En el mapa, cada botón dice su nivel con el **color** (verde / azul / rojo = bots fáciles / normales / difíciles), el **número** (meta, `1.2k` = 1200) y la **letra** del mapa (P / M / G).

### Que todos se puedan pasar (calibración)
Una meta puede ser imposible si el reto es demasiado alto para esos bots. Para evitarlo hay un **techo** por combinación de mapa y bots, medido con un **jugador automático** (la IA de los bots, nivel Normal) que juega muchas vidas y anota el **pico de Largo de cada una** (`CALIBRACION` en `niveles-1slither.js`: cuantiles 5 %…95 %). La meta de un nivel **nunca pasa del punto que el jugador automático alcanza en el 10 % de sus vidas** (`P_TECHO`) en esa combinación; los niveles que topan se sortean entre 85 y 100 % del techo (~17 % de los niveles, sobre todo al final). Además, en el **primer 20 % del juego** ninguna meta baja del 25 % de éxito (`P_INICIO`).

Techos de meta `[mapa][bots]` (Pequeño/Mediano/Grande × Fácil/Normal/Difícil): `[[1600,1200,1200],[1950,1400,1250],[2300,1400,1250]]`. Probabilidad de que una vida del jugador automático llegue a la meta, por décima del juego: **60 % → 52 % → 44 % → 37 % → 30 % → 25 % → 20 % → 16 % → 14 % → 13 %** (ninguna por debajo de 10 %).

> **Ojo:** esto es un PISO. El jugador automático muere mucho al nacer y una persona juega mejor, así que para una persona los niveles son más fáciles de lo que dicen estos porcentajes. Lo que NO se ha medido es cómo se sienten con gente real: afinar jugando (`META_INI`, `META_FIN`, `CURVA`, `P_TECHO`).

### Cómo repetir la calibración
Hay que repetirla si cambias `DIFICULTADES`, `MAPAS` o la IA de los bots (`pensar`).
1. Sirve la carpeta del repo con cualquier servidor estático y abre `1slither/index-1slither.html#calibrar` en un navegador de escritorio.
2. En la consola: `await __calibrar(50, 12)` (50 minutos simulados por combinación con 12 jugadores automáticos; tarda varios minutos y va mostrando el avance). Mide las **3 dificultades que usan los niveles** (😬 😐 😡) y devuelve la tabla lista para `CALIBRACION`. Con `await __calibrar(50, 12, true)` mide las **5** y devuelve `[mapa][5]` (solo hace falta si algún día los niveles usan las 5: entonces `CALIBRACION`, `TECHO` y `dif` en `niveles-1slither.js` tendrían que pasar a 5 columnas). El jugador automático piensa como un bot Normal (`DIFICULTADES[2]`).
3. Pega el resultado (la tabla de 3×3×19 números) en `CALIBRACION`, y corre `node 1slither/verificar-1slither.mjs`: debe terminar con «Todo cumple».
Las metas cambian si cambia la tabla, así que hazlo **antes** de publicar.

**Nota (12 nov 2026):** la tabla `CALIBRACION` actual se midió con una versión anterior de esta misma sonda. Al repetirla con la herramienta de este archivo (50 min × 9 combinaciones, 12 jugadores automáticos) salieron picos ~20 % más altos (mediana de las diferencias; techos de meta `[[1800,1350,1350],[2400,1500,1400],[2350,1650,1600]]` en lugar de los actuales). **Se dejó la tabla actual a propósito**: es más conservadora, así que los niveles son más fáciles de alcanzar. Si en las pruebas con gente los niveles se sienten demasiado fáciles, pega la medición nueva (o baja `P_TECHO`) y vuelve a correr el verificador.

## Modo libre
Sin metas: eliges la dificultad de los bots (**5**: 😁 Muy fácil, 😬 Fácil, 😐 Normal, 😡 Difícil, 😈 Demoníaco) y el tamaño del mapa (Pequeño, Mediano, Grande); se guarda en el aparato (`slither_config` = `{ v: 2, dif: 0 a 4, mapa: 0 a 2 }`). Lo guardado antes, sin `v: 2`, tenía `dif` 0 Fácil · 1 Normal · 2 Difícil y se pasa solo a la lista nueva (+1: nadie cambia de dificultad); sin dato o con basura, queda 😐 Normal. Mantiene el **récord de Largo** (uno solo, no por combinación) y **ya no da puntos de perfil** (estándar 7.2; antes 1 por cada 10 de masa máxima, menos el primero, sin tope por partida: al pasar a «Juegos» se podía repetir sin límite).

### Mapas y bots (`MAPAS`, `DIFICULTADES`)
| Mapa | Radio | Bots | Bolitas | Doradas |
|---|---|---|---|---|
| Pequeño | 2600 | 24 | 1500 | 30 |
| Mediano | 3800 | 36 | 3200 | 64 |
| Grande | 5200 | 50 | 6000 | 120 |

Las **bolitas doradas** valen 10 veces una normal; reaparecen entre 8 y 22 s después de comerse. Los bots (parámetros en `DIFICULTADES`; `espera` = cada cuántos s piensan, `look` = alcance de vista, `caza` = prob. de perseguir, `turbo` = distancia a la que aceleran, `giro`/`vel` = multiplicadores, `rea` = s para reaparecer, `masa` = tamaño con el que nacen):

| | `espera` | `look` | `caza` | `turbo` | `giro` | `vel` | `rea` | `masa` | En los niveles |
|---|---|---|---|---|---|---|---|---|---|
| 😁 Muy fácil (nueva) | 0.4 + 0.2 | 0.5 | 0.05 | nunca | 0.70 | 0.86 | 6 + 5 | 0.3 | no |
| 😬 Fácil | 0.28 + 0.14 | 0.7 | 0.25 | nunca | 0.80 | 0.92 | 4 + 4 | 0.5 | `dif` 0 |
| 😐 Normal (el original) | 0.1 + 0.08 | 1 | 0.7 | 330 | 1 | 1 | 2 + 3 | 1 | `dif` 1 |
| 😡 Difícil | 0.05 + 0.04 | 1.5 | 0.95 | 420 | 1.12 | 1.04 | 1 + 1.5 | 1.6 | `dif` 2 |
| 😈 Demoníaco (nueva) | 0.03 + 0.03 | 1.8 | 1 | 480 | 1.20 | 1.07 | 0.6 + 1 | 2.2 | no |

**Medición de las 5 (24 nov 2026, Chromium de escritorio, jugador automático Normal con 12 pilotos, sin dibujar):** cuanto más difícil el bot, antes muere el jugador automático. Mapa Pequeño, 12 min simulados: vida media 😁 112 s · 😬 79 s · 😐 44 s · 😡 36 s · 😈 26 s (77 / 109 / 198 / 239 / 327 vidas). Mapa Grande, 6 min (pocas vidas, solo orientativo): 😁 1080 s · 😐 227 s · 😡 270 s · 😈 117 s. El *pico de Largo* NO sirve para ordenarlas (ya pasaba en `CALIBRACION`: Difícil sale casi igual o más alto que Normal porque los bots grandes dejan más comida al morir), por eso se mide la supervivencia. Costo de CPU de la simulación: 😈 ≈ 1.6 × 😡 y ≈ 2.4 × 😐 (≈ 5 s reales por minuto simulado en un núcleo del sandbox, sin dibujar). Falta probar 😈 en un celular real con el mapa Grande (50 bots). Fácil, Normal y Difícil son exactamente las de antes. Muy fácil y Demoníaco **solo existen en el Modo libre**: ningún nivel las usa, así que no hay que recalibrar las metas por ellas (ver «Cómo repetir la calibración» si algún día los niveles las usan).

## Progreso
`localStorage` `slither_progreso_v1` = `{ record, max, hecho }`, sincronizado con `compartido/progreso.js` (gana el mayor de cada dato). Antes el récord era un número suelto en `slither_record`: se migra solo y la fusión entiende el formato viejo. Niveles que pasaste no se pierden aunque cambies de aparato.

## Pendiente
- Afinar con jugadores reales (ver la nota de la calibración).
- Sin sonido, sin imagen de tarjeta (`imagenes/slither.webp`).
- El récord del Modo libre es uno solo; el estándar pide el de la combinación elegida (cambiaría el formato de `slither_progreso_v1`: si se hace, debe seguir leyendo el viejo).
- No probado en celular real. Sí en Chromium de escritorio (sin pantalla, 19 nov 2026): menú principal, Info (Esc), Niveles ↔ Atrás, Modo libre (opciones y Jugar), pausa de Modo libre y de nivel (Reiniciar / Niveles / Menú principal), Continuar, derrota con «Reintentar» y «Mapa de niveles», sin errores en consola. La victoria y la recarga con progreso se probaron en la versión anterior; conviene repetirlas tocando.

## App instalable aparte (24 nov 2026)
Hecha igual que la de Deslizante. **No probada en celular ni en Chrome real** (solo revisada la sintaxis y el verificador de niveles en Node). Para probar: abrir `1slither/index-1slither.html` con internet, tocar «📲 Instalar solo este juego» (o ⋮ → Instalar aplicación), abrirla desde su icono, jugar un nivel, activar modo avión y volver a abrirla. Si ya habías instalado el portal, Chrome puede seguir ofreciendo solo la del portal: revisar que `manifest-1slither.webmanifest` y los iconos carguen desde `1slither/` (GitHub distingue mayúsculas).
- Los iconos viven en la subcarpeta **`1slither/iconos-slither/`** (el manifest, `index-1slither.html` y `sw-1slither.js` ya apuntan ahí). Si cambias su nombre o su carpeta, cámbialo en esos tres archivos.
- Los iconos los dibujé yo (serpiente verde sobre cuadro oscuro y madera clara); cámbialos si prefieres otro dibujo, conservando los mismos nombres y tamaños.
- El inicio de sesión con Google dentro de una APK (Capacitor/WebView) sigue pendiente (ver README principal); como PWA instalada desde Chrome funciona como en el navegador.
- Solo se sube `VERSION` de `sw-1slither.js` si se agregan o quitan archivos de su lista.
