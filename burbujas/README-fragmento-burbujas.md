<!-- PROYECTO: Portal Juegos · fragmentos para el README principal (raíz) y para README-burbujas.md -->

## 1) Nota para la sección «Estado»

- Burbujas (28 nov 2026): migrada al **inicio con mapa SIN pantalla de inicio** (ESTANDARES-juegos.md, sección 13 actualizada el 27 nov; referencia: Buscaminas) y al **mapa solo de países** (sección A-bis: 195 × 20 = 3 900 niveles; antes 22 600). Sigue en `EN_DESARROLLO`.
  - Inicio: al abrir se ve directo el **mapa** del país del jugador (México si es nuevo), con «▶ Jugar / ▶ Continuar» en el centro y arriba 🌍 Mapa · 🗂️ Niveles · ♾️ Modo libre · ℹ️ Info (`unPais`, `columnas: 4`, `botonesExtra`, `alInfo`). No existe `#pantalla-inicio`.
  - ⚙️ Ajustes: cuadrado en la esquina de arriba a la izquierda, solo en la vista principal del mapa (ocupa el lugar del ☰; nunca se ven los dos). Dentro de «¿Salir?» y de la pausa del Modo libre va como opción y, al cerrarlo, vuelve la pausa. Ajustes: 🗑️ borrar historial (pruebas) · 🌙/☀️ madera · 🔊 sonido · 💾 copia de seguridad · Cerrar.
  - Navegación cuadrada (🎮, ☰ y ⚙️ solo icono). ☰: oculto en la vista principal del mapa; «Atrás» en el resto del mapa; «Pausa» en Modo libre; «Volver al menú principal» en un nivel (abre «¿Salir?») y en las opciones del Modo libre.
  - Chip de sesión con la clase `chip chip-sesion` (el recorte con «…» viene de `inmersivo.css`, versión del 27 nov): hay que subir ese `inmersivo.css`.
  - Dentro de un nivel: barra 🗺️ + botón verde con «Nivel k · País» y tres cuadros azules (Nivel/Ronda · Puntos · Récord). Derrota y victoria van encima del tablero (sin velo). Cómo se juega = ventana `.pausa-*`.
  - Modo libre: pantalla propia con 5 botones de emoji (😁😬😐😡😈; la 5.ª se llama «Demoníaco», id `experto`), nota, récord por dificultad (`libre: { id: { puntos, rondas } }` dentro de `burbujas_progreso_v1`) y selección recordada en `burbujas_libre_v1`.
  - Puntos del portal: exactamente 1 por nivel pasado por primera vez (`encolarNivel`), el Modo libre no da. Se quitó `PUNTOS_POR_PERFIL`.
  - Progreso: `hecho` es un solo número; `max` ya no se guarda (siempre `hecho + 1`). Lo guardado antes se lee igual. Si había avance en el mapa de 22 600 niveles, queda recortado a 3 900.
  - `bot-burbujas.mjs`: `--total` por defecto 3900. Con la muestra `--desde 1 --hasta 3900 --cada 650` pasan 6 de 6 (usó el reparto de dificultad aproximado porque `compartido/dificultad-niveles.js` no estaba en el entorno).
  - Probado con un DOM simulado en Node (pantallas, botón ☰, pausas, Modo libre, Ajustes, victoria, derrota, 1 punto por nivel, país completo, récord por dificultad). NO probado en navegador ni en celular.

## 2) Antes de publicar Burbujas

1. `MOSTRAR_BORRAR_HISTORIAL = false` en `juego-burbujas.js` (si no, se puede reiniciar el progreso y volver a ganar el punto de cada nivel).
2. Quitar `burbujas` de `EN_DESARROLLO` en `juegos.js` y subir `VERSION` de `sw.js` (los juegos se sirven copia primero; hoy está en 232, así que 233).
3. Probar en celular vertical y horizontal el espacio del lienzo (se reservan ≈ 184 px arriba en celular vertical, ≈ 140 px en pantalla ancha y una columna de 250 px a la izquierda en celular horizontal bajo) y que la barra del nivel no tape nada.

## 3) Pendiente

- Crear y afinar los niveles (ahora sí: total fijo en 3 900; afinar `parametrosNivel`/`FORMAS` y comprobar con el bot).
- Decidir si el Modo libre lleva «💾 Guardar partida» (hoy no) y si Burbujas tendrá monedas/estrellas (hoy no; entonces habría chip de monedas y celebración, sección 13.5).
- El botón 🔊 ya no es flotante: está en ⚙️ Ajustes (se llega desde la esquina o desde la pausa).
- El inicio de sesión se hace en el portal (el chip solo muestra «Sin sesión» o el nombre), igual que en Deslizante.

## 4) Subir juntos

`burbujas/index-burbujas.html`, `burbujas/juego-burbujas.js`, `burbujas/logica-burbujas.js`, `burbujas/bot-burbujas.mjs` (solo consola), `compartido/inmersivo.css` (la versión nueva, con `chip-sesion`) y `sw.js` con `VERSION` = 233.
