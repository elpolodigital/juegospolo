## 1) Fila nueva para la tabla «Mapa de archivos» (pégala junto a las filas de los demás juegos)

| `serpiente/index-serpiente.html`, `serpiente/juego-serpiente.js`, `serpiente/tipos-nivel-serpiente.js`, `serpiente/README-serpiente.md` | Juego «Serpiente» (id de puntos `serpiente`): el clásico Snake. POR AHORA solo el menú principal estándar del inmersivo (♾️ Partida libre · 🪜 Niveles · 🗺️ Mapa · 🚪 Salir). `juego-serpiente.js` define `DIFICULTADES` (5) y `TABLEROS` (6×10, 8×12, 10×14, 12×16, 14×18, 16×20 columnas×filas), guarda la elección en `localStorage` (`serpiente_ajustes_v1`, `{ dif, tam }`) y monta el mapa estándar (`compartido/mapa-niveles.js`, 100 niveles por etapa = 22 600) con el progreso en `serpiente_progreso_v1` (`{ max, hecho }`). Sin Firebase para abrir; `progreso.js` se carga aparte solo para enviar puntos pendientes |

## 2) Nota para la sección «Estado»

- Serpiente (12 nov 2026, `sw.js` `VERSION` = 164): hecho el menú principal estándar con Partida libre (5 dificultades y 6 tableros), Niveles y Mapa (22 600 niveles por crear; al tocar un nivel avisa «🚧 Los niveles todavía no están creados»). La pantalla NO se ha probado en navegador/celular. Pendiente: la jugabilidad (movimiento, comida, choques, velocidad por dificultad), menú de pausa (`compartido/menu-pausa.js`), puntos y récord por tablero y dificultad sincronizados con `conectar()`, los niveles del mapa, imagen de tarjeta (`imagenes/serpiente.webp`, y anotarla en `ARCHIVOS` de `sw.js`) y quitar «serpiente» de `EN_DESARROLLO` al terminar.

## 3) Tipos de nivel y cómo se reparten (BASES: todavía no hay niveles)

**Regla global:** el borde del tablero es **siempre mortal**. En los niveles con portales, solo las puertas dejan pasar.

### Los 7 tipos

| Tipo | Idea | Reglas base |
|---|---|---|
| 🐍 **Clásico** | Come bolitas y crece | Solo el borde mortal. Es el respiro entre tipos especiales |
| 🧱 **Pasillos y obstáculos** | Bloques y zonas estrechas | Obstáculos fijos; pasillos de distintos anchos que obligan a planear la ruta |
| 🔑 **Llave** | Una fruta especial está bloqueada | Hay que tomar la llave para abrirla, pero **solo se puede tomar con cierto largo** (el nivel lo muestra). Si la serpiente es más corta, pasa por encima sin recogerla y sin morir |
| ⚫ **Bola negra** | Estorba el avance | Deja a la serpiente en su **largo mínimo (el inicial) sin matarla**, así que se pierde lo avanzado hacia la meta. Aparece **cerca de la cabeza pero nunca justo enfrente**: no en las 4 casillas siguientes en la dirección en que va, ni sobre el cuerpo, obstáculos, llave o fruta |
| 🌀 **Portales** | Dos tableros en uno | Se ven 2 tableros, uno girado o invertido respecto al otro. Entras por una puerta (por ejemplo la pared derecha del tablero A) y sales por otra del tablero B (por ejemplo arriba), en direcciones que pueden confundir. Fuera de las puertas, el borde mata |
| ⚡ **Rápido** | Velocidad muy alta | Difícil de controlar; la velocidad depende de la dificultad del nivel |
| 🌑 **Oscuro** | Se ve poco | Solo se ve un radio alrededor de la cabeza; el radio depende de la dificultad |

### Reparto: cada 10 niveles trae la misma receta

Cada decena (niveles 1-10, 11-20…) lleva **3 clásicos, 2 pasillos y 1 de cada uno de los otros cinco tipos**. Así cada etapa de 100 niveles (cada estado o país) lleva:

| Clásico | Pasillos | Llave | Bola negra | Portales | Rápido | Oscuro |
|---|---|---|---|---|---|---|
| 30 | 20 | 10 | 10 | 10 | 10 | 10 |

- Cada tipo especial aparece **una vez cada 10 niveles** (el hueco más largo entre dos del mismo tipo es de 18 niveles).
- El **primer nivel de cada decena es siempre clásico** y el último nunca lo es.
- **No hay dos niveles seguidos del mismo tipo** (salvo los niveles 1 y 2, clásicos de práctica).
- Los **10 primeros niveles del juego** estrenan los tipos de uno en uno: 1-2 clásicos, 3 pasillos, 4 llave, 5 clásico, 6 bola negra, 7 pasillos, 8 rápido, 9 oscuro y 10 portales.
- El orden dentro de cada decena sale de una semilla fija: **igual para todos los jugadores**. No cambiar la receta ni las semillas después de publicar.
- Código: `tipoDeNivel(n)` y `perfilDeNivel(n, total)` en `serpiente/tipos-nivel-serpiente.js` (probado en Node sobre los 22 600 niveles).

### Tipo × dificultad

El **tipo** sale de esta tabla y la **dificultad** (fácil / normal / difícil) del reparto estándar (`compartido/dificultad-niveles.js`, sección 8 de `ESTANDARES-juegos.md`). Son independientes: la dificultad ajusta los parámetros del tipo. Valores orientativos, por afinar al hacer los niveles:

| Tipo | Fácil | Normal | Difícil |
|---|---|---|---|
| Clásico | velocidad baja, meta chica | velocidad media | velocidad alta, meta grande |
| Pasillos | pasillos anchos (3 casillas) | 2 casillas | 1 casilla y con giros |
| Llave | largo requerido bajo, llave cerca | medio | alto, llave lejos |
| Bola negra | 1 a la vez, aparece poco | hasta 2 | hasta 3, aparece seguido |
| Portales | 1 par de puertas | 2 pares | 3 pares, orientaciones más confusas |
| Rápido | rápido | muy rápido | extremo |
| Oscuro | visión amplia | media | muy corta |

### Por decidir
1. ¿Los tipos pueden **combinarse** en niveles difíciles (por ejemplo oscuro + rápido)? Ahora cada nivel tiene un solo tipo.
2. Qué **tablero** usa cada nivel (los de Partida libre van de 6×10 a 16×20) y cómo crece con la dificultad.
3. Cuál es la **meta** de cada nivel (llegar a cierto largo, comer N bolitas, sobrevivir un tiempo…).
