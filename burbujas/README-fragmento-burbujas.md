<!-- PROYECTO: Portal Juegos · fragmentos para el README principal (raíz) y para README-burbujas.md -->

## 1) Nota para la sección «Estado»

- Burbujas (24 nov 2026): migrada al **inicio con mapa** (ESTANDARES-juegos.md, sección 13, como 5deslizante) y al **mapa solo de países** (sección A-bis: 195 × 20 = 3 900 niveles; antes 22 600). Sigue en `EN_DESARROLLO`.
  - Inicio: pantalla única al abrir (♾️ Modo libre · ▶ Jugar · 🗺️ Mapa · ⚙️ Ajustes); después el menú principal es el mapa (`unPais`, `columnas: 4`, botón extra ♾️ Modo libre, Info).
  - Navegación cuadrada (🎮 y ☰ solo icono). ☰: oculto en inicio y en la vista principal del mapa; «Atrás» en el resto del mapa; «Pausa» en Modo libre; «Volver al menú principal» en un nivel (abre «¿Salir?»).
  - Dentro de un nivel: barra 🗺️ + botón verde con «Nivel k · País» y tres cuadros azules (Nivel/Ronda · Puntos · Récord). Derrota y victoria van encima del tablero (sin velo). Cómo se juega = ventana `.pausa-*`.
  - Modo libre: pantalla propia con 5 botones de emoji (😁😬😐😡😈; la 5.ª se llama «Demoníaco», id `experto`), nota, récord por dificultad (`libre: { id: { puntos, rondas } }` dentro de `burbujas_progreso_v1`) y selección recordada en `burbujas_libre_v1`.
  - Puntos del portal: exactamente 1 por nivel pasado por primera vez (`encolarNivel`), el Modo libre no da. Se quitó `PUNTOS_POR_PERFIL`.
  - Progreso: `hecho` es un solo número; `max` ya no se guarda (siempre `hecho + 1`). Lo guardado antes se lee igual. Si había avance en el mapa de 22 600 niveles, queda recortado a 3 900.
  - `bot-burbujas.mjs`: `--total` por defecto 3900. Con la muestra `--desde 1 --hasta 3900 --cada 650` pasan 6 de 6 (usó el reparto de dificultad aproximado porque `compartido/dificultad-niveles.js` no estaba en el entorno).
  - Probado con un DOM simulado en Node (pantallas, botón ☰, pausas, Modo libre, Ajustes, victoria, derrota, 1 punto por nivel, país completo, récord por dificultad). NO probado en navegador ni en celular.

## 2) Antes de publicar Burbujas

1. `MOSTRAR_BORRAR_HISTORIAL = false` en `juego-burbujas.js` (si no, se puede reiniciar el progreso y volver a ganar el punto de cada nivel).
2. Quitar `burbujas` de `EN_DESARROLLO` en `juegos.js` y subir `VERSION` de `sw.js` (los juegos se sirven copia primero).
3. Probar en celular vertical y horizontal el espacio del lienzo (se reservan ≈ 184 px arriba en celular vertical, ≈ 140 px en pantalla ancha y una columna de 250 px a la izquierda en celular horizontal bajo) y que la barra del nivel no tape nada.

## 3) Pendiente

- Crear y afinar los niveles (ahora sí: total fijo en 3 900; afinar `parametrosNivel`/`FORMAS` y comprobar con el bot).
- Decidir si el Modo libre lleva «💾 Guardar partida» (hoy no) y si Burbujas tendrá monedas/estrellas (hoy no; entonces habría chip de monedas y celebración, sección 13.5).
- El botón 🔊 ya no es flotante: está en ⚙️ Ajustes y en la pausa.
- El inicio de sesión se hace en el portal (el chip solo muestra «Sin sesión» o el nombre), igual que en Deslizante.
