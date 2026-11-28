# Bombas (estilo Bomberman)

Id de puntos: `bombas`. Tablero de 13×11 casillas: muros fijos, bloques que se rompen, monstruos que patrullan y mejoras escondidas (💣 más bombas, 🔥 más alcance, ⚡ más velocidad).

## Archivos
- `index-bombas.html`: página con el **inicio con mapa** (ESTANDARES-juegos.md, sección 13, como Puzle deslizante): **sin pantalla de inicio** (abre directo en el mapa del país del jugador), 🎮, ☰ y ⚙️ cuadrados (⚙️ ocupa el lugar del ☰ en la vista principal del mapa), chip de sesión (`chip chip-sesion`) y 🔊 arriba a la derecha, barra del nivel + tres cuadros (Vidas · Puntos · Récord), Modo libre como pantalla propia, fin de partida «sobre el tablero», cruz y botón 💣 táctiles. Todo el estilo común viene de `compartido/inmersivo.css`; la página solo define el lienzo y los controles táctiles.
- `logica-bombas.js`: reglas sin pantalla (`construir`, `nuevaRonda`, `paso`). `DIFICULTADES_LIBRE` ahora trae `emoji` y la quinta se llama «Demoníaco» (el id sigue siendo `experto`).
- `manifest-bombas.webmanifest`, `sw-bombas.js` e íconos `icono-180/192/512-bombas.png` y `icono-maskable-512-bombas.png`: **instalar solo este juego** (ver abajo).
- `juego-bombas.js`: pantalla, sonido, controles, pantallas (`mostrar`), pausa, mapa, ⚙️ Ajustes y progreso (`bombas_progreso_v1` = `{ record, libre: { <dificultad>: mejor }, hecho, t }`, sincronizado con `conectar()`; dificultad elegida en `bombas_libre_v1`).

## Reglas
- **Mapas de 10×10 a 40×40** (`MIN_LADO`, `MAX_LADO`): `construir({ cols, filas, … })` acota el tamaño. La pantalla muestra 13×11 casillas y una cámara sigue al jugador; si el mapa es más chico, queda centrado.
- **Puerta 🚪** escondida bajo uno de los bloques más lejanos a la salida. Para ganar hay que romper ese bloque, eliminar a todos los bots y entrar en ella (`puertaRequiereEnemigos: false` la deja abrir aunque queden bots).
- **Mejoras** dentro de bloques (se conservan entre rondas). Todos los topes son constantes de `logica-bombas.js`:
  - 💣 +1 bomba a la vez: 1 → `MAX_BOMBAS` = **5**.
  - 🔥 +1 de alcance: 1 → `MAX_ALCANCE` = **8** casillas (más sería injusto: el jugador no vería el peligro y moriría sin entender por qué). **La llama atraviesa las cajas** (27 nov 2026): con alcance 2 rompe hasta 2 cajas seguidas, con 3 hasta 3, etc.; cuenta casillas, así que una casilla vacía en medio también gasta alcance. Solo el **muro fijo** la frena. Una mejora que la propia explosión descubre al romper una caja **no** se destruye en esa misma explosión (`nuevo`). `peligro()` (lo que ven los bots 🤖 y 😈) usa la misma regla.
  - ❤️ **vida extra** (28 nov 2026): +1 vida hasta `MAX_VIDAS` = **9**. Muy rara.
  - 🛡️ **escudo** (28 nov 2026): absorbe **un** golpe, de llama o de monstruo; al romperse da `ESCUDO_GRACIA` = 60 cuadros (1 s) sin poder morir, para que no te alcance la misma explosión (la llama dura 30). No se acumula (con uno puesto, otro solo da los puntos) y se conserva al pasar de ronda en el Modo libre; una partida nueva empieza sin él. Se ve como un aro azul alrededor del jugador y un 🛡️ en el marcador del tablero; al romperse suena un golpe metálico (evento `escudo`).
  - **Qué tan seguido sale cada mejora** (`PESOS_ITEM`, elegida con `elegirItem(azar)` al esconderlas): 💣 10 · 🔥 10 · ⚡ 10 · 🛡️ 4 · ❤️ 2, es decir ≈ 27.8 % · 27.8 % · 27.8 % · 11.1 % · 5.5 %. Para que salgan más o menos, se cambian los pesos.
  - ⚡ más velocidad: **8 niveles** (`NIVELES_VELOCIDAD`): de 13 cuadros por casilla (`PASO_JUGADOR`) a 6 (`PASO_MIN`); cada ⚡ baja 1. El marcador de la partida dice `⚡ n/8`.
- **Bots con 5 niveles** (`BOTS`): 1 🎈 Globo (al azar) · 2 🐛 Gusano (a veces te sigue) · 3 👻 Fantasma (te sigue seguido) · 4 🤖 Robot (te sigue y nunca pisa casillas en peligro: huye de las bombas) · 5 😈 Demonio (camino más corto hacia ti, huye y pone sus propias bombas, solo si tiene por dónde escapar). Cada uno da 100 × su nivel en puntos.
- **Modo libre** (`DIFICULTADES_LIBRE`): cada dificultad trae su mezcla de bots por nivel, su tamaño inicial (de 11×11 a 31×23) y vidas. Cada ronda crece 2 casillas de ancho y de alto (hasta 40) y suma un bot del nivel más alto de la dificultad (hasta +6).
- **Niveles del mapa** (para después, sección 10): mapa solo de países (sección 4A-bis): **195 países × 20 niveles = 3 900** (antes 22 600, con estados). `construir` ya acepta `bots: [n1..n5]`, `cols`, `filas`, `bloques`, `items` y `vidas`. La visión completa de cómo van a ser está en la sección «Finalidad del juego».

## Finalidad del juego (cómo quiero que termine siendo; notas de planeación, 27 nov 2026)
> Lo que está marcado **(decidido)** lo pidió el dueño del juego; lo marcado **(propuesta)** es una sugerencia para ajustar antes de generar nada. Nada de esto se genera todavía (sección 10 de los estándares: primero estándares, después mecánicas, después bot, al final los niveles).

**1. Estructura.** Mapa solo de países: **195 países × 20 niveles = 3 900 niveles (decidido)**, con la forma de Puzle deslizante: se abre directo en el país del jugador y 🌍 Mapa muestra los países ya abiertos, de uno en uno. El nivel 1 es México.

**2. Niveles sorteados (decidido).** Los 20 niveles de cada país no son iguales ni van de menor a mayor: se **sortean** con una semilla fija, así todos los jugadores ven el mismo nivel en el mismo lugar. Cómo hacerlo **(propuesta)**:
- `plan-niveles-bombas.json` con la semilla y la dificultad de cada nivel (fácil / normal / difícil), igual que `plan-niveles-deslizante.json`, y una herramienta de consola `sortear-niveles-bombas.mjs` que lo genera.
- Cada nivel es un registro corto de parámetros para `construir`: `{ cols, filas, bots: [n1..n5], bloques, items, vidas, semilla }`; la semilla del mapa hace que el tablero salga siempre igual (`construir` ya acepta una función de azar, así que se le pasa un generador con semilla). Así el archivo de niveles queda pequeño en vez de guardar 3 900 tableros completos.
- La dificultad sigue la **sección 8**: tramos de 100 niveles (5 países), de 50 % fáciles / 40 % normales / 10 % difíciles al principio a 25 / 40 / 35 al final, revueltos dentro del tramo, con `compartido/dificultad-niveles.js`. **(propuesta)** que los 20 niveles de México sean todos fáciles y el primero de cada país también (para entrar a cada país con calma).
- Qué significa «fácil / normal / difícil» en Bombas **(propuesta)**: fácil = mapa chico, pocos monstruos de nivel bajo, más vidas y más mejoras; normal = mapa mediano y mezcla de monstruos; difícil = mapa grande (hasta 40×40), monstruos de nivel alto, menos mejoras y menos vidas.
- No cambiar semilla ni porcentajes después de publicar.

**3. Enemigos de varios niveles según el avance (decidido).** Ya existen 5 (`BOTS`): 🎈 Globo · 🐛 Gusano · 👻 Fantasma · 🤖 Robot · 😈 Demonio. Aparición por avance del mapa **(propuesta, por ajustar)**:

| Avance (país nº) | Monstruos que pueden salir | Tamaño típico |
|---|---|---|
| 1 (México) | 🎈 y 🐛 (1 a 3 por nivel) | 10×10 a 15×13 |
| 2 a 20 (Latinoamérica) | + 👻 | 13×11 a 21×17 |
| 21 a 60 | + 🤖 | 17×15 a 27×21 |
| 61 a 120 | + 😈 (pocos) | 21×17 a 33×25 |
| 121 a 195 | mezcla de todos; más 🤖 y 😈 | 27×21 a 40×40 |

**4. Mejoras (decidido):** 💣 hasta 5 bombas a la vez; 🔥 alcance hasta **8**, y la llama **atraviesa las cajas** (con alcance N rompe hasta N cajas seguidas); ⚡ **8 niveles** de velocidad; ❤️ vida extra (hasta 9) y 🛡️ escudo de un golpe. Ya están hechas.

**5. Otras mejoras posibles (propuesta; ❤️ y 🛡️ ya entraron, el resto se decide después):**
- 🕹️ **Detonador**: explota las bombas cuando el jugador quiere (cambia mucho el juego; mejor para niveles avanzados).
- 👟 **Patada**: empuja las bombas en línea recta.
- 🧊 **Congelar**: los monstruos se quedan quietos unos segundos.
Cada una necesita su lugar en `TIPOS_ITEM`, su dibujo, su sonido y que el bot de comprobación la entienda antes de generar niveles.

**6. Metas y temas por nivel (ideas, por decidir):** hielo (resbala), jaulas, portales, **jefe** al final de cada país (nivel 20) o cada 10 niveles, rescatar animalitos. Hoy la única meta es «romper la caja de la puerta 🚪, eliminar a los monstruos y entrar».

**7. Lo que NO cambia:** 1 punto de portal por nivel pasado la primera vez (`encolarNivel("bombas")`), el Modo libre no da puntos, las monedas/estrellas se deciden aparte (sección 3 de los estándares) antes de generar niveles porque cambian la pantalla de victoria.

## Estado (estándares, secciones 10 y 13)
- Hecho (24 nov 2026, actualizado el 27 nov con los estándares nuevos): **inicio con mapa SIN pantalla de inicio** (13.2): al cargar se llama `abrirMapa()` y se ve el país donde va el jugador (México si es nuevo) con «▶ Jugar» (después «▶ Continuar») en el centro y, arriba, 🌍 Mapa · 🗂️ Niveles · **♾️ Modo libre** (`botonesExtra`, `b-morado`) · ℹ️ Info. Navegación 13.3: 🎮, ☰ y ⚙️ cuadrados; **⚙️ solo se ve cuando el ☰ está oculto** (vista principal del mapa) y nunca los dos a la vez (`pintarBotonMenu`); el ☰ dice «Atrás» en las vistas internas del mapa, «Volver al menú principal» en el Modo libre y al perder, «Pausa» en una partida libre. Mapa de un solo país (`crearEtapas({ porEtapa: 20, soloPaises: true })` + `montarMapa({ unPais: true, columnas: 4 })`). **Modo libre** como pantalla propia (5 dificultades solo con emoji 😁 😬 😐 😡 😈, nota, 🏆 récord **por dificultad**, ▶ Jugar; Esc vuelve al mapa). Pausa del Modo libre («Seguir jugando · ⚙️ Ajustes · Salir a elegir dificultad») y «¿Salir?» de los niveles (aún sin uso), ambas con ⚙️ Ajustes como `extras` (`abrirAjustes({ alCerrar })`: al cerrarlo vuelve la pausa). Fin de partida con `.sobre-tablero` (sin velo). «Cómo se juega» se abre con ℹ️ Info del mapa. ⚙️ Ajustes con 📲 Instalar · 🌙/☀️ · 💾 Copia · 🗑️ Borrar (pruebas) · Cerrar, con las ventanas `.pausa-*` (sin `confirm()`); el botón flotante de madera se oculta con `data-madera-boton="oculto"`.
- Cambios de comportamiento: el 👤 «Iniciar sesión» ya no es un botón del juego, ahora es el chip «Sin sesión / nombre» (el acceso con Google está en el portal); ya no hay ℹ️ en la pausa (la ayuda está en ℹ️ Info del mapa, como pide el estándar; si se quiere dentro de la partida, basta volver a agregarlo a `extras`); el récord ya no es uno solo sino uno por dificultad (`record` conserva el mejor de todos); se quitaron el título 💣 y los textos del menú viejo, `#info` y `#aviso-niveles`.
- `MOSTRAR_BORRAR_HISTORIAL = true` en `juego-bombas.js`: botón de pruebas en Ajustes. **Ponerlo en `false` antes de publicar.**
- **Niveles: NO generados a propósito** (`NIVELES_CREADOS = 0`). Al tocar un nivel sale «🚧 Los niveles todavía no están creados». Al crearlos, completar `iniciarNivel` (el comentario del código dice dónde), `encolarNivel("bombas")` al ganar y la ventana de victoria `.sobre-tablero` con «Siguiente nivel ▶».
- Probado con Chromium sin pantalla (PC, celular vertical 390×780 y horizontal 780×360): mapa directo, ⚙️ de la esquina, Modo libre, partida, pausa con Esc y ☰, ℹ️, mapa y vista interna, Ajustes y madera oscura, sin errores de consola y sin solapes entre la barra, los cuadros, el lienzo y la cruz. **NO probado en celular real** (tamaño de la cruz y el 💣 en horizontal, donde el 💣 roza unos píxeles el borde derecho del lienzo; cámara en mapas grandes). Pendiente: monedas (el chip dorado va bajo la sesión), sonido de ganar/perder revisado y decidir mecánicas antes de generar niveles. La lógica de la llama (cajas seguidas, huecos, muro fijo, mejoras descubiertas, puerta bajo la 2.ª caja, topes 8 y 8 niveles de ⚡) se probó en Node, más 20 partidas simuladas con alcance 8 y 5 bombas sin errores; ❤️ y 🛡️ se probaron en Node (recoger, tope de 9 vidas, escudo contra llama y contra monstruo, gracia de 1 s, no acumula, pasa de ronda, frecuencias, 32 partidas simuladas) y en el navegador (se ven, se recogen caminando y el escudo absorbe el golpe).

## Instalar SOLO este juego (24 nov 2026, sección 13.9)
Se puede instalar en el celular o la PC **por separado del portal**: otra app, con su propio ícono, y al abrirla solo existe Bombas.
- **Archivos (todos en `bombas/`):** `manifest-bombas.webmanifest` (id `juego-bombas-el-polo`, `scope` = esta carpeta, `start_url` con `?app=1`), `sw-bombas.js` (service worker propio; caché `app-bombas-vN`, que no empieza con `juegos-` para que el `sw.js` del portal no la borre; sube `VERSION` solo si agregas o quitas archivos de su lista) e íconos (`any` 192 y 512 con esquinas redondeadas; `maskable` 512 y `apple-touch` 180 a sangre completa con fondo sólido y la 💣 dentro del 80 % central; 💣 sobre el morado del juego).
- **Botón «📲 Instalar solo este juego»** (`b-azulmarino`) en ⚙️ Ajustes, primero de la lista; se oculta si ya estás dentro de una app instalada. Usa `beforeinstallprompt` (Android/Chrome/PC; el `<head>` lo guarda en `window.__pwa`); en iPhone/iPad y en navegadores internos (WhatsApp, Facebook…) escribe las instrucciones a mano en la misma ventana.
- **Dentro de la app instalada sola** (`?app=1` + `display-mode: standalone`, recordado en `sessionStorage` como `bombas_app`): se oculta 🎮 y el chip pasa a «👤 Iniciar sesión» tocable (sin portal no habría dónde iniciar sesión).
- **Sin internet:** guarda la página, la lógica, los módulos de `compartido/` que usa (incluido `almacen.js`), la madera, los contornos y las banderas (estas «lo mejor posible»).
- **Probado** con Chromium sin pantalla: Chrome no reporta ningún error de instalabilidad, el manifest y los 3 íconos cargan, el service worker se registra con alcance `bombas/` y guarda 26 archivos, y con la red cortada abren el inicio, una partida y el mapa. **NO probado en celular real** (el cuadro de instalar y el ícono adaptable de Android).
- **Al subir al sitio:** subir juntos `index-bombas.html`, `juego-bombas.js`, `sw-bombas.js`, `manifest-bombas.webmanifest` y los 4 PNG; si los íconos no se sirven desde esa ruta (carpeta sin subir, mayúsculas distintas), Chrome no ofrece instalar o instala un ícono transparente (lo mismo que pasó con el portal).
- Para cambiar un ícono hay que **desinstalar y volver a instalar** la app.

## Para registrarlo (sección 5 de ESTANDARES-juegos.md)
1. `juegos.js`, junto a las demás líneas, y agregar `"bombas"` a `EN_DESARROLLO`:
   `{ id: "bombas", nombre: "Bombas", icono: "💣", descripcion: "Pon bombas, rompe bloques y elimina a los monstruos sin quedar en la explosión (estilo Bomberman).", carpeta: "bombas" },`
2. `sw.js`, en `JUEGOS`: `bombas: ["juego.js", "logica.js"],` y subir `VERSION` (hoy 180).
3. README principal: fila en «Mapa de archivos» y nota en «Estado».
