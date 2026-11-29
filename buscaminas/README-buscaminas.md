# Buscaminas

Ruta: `buscaminas/README-buscaminas.md` · Aquí se anotan las especificaciones del juego. Se va ampliando conforme se pidan cambios.

Estándares que sigue: **inicio con mapa** (`ESTANDARES-juegos.md`, sección 13, el de Puzle deslizante pero **sin pantalla de inicio**: ver `ESTANDARES-cambio-inicio.md`), **mapa solo de países** (sección A-bis) y **recompensas** (sección 12: 1 punto de portal por nivel pasado por primera vez).

## Archivos
| Archivo | Para qué sirve |
|---|---|
| `index-buscaminas.html` | Las pantallas (Modo libre y partida; el mapa lo dibuja `compartido/mapa-niveles.js`) y los estilos del tablero. Todo lo demás sale de las clases compartidas de `compartido/inmersivo.css` (bloque «INICIO CON MAPA») |
| `juego-buscaminas.js` | Lógica: pantallas, mapa, tablero, zoom, récords, puntos, progreso en la nube, Ajustes e instalación |
| `niveles-buscaminas.js` | Tamaño y minas de cada nivel (3 900) y del Modo libre. Son solo cuentas: no usa `document` ni Firebase |
| `bloque-estrellas-para-inmersivo.css` | **Ya no hace falta subirlo**: sus estilos (`.est`, `.fila-est`, `.est.pop`, `.meta-estrellas`) quedaron al final de `compartido/inmersivo.css` (28 nov 2026) |
| `verificar-niveles-buscaminas.mjs` | Herramienta de desarrollo (no va en `sw.js`): `node buscaminas/verificar-niveles-buscaminas.mjs` revisa los 3 900 niveles y el Modo libre (rangos, repetidos, minas que bajan, reparto de dificultad, monedas, límites de estrellas, determinismo) y termina con código 1 si algo falla |
| `manifest-buscaminas.webmanifest`, `sw-buscaminas.js`, `icono-180/192/512-buscaminas.png`, `icono-maskable-512-buscaminas.png` | Instalar solo este juego (ver el final) |

## Pantallas
- **Sin pantalla de inicio** (27 nov 2026): al abrir el juego (o recargar) lo primero que se ve es el **mapa del país donde va el jugador**; si es nuevo, **México**, con «▶ Jugar» en el centro (después, «▶ Continuar · Nivel N»). Nada se muestra antes sobre la madera.
- **Mapa = menú principal y primera pantalla** (`compartido/mapa-niveles.js` con `soloPaises` y `unPais`, 4 columnas): la silueta del país donde va el jugador se llena de agua con cada nivel; «▶ Jugar» (hasta pasar el primer nivel) o «▶ Continuar · Nivel N» va en su centro. **Arriba del mapa** están los botones: 🌍 Mapa (el mundo con solo los países abiertos), 🗂️ Niveles (los 20 del país), ♾️ Modo libre (`botonesExtra`) e ℹ️ Info («Cómo se juega», `alInfo`). **⚙️ Ajustes** va en la esquina de arriba a la izquierda (ver Navegación). Cada botón de nivel muestra su tamaño y se pinta por dificultad: **verde fácil · azul normal · rojo difícil**.
- **Modo libre**: ver más abajo. No da puntos.
- **Partida**: arriba al centro, 🗺️ y el botón verde con el nombre del nivel («Nivel 3 · México»; en Modo libre «♾️ Modo libre 😐»); debajo, tres cuadros azules **💣 Minas · ⏱ Tiempo · 🏆 Mejor**; el tablero centrado; el mensaje (en los niveles lleva las estrellas y la meta para la siguiente); y abajo los botones (🙂 · 🚩 · 💡 · 🔍 · ➡️). El chip de monedas pasa a la izquierda del 🗺️.

## Navegación
- **🎮** (cuadrado, solo icono, `b-azuloscuro`): vuelve al portal. Se oculta en la app instalada sola.
- **☰** (cuadrado, `b-verdeclaro`, solo icono; el texto va en `title` y `aria-label`) y **⚙️ Ajustes** (cuadrado, `b-cielo`, `id="btn-ajustes"`). **Nunca se ven los dos a la vez: ⚙️ ocupa el lugar del ☰ mientras el ☰ está oculto**. Cuando el ☰ se ve y abre una pausa, Ajustes es una opción dentro de esa ventana:

| Pantalla | ☰ | ⚙️ | Al tocar el ☰ |
|---|---|---|---|
| Mapa, vista del país (**la de arriba al abrir**) | oculto | **visible** | — |
| Mapa, vistas internas (🌍 Mapa, 🗂️ Niveles) | «Atrás» | oculto | vuelve al país |
| Opciones del Modo libre | «Volver al menú principal» | oculto | abre el mapa |
| Partida de un nivel | «Volver al menú principal» | oculto (va en «¿Salir?») | ventana «¿Salir?» |
| Partida de Modo libre | «Pausa» | oculto (va en la pausa) | menú de pausa |

- **«¿Salir?»** (niveles; también se abre con 🗺️ y con el botón verde del nombre): ▶ Seguir jugando · **⚙️ Ajustes** · 🚪 Salir al mapa («Se pierde lo avanzado en este tablero.»). **Pausa** (Modo libre): ▶ Seguir jugando · **⚙️ Ajustes** · 🚪 Salir a elegir tablero. Al elegir Ajustes el reloj sigue congelado y, al cerrarlos, vuelve la ventana de pausa. Mientras están abiertas el reloj se congela y el tablero se oculta (no sirve de descanso para pensar); el tiempo en pausa no cuenta.
- **Esc**: abre y cierra las ventanas de pausa; en el Modo libre (opciones) vuelve al mapa; dentro del mapa sube un paso.
- Arriba a la derecha, en columna: el chip de sesión y el de monedas (dentro de un nivel el de monedas pasa a la izquierda del 🗺️). ⛶ abajo a la derecha. El 🌙/☀️ flotante está oculto (`data-madera-boton="oculto"`): la madera se cambia en ⚙️ Ajustes.

## Niveles (3 900)
- **195 países × 20 niveles = 3 900** (mapa solo de países, orden fijo de `PAISES_MUNDO`): México (niveles 1 a 20), el resto de Latinoamérica, Belice, Jamaica, Guyana y Surinam, Estados Unidos (481 a 500), el resto al azar con semilla fija y **China al final (3 881 a 3 900)**. Los niveles se abren en orden y los países de uno en uno.
- Un nivel **no es un tablero fijo**: las minas se colocan al primer toque (la primera casilla y sus 8 vecinas siempre quedan libres). El nivel solo decide **tamaño y cantidad de minas**, con una cuenta fija: el nivel N siempre da lo mismo para todos (`configMapa(n)` → `{ cols, filas, minas, dif, puntos }`).
- **Dificultad por país** (igual que Puzle deslizante): México, 20 fáciles; países 2 a 195, siempre 8 normales; los fáciles bajan de 10 a 5 por país y los difíciles suben de 2 a 7 (≈ 50/40/10 % → 25/40/35 %), revueltos con semilla fija (`20261121 + país × 101`). Total: **1 475 fáciles (37.8 %) · 1 552 normales (39.8 %) · 873 difíciles (22.4 %)**.
- **Tamaño**: cada país trae una «ruta» (área y densidad de minas que suben de su nivel 1 al 20) y cada país arranca un poco más alto que el anterior (diente de sierra: al cambiar de país vuelve a «respirar»). La dificultad inclina el tablero: los fáciles salen un poco más chicos y con menos minas; los difíciles, un poco más grandes y con más. Los 20 tableros de un país son distintos y van **ordenados por minas** (nunca bajan de un nivel al siguiente).
- **Límites** (caben en una pantalla de celular, casilla mínima de 14 px): de 6 a 16 columnas y de 8 a 22 filas, forma de 0.6 a 0.85 (más alto que ancho), minas entre 5 y casillas − 9, densidad entre 6 y 28 %.
- Muestras: nivel 1 = 6×8 con 5 minas · nivel 20 = 9×11 con 13 · nivel 500 = 9×15 con 22 · nivel 1 000 = 11×15 con 30 · nivel 2 000 = 12×20 con 57 · nivel 3 000 = 16×19 con 82 · nivel 3 900 = 16×22 con 99 (28 %).
- **NO cambiar las fórmulas ni la semilla después de publicar**: cambiaría el tablero de niveles ya jugados. `verificar-niveles-buscaminas.mjs` comprueba todo esto.

## Modo libre
- Pantalla propia con **Dificultad** (5 botones solo con emoji, y debajo su nombre y el % de minas), **Tablero** (10 tamaños, del 8×10 al 16×22), el récord de la combinación y **▶ Jugar**. Tablero al azar sin fin; en una partida, 🙂 reinicia y ➡️ pasa al tablero siguiente.
- Dificultades (clave → % de minas): 😁 `muyfacil` 8 % · 😬 `facil` 12 % · 😐 `medio` 18 % (Normal) · 😡 `dificil` 24 % · 😈 `demoniaco` 30 %. Las claves `facil`, `medio` y `dificil` conservan su densidad de antes, así los récords viejos siguen valiendo.
- Minas por tablero (1 a 10): muy fácil 6 9 10 12 14 16 19 21 24 28 · fácil 10 13 16 18 21 24 28 32 36 42 · normal 14 19 23 27 32 37 42 48 54 63 · difícil 19 26 31 36 42 49 56 64 72 84 · demoníaco 24 32 39 45 53 61 70 80 90 106.
- **No da puntos al portal.** Guarda el mejor tiempo de cada combinación. No tiene «partidas guardadas».

## Tablero y controles
- **Toque** abre la casilla; **pulsación larga** (400 ms) o **clic derecho** pone bandera 🚩; el botón 🚩 activa el modo bandera. Tocar un número que ya tiene todas sus banderas abre las casillas que le faltan. Teclado: Enter o Espacio abre, `F` pone bandera.
- **Sin límite de banderas** (24 nov 2026): se pueden poner todas las que se quiera, en los niveles y en el Modo libre. El contador 💣 resta una por cada bandera y **puede quedar en negativo** (más banderas que minas). Al ganar se marcan solas las minas que faltaban y el contador queda en 0.
- En **pantalla horizontal** el tablero se dibuja girado (columnas y filas intercambiadas) para que quepa mejor; la lógica no cambia.
- El tamaño de casilla (14 a 56 px) se calcula con el espacio real que deja el relleno del CSS (barra del nivel y cuadros arriba, botones abajo). **Zoom** 🔍 (o teclas `+` / `−`): pasos de unas 10×10, 8×8 y 6×6 casillas a la vista; el resto se ve arrastrando. Solo aparecen los pasos que de verdad agrandan las casillas.
- 💡 **Detectar mina** (boost, solo en los niveles del mapa; ver abajo).
- 🙂 reinicia el tablero (😵 al perder, 😎 al ganar). ➡️ pasa al siguiente nivel; al terminar un país lleva al mapa (🗺️) para ver subir el agua; en el nivel 3 900 se oculta.

## Tiempos y récords
- Se guarda el **mejor tiempo en segundos** de cada nivel y de cada combinación del Modo libre. El cronómetro arranca con el primer toque. Al unir con la nube gana el **menor** tiempo.

## Monedas
- **De 15 a 45 monedas por nivel**, según sus minas (`monedasDe(minas)` = 10 + 0.35 × minas, entre 15 y 45), **una sola vez por nivel** (la primera vez que se pasa). México (20 niveles) paga 300 en total; todo el juego, 92 295. **El Modo libre no da monedas.** Se ven en el chip dorado 💰 (`.chip-monedas`).
- **Cómo se guardan:** el saldo **no es un número guardado**. Es `monedasGanadas(mapa-hecho) − gastadas`: lo que pagó cada nivel pasado (se calcula con `mapa-hecho`) menos lo gastado en boosts (`gastadas`, que solo crece). Al unir con la nube se queda el **mayor** de cada uno, así nunca se pierde ni se duplica lo ganado. Límite conocido: si se gasta desde dos dispositivos sin conexión antes de sincronizar, los dos usos se cobran una sola vez.

## Estrellas por tiempo (solo adorno)
- Igual que Puzle deslizante: **6 escalones por nivel**: 1 a 3 = estrellas **doradas** (1: pasarlo · 2: el doble del tiempo base · 3: el tiempo base) y 4 a 6 = **moradas**, que reemplazan a las doradas una por una (75 %, 60 % y 45 % del tiempo base). Se pide «menos de». El cronómetro cuenta desde el primer toque.
- **Tiempo base** de un tablero (`limitesEstrellas` en `niveles-buscaminas.js`): `3 s + 0.22 s por casilla + 0.55 s por mina`. Ejemplos (★★ / ★★★ / 1.ª / 2.ª / 3.ª morada, en segundos): nivel 1 (6×8, 5 minas) 33 / 16 / 12 / 10 / 7 · nivel 1 000 (11×15, 30) 112 / 56 / 42 / 33 / 25 · nivel 3 900 (16×22, 99) 270 / 135 / 101 / 81 / 61. **Los números son una primera propuesta**: ajustar el 3, el 0.22 y el 0.55 según cómo se sienta al jugar.
- **No dan monedas ni puntos.** Se guardan en `e123` (`1 a 6`) y gana el escalón mayor al sincronizar; el escalón de un nivel es lo mayor entre lo guardado y lo que da su mejor tiempo, así cambiar los límites nunca quita estrellas ya ganadas. Solo los niveles del mapa dan estrellas.
- **Dónde se ven:** en el botón de cada nivel del mapa (3 estrellitas entre el número y el tamaño; vacías mientras no se pasa), en el resumen de cada país («N / 60 doradas · M / 60 moradas»), en el mensaje al empezar un nivel (con la meta: «Próxima estrella: menos de X s») y al ganar (aparecen girando, con «¡Nueva estrella!» si mejora).
- **Celebración animada (28 nov 2026):** al pasar un nivel por primera vez, o al subir de escalón, salen las estrellas, el país hace «pop», el agua sube y las monedas viajan al chip (`compartido/celebracion-estrellas.js`, conectada en `revisarVictoria`; receta en `ESTANDARES-juegos.md` 13.5.1). `CELEBRAR = false` al inicio de `juego-buscaminas.js` la quita. Repetir un nivel sin mejorar no celebra.

## Boost «Detectar mina» (💡)
- Botón morado con el precio (**300 monedas**, `PRECIO_BOOST`) a la izquierda del 🔍. **Solo en los niveles del mapa**, y solo mientras se juega (las minas se colocan con el primer toque; antes dice «Toca una casilla primero»).
- **Qué hace:** pone una **bandera fija** sobre una mina de verdad (marcada con borde dorado; **no se puede quitar**). Prefiere minas pegadas a una casilla ya abierta, que le sirven al jugador para razonar; si no hay, elige cualquiera sin bandera. Cuenta como una bandera más en el contador de minas (que puede bajar de cero: no hay límite de banderas).
- **Reglas:** **un uso por tablero** (`BOOST_POR_TABLERO`; al reiniciar con 🙂 se puede volver a pagar). No se puede usar si faltan monedas (el aviso dice cuántas) o si todas las minas ya tienen bandera.
- **No cambia nada más:** no afecta al tiempo, a las estrellas ni a los récords del nivel (decisión sin cerrar: si se quiere que usarlo quite estrellas, se cambia en `revisarVictoria`). El precio y los usos son constantes al inicio de `juego-buscaminas.js`.

## Puntos y progreso
- **1 punto de portal por nivel**, solo la primera vez que se pasa (`encolarNivel("buscaminas")`, sección 12). Repetir un nivel o jugar el Modo libre no da puntos. Las monedas y las estrellas (arriba) son del juego y no suman al perfil.
- Todo se guarda en **un solo objeto** en `localStorage`, clave `buscaminas:mejores`: `v` (versión de los datos, hoy 2) · `mapa-hecho` (nivel más alto terminado: **un solo número**, como pide la sección A-bis; el nivel que toca es el siguiente) · `n123` (mejor tiempo del nivel 123) · `e123` (mejor escalón de estrellas, 1 a 6) · `gastadas` (monedas gastadas en boosts) · `3-medio` (mejor tiempo del Modo libre, tablero 3, Normal). Otras claves: `buscaminas:tam`, `buscaminas:dif` (lo último elegido en Modo libre) y `buscaminas:zoom`; el mapa guarda por su cuenta `buscaminas-agua` y `buscaminas-mundo-visto`.
- Progreso «local primero» con `conectar()` (`compartido/progreso.js`): se guarda siempre en el dispositivo y se sincroniza con la cuenta de Google cuando hay internet y sesión. Reglas al unir (`unir()` en `juego-buscaminas.js`): `mapa-hecho`, `e123` y `gastadas` = el **mayor**; los tiempos (`n123` y los del Modo libre) = el **menor**. `limpiar()` valida lo leído (descarta lo que no cuadra y acota a 3 900).
- **Reinicio del 24 nov 2026**: antes el mapa tenía 22 600 niveles (32 estados + 194 países). Como el juego aún no se había lanzado, los datos guardados **sin `v: 2`** se limpian solos al abrir (en el dispositivo y en la nube): solo se conservan los récords del Modo libre; el avance del mapa y los récords por nivel se descartan. Los puntos que el perfil ya había recibido no bajan (si hiciera falta, `herramientas/reiniciar-puntos.mjs`). Si en un dispositivo de pruebas el agua del mapa se ve rara, basta `localStorage.removeItem("buscaminas-agua")` en la consola.

## ⚙️ Ajustes (desde el ⚙️ de la esquina, o dentro de la pausa)
Ventana con el estilo de la pausa: **📲 Instalar solo este juego** (si no estás ya en la app instalada) · **🌙/☀️ Madera oscura/clara** · **Cerrar**. No lleva «Borrar todo el historial» (era solo para pruebas: `MOSTRAR_BORRAR_HISTORIAL` de Deslizante sería `false` al publicar).

## Instalar SOLO este juego (24 nov 2026)
Igual que Puzle deslizante (sección 13.9): otra app, con su propio ícono, y al abrirla solo existe este juego.
- **Archivos (todos en `buscaminas/`):** `manifest-buscaminas.webmanifest` (id `juego-buscaminas-el-polo`, `scope` = esta carpeta, `start_url` con `?app=1`), `sw-buscaminas.js` (service worker propio, alcance = esta carpeta) e íconos `icono-180/192/512-buscaminas.png` e `icono-maskable-512-buscaminas.png` (una bomba 💣 sobre la madera clara, dibujada por código; se pueden cambiar por arte propio con los mismos nombres: el normal con esquinas redondeadas, el maskable a sangre completa con el dibujo dentro del 80 % central y el 180 con fondo sólido).
- **Qué baja:** solo la página del juego, sus niveles, los módulos de `compartido/` que usa, `juegos.js` (lo importa `jugador.js`), la madera y las 195 banderas. Ningún otro juego. Su caché se llama `app-buscaminas-vN` (no empieza con `juegos-`, así el `sw.js` del portal no la borra). **Dos service workers conviven** (portal en la raíz y este en `buscaminas/`): para las páginas de la carpeta manda el del juego. Los dos usan «primero red, luego copia», así que lo que ya existe se actualiza solo: **solo se sube `VERSION` de `sw-buscaminas.js` si se agregan o quitan archivos de su lista** (por ejemplo, si el juego importa un módulo nuevo de `compartido/`).
- **App instalada sola (`ES_APP_SOLA`):** se detecta por `display-mode: standalone` + `?app=1` (se recuerda en `sessionStorage`). Ahí se oculta 🎮 y «Sin sesión» pasa a ser **«👤 Iniciar sesión»**, tocable (`entrar()` de `compartido/jugador.js`).
- En iPhone/iPad y en navegadores internos (WhatsApp, Facebook…) el botón muestra las instrucciones a mano. El progreso lo une la cuenta de Google.

## Pendiente / ideas
- **Probar en navegador y celular real** (todo lo de esta versión se probó solo con las cuentas en Node, no con la pantalla): el espacio del tablero bajo la barra del nivel y los cuadros en vertical, en horizontal y en celular horizontal bajo (los rellenos del CSS se tomaron de las medidas de Deslizante), el zoom en los tableros grandes y el giro del tablero.
- Probar la instalación en Android y iPhone, abrir sin internet e iniciar sesión dentro de la app instalada.
- **Copia de seguridad** (`compartido/almacen.js`): la clave `buscaminas:mejores` no termina en `_v1`, así que **no entra en la copia**; hay que agregarla a `CLAVES_EXTRA` y, si se quiere, un botón «💾 Copia de seguridad» en Ajustes.
- Fin de nivel: hoy el resultado sale en el mensaje y el botón ➡️ está en la fila de abajo; el estándar (sección 6) pide «Siguiente nivel ▶» sobre el tablero.
- **Probar la celebración en celular real** (28 nov 2026: conectada pero NO probada en pantalla): que el chip suba de 1 en 1, que «Continuar» reaparezca, y el texto «N estrellas» sobre el mapa.
- Ajustar con el uso real: los tiempos de las estrellas, el precio del boost (300) y si usarlo debe quitar estrellas.
- Probar el espacio del mensaje de victoria (ahora más alto: estrellas, meta y monedas) y el botón 💡 en vertical, horizontal y celular horizontal bajo.
- «Partidas guardadas» en el Modo libre (sección 13.7): no hay.

## Cambios recientes
- **27 nov 2026 (inicio sin pantalla):** se quitó la pantalla de inicio sobre la madera (♾️ Modo libre · ▶ Jugar · 🗺️ Mapa · ⚙️ Ajustes). Ahora **el juego abre directo en el mapa**: México para quien empieza, con «▶ Jugar»/«▶ Continuar» en el centro y arriba los botones Mapa, Niveles, Modo libre e Info. **⚙️ Ajustes** pasó a la esquina de arriba a la izquierda, en el lugar del ☰ cuando el ☰ está oculto, y dentro de los menús «¿Salir?» y «Pausa» cuando el ☰ se ve. Al abrir Ajustes desde una pausa el reloj no se reinicia (`congelar()` ya no pisa el momento en que empezó).
- **28 nov 2026:** **celebración de estrellas y monedas** conectada (`compartido/celebracion-estrellas.js`; `pintarMonedas(valor)` acepta un valor; `nueva()` la corta); estilos de estrellas pasados a `inmersivo.css`; `niveles-buscaminas.js` suma `monedasDe`, `monedasGanadas`, `limitesEstrellas`, `escalonPorTiempo` y `configMapa` devuelve `monedas` (faltaban y el juego no arrancaba); `almacen.js` incluye `buscaminas:mejores`; `sw-buscaminas.js` v2 (agrega el módulo de la celebración); descripción de `juegos.js` con 195 países y 3 900 niveles.
- **27 nov 2026:** **sin límite de banderas** (antes el tope era igual al número de minas del nivel: 8 o 10 en los primeros). Se quitaron los dos topes (`bandera()` y el boost). El proyecto se migró a otro repositorio de GitHub y a otro proyecto de Firebase (`portalpolo-864b8`): los archivos de Buscaminas no llevan ningún dato del proyecto anterior, así que no hizo falta cambiar nada en ellos. Lo guardado en el repositorio/proyecto viejo (progreso local y de la nube) no pasa al nuevo.
- **24 nov 2026 (2.ª tanda):** **monedas** (15 a 45 por nivel, chip dorado), **estrellas por tiempo** (6 escalones, en el mapa y en el mensaje) y el boost **💡 Detectar mina** (300 monedas). Claves nuevas `e123` y `gastadas`. `bloque-estrellas-para-inmersivo.css` nuevo y herramienta de verificación ampliada.
- **24 nov 2026:** el mapa pasa de 22 600 niveles (32 estados + 194 países × 100) a **3 900** (195 países × 20), con dificultad por país. Nuevo **inicio con mapa** (sección 13): pantalla de inicio, mapa de un solo país, botón verde con el nombre del nivel, tres cuadros de datos, «¿Salir?», 🎮 y ☰ cuadrados y ⚙️ Ajustes. **Modo libre** con 5 dificultades en emojis (antes «Modo infinito», 3) y récord por combinación. Progreso versionado (`v: 2`, `mapa-hecho` como un solo número) con reinicio del avance viejo. **Instalar solo este juego.** `verificar-niveles-buscaminas.mjs` nuevo.
