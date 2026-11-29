# Agario: niveles, tipos de partida y bots con personalidad (29 nov 2026)

## Qué cambió
- **3 tipos de nivel** (`niveles-2agario.js`, 3 900 niveles con semilla): **masa** (llega a una masa), **tiempo** (sobrevive N segundos mientras te acosan: 😠 te siguen · 🤬 te persiguen mucho · 👿 te cazan sin parar) y **buscar** (encuentra y cómete a un bot con nombre que huye de ti; tras 75 s el minimapa lo señala).
- **Reparto:** México (niveles 1-20) solo masa y Fácil · etapa 2: 16 masa + 4 tiempo · etapa 3: 14 + 4 + 2 buscar · desde la etapa 4: 12 + 5 + 3. El 1.er nivel de cada país es de masa. Dificultad por tramos de 100 niveles, 50/40/10 % → 25/40/35 % (sección 8).
- **Temas por país** (`TEMAS`): Clásico · Pocas bolas azules · Lluvia de bolas azules · Sin portales (`cfg.orbes`, `cfg.portales`).
- **Modo libre** con selector de tipo: ♾️ Masa · ⏱️ Sobrevivir · 🔎 Buscar. Récords nuevos en el progreso: `tiempo` {dif: segundos, gana el mayor} y `buscar` {dif: segundos, gana el menor}.
- **Bots con personalidad** (se sortea al aparecer y cada vez que reaparecen; `darRasgos`): 🕵️ acosador (sigue a alguien 12-30 s sin querer comérselo) · 🐇 elusivo (huye de todo lo parecido a él, no persigue) · 🎲 impulsivo (se divide cada 8-22 s porque sí) · 🍽️ comilón (busca comida más lejos y casi no persigue). Probabilidades en las constantes `PROB_*` de `juego-2agario.js`.
- `PUNTOS_LIBRE = false`: el Modo libre no da puntos de perfil (secciones 7.2 y 11). Cada nivel da 1 punto del portal, solo la primera vez.
- `compartido/almacen.js`: se agregó `agario_progreso` a `CLAVES_EXTRA` (no terminaba en `_vN` y no entraba en la copia de seguridad).
- `verificar-2agario.mjs`: `revisar` (por defecto), `calibrar` y `acoso`.

## Falta
- **Metas provisionales.** `TECHO_MASA` y las metas de masa salen de pocas partidas del jugador automático (que no se divide ni usa portales). `TECHO_TIEMPO` se midió con 8 vidas por nivel de acoso. Afinar con `node 2agario/verificar-2agario.mjs calibrar 40 1 2 3` y `... acoso 20 300`, y probar con gente, antes de publicar los niveles (después ya no se cambian).
- Estrellas (`escalonDe`) y monedas (15 a 40) son provisionales.
- Sin probar en navegador ni celular: pantalla del Modo libre (3 filas), cuadros «Faltan» / «Busca a», pantalla de fin con «Reintentar» y «Mapa».
- `sw-2agario.js`: sin archivos nuevos, no hace falta subir `VERSION`.
