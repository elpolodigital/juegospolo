# Agario: niveles, tipos de partida y bots con personalidad (29 nov 2026)

## Qué cambió (en `juego-2agario.js`, `verificar-2agario.mjs` e `index-2agario.html`)
- **Los 3 900 niveles ya se juegan.** Tocar un nivel del mapa arma la partida según su tipo (`cfgDeNivel`): 🎯 **masa** (llega a la meta), ⏱️ **tiempo** (sobrevive N segundos con bots que te acosan: 😠 te siguen · 🤬 te persiguen mucho · 👿 te cazan sin parar) y 🔎 **buscar** (cómete a un bot con nombre propio que huye de ti). Las bolas azules y los portales salen de `TEMAS` (por país).
- Al cumplir la meta se llama a `terminarNivel(i, escalonDe(...))` (guarda nivel, estrellas y monedas y celebra). Al morir sale «Te comieron» con **Reintentar** y **Mapa**.
- **Cuadros de arriba:** masa → Masa · Tiempo · Meta · tiempo → Masa · Faltan · Meta · buscar → Busca a (nombre) · Tiempo · Pista (cuenta atrás de 75 s; luego «🔎 Sí»). En el Modo libre el tercer cuadro es el Récord.
- **Bot buscado:** es el bot 0 de la partida; su nombre sale de `NOMBRES_BUSCADOS` (con `obj` del nivel). Mantiene siempre su masa (`masaObj`; no come puntitos ni decae), no se divide y no tiene rasgos. Huye de ti en cuanto pesas más del 45 % de su masa y te ve venir desde 1.4× más lejos. Se reconoce por un aro dorado que gira; a los 75 s (`BUSCAR_PISTA`) el minimapa lo muestra con un punto rojo que late.
- **Modo libre con selector de tipo:** ♾️ Masa (5 dificultades) · ⏱️ Sobrevivir (3 acosos) · 🔎 Buscar (3 dificultades). Récords nuevos en el progreso: `tiempo` {acoso: segundos, gana el mayor} y `buscar` {dificultad: segundos, gana el menor}; la nube los une así. `agario_libre_v1` ahora es `{ tipo, dt: { masa, tiempo, buscar } }` y se sigue leyendo el formato viejo `{ d }`.
- **Bots con personalidad** (`darRasgos`: se sortea al aparecer y cada vez que reaparecen; el resto son bots normales): 🕵️ acosador 12 % (sigue a alguien —a ti o a otro— de cerca 12-30 s sin comérselo) · 🐇 elusivo 12 % (huye de todo lo que pese más del 70 % que él y no persigue) · 🎲 impulsivo 15 % (se divide cada 8-22 s porque sí) · 🍽️ comilón 12 % (busca comida a 2.2× de distancia y persigue con la cuarta parte de ganas). Todo en las constantes `PROB_*`, `ACOSO_*`, `IMPULSO_CADA`, `UMBRAL_ELUSIVO`, `ALCANCE_COMILON` y `GANAS_COMILON`.
- **Acoso en los niveles de tiempo:** `cfg.alcance` (te ven y te persiguen desde más lejos) y `cfg.insiste` (tardan más en rendirse) afectan solo a lo que hacen contigo.
- `PUNTOS_LIBRE = false` (el Modo libre no da puntos de perfil); cada nivel da 1 punto del portal, solo la primera vez. `compartido/almacen.js` ya incluye `agario_progreso`.
- `sw-2agario.js`: sin archivos nuevos, no hace falta subir `VERSION`.

## Cómo comprobarlo (solo consola, desde la raíz del repo)
- `node 2agario/verificar-2agario.mjs` (o `revisar`): niveles (tipos por país, primer nivel de masa, México fácil, techos, estrellas), partidas cortas de las 5 dificultades de masa + 3 acosos + 3 de buscar, reparto de rasgos, cada rasgo por separado, bot buscado (nombre, masa fija, sin rasgos) y que se gana un nivel de masa y uno de tiempo. Hoy: **«Todo cumple»**.
- `node 2agario/verificar-2agario.mjs acoso 8 200` y `... buscar 8 300`: miden con el jugador automático. Resultado de hoy: acoso → mediana 200 s con 😠, 173 s con 🤬 y 74 s con 👿 (6 vidas, tope 200 s). Buscar (jugador que va directo al buscado en cuanto es 30 % más grande) → lo encontró 4/8 en Fácil (mediana 152 s), 2/8 en Normal (231 s) y 0/8 en Difícil, donde hace falta pesar más de 312 y el buscado casi corre como tú.

## Metas calibradas (29 nov 2026, `niveles-2agario.js`)
- Medido con el jugador automático (un piso: una persona lo hace mejor porque se divide y usa portales): `calibrar 30 1 2 3`, `acoso 10 420`, `buscar 8 300`.
- **Masa:** de 80 a 700 (`MASA_FIN`), techos `TECHO_MASA = [750, 650, 550]` (Fácil · Normal · Difícil). El automático llega a 600 el 37 % / 30 % / 10 % y tarda ~6 min; los techos quedan donde una persona los logra en pocos minutos.
- **Tiempo:** de 45 s a 5 min (`TIEMPO_FIN`), techos `TECHO_TIEMPO = [300, 240, 180]`. Con 😠 la mediana del automático pasa de 420 s; con 🤬 el 50 % llega a 240 s; con 👿 el 50 % llega a 120 s.
- **Buscar:** bot buscado más suave en Normal (160, fuga 0.87) y Difícil (210, fuga 0.92). El automático (que va directo al buscado al ser 30 % más grande) lo encontró 6/8 en Fácil, 2/8 en Normal y 1/8 en Difícil. Estrellas: 240 · 180 · 130 · 90 · 60 s.
- Reparto de metas: los niveles de México piden 60-110; los del último país, 500-750 de masa o 180-240 s. Pocas metas topan con su techo en Fácil (6 de 899) y más en Difícil (94 de 515), como se busca.
- **Botones del mapa:** el color es la dificultad (🟢 Fácil · 🔵 Normal · 🔴 Difícil) y el ícono (🎯 ⏱️ 🔎) es el tipo; los niveles pasados muestran sus estrellas. El ℹ️ Info explica niveles, tipos, bots y Modo libre.
- **Desde que se publique, no cambies** `TECHO_*`, `MASA_*`, `TIEMPO_*`, `ACOSO`, `BUSQUEDA` ni `TEMAS`: los jugadores verían otro nivel con el mismo número.

## Falta
- **Sin probar en navegador ni celular:** pantalla del Modo libre (3 filas de botones), cuadros «Faltan» / «Busca a» / «Pista», aro dorado y punto del minimapa, fin con Reintentar y Mapa, y los botones del mapa con color e ícono.
- Jugar unos niveles con gente antes de publicar (sobre todo 👿 y buscar Difícil). `monedasDe` (15 a 40) sigue provisional; `PROBAR_NIVELES` debe quedar en `false`.
- Los rasgos de los bots no se dibujan; si se quiere ver quién es quién, hay que agregarlo.
