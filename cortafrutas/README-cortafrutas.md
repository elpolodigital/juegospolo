# Corta Frutas

Ruta: `cortafrutas/README-cortafrutas.md` · Especificaciones del juego. Nombre provisional; id de puntos `cortafrutas`.

## Estado (24 nov 2026)
Solo el **menú** está hecho, con el estándar **«inicio con mapa» sin pantalla de inicio** (`ESTANDARES-juegos.md`, sección 13 en su versión del 27 nov 2026; referencia: Buscaminas): el juego abre **directo en el mapa de México**. La partida (frutas, corte, bombas) aún no existe: `iniciarPartida()` y `jugarNivel()` en `juego-cortafrutas.js` son los puntos donde se conectará.

## Archivos
| Archivo | Para qué sirve |
|---|---|
| `index-cortafrutas.html` | Navegación cuadrada (🎮, ☰ y ⚙️), chip de sesión y pantalla de Modo libre. **No hay pantalla de inicio.** Los estilos salen de `compartido/inmersivo.css` |
| `juego-cortafrutas.js` | Pantallas, mapa de países (`montarMapa`), Modo libre, ⚙️ Ajustes, progreso y sincronización con la cuenta |
| `logica-cortafrutas.js`, `generador-cortafrutas.js`, `generar-niveles-cortafrutas.mjs` | Solucionador, fábrica y bot de niveles (sin pantalla; el `.mjs` es de consola y no va en `sw.js`). Plan de **195 países × 20 niveles** |
| `motor-cortafrutas.js` | Motor de la partida en tiempo real (sin pantalla). Sin conectar todavía |
| `niveles-cortafrutas.js`, `datos-niveles-cortafrutas.js` | Los **3 900 niveles** (`nivel(n)`; los datos los escribe `generar-niveles-cortafrutas.mjs --unir`, 0,43 MB) |

## Lo que cambió respecto al menú anterior
- **Primera pantalla = el mapa** (13.2, 27 nov 2026): sin `#pantalla-inicio` ni botones `btn-inicio-*`; el juego arranca con `abrirMapa()`. Se ve México con «▶ Jugar» (después «▶ Continuar · Nivel N») en el centro y arriba 🌍 · 🗂️ Niveles · ♾️ Modo libre · ℹ️ Info (los pone `compartido/mapa-niveles.js`; el juego solo pasa `botonesExtra` y `alInfo`).
- **Navegación (13.3):** 🎮, ☰ y **⚙️** cuadrados, solo icono. ⚙️ (`b-cielo`, `id="btn-ajustes"`) ocupa el lugar del ☰ mientras el ☰ está oculto (vista principal del mapa); en 🌍 Mapa y 🗂️ Niveles se ve el ☰ «Atrás» y en el Modo libre «Volver al menú principal»; nunca se ven los dos a la vez (`pintarBotonMenu()`).
- **Chip de sesión** con la clase `chip chip-sesion` (la de `inmersivo.css`; antes llevaba estilos propios en el HTML).
- **Mapa solo de países** (A-bis): `crearEtapas({ porEtapa: 20, soloPaises: true })` + `montarMapa({ unPais: true, columnas: 4 })` = **195 países × 20 = 3 900 niveles**. Antes: 226 etapas × 100 (32 estados + 194 países). El mapa es ahora el menú principal; el botón «🎯 Niveles» del menú viejo desaparece (está dentro del mapa).
- **Modo libre** (7.2 / 13.7): Dificultad con los 5 emojis estándar (😁 😬 😐 😡 😈; «Experto» pasa a **Demoníaco**) y un grupo **Modo** (⏱️ Con reloj / ♾️ Sin tiempo límite). Récord por combinación (`"<modo>-<dif>"`). Sin monedas ni puntos de portal. No lleva «Partidas guardadas»: en una partida en tiempo real no se puede guardar a medias.
- **ℹ️ Info** (provisional): ventana «Cómo se juega» con las reglas del motor en tiempo real; hay que ajustarla cuando exista la partida.
- **⚙️ Ajustes** (13.8; se abre con el ⚙️ de la esquina, y `abrirAjustes({ alCerrar })` ya está listo para llamarse desde las pausas): 🌙/☀️ madera (el botón flotante se oculta con `data-madera-boton="oculto"`), 💾 copia de seguridad (`almacen.js`), 🗑️ borrar historial (**solo pruebas**: `MOSTRAR_BORRAR_HISTORIAL`, debe quedar en `false` antes de publicar) y Cerrar. «Instalar solo este juego» es opcional (13.9) y no se hizo.
- **Progreso** (A-bis punto 4): `cortafrutas_progreso_v1` = `{ v: 1, hechos (un solo número), libre: { "<modo>-<dif>": mejor puntaje } }`, sincronizado con `conectar()` (gana el nivel más alto y el mayor puntaje de cada combinación). El `{ max, hecho }` anterior era del mapa viejo y se ignora: **borra la clave `cortafrutas_progreso_v1` en tus dispositivos de prueba**. Claves nuevas: `cortafrutas_libre_v1` (última selección) y el progreso; ambas terminan en `_v1` y entran en la copia de `almacen.js`.
- Esc: en el Modo libre vuelve al mapa; dentro del mapa sube un paso (lo maneja `mapa-niveles.js`).

## Revisión 13.11
1. Madera clara/oscura y canvas transparentes: ✅ (script del `<head>`, `fondo-madera.js`, sin fondo propio).
2. Navegación 13.3: ✅ 🎮 · ☰ · ⚙️ cuadrados, ⚙️ en lugar del ☰ en la vista principal · `hud-der columna` con `chip-sesion`: ✅ (aún no hay monedas).
3. Primera pantalla 13.2: ✅ abre directo en México (sin `#pantalla-inicio`), con «▶ Jugar» al centro y 🌍 · 🗂️ · ♾️ · ℹ️ arriba.
4. Mapa 13.4: ✅ probado en PC 1280×720, celular vertical 390×780 y horizontal 780×390; México abre con «▶ Jugar · Nivel 1» dentro del país, «0 de 20 niveles completados», 🌍 · 🗂️ · ♾️ arriba. Probado: PC 1280×720 y celular 390×780, sin sesión. **No probado:** con sesión, con progreso de la nube, ni con el dedo en celular real.
5. Dentro del nivel 13.6: ⏳ no existe la partida.
6. Modo libre 13.7: ✅ (sin Partidas guardadas, ver arriba).
7. Ajustes 13.8: ✅ (`MOSTRAR_BORRAR_HISTORIAL = true` mientras duren las pruebas).
8. Registro (sección 5): ⏳ falta `juegos.js` (id `cortafrutas`, en `EN_DESARROLLO`), `sw.js` (los módulos de `compartido/` que usa, `contornos-paises.js`, `posiciones-paises.js` y las banderas) y la fila en el README del portal.

## Niveles: 3 900 hechos (24 nov 2026)
195 países × 20 niveles, en el orden de `PAISES_MUNDO` (México = niveles 1 a 20; Estados Unidos = 481 a 500; China = 3 881 a 3 900). El nivel `n` es `nivel(n)` de `niveles-cortafrutas.js`. `HAY_NIVELES = true` en `juego-cortafrutas.js`.
- **Qué es cada nivel:** 12 oleadas × 6 a 12 carriles (modelo en `logica-cortafrutas.js`). Se acepta solo si el solucionador por backtracking demuestra que se puede sobrevivir y que las vidas que cuesta el máximo coinciden con su clase: **0 fácil · 1 medio · 2 difícil**. Sin repetidos.
- **Dificultad (sección 8):** por tramos de 100 niveles (5 países, 39 tramos), de 50/40/10 % en el primero a 25/40/35 % en el último. Totales: 1 462 fáciles (37,5 %), 1 560 medios (40 %), 878 difíciles (22,5 %). **México es todo fácil** (`MEXICO_FACIL`); los otros 4 países del primer tramo se reparten el resto.
- **Tamaños:** cada país reparte sus 20 niveles entre los 7 tamaños (20 = 7 × 2 + 6; el tamaño que se queda con 2 rota de país en país), de menor a mayor y, dentro de cada tamaño, de fácil a difícil. El último nivel de cada país es de 12 carriles. En total: 557 niveles de cada tamaño (558 de 12).
- **Comandos** (consola, Node 18+; Corta Frutas tarda unos 3 s en todo): `node generar-niveles-cortafrutas.mjs` → `--unir` → `--verificar` (vuelve a resolver los 3 900 y revisa plan, clase, tamaño, mezcla y repetidos). Borrar antes la carpeta `generados/` vieja (era del mapa de 226 etapas).
- **No cambiar después de publicar** (`ESTANDARES-juegos.md`, sección 10). Mientras el juego siga en `EN_DESARROLLO` se pueden regenerar.
- Ojo: el nivel 1 salió idéntico al del mapa viejo (misma semilla y primer lugar del plan); el resto cambió.
