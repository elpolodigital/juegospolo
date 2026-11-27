# Bombas (estilo Bomberman)

Id de puntos: `bombas`. Tablero de 13×11 casillas: muros fijos, bloques que se rompen, monstruos que patrullan y mejoras escondidas (💣 más bombas, 🔥 más alcance, ⚡ más velocidad).

## Archivos
- `index-bombas.html`: página con el **inicio con mapa** (ESTANDARES-juegos.md, sección 13, como Puzle deslizante): pantalla de inicio (♾️ Modo libre · ▶ Jugar · 🗺️ Mapa · ⚙️ Ajustes), 🎮 y ☰ cuadrados, chip de sesión y 🔊 arriba a la derecha, barra del nivel + tres cuadros (Vidas · Puntos · Récord), Modo libre como pantalla propia, fin de partida «sobre el tablero», cruz y botón 💣 táctiles. Todo el estilo común viene de `compartido/inmersivo.css`; la página solo define el lienzo y los controles táctiles.
- `logica-bombas.js`: reglas sin pantalla (`construir`, `nuevaRonda`, `paso`). `DIFICULTADES_LIBRE` ahora trae `emoji` y la quinta se llama «Demoníaco» (el id sigue siendo `experto`).
- `juego-bombas.js`: pantalla, sonido, controles, pantallas (`mostrar`), pausa, mapa, ⚙️ Ajustes y progreso (`bombas_progreso_v1` = `{ record, libre: { <dificultad>: mejor }, hecho, t }`, sincronizado con `conectar()`; dificultad elegida en `bombas_libre_v1`).

## Reglas
- **Mapas de 10×10 a 40×40** (`MIN_LADO`, `MAX_LADO`): `construir({ cols, filas, … })` acota el tamaño. La pantalla muestra 13×11 casillas y una cámara sigue al jugador; si el mapa es más chico, queda centrado.
- **Puerta 🚪** escondida bajo uno de los bloques más lejanos a la salida. Para ganar hay que romper ese bloque, eliminar a todos los bots y entrar en ella (`puertaRequiereEnemigos: false` la deja abrir aunque queden bots).
- **Mejoras** dentro de bloques: 💣 +1 bomba a la vez (1 → 5), 🔥 +1 de alcance (1 → 5), ⚡ más velocidad (12 → 7 cuadros por casilla). Se conservan entre rondas.
- **Bots con 5 niveles** (`BOTS`): 1 🎈 Globo (al azar) · 2 🐛 Gusano (a veces te sigue) · 3 👻 Fantasma (te sigue seguido) · 4 🤖 Robot (te sigue y nunca pisa casillas en peligro: huye de las bombas) · 5 😈 Demonio (camino más corto hacia ti, huye y pone sus propias bombas, solo si tiene por dónde escapar). Cada uno da 100 × su nivel en puntos.
- **Modo libre** (`DIFICULTADES_LIBRE`): cada dificultad trae su mezcla de bots por nivel, su tamaño inicial (de 11×11 a 31×23) y vidas. Cada ronda crece 2 casillas de ancho y de alto (hasta 40) y suma un bot del nivel más alto de la dificultad (hasta +6).
- **Niveles del mapa** (para después, sección 10): mapa solo de países (sección 4A-bis): **195 países × 20 niveles = 3 900** (antes 22 600, con estados). `construir` ya acepta `bots: [n1..n5]`, `cols`, `filas`, `bloques`, `items` y `vidas`; falta el reparto de tamaños (10×10 a 40×40) y de bots entre los 3 900 niveles, que va junto con la dificultad de la sección 8.

## Estado (estándares, secciones 10 y 13)
- Hecho (24 nov 2026): **inicio con mapa** (13.2) con los cuatro botones en su orden, tamaños y colores; navegación 13.3 (🎮 y ☰ cuadrados; el ☰ se oculta en el inicio y en la vista principal del mapa, dice «Atrás» en las vistas internas, «Volver al menú principal» en Modo libre y fin, «Pausa» en una partida libre); mapa de un solo país (`crearEtapas({ porEtapa: 20, soloPaises: true })` + `montarMapa({ unPais: true, columnas: 4 })`) con ♾️ Modo libre como botón extra e ℹ️ Info; **Modo libre** como pantalla propia (5 dificultades solo con emoji 😁 😬 😐 😡 😈, nota, 🏆 récord **por dificultad**, ▶ Jugar); pausa del Modo libre («Seguir jugando · ℹ️ Cómo se juega · Salir a elegir dificultad») y «¿Salir?» de los niveles (aún sin uso); fin de partida con `.sobre-tablero` (sin velo); «Cómo se juega» y ⚙️ Ajustes con las ventanas `.pausa-*` (sin `confirm()`); 🌙/☀️ y 💾 Copia de seguridad dentro de Ajustes (el botón flotante de madera se oculta con `data-madera-boton="oculto"`).
- Cambios de comportamiento: el 👤 «Iniciar sesión» ya no es un botón del juego, ahora es el chip «Sin sesión / nombre» (el acceso con Google está en el portal); el récord ya no es uno solo sino uno por dificultad (`record` conserva el mejor de todos); se quitaron el título 💣 y los textos del menú viejo, `#info` y `#aviso-niveles`.
- `MOSTRAR_BORRAR_HISTORIAL = true` en `juego-bombas.js`: botón de pruebas en Ajustes. **Ponerlo en `false` antes de publicar.**
- **Niveles: NO generados a propósito** (`NIVELES_CREADOS = 0`). Al tocar un nivel sale «🚧 Los niveles todavía no están creados». Al crearlos, completar `iniciarNivel` (el comentario del código dice dónde), `encolarNivel("bombas")` al ganar y la ventana de victoria `.sobre-tablero` con «Siguiente nivel ▶».
- Probado con Chromium sin pantalla (PC, celular vertical 390×780 y horizontal 780×360): inicio, Modo libre, partida, pausa con Esc y ☰, ℹ️, mapa y vista interna, Ajustes y madera oscura, sin errores de consola y sin solapes entre la barra, los cuadros, el lienzo y la cruz. **NO probado en celular real** (tamaño de la cruz y el 💣 en horizontal, donde el 💣 roza unos píxeles el borde derecho del lienzo; cámara en mapas grandes). Pendiente: monedas (el chip dorado va bajo la sesión), sonido de ganar/perder revisado y decidir mecánicas antes de generar niveles.

## Para registrarlo (sección 5 de ESTANDARES-juegos.md)
1. `juegos.js`, junto a las demás líneas, y agregar `"bombas"` a `EN_DESARROLLO`:
   `{ id: "bombas", nombre: "Bombas", icono: "💣", descripcion: "Pon bombas, rompe bloques y elimina a los monstruos sin quedar en la explosión (estilo Bomberman).", carpeta: "bombas" },`
2. `sw.js`, en `JUEGOS`: `bombas: ["juego.js", "logica.js"],` y subir `VERSION` (hoy 180).
3. README principal: fila en «Mapa de archivos» y nota en «Estado».
