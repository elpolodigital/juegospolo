<!-- Ruta: imperio/README.md (en el repo, guárdalo con ese nombre dentro de la carpeta imperio) -->
# 🏛️ Imperio

Estrategia isométrica estilo Age of Empires. **Tú eres siempre el equipo azul.** Frente a ti hay un castillo destruido; si lo reconstruyes antes que los rojos, ganas.

> **Estado.** Este documento describe el juego completo. Cada sección marca qué ya existe (✅) y qué falta por hacer (🔜), para que sirva también de plan de trabajo.

---

# 🆕 Nueva dirección: estilo Age of Empires II (notas del 10 nov 2026)

> **Nada de esta sección está programado todavía.** Es el plan. Donde choque con lo que dice el resto de este documento (el diseño anterior), **gana esta sección**; la tabla 2 lista los choques. Marcas: 🔜 por programar · ❓ por decidir · 💡 idea propuesta (no decidida, hay que confirmarla).

## 1. Idea general

- Inspiración: **Age of Empires II**. Partidas **largas**: el jugador hace crecer su reino y el **nivel del castillo** hasta cierto nivel; ahí se gana. 🔜
- Hay que construir una **economía con oficios** (leñadores, mineros, herreros, carpinteros, armeros, cultivadores…), un **gobierno** (ayuntamiento) que maneja el dinero, **tropas** de varias clases y **oleadas de enemigos cada 5 minutos**.
- ❓ **Cuántos niveles tiene el castillo.** 💡 Propuesta: **5 niveles**, igual que los 5 niveles de guerrero, y que cada nivel desbloquee edificios y tropas (como las «edades» de AoE2). Subir de nivel cuesta minerales.
- ✅ **Decidido (10 nov 2026): el castillo y el ayuntamiento son DOS edificios separados.** El **ayuntamiento** es el centro de la economía y del gobierno y siempre está de pie al empezar con 2000 de vida (como el Centro Urbano de AoE2). El **castillo en ruinas** es la meta de la partida y se reconstruye por niveles con minerales. Si el ayuntamiento cae, ❓ ver preguntas (sección 12).

## 2. Qué cambia respecto al diseño anterior

| Tema | Antes | Ahora |
|---|---|---|
| Cómo se gana | Entregar 1000 madera, 1000 piedra, 500 oro… y reconstruir el castillo antes que los rojos | **Subir el nivel del castillo** hasta el nivel meta. ❓ ¿Los rojos siguen existiendo como rival que también sube su castillo, o ahora el enemigo son solo las oleadas? |
| Minas | Se agotan (500 de material cada una) | **Infinitas.** Lo limitado es **dónde están** las minas, no cuánto dan |
| Animales | Oso, lobos y guepardo atacan | **Ningún animal ataca.** Para los humanos es muy fácil matarlos |
| Piedra | Sale de las minas | **Solo de las rocas del exterior** (no de las minas) |
| Dinero | 250 monedas iniciales y todo se paga con monedas | **Sistema de dinero real** manejado por el ayuntamiento (sección 5.4) |
| Tropas | Recolector, Constructor y Guerrero a $10 cada uno | Salen **gastando comida (vegetales)** y tienen oficios y dueños (secciones 6 y 7) |
| Edificios sobre árboles | Los árboles estorban | **Se puede construir aunque haya árboles** en el sitio |
| Postes de imperio | Marcan dónde poner cofres | **Banderas** que amplían la zona del reino (hace falta un carpintero) |

## 3. Control del jugador (como en AoE2)

- 🔜 **Selección por arrastre:** clic (o toque) y arrastrar dibuja un rectángulo; todos los soldados dentro quedan **seleccionados** y se les pueden dar órdenes.
- 🔜 **Órdenes con las tropas seleccionadas:**
  - Tocar otra parte del mapa → **caminan hacia allá** (en fila, ver «Grupos» en la sección de tropas).
  - Seleccionar **a uno solo** y luego tocar un **árbol** o una **roca** → se pone a **trabajar** en eso.
  - Tocar un enemigo → lo atacan. Tocar un edificio en obra → lo construyen.
- ✅ Ya existe el panel 🎯 (grupos de hasta 15 y «Seleccionar grupo»): se conserva y sirve como ruta para pantalla táctil.
- 💡 Extras de AoE2 que valen la pena: **grupos de control** (Ctrl+número para guardar, número para llamar), **doble clic** para seleccionar todos del mismo tipo, botón **«obrero inactivo»**, **punto de reunión** por edificio y **cola de producción**.
- 💡 **Actitud de combate** por grupo: *agresiva* (persigue), *defensiva* (pelea cerca y vuelve), *no atacar*.
- ❓ En PC hoy las teclas WASD/flechas mueven al personaje. Con selección y órdenes habrá que decidir si WASD sigue moviendo al personaje o mueve la cámara (y habrá que hacer un **minimapa**: con 300 × 300 casillas ya no se puede ubicar uno sin él).

## 4. Cómo empieza la partida

- ✅ **Mapa de 300 × 300 casillas** (90 000), tu base arriba a la izquierda (ver sección 4.1 y «El mapa» más abajo).
- 🔜 El reino empieza con: el **castillo en ruinas**, el **ayuntamiento de pie con 2000 de vida**, **1 o 2 torres** y **un par de edificios más** (el refugio ya existe). Cada edificio nuevo que se agregue necesita **toda su estructura** (quién lo construye, qué vende o produce, cuánto almacena, sus niveles); se van haciendo de uno en uno.
- ❓ Cuáles son esos «par de edificios» iniciales. 💡 Sugerencia: casa (población) y el edificio de venta de leña.

### 4.1 Mapa de 300 × 300 y bases enemigas

- ✅ **Mapa de 300 × 300 casillas** (antes 98 × 98): 9 veces más área. Se cambia en `LADO_MAPA` al inicio de `juego-imperio.js`. Las partidas guardadas **conservan su tamaño** (44 × 44 o 98 × 98); solo las partidas nuevas son de 300.
- Distancias con la velocidad actual (2.3 casillas por segundo): de tu base al centro del mapa son unos **2 minutos** a pie y a la esquina opuesta unos **4 minutos**. Conviene tenerlo presente al pensar las oleadas de cada 5 minutos y cuánto tardan en llegar.
- Para que el mapa grande funcione bien se cambió por dentro: la generación tarda ~0.4 s (antes habría tardado 2.4 s), el dibujo solo recorre las casillas que caben en pantalla, los animales a más de 36 casillas de cualquiera de tus tropas o edificios se quedan quietos (hay ~1400) y árboles y rocas se guardan en formato compacto. Cada partida pesa unos **130 KB** (sin compactar serían ~480 KB).
- ⚠️ **Límite de la nube:** todas las partidas se sincronizan juntas en un solo documento de la cuenta, que admite 1 MB. Con ~130 KB por partida caben unas **7 partidas de 300 × 300** sincronizadas; si hay más, las demás se quedan solo en el dispositivo (el juego no falla). 💡 Solución futura si hace falta: guardar solo la **semilla del mapa** y lo que cambió.
- 🔜 **Varias bases enemigas pequeñas**, en **lugares aleatorios** del mapa, que **crecen poco a poco** (edificios y tropas). Se deja para después. Hoy el código solo reserva 5 sitios fijos (las 4 esquinas y el centro) donde no hay agua; esos sitios se sustituirían por las bases aleatorias.
  - ❓ Cuántas bases y a qué distancia mínima de la tuya (💡 con 300 × 300 caben unas 4 a 6, ninguna a menos de ~80 casillas).
  - ❓ Qué tan rápido crecen y hasta dónde (💡 que su tamaño dependa del tiempo de partida, para que las zonas lejanas se vuelvan más peligrosas con el tiempo).
  - ❓ Si **las oleadas de cada 5 minutos salen de estas bases** (💡 sí, y así destruir una base reduce las oleadas) y si se pueden destruir.
  - 💡 Que cada base tenga minas cerca, para que valga la pena atacarlas.
- Minas: siguen siendo 75 en todo el mapa (una por cada ~1200 casillas). Con minas infinitas ❓ habrá que decidir cuántas son (hoy hay una al menos a 6 casillas de otra).

## 5. Economía

### 5.1 Recursos
- Madera, piedra, comida (vegetales y carne), y minerales: **oro, metal y cobre** (por ahora).
- ❓ **«Metal»:** ¿es el hierro? Antes había plata, carbón, fibra y piel. 💡 Propuesta: oro, hierro (el «metal»), cobre y piedra como base; plata, carbón, fibra y piel se reservan para niveles altos de mejoras.

### 5.2 Minas (infinitas, pero escasas)
- Dan recurso **sin agotarse**. Lo que limita es la **ubicación**: pocas minas y lejos, y hay que protegerlas.
- Producción de partida (cifras provisionales): **3 de oro, 6 de metal y 10 de cobre por minuto**.
- **En los primeros niveles es extremadamente lenta**; mejorar el edificio de mineros la acelera.
- ❓ ¿Esas cifras son **por mina** o **por minero**? 💡 Propuesta: por mina con **1 minero**, y cada minero extra (hasta un tope) suma, para que tener más minas o mineros sea la forma de crecer.
- Las minas son **solo de minerales**: no dan piedra.

### 5.3 Piedra y madera
- La piedra solo sale de las **rocas del exterior**. Cada roca dura **2000 golpes** y cada golpe da **3 de piedra** (6000 por roca).
- Los **mineros** pican y, cuando su inventario llega a **50**, lo descargan en el **ayuntamiento** (el edificio principal). Cuando exista el **edificio de venta de mineral y piedra** de los mineros, será el punto de descarga. 💡 Y lo mismo para los leñadores: el edificio de venta de leña/tablones es donde descargan, como el *Lumber Camp* de AoE2.
- Los **leñadores** tienen su propio edificio de venta de **leña o tablones**; el **carpintero** les compra mucha madera.
- ❓ Cuánta madera da un árbol y si los árboles se replantan (el plan viejo ya dice 5 minutos para dar frutos).

### 5.4 Dinero y gobierno 🔜
- El **ayuntamiento** es el gobierno y trabaja aparte: **paga a los herreros para convertir oro en monedas**, **fija el valor de la moneda** y con ella **paga a los mineros y a los guerreros**.
- Debe haber un **conteo real del dinero**: cuánto oro hay, cuántas monedas se acuñaron, cuánto se pagó.
- **Gasto por existir:** cada cierto tiempo las tropas y los obreros cuestan recursos (sueldo o comida). Los recursos deben ser **abundantes**: el gasto existe, pero nunca asfixia. 💡 Para no caer en un círculo vicioso (sin monedas, nadie trabaja, menos monedas): si falta dinero, las tropas **trabajan más lento** o dejan de ganar mejoras, pero **no mueren ni se van**.
- 💡 **Impuesto:** el ayuntamiento se queda un porcentaje de cada venta entre oficios. Así el jugador tiene ingreso propio y el gobierno puede pagar sueldos.
- 💡 **Mercado** (como el de AoE2): cambiar un recurso por otro con un precio que mueve el ayuntamiento.

### 5.5 Límites de espacio y población 🔜
- El **nivel del ayuntamiento** fija el **tope de recursos** que se pueden acumular y cuánta **gente** cabe. Con ayuntamiento bajo hay poca gente; al subirlo se pueden crear **más trabajadores**.
- Después hay que construir **casas** donde caben varias personas (obreros y guerreros).
- ❓ Topes por nivel (por ejemplo población 10 / 20 / 35 / 50 / 75 y almacén x2 por nivel).

### 5.6 Métricas 🔜
- Medir **cuántos recursos se obtienen y se gastan** por minuto y por tipo de unidad (obreros, soldados), visible en una pantalla de estadísticas y al terminar la partida. Sirve para balancear y para que el jugador vea su avance.

## 6. Oficios y edificios

> Los edificios de AoE2 (costo, vida, requisitos y reglas) están en la **sección 17**.

| Edificio / oficio | Qué hace | Estado |
|---|---|---|
| 🏛️ **Ayuntamiento** | Edificio principal, 2000 de vida, siempre de pie al empezar. Recibe lo que descargan los mineros. Fija el dinero y paga sueldos. Su nivel limita recursos y población | 🔜 |
| 🥕 **Tienda de vegetales** | La construye un Constructor y **ese constructor queda como dueño**. Compra vegetales a los dueños de cosechas, los almacena (mucho) y los vende. Sube de nivel y almacena más | 🔜 |
| 🌾 **Cosecha** | Se crea dándole la misión a un Constructor; **él es el dueño y la trabaja**. Cultiva variedad y la vende **en cajas** por cantidades a las tiendas de vegetales | 🔜 |
| 💡 **Molino** | Punto de entrega de las cosechas y bono de rendimiento (como el *Mill* de AoE2) | 🔜 |
| 🏠 **Casas** | Alojan obreros y guerreros; suben el tope de población | 🔜 |
| 🪓 **Leñadores y su venta** | Edificio propio de venta de leña/tablones | 🔜 |
| ⛏️ **Mineros y su venta** | Edificio propio de venta de mineral y piedra | 🔜 |
| ⚒️ **Herrero** | Funde oro en monedas (le paga el ayuntamiento), fabrica armas y las **vende al armero**. Ya existe una versión con 5 espadas | ✅ base · 🔜 conectarlo a esta economía |
| 🛡️ **Armero** | **Compra recursos y armas al herrero**. Vende **edificios de armas y armas grandes** (se irán definiendo) y las armaduras | 🔜 |
| 🪚 **Carpintero** | Fabrica **arcos y banderas**; compra mucha madera | 🔜 |
| 🚩 **Bandera** | **Amplía la zona del reino** para construir lejos de la base | 🔜 |
| 🗼 **Torres de ataque** | Ya hay torre ($120) y torre de arqueros ($150). El reino empieza con 1 o 2 | ✅ |
| 🪨 **Arma de balanza (de madera)** | Edificio defensivo que **lanza rocas**, cubre un área y ataca a los enemigos que se paren en ella | 🔜 |
| 💣 **Cañón** | Cuesta **madera y metal**. Ya existe el cañón con ruedas ($250); falta pasarlo a ese costo | ✅ base · 🔜 costo |
| 🏥 **Hospital** | Cura tropas cercanas | ✅ |
| 🧱 **Muros** | De madera o piedra | ✅ |

- **Edificios nuevos programados (10 nov 2026, versión inicial, costos provisionales):** se construyen desde 🏗️ Edificios, todos 2×2.
  | Edificio | Costo | Qué hace hoy | Falta (🔜) |
  |---|---|---|---|
  | ⛏️ **Casa de piedra y minerales** (`minera`) | $180 | Punto de entrega de piedra y minerales: los recolectores que cargan eso van a la más cercana (también sirven el castillo y el almacén) | Que sea el único comprador, niveles y mineros propios |
  | 🏦 **Tesorería del ayuntamiento** (`tesoro`) | $300 | Junta un 10 % **extra** de cada entrega de recursos (tope 500). Se recoge con el botón «💰 Recoger impuestos». El montón de monedas del dibujo crece con lo juntado | Pasarla al ayuntamiento real (todavía no existe), pagar sueldos y fijar el valor de la moneda, niveles |
  | 🥕 **Tienda de vegetales** (`verduras`) | $120 | Solo la estructura: dibujo, vida y capacidad de 200 vegetales | Dueño (el constructor), cosechas que le vendan, vender comida para crear soldados, niveles |
  | 🛡️ **Armería** (`armeria`) | $260 | Vende una armadura por tropa ($60): **duplica su vida** (se guarda en la partida) | Que compre armas al herrero, catapultas y armas grandes, dibujar la armadura en la tropa |
  - El ⚒️ **Herrero** ya existía (5 espadas). Sigue igual; pendiente conectarlo con la armería y con la economía de oro y monedas.
  - ❓ Cuántas armaduras por tropa, si la tesorería debe **quitar** el impuesto en vez de sumarlo, y de dónde sale el vegetal de la tienda.
- **Mejorar edificios:** al juntar **ciertas cantidades de minerales** se puede subir el nivel de un edificio (más almacén, más producción, más cosas que vender).
- **Colocar edificios:** se pueden poner **aunque estorben árboles** en el sitio. ❓ ¿Los árboles se talan solos, desaparecen o quedan «bajo» el edificio?

## 7. La cadena de los dueños (vegetales) 🔜

```
Constructor ──construye──▶ 🥕 Tienda de vegetales  (el constructor queda como DUEÑO)
Constructor ──recibe misión──▶ 🌾 Cosecha           (el constructor queda como DUEÑO y la trabaja)
Dueño de cosecha ──vende cajas──▶ Dueño de tienda   (cantidades fijas por caja)
Tienda de vegetales ──alimenta──▶ nacimiento de soldados (los soldados se crean con vegetales)
```

- Los **soldados se crean con productos como los vegetales** (comida como costo de las tropas).
- 💡 **Cómo mantenerlo manejable:** primera versión con **un dueño fijo por edificio** (un obrero asignado), **precios fijos** puestos por el ayuntamiento y las ventas como **traslados entre almacenes**. Los precios que suben y bajan se agregan después, junto con el mercado.
- 💡 Mostrar siempre **quién es dueño de qué** (nombre sobre el edificio) y cuánto produce; si no, el sistema se vuelve difícil de seguir.

## 8. Tropas

> Las unidades militares de AoE2 (vida, ataque, mejoras por línea y globales) están en la **sección 16**.

| Tropa | Notas |
|---|---|
| ⚔️ Guerrero de espada | Base |
| 🏹 Guerrero de arco | Ataca de lejos. Los arcos los hace el carpintero |
| 🔥 Guerrero de arco con fuego | Arco con flechas de fuego |
| 🔨 Guerrero musculoso con maza | Golpe fuerte |
| 🐎 Guerrero con caballo y espada (**jinete**) | Rápido. 💡 Sale de un establo |
| 🪨 **Catapulta con ruedas** | La vende el armero. Avanza y lanza rocas. **1000 de vida** |

- **Armadura:** a cada tropa se le puede comprar una armadura que le **duplica la vida**.
- **Daño por golpe según el nivel del guerrero** (solo existen estos 5 niveles; vale para los guerreros de cualquier bando):

  | Nivel | 1 | 2 | 3 | 4 | 5 |
  |---|---|---|---|---|---|
  | Daño por golpe | 1 | 1.5 | 2 | 2.5 | 3 |

- **Al mejorar el herrero mejoran las tropas** (se mantiene de antes).
- ❓ **Vida de cada tipo de tropa** y la de los enemigos (con 1 de daño por golpe hacen falta números de vida chicos o combates muy largos). ❓ Costo en comida, monedas y metal de cada una.
- 💡 **Contrarrestos** como en AoE2: jinetes ganan a arqueros, espadas y mazas ganan a jinetes, arqueros ganan a espadas desde lejos, la maza y la catapulta son buenas contra edificios. Así no basta con hacer una sola clase.
- 💡 **Guarnición:** meter tropas en torres para que disparen más y proteger a los obreros dentro del ayuntamiento durante una oleada.
- ✅ Los grupos de hasta 15 en fila (guerreros adelante, constructores, recolectores atrás) se conservan. 🔜 El editor de grupos mixtos sigue pendiente.

## 9. Animales y rebaños

- 🔜 **Ningún animal ataca** (oso, lobos y guepardo pasan a ser pasivos o de huida) y son **fáciles de matar** para los humanos. Siguen dando carne y piel.
- 🔜 **Rebaños de ovejas y vacas**: se quedan **siempre cerca de su cuidador**. **Siempre debe haber un cuidador** por rebaño; sin cuidador, el rebaño no se queda.
- ❓ Qué dan ovejas y vacas (carne, lana/fibra, leche) y si el cuidador también es dueño del rebaño como en las cosechas.

## 10. Oleadas de enemigos 🔜

- Una oleada de atacantes **cada 5 minutos**.
- 💡 Ayudas para que se sienta justo: **cuenta regresiva** a la siguiente oleada, una **flecha o aviso** del lado por donde viene y oleadas que **crecen** con el tiempo (más tropas y nivel más alto de guerrero enemigo).
- ❓ De dónde salen: ¿del campamento rojo que sigue existiendo en el mapa o aparecen por los bordes? ❓ ¿Qué pasa si destruyen el ayuntamiento (derrota inmediata)?

## 11. Ideas de AoE2 que propongo agregar (💡 por confirmar)

1. **Edades = niveles del castillo/ayuntamiento** (5 niveles) como motor de la partida.
2. **Edificios de entrega junto al recurso** (leña, mineral, molino) para acortar los viajes.
3. **Un edificio por clase de tropa**: cuartel (espada/maza), arquería, establo (jinetes) y taller de asedio (catapultas), cada uno con cola y punto de reunión.
4. **Cambio automático de obrero:** al agotarse un árbol o roca, busca otro cercano en lugar de quedarse parado.
5. **Niebla de guerra y minimapa** (ya hay niebla de lo explorado; el minimapa hace falta con 300 × 300).
6. **Pantalla de estadísticas** al final (recursos, bajas, tiempo) y una puntuación.
7. **Dificultad** de las oleadas (fácil / normal / difícil) y partidas con un nivel meta distinto.
8. **Granjas que no se acaban** si se replantan (en AoE2 se reponen con comida), compatible con las cosechas de los dueños.
9. **Ataque a edificios y asedio:** que la maza y la catapulta hagan más daño a edificios, y las murallas tengan puertas.

## 12. Preguntas por decidir (resumen)

1. ~~¿Castillo en ruinas y ayuntamiento son dos edificios distintos?~~ ✅ **Sí, son dos.** Queda ❓ qué pasa si el ayuntamiento cae (derrota inmediata o se reconstruye).
2. ¿Cuántos niveles tiene el castillo y qué cuesta cada uno?
3. ¿Los rojos siguen como rival que reconstruye su castillo, o solo hay oleadas?
4. «Metal»: ¿es hierro? ¿Qué pasa con plata, carbón, fibra y piel?
5. ¿Las cifras de las minas (3 / 6 / 10 por minuto) son por mina o por minero?
6. Vida y costo de cada tropa, y de los enemigos.
7. Topes de población y almacén por nivel del ayuntamiento.
8. Qué pasa con los árboles al construir encima.
9. Qué da cada rebaño y quién es su dueño.
10. WASD: ¿mueve al personaje o a la cámara cuando ya haya selección por arrastre?
11. Bases enemigas pequeñas: cuántas, a qué distancia mínima de tu base y si las oleadas salen de ellas (ver 4.1).

## 13. Orden de trabajo sugerido

1. **Control:** selección por arrastre, mover y ordenar trabajo (lo que más cambia cómo se siente el juego y no depende de lo demás).
2. **Combate y animales:** animales pasivos, daño por nivel de guerrero, jinete, torres iniciales.
3. **Economía base:** ayuntamiento, minas infinitas, piedra por golpes, población y casas, edificios de entrega.
4. **Oficios:** leñador, minero, herrero, carpintero, armero y banderas.
5. **Dueños y comida:** tienda de vegetales, cosechas, molino, soldados con comida y rebaños con cuidador.
6. **Meta y presión:** niveles del castillo, oleadas cada 5 minutos y estadísticas.

## 14. Aldeanos y edades de Age of Empires II: cómo llevarlos a Imperio (notas del 10 nov 2026)

> **Nada de esta sección está programado.** Es la referencia de AoE2 traducida a lo que ya tiene Imperio. Marcas: 🔜 por programar · ❓ por decidir · 💡 propuesta.
>
> **Aviso:** las velocidades de 14.3 y las mejoras de carga de 14.4 las reemplaza la **sección 15** (sistema de recursos de AoE2).

### 14.1 Lo que enseña AoE2 en resumen
- El jugador controla una civilización, recolecta **madera, alimento, oro y piedra** con aldeanos, construye, investiga tecnologías y entrena ejércitos.
- El progreso se divide en **cuatro edades** (Oscura, Feudal, de los Castillos e Imperial); cada una desbloquea unidades y mejoras.
- El **aldeano** es la base de la economía: se crea en el Centro Urbano (50 de alimento, 1 de población) y la mayoría de las civilizaciones empiezan con 3.

### 14.2 Aldeano de AoE2 → Imperio
Hoy Imperio tiene tres tropas de $10: **Recolector**, **Constructor** y **Guerrero**. En AoE2 un solo aldeano cambia de «título» según la tarea y el cambio es inmediato, sin ir al recurso.

| Rol AoE2 | Qué hace | En Imperio |
|---|---|---|
| Cazador | Caza animales (alimento) | ✅ Ya existe: el Guerrero caza y da carne y piel. 🔜 Que el Recolector también cace (los animales ya no atacan, ver sección 9) |
| Pescador | Pesca en el mar (alimento) | 💡 Hay mar y lagos en el mapa; falta barco o muelle. Dejar para después |
| Pastor | Recolecta de ovejas y vacas | 🔜 Rebaños con cuidador (sección 9) |
| Agricultor | Trabaja en granjas (alimento) | 🔜 Es la **Cosecha** con dueño (sección 7) |
| Leñador | Tala árboles (madera) | ✅ El Recolector ya tala (tarea madera del grupo) |
| Minero | Extrae oro | ✅ El Recolector ya pica minas. En Imperio los minerales son oro, metal y cobre (sección 5.1) |
| Cantero | Extrae piedra | ✅ El Recolector ya pica rocas. La piedra solo sale de rocas, no de minas (sección 5.3) |
| Constructor | Construye y repara | ✅ Ya existe (Constructor) |

- 💡 **Un solo obrero con título cambiante.** En vez de Recolector y Constructor separados, un **Aldeano** que cambia de título al darle la orden (tocar árbol, roca, mina u obra), como en AoE2. Los grupos de hasta 15 y el panel 🎯 se conservan.
- ❓ ¿Se mantiene la separación actual (Recolector, Constructor, Guerrero) o se pasa al Aldeano único? La decisión cambia el costo de crear gente y los grupos.
- 🔜 **Cualquier aldeano repara** edificios dañados (hoy solo el Constructor).
- 🔜 **Depositar**: suelta lo que carga en la bodega más cercana y vuelve al trabajo. Hoy el recolector ya lleva a la bodega solo; el botón sirve para mandar a uno a descargar antes de que se llene.

### 14.3 Carga y velocidad de recolección
AoE2: carga de **35 de alimento** de caza y **10** de los demás recursos. Velocidad por segundo: granja 0.53 > pesca 0.43 > caza 0.41 > madera 0.39 > oro 0.38 > piedra 0.36 > pastor 0.33 > bayas 0.31.

- Imperio hoy: el recolector lleva **5 por viaje** (todos los recursos igual) y el personaje pica 10 golpes por árbol o roca.
- 💡 Propuesta: carga base **10** (como AoE2) y **35 de carne** de caza; velocidad de cada oficio con el mismo orden de AoE2 para que se sienta parecido, aunque con números propios.
- ❓ Cuántos recursos por segundo da cada oficio en Imperio, y si la carga se mide en recurso o en «viajes».
- 💡 Las **entregas** son el cuello de botella: por eso conviene que los edificios de entrega (casa de piedra y minerales, edificio de leña, molino) estén junto al recurso (sección 11, punto 2).

### 14.4 Mejoras de aldeanos (tecnologías)
| Mejora AoE2 | Edad | Efecto AoE2 | Propuesta Imperio |
|---|---|---|---|
| Telar | Oscura | +15 de vida, +1 armadura, +2 armadura perforante | 💡 Más vida a obreros (hoy 100). Se compra en el **ayuntamiento** |
| Carretilla | Feudal | +5 de carga (→ 15) | 💡 Sube la carga de 10 a 15 |
| Carro de mano | Castillos | +5 más (→ 20) | 💡 De 15 a 20 |
| Tren de carga | Imperial | +5 más (→ 25) | 💡 De 20 a 25 |

- 🔜 Estas mejoras valen para **todos** los obreros a la vez, igual que el herrero mejora el golpe de todas las tropas.
- ❓ Costo en monedas y minerales de cada una.

### 14.5 Defensa de los aldeanos
- En AoE2 son muy débiles y se **refugian en edificios**. El Centro Urbano tiene una **campana** que manda a todos los aldeanos cercanos a refugiarse.
- 🔜 **Campana del ayuntamiento**: un botón que manda a todos los obreros cercanos adentro del ayuntamiento durante una oleada (sección 8, «guarnición»), y «Buscar refugio» solo para los obreros seleccionados.
- ❓ Cuántos caben adentro y si el ayuntamiento los cura.

### 14.6 Cuántos aldeanos tener
AoE2 recomienda que los aldeanos sean el **50–65 %** de la población (con límite de 200 son 100–130). Cantidades típicas por edad: Oscura ~19-25, Feudal ~33-40, Castillos ~85-105, Imperial ~110-140.

- Imperio hoy **no tiene límite de población** (ver sección 5.5, todavía por programar).
- 💡 Proporción meta: obreros 50–65 % y soldados el resto, mostrada en la pantalla de estadísticas (sección 5.6) para que el jugador sepa si le faltan obreros.
- ❓ Cuántos obreros al empezar (AoE2: 3 para casi todos; los chinos 6 y los mayas 4) y cuánto cuesta crear uno.

### 14.7 Las edades de AoE2 frente al castillo de Imperio
| AoE2 | Qué desbloquea | Propuesta Imperio (5 niveles de castillo, ver sección 1) |
|---|---|---|
| Edad Oscura | Casas, almacén y cosechas básicas | Nivel 1: ayuntamiento, casa, edificio de leña, tienda de vegetales, torre inicial |
| Edad Feudal | Cuartel, arquería y mejoras de carga | Nivel 2: herrero, carpintero, armería, carretilla |
| Edad de los Castillos | Asedio y más tropas | Nivel 3: catapulta, jinete, hospital, carro de mano |
| Edad Imperial | Todo lo demás | Niveles 4 y 5: armas y armaduras altas, tren de carga, cañón |

- AoE2 tiene **4 edades**; Imperio propone **5 niveles**. ❓ ¿Se quedan en 5 o se pasa a 4 y se ajustan los 5 niveles de guerrero?
- 💡 Subir de edad **cuesta recursos y tiempo**, y hay que tener ciertos edificios, como en AoE2.
- ❓ Si el castillo en ruinas sube de nivel con minerales (lo ya decidido) o también con alimento y oro como en AoE2.

### 14.8 Orden sugerido para programarlo
1. Cualquier obrero repara, y el botón **Depositar**.
2. Carga de 10 y de 35 de carne; velocidades distintas por oficio.
3. Mejoras de carga y vida de obreros (telar, carretilla, carro, tren) compradas en el ayuntamiento.
4. Población con tope y proporción de obreros.
5. Campana y refugio.
6. Edades como niveles del castillo.

## 15. Sistema de recursos de Age of Empires II → Imperio (notas del 10 nov 2026)

> **Nada de esta sección está programado.** Es la referencia de AoE2 (tasas, carga y mejoras) traducida a Imperio para ir metiéndola **poco a poco** (orden en 15.8). **Estas cifras reemplazan a las de 14.3 y 14.4** (velocidades por oficio, carga «+5» fija). Marcas: 🔜 por programar · ❓ por decidir · 💡 propuesta.

### 15.1 Los 4 recursos, sus fuentes y su tasa base

Tasa **cifrada** (sin contar la caminata). Capacidad de carga = cuánto lleva el obrero antes de ir a descargar.

| Recurso | Fuente | Tasa (rec/s) | Tasa (rec/min) | Carga |
|---|---|---|---|---|
| 🍖 Alimento | Arándanos | 0.31 | 18.6 | 10 |
| 🍖 Alimento | Granja | 0.32 | 19.2 | 10 |
| 🍖 Alimento | Ovejas / animales pastables | 0.33 | 19.8 | 10 |
| 🍖 Alimento | Caza (venados, jabalíes) | 0.41 | 24.6 | **35** |
| 🍖 Alimento | Pesca (aldeanos) | 0.43 | 25.8 | 10 |
| 🪵 Madera | Árboles | 0.39 | 23.4 | 10 |
| 🟡 Oro | Mina de oro / ostras | 0.38 | 22.8 | 10 |
| 🪨 Piedra | Mina de piedra | 0.36 | 21.6 | 10 |

**Qué hay en Imperio hoy y a dónde va cada fuente**

| Fuente AoE2 | En Imperio |
|---|---|
| Arándanos | 💡 No existen. Si se quiere, un arbusto de bayas como comida sin dueño |
| Granja | 🔜 La **Cosecha** con dueño (sección 7) |
| Ovejas / pastables | 🔜 Rebaños con cuidador (sección 9) |
| Caza | ✅ Ya hay animales que dan carne y piel; 🔜 que el Recolector también cace (los animales ya no atacan, sección 9) |
| Pesca | 💡 Para después (hace falta barco o muelle) |
| Árboles | ✅ Ya existen |
| Mina de oro | ✅ Ya existen las minas. ❓ Hoy dan oro, plata, cobre y carbón al azar; en la nueva dirección serán infinitas con oro, metal y cobre (sección 5.2) |
| Mina de piedra | ✅ La piedra sale de **rocas** (2000 golpes de 3 = 6000 por roca, sección 5.3), no de minas |

- Hoy Imperio **no tiene tasas por oficio**: cada golpe da una cantidad fija y el Recolector lleva **5** por viaje, igual para todo. Esta sección propone cambiarlo a **tasa por segundo y carga por oficio**.
- ❓ Qué tasa y carga tiene cada oficio en Imperio. 💡 Empezar **copiando la tabla de arriba** tal cual (así se siente como AoE2) y ajustar al probar.

### 15.2 Tasa cifrada y tasa real

- La tasa de la tabla **no cuenta la caminata**. El obrero tarda en ir y volver al almacén, así que la tasa **real** es **menor** que la cifrada.
- 💡 Fórmula para Imperio (con la velocidad actual de 2.3 casillas por segundo):

  ```
  tasa real = carga / ( carga / tasa cifrada  +  2 × distancia / velocidad )
  ```

  Ejemplo: madera (0.39, carga 10) con el almacén a 10 casillas → 10 / (25.6 s picando + 8.7 s de ida y vuelta) = **0.29 por segundo** (≈17.5 por minuto), contra 0.39 cifrada.
- ❓ El ejemplo original dice que un granjero sin mejoras da «~0.356 reales (≈21.4/min), no 0.32». Eso **sube** la tasa en vez de bajarla, así que no cuadra con la regla de arriba; no se usa hasta aclararlo.

### 15.3 Capacidad de carga y mejoras de transporte

La base es **10** (**35** para caza). Las mejoras la aumentan de forma **multiplicativa** y se compran en el centro del reino (en Imperio, el **ayuntamiento**).

| Mejora | Edad AoE2 | Efecto |
|---|---|---|
| 🛒 Carretilla | Feudal | +25 % de carga, +10 % de velocidad de caminata |
| 🛒 Carro de mano | Castillos | +50 % de carga, +10 % de velocidad de caminata |

- Con las dos: 10 × 1.25 × 1.50 = **18.75 ≈ 19**; caza: 35 × 1.25 × 1.50 ≈ **66**.
- 🔜 Valen para **todos** los obreros a la vez (como el herrero con las tropas).
- ❓ Cómo se redondea la carga (💡 hacia arriba: 19 y 66).
- ❓ En 14.4 se proponía además un **Tren de carga** (Imperial). La lista nueva no lo trae: ¿se conserva o se quita?
- ❓ Costo en monedas y minerales de cada mejora, y a qué **nivel del castillo/ayuntamiento** corresponde (sección 14.7).

### 15.4 Mejoras de velocidad de recolección

Cada recurso tiene las suyas, en el edificio de ese recurso.

| Recurso | Mejora | Edad AoE2 | Efecto | Dónde se compraría en Imperio |
|---|---|---|---|---|
| 🪵 Madera | Hacha doble | Feudal | +20 % | 💡 Edificio de venta de leña |
| 🪵 Madera | Sierra de arco | Castillos | +20 % | 💡 Ídem |
| 🪵 Madera | Sierra de dos hombres | Imperial | +20 % | 💡 Ídem |
| 🟡 Oro | Minería de oro | Feudal | +15 % | 💡 Casa de piedra y minerales (`minera`) |
| 🟡 Oro | Minería de oro en pozo | Castillos | +15 % | 💡 Ídem |
| 🪨 Piedra | Minería de piedra | Feudal | +15 % | 💡 Ídem |
| 🪨 Piedra | Minería de piedra en pozo | Castillos | +15 % | 💡 Ídem |
| 🍖 Alimento | (sin mejora directa de velocidad) | — | — | — |

- **Madera es la que más gana:** 0.39 × 1.2 × 1.2 × 1.2 ≈ **0.67 por segundo** (casi el doble de la base).
- **Oro:** 0.38 × 1.15 × 1.15 ≈ **0.50**. **Piedra:** 0.36 × 1.15 × 1.15 ≈ **0.48**.
- 💡 Los porcentajes se **multiplican** entre sí y con el bono de civilización si algún día lo hay.
- 🔜 En Imperio la mejora también serviría para dar un uso a los edificios nuevos: la casa de piedra y minerales y el edificio de leña venderían sus propias mejoras.

### 15.5 Bonos por civilización

Algunas civilizaciones de AoE2 traen bonos permanentes de recolección.

| Civilización | Bono (según las notas) |
|---|---|
| Celtas | +15 % madera |
| Frisones | +15 % alimento (caza/pesca) |
| Eslavos | +18 % alimento (en DE; +28 % en HD) |
| Beréberes | +10 % velocidad de caminata |
| Khmer | Menos tiempo de viaje al depositar |
| Aztecas | +15 % recolección de alimento |

- Imperio **no tiene civilizaciones**: tú eres siempre el equipo azul. Esta tabla es solo referencia. 💡 Más adelante podría usarse para **dar bonos distintos a los rojos** o a cada base enemiga (sección 4.1).
- ❓ Varias de estas filas no coinciden con lo que recuerdo del juego (por ejemplo, creo que los aztecas llevan +5 de carga, no +15 % de alimento, y no recuerdo a los «frisones»). Verificarlas antes de usarlas.

### 15.6 El «tope de granja» (Farm Rate Cap)

- Cada granja produce **como máximo 0.4 de alimento por segundo** (24 por minuto). Cuando el aldeano ya tiene carga y velocidad para no perder tiempo caminando, la tasa se **aplana** en 0.4 sin importar cuántas mejoras de transporte tenga.
- Por eso, a largo plazo, la granja es la fuente de alimento **más lenta**, y la caza y la pesca la superan en tasa pura.
- 🔜 En Imperio: la **Cosecha** (sección 7) tendría un **tope por cosecha** (0.4 por segundo). Las mejoras de carga ayudan hasta llegar al tope y ahí dejan de servir. 💡 Es una forma natural de que el jugador **haga muchas cosechas** en vez de una enorme.
- ❓ Si el tope es por cosecha o por obrero, y si las cajas de venta (sección 7) se llenan al ritmo del tope.

### 15.7 Qué decide la eficiencia de un obrero

1. **Tasa de recolección** (cifrada + mejoras + bono de civilización).
2. **Capacidad de carga** (más carga = menos viajes).
3. **Velocidad de caminata** (más rápido = menos tiempo muerto).
4. **Distancia al almacén** (**lo más importante**).
5. **Tope de cosecha** (solo cosechas).

Regla de oro de AoE2: tener a los obreros **lo más cerca posible del almacén**; en la Edad Feudal priorizar la **madera** (es la que más gana con mejoras) y en la de los Castillos el **oro y la piedra**.

- 💡 En Imperio eso ya tiene su pieza: los **edificios de entrega junto al recurso** (casa de piedra y minerales, edificio de leña, molino; sección 11, punto 2). Hoy la distancia se nota en la tarea «llevando carga» del Recolector.
- 💡 Mostrar en la pantalla de estadísticas (sección 5.6) la **tasa real por minuto** de cada oficio frente a su tasa cifrada, para que el jugador vea cuánto pierde caminando.

### 15.8 Orden sugerido para programarlo (de uno en uno)

1. **Solo datos:** una tabla `OFICIOS` en `juego-imperio.js` con tasa y carga de cada fuente (15.1), sin cambiar todavía el comportamiento.
2. **Carga por oficio:** 10 para todo y 35 para carne de caza (hoy el Recolector lleva 5).
3. **Recolección por tasa:** cada oficio junta por segundo en vez de por golpe fijo (cuidar la roca de 2000 golpes × 3).
4. **Mejoras de carga** (carretilla y carro de mano) en el ayuntamiento.
5. **Mejoras de velocidad** por recurso (madera, oro, piedra) en sus edificios.
6. **Tope de cosecha** cuando existan las Cosechas con dueño.
7. **Estadísticas por minuto** (sección 5.6) con tasa real frente a cifrada.

### 15.9 Preguntas por decidir

1. ¿Se copian las tasas de AoE2 tal cual o se usan números propios?
2. ¿La carga se mide en recurso (10) o en «viajes»?
3. ¿Se conserva el Tren de carga de 14.4?
4. Costo y nivel de cada mejora de carga y de velocidad.
5. ¿La carne de caza de 35 vale también para los animales de pastoreo?
6. ¿El tope de 0.4 es por cosecha o por obrero?
7. ¿Hay bonos tipo civilización para los rojos?


## 16. Unidades militares de Age of Empires II → Imperio (notas del 10 nov 2026)

> **Nada de esta sección está programado.** Es la referencia de AoE2 (unidades, mejoras por línea y mejoras globales) para ir llevándola a Imperio poco a poco (orden en 16.11). Complementa la sección 8 (Tropas). Marcas: 🔜 por programar · ❓ por decidir · 💡 propuesta. Costos: 🍖 alimento · 🪙 oro · 🪵 madera (como los pegó el autor).

### 16.1 Visión general

- AoE2 tiene unas **40 unidades genéricas** (sin contar ~30 únicas por civilización) en **6 categorías**: infantería, arqueros, caballería, asedio, naval y especial (monasterio).
- Casi todas cuestan **1 de población**. Excepciones: Blackwood Archer y Karambit Warrior cuestan 2; el Feitoria portugués ocupa 20. **Tope de población: 200.**
- Estructura fija: **3 a 5 niveles por línea**, cada uno desbloqueado en una edad más avanzada; cada salto da de **+5 a +40 de vida** y **+1 a +2 de ataque**.
- 💡 Imperio ya tiene la misma idea: 5 niveles de guerrero (sección 8) y edades = niveles del castillo (sección 14.7).

### 16.2 Infantería (cuartel)

| Línea | Vida | Ataque | Armadura (M/P) | Edad |
|---|---|---|---|---|
| Milicia → Man-at-Arms → Long Swordsman → Two-Handed Swordsman → Campeón | 40 → 70 | 4 → 13 | 0/1 → 1/1 | Oscura → Imperial |
| Lancero → Piquero → Alabardero | 45 → 60 | 3 → 6 | 0/0 | Oscura → Imperial |
| Águila (mesoamericana) → Guerrero del Águila → Élite | 45 → 60 | 3 → 5 | 0/0 → 0/1 | Oscura → Imperial |

| Mejora | Costo | Efecto |
|---|---|---|
| Man-at-Arms | 100🍖 40🪙 | +5 vida, +2 ataque |
| Long Swordsman | 150🍖 65🪙 | +15 vida, +3 ataque, +1 armadura |
| Two-Handed Swordsman | 200🍖 100🪙 | +5 vida, +3 ataque |
| Campeón | 650🍖 350🪙 | +5 vida, +2 ataque |
| Piquero | 160🍖 90🪙 | +10 vida, +1 ataque, +7 contra caballería |
| Alabardero | 300🍖 600🪙 | +5 vida, +1 ataque, +10 contra caballería |

- **En Imperio:** ✅ guerrero de espada y 🔨 guerrero con maza (sección 8). 🔜 **Lancero** como la tropa que gana a los jinetes (contrarresto de la sección 8). ❓ Las águilas son de una civilización: no aplican.

### 16.3 Arqueros (arquería)

| Línea | Vida | Ataque | Armadura (M/P) | Alcance | Edad |
|---|---|---|---|---|---|
| Arquero → Ballesterista → Arcabucero | 30 → 40 | 4 → 6 (perforante) | 0/0 | 4 → 5 | Feudal → Imperial |
| Escaramuzador → Élite | 30 → 35 | 2 → 3 | 0/3 → 0/4 | 4 | Feudal → Imperial |
| Arquero de caballería → Pesado | 50 → 60 | 6 → 7 | 0/0 → 1/0 | 4 → 5 | Castillos → Imperial |

| Mejora | Costo | Efecto |
|---|---|---|
| Ballesterista | 125🍖 75🪙 | +5 vida, +1 ataque, +1 alcance |
| Arcabucero | 250🍖 150🪙 | +5 vida, +1 ataque, +1 alcance |
| Escaramuzador de élite | 200🍖 200🪙 | +5 vida, +1 ataque, +1 armadura perforante |
| Arquero de caballería pesado | 300🍖 200🪙 | +10 vida, +1 ataque, +1 armadura, +1 alcance |

- **En Imperio:** ✅ 🏹 guerrero de arco (los arcos los hace el carpintero) y 🔥 guerrero de arco con fuego. 💡 El **escaramuzador** (arquero casi inmune a flechas) sirve para pelear contra arqueros. 💡 El arquero de caballería queda para después (necesita jinete y arco).

### 16.4 Caballería (establo)

| Línea | Vida | Ataque | Armadura (M/P) | Velocidad | Edad |
|---|---|---|---|---|---|
| Explorador → Caballería ligera → Húsar | 45 → 75 | 3 → 7 | 0/2 | 1.55 → 1.5 | Oscura → Castillos |
| Caballero → Cavalerizo → Paladín | 100 → 160 | 10 → 14 | 2/2 → 2/3 | 1.35 | Feudal → Imperial |
| Camello → Camello pesado | 100 → 120 | 6 → 7 | 0/0 | 1.45 | Castillos → Imperial |

| Mejora | Costo | Efecto |
|---|---|---|
| Caballería ligera | 150🍖 50🪙 | +15 vida, +2 ataque |
| Húsar | 500🍖 600🪙 | +15 vida, +velocidad de ataque |
| Cavalerizo | 200🍖 100🪙 | +20 vida, +2 ataque |
| Paladín | 1000🍖 600🪙 | +40 vida, +2 ataque, +1 armadura perforante |
| Camello pesado | 300🍖 200🪙 | +20 vida, +1 ataque |

- **En Imperio:** 🔜 🐎 **jinete** (sección 8), que saldría de un establo. 💡 El camello es de contrarresto a caballería: solo si algún día hay más clases.

### 16.5 Asedio (taller de asedio)

| Línea | Vida | Ataque | Armadura (M/P) | Edad |
|---|---|---|---|---|
| Ariete → Ariete con cubierta → Ariete de asedio | 175 → 270 | 2 → 4 (contra edificios) | -3/180 → -3/195 | Castillos → Imperial |
| Mangonel → Onager → Onager de asedio | 50 → 70 | 40 → 75 (área) | 0/6 → 0/8 | Castillos → Imperial |
| Escorpión → Escorpión pesado | 40 → 50 | 12 → 16 (en línea) | 0/6 → 0/7 | Castillos → Imperial |
| Bombarda (cañón) | 60 | 20 (área) | 0/6 | Imperial |
| Torre de asedio | 150 | 0 (transporta infantería) | 0/1 | Castillos |

| Mejora | Costo | Efecto |
|---|---|---|
| Ariete con cubierta | 100🍖 200🪵 | +25 vida, +1 ataque, +10 armadura perforante |
| Ariete de asedio | 500🍖 300🪵 | +70 vida, +1 ataque, +5 armadura perforante |
| Onager | 800🍖 500🪙 | +10 vida, +10 ataque |
| Onager de asedio | 1450🍖 1000🪙 | +10 vida, +25 ataque |
| Escorpión pesado | 300🍖 400🪙 | +10 vida, +4 ataque |

- **En Imperio:** ✅ 🪨 **catapulta con ruedas** (sección 8; la vende el armero, 1000 de vida) ↔ Mangonel/Onager. ✅ base 💣 **cañón con ruedas** (hoy defensa fija) ↔ Bombarda; 🔜 versión que se mueve. 💡 **Ariete** para derribar edificios y muros, útil porque los muros y el ayuntamiento tienen mucha vida.

### 16.6 Naval (astillero)

| Línea | Vida | Ataque | Armadura (M/P) | Edad |
|---|---|---|---|---|
| Galeón → Galeón de guerra → Galeón | 110 → 155 | 6 → 9 (perforante) | 0/3 → 0/6 | Feudal → Imperial |
| Galeón de fuego → Barco de fuego → Barco de fuego rápido | 110 → 140 | 2 → 4 (área) | 1/4 → 3/7 | Feudal → Imperial |
| Hulk | 75 | 2 (área) | 0/4 | Feudal |
| Transporte | 80 | 0 | 0/6 | Feudal |
| Barco de pesca | 100 | 0 | 0/6 | Feudal |
| Carabela (portuguesa) | 130 | 4 (perforante, atraviesa) | 0/5 | Castillos |
| Tortuga (coreana) | 260 | 9 (perforante, área) | 2/7 | Castillos |
| Galeón de catapulta | 140 | 30 (perforante, área, largo alcance) | 0/6 | Imperial |

- ❓ Los nombres de las dos primeras filas parecen mezclados (la primera suena a Galera → Galera de guerra → Galeón; la segunda, a Galera de fuego → Barco de fuego → Barco de fuego rápido). Revisar antes de usarlos.
- **En Imperio:** 💡 **Para el final.** El mapa ya tiene mar y lagos, pero no hay muelle ni barcos. Cuando exista, el **barco de pesca** ya está previsto como fuente de comida (sección 15.1). Las carabelas y tortugas son de civilizaciones: no aplican.

### 16.7 Especial (monasterio)

| Unidad | Vida | Ataque | Función |
|---|---|---|---|
| Monje | 45 | 0 | Convierte unidades enemigas y cura |
| Misionero (español) | 45 | 0 | Convierte edificios y unidades |

- **En Imperio:** ✅ ya hay 🏥 **hospital** (cura 4 de vida por segundo a 5 casillas). 💡 Un **sanador** que cure en movimiento. ❓ **Convertir** enemigos: no existe nada parecido; es una mecánica grande, mejor dejarla fuera por ahora.

### 16.8 Mejoras globales (valen para muchas unidades a la vez)

| Edificio | Mejora | Edad | Efecto |
|---|---|---|---|
| Armería | Forja | Feudal | +1 ataque |
| Armería | Fundición de hierro | Castillos | +1 ataque |
| Armería | Horno de soplado | Imperial | +2 ataque |
| Armería | Cota de escamas | Feudal | +1/+1 armadura |
| Armería | Cota de mallas | Castillos | +1/+1 armadura |
| Armería | Cota de placas | Imperial | +1/+2 armadura |
| Universidad | Medicina herbal | Feudal | Cura +2 de vida por segundo en el Centro Urbano |
| Universidad | Botánica | Castillos | Cura +4 de vida por segundo |
| Universidad | Alquimia | Imperial | Cura +6 de vida por segundo |
| Universidad | Balística | Castillos | +1 alcance (arqueros y asedio) |
| Universidad | Flechas de fuego | Castillos | +1 ataque (arqueros) |
| Universidad | Flechas de fuego (2) | Imperial | +1 ataque adicional |
| Establo | Herraduras | Feudal | +10 % velocidad (caballería) |
| Establo | Espuelas | Castillos | +10 % velocidad |
| Cuartel | Pajes | Castillos | +10 % velocidad (infantería) |

- Resumen: las de Armería y Universidad suman **+4 a +6 de ataque** y **+3 a +4 de armadura**, lo que puede **duplicar el daño efectivo** de una unidad.
- ❓ El texto original dice «todas las unidades» y luego «de su tipo». En AoE2 cada una se investiga **por tipo** (infantería, caballería, arqueros). Y varios nombres y lugares no coinciden con lo que recuerdo (por ejemplo, la curación va en el Monasterio y no en la Universidad; «Alquimia» sí existe en la Universidad pero da ataque a proyectiles, no cura, y «Botánica» no la reconozco; ver también los nombres en 17.2). Verificar antes de usarlas.

**En Imperio**
- ✅ El ⚒️ **herrero** ya sube el golpe de todas las tropas (+25 % por espada, 5 niveles). ❓ AoE2 tiene 3 niveles de ataque (+1, +1, +2) y Imperio tiene 5 niveles de guerrero con 1, 1.5, 2, 2.5 y 3 de daño: decidir si el herrero sigue con 5 espadas o pasa a 3.
- ✅ La 🛡️ **armería** hoy vende una armadura por tropa que **duplica la vida**. 💡 Pasarla a **niveles** (escamas → mallas → placas) como en AoE2: en vez de duplicar, +1 armadura por nivel. ❓ Hoy no hay armadura como número.
- 🔜 Mejoras de **velocidad** de jinetes e infantería (herraduras, espuelas, pajes) y de **alcance** de arqueros (balística), compradas en el edificio de cada clase.
- Curación: ✅ el hospital. 💡 Sus niveles podrían ser las de «medicina» de AoE2 (+2 / +4 / +6 por segundo), por ejemplo en lugar de los 4 por segundo fijos.

### 16.9 Cuánto pesa cada cosa: escala de vida y daño

- Imperio ya fijó el daño por golpe de los 5 niveles de guerrero en **1 → 3**, que equivale a **≈ el ataque de AoE2 ÷ 4** (4 → 1 y 13 → 3). Pero Imperio usa vidas de otra escala (obreros 100, catapulta 1000, ayuntamiento 2000, torres con 10–12 de daño).
- ❓ Decidir la escala de las tropas nuevas:
  - 💡 **Opción A (misma duración de combate que AoE2):** vida AoE2 ÷ 4 (milicia 10, campeón ≈ 17, caballero 25, paladín 40) y daño ÷ 4.
  - 💡 **Opción B (números de AoE2 sin cambiar):** vida y ataque de AoE2 tal cual, y subir el daño por golpe de los guerreros a esa escala (4 → 13 en vez de 1 → 3).
- ❓ En AoE2 la **armadura** resta daño por cada punto (melé y perforante); en Imperio todavía no existe. 💡 Empezar solo con **vida y daño**, y agregar armadura cuando exista la armería por niveles.
- **Población (sección 5.5):** AoE2 tiene tope de **200**, 1 por unidad, y recomienda 50–65 % de aldeanos (sección 14.6). ❓ Los topes de Imperio por nivel del ayuntamiento (10 / 20 / 35 / 50 / 75…) son mucho menores; con 5 casas y varios obreros, cada soldado pesa mucho más. 💡 Todas las tropas de 1 de población, y las catapultas y cañones de 2 o 3.

### 16.10 Edificios y edades (para ligar con la sección 14.7)

| Edificio AoE2 | Qué entrena | En Imperio |
|---|---|---|
| Cuartel | Infantería | 💡 Cuartel: espada, maza, lancero (nivel 1–2) |
| Arquería | Arqueros | 💡 Arquería: arco, arco de fuego, escaramuzador (nivel 2) |
| Establo | Caballería | 💡 Establo: jinete (nivel 2–3) |
| Taller de asedio | Catapultas, arietes, escorpiones | 💡 Taller de asedio: catapulta, ariete, cañón con ruedas (nivel 3–4) |
| Astillero | Barcos | 💡 Para el final |
| Monasterio | Monjes | 💡 Sanador (nivel 3) |

- Cada edificio con **cola de producción**, **punto de reunión** y tropas que **cuestan comida y monedas** (sección 7).

### 16.11 Orden sugerido para programarlo (de uno en uno)

1. **Solo datos:** una tabla `TROPAS` en `juego-imperio.js` con vida, daño, alcance, costo y nivel de cada tropa, sin cambiar el comportamiento.
2. **Escala de combate:** decidir la opción A o B de 16.9 y ajustar el daño por nivel de guerrero.
3. **Población con tope** y casas (sección 5.5).
4. **Herrero y armería por niveles** (ataque y armadura globales, 16.8).
5. **Un edificio por clase** (cuartel, arquería, establo) con cola y punto de reunión.
6. **Mejoras de línea** (de espada a campeón, etc.), compradas en cada edificio.
7. **Contrarrestos** (lancero contra jinete, jinete contra arquero, maza y catapulta contra edificios).
8. **Asedio y sanadores**; lo **naval** al final.

### 16.12 Preguntas por decidir

1. ¿Escala de vida y daño: opción A (÷4) u opción B (números de AoE2)?
2. ¿El herrero queda con 5 espadas o pasa a 3 niveles de ataque?
3. ¿La armería duplica la vida o pasa a armadura por niveles?
4. ¿Cuántas clases de tropa habrá en la primera versión (💡 espada, arco, jinete y catapulta, que ya están en la sección 8)?
5. ¿Qué tope de población tiene cada nivel del ayuntamiento?
6. ¿Hay lancero y escaramuzador, o se queda solo la lista de la sección 8?
7. ¿Habrá barcos y monjes, o se descartan?


## 17. Edificios de Age of Empires II → Imperio (notas del 10 nov 2026)

> **Nada de esta sección está programado.** Es la referencia de los edificios de AoE2: Definitive Edition (costo, vida, población, requisitos) para ir llevándola a Imperio poco a poco (orden en 17.8). Complementa la sección 6 (Oficios y edificios). Marcas: ✅ ya existe · 🔜 por programar · ❓ por decidir · 💡 propuesta · ❌ no aplica. Costos: 🪵 madera · 🪨 piedra · 🪙 oro · 🍖 alimento.

### 17.1 Qué hay al iniciar una partida

- Cada jugador empieza con **1 Centro Urbano ya construido** y **3 aldeanos** (varía por civilización: chinos 6, mayas 4). **Ningún otro edificio**: todo lo demás se construye.
- **En Imperio:** el **ayuntamiento** ocupa el lugar del Centro Urbano (de pie al empezar, 2000 de vida; sección 1), pero además hay **castillo en ruinas**, **1 o 2 torres** y un **refugio** (sección 4). ❓ Cuántos obreros al empezar (14.6).

### 17.2 Edificios por edad

**Edad Oscura**

| Edificio | Costo | Vida | Población | Función |
|---|---|---|---|---|
| Centro Urbano | 275🪵 100🪨 | 2 400 | +5 | Crear aldeanos, avanzar de edad, depósito de recursos, mejoras básicas. Ataca con flechas. Guarnición 15 |
| Casa | 25🪵 | 550 | +5 | Sube el tope de población (los hunos no la necesitan) |
| Molino | 100🪵 | 600 | — | Depósito de alimento. Permite construir granjas. Horticultura |
| Campamento de madera | 100🪵 | 600 | — | Depósito de madera. Mejoras de tala (hacha doble, sierra) |
| Campamento de minería | 100🪵 | 600 | — | Depósito de oro y piedra. Mejoras de minería |
| Granja | 60🪵 15🍖 | 480 | — | Fuente de alimento. Requiere molino |
| Cuartel | 175🪵 | 1 200 | — | Entrenar infantería. Requisito de la arquería y el establo |
| Poste de avance | 25🪵 5🪨 | 500 | — | Extiende la visión. Permite reclamar territorio |
| Carro de mulas | 100🪵 | 300 | — | Transporta recursos de un almacén a otro |
| Settlement (Sudamérica) | 100🪵 | 1 000 | +5 | Reemplaza molino y campamentos. Depósito universal |
| Pasture (Khitans) | 110🪵 | 560 | — | Reemplaza la granja. 2 aldeanos a la vez |
| Folwark (polacos) | 100🪵 | 1 000 | +5 | Molino mejorado. Recoge 10 % del alimento de granjas cercanas |
| Donjon (sicilianos) | 50🪵 175🪨 | 625 | — | Reemplaza las torres de vigilancia. Entrena sargentos y lanceros |

**Edad Feudal**

| Edificio | Costo | Vida | Población | Función |
|---|---|---|---|---|
| «Armería» (Archery Range) | 175🪵 | 1 200 | — | Entrenar arqueros. Requiere cuartel |
| Establo | 175🪵 | 1 500 | — | Entrenar caballería. Requiere cuartel |
| «Forja» (Blacksmith) | 150🪵 40🪙 | 1 800 | — | Mejoras de ataque y armadura |
| Mercado | 175🪵 | 1 800 | — | Comprar recursos, carretas de comercio. Guarnición 10 |
| Torre de vigilancia | 35🪵 125🪨 | 850 | — | Defensa con flechas. Guarnición 5 |
| Puerta | 30🪨 | 1 650 | — | Abre y cierra el paso en muros |
| Muro de piedra | 5🪨 | 600 | — | Defensa estática |
| Astillero | 120🪵 | 1 200 | — | Entrenar barcos. Requiere agua |
| Muro fortificado | 5🪨 | 3 000 | — | Muro mejorado (tecnología de la universidad) |

**Edad de los Castillos**

| Edificio | Costo | Vida | Población | Función |
|---|---|---|---|---|
| Castillo | 650🪨 | 4 800 | +20 | Unidades únicas, petardo y trabuquete, tecnologías únicas. Guarnición 20 (cura 0.2 vida/s). Flechas (11 de daño, +11 contra barcos). No se puede convertir |
| Universidad | 200🪵 60🪙 | 2 100 | — | Tecnologías avanzadas (balística, alquimia, muro fortificado…) |
| Taller de asedio | 150🪵 | 1 500 | — | Entrenar asedio. Requiere forja |
| Monasterio | 175🪵 | 2 100 | — | Entrenar monjes. Mejoras de curación y conversión |
| Torre de guardia | 35🪵 125🪨 | 1 500 | — | Torre mejorada (más vida y armadura) |
| Puerta fortificada | 30🪨 | 4 000 | — | Puerta mejorada |
| Krepost (búlgaros) | 350🪨 | 2 600 | +20 | Mini-castillo. Entrena konniks |
| Puerto (malayos) | 150🪵 | 2 000 | — | Astillero mejorado. Dispara flechas |

**Edad Imperial**

| Edificio | Costo | Vida | Población | Función |
|---|---|---|---|---|
| Torre de ballesta (Keep) | 35🪵 125🪨 | 2 250 | — | Torre máxima. Guarnición 5. Ataque mejorado |
| Torre de bombarda | 125🪨 100🪙 | 2 220 | — | Ataque de área (120 de daño perforante). Guarnición 5 |
| Maravilla | 1 000🪵 1 000🪨 3 500🪙 | 4 800 | — | Gana la partida al completarla. Sin función militar |
| Feitoria (portugueses) | 300🪨 350🪙 | 2 700 | — | Genera todos los recursos solo. Ocupa 20 de población |
| Caravanserraglio (hindustaníes/persas) | 175🪵 50🪨 | 2 700 | — | Genera oro solo |

- ❌ Las filas de **una sola civilización** (Settlement, Pasture, Folwark, Donjon, Krepost, Puerto, Feitoria, Caravanserraglio) no aplican a Imperio, que no tiene civilizaciones. Quedan como referencia.
- ❓ **Nombres:** el original llama «Armería» a la *Archery Range* (arquería) y «Forja» a la *Blacksmith* (herrería). En Imperio **«armería» ya es otro edificio** (vende armaduras, 🛡️) y el ⚒️ **herrero** ya existe, y en 16.8 «Armería» se usó para la herrería. 💡 Dejar: **arquería**, **herrero** (herrería) y **armería** (armaduras) para que no se confundan.
- ❓ Datos que dudo: que la **granja** cueste también 15 de alimento (creo que solo es madera) y el costo de oro de la **maravilla**. Verificar.

### 17.3 Resumen por categoría funcional

| Categoría | Edificios |
|---|---|
| Económicos | Centro Urbano, molino, campamento de madera, campamento de minería, granja, mercado, carro de mulas, Settlement, Pasture, Folwark, Feitoria, Caravanserraglio |
| Población | Casa (+5), Centro Urbano (+5), Castillo (+20), Krepost (+20), Folwark (+5), Settlement (+5) |
| Militares | Cuartel, arquería, establo, herrería, taller de asedio, monasterio, castillo, universidad |
| Defensivos | Torre de vigilancia, de guardia y de ballesta, puerta, puerta fortificada, muro de piedra, muro fortificado, castillo, Donjon, Puerto |
| Naval | Astillero, Puerto |
| Especiales | Poste de avance, maravilla, Donjon, Krepost, Feitoria, Caravanserraglio |

### 17.4 Reglas clave

- **Requisitos:** la granja y el mercado requieren molino; la arquería y el establo requieren cuartel; el taller de asedio requiere herrería; el muro y la puerta fortificados requieren su tecnología en la universidad.
- **Segundo Centro Urbano:** solo a partir de la Edad de los Castillos (los cumanos, desde la Feudal).
- **Población:** tope **200** (se puede subir a 1 000 con código). Se obtiene con casas (+5), Centros Urbanos (+5; chinos +15) y castillos (+20).
- **Reparación:** cuesta el **50 %** del costo de construcción (el Centro Urbano es la excepción: 550🪵 sin piedra).

### 17.5 Cómo queda en Imperio

| Edificio AoE2 | En Imperio |
|---|---|
| Centro Urbano | 🔜 **Ayuntamiento** (secciones 5.5 y 6): economía, dinero, topes y obreros |
| Casa | 🔜 **Casas** (+5 de población; sección 5.5) |
| Molino | 💡 **Molino** (sección 6): entrega de cosechas |
| Campamento de madera | 🔜 **Edificio de venta de leña** (sección 6) |
| Campamento de minería | ✅ **Casa de piedra y minerales** (`minera`, $180): versión inicial |
| Granja | 🔜 **Cosecha** con dueño (sección 7) |
| Cuartel | 💡 **Cuartel** (16.10). Hoy las tropas salen del ✅ **refugio** |
| Arquería y establo | 💡 **Arquería** y **establo** (16.10) |
| Herrería | ✅ ⚒️ **Herrero** (5 espadas) |
| Mercado | 💡 **Mercado** (sección 5.4): cambiar un recurso por otro con precio del ayuntamiento |
| Poste de avance | ✅ **Poste de imperio** · 🔜 **Bandera** (amplía la zona del reino) |
| Carro de mulas | ❓ Sin equivalente. 💡 Solo si hace falta mover recursos entre bodegas |
| Torre de vigilancia | ✅ **Torre** ($120) |
| Torre de guardia y de ballesta | 💡 **Niveles de la torre** (más vida, daño y alcance) |
| Torre de arqueros | ✅ ($150): sin equivalente directo en AoE2 |
| Torre de bombarda | ✅ base **Cañón con ruedas** ($250; defensa) |
| Puerta | 🔜 **Puerta** en los muros (sección 11, punto 9) |
| Muro de piedra | ✅ **Muro de piedra** ($30, vida 400) y de madera ($15, vida 150) |
| Muro fortificado | 💡 **Nivel superior** del muro de piedra |
| Castillo | ✅ **Castillo en ruinas** = meta; 🔜 sube de nivel con minerales. 💡 Cada nivel suma población y guarnición |
| Universidad | 💡 Edificio de **mejoras de tropas y de obreros** (16.8 y 15.3) |
| Taller de asedio | 💡 **Taller de asedio** (16.10) |
| Monasterio | ✅ 🏥 **Hospital** · 💡 sanadores (16.7) |
| Astillero | 💡 Para el final (sección 16.6) |
| Maravilla | 💡 Meta alternativa o extra (ver 17.7) |

- **Que Imperio ya tiene y AoE2 no:** ✅ baúl y cajones, hospital, tesorería del ayuntamiento (`tesoro`), tienda de vegetales (`verduras`) y armería de armaduras (`armeria`). 🔜 Arma de balanza y banderas (sección 6).

### 17.6 Requisitos y edades en Imperio (💡)

Para que no se pueda construir todo desde el principio, como en AoE2:

| Edificio | Requiere | Nivel del castillo (14.7) |
|---|---|---|
| Casa, leña, `minera`, molino, torre | Ayuntamiento | 1 |
| Cuartel, `verduras` | Ayuntamiento | 1 |
| Arquería, establo, herrero, mercado | Cuartel | 2 |
| Armería de armaduras, carpintero | Herrero | 2 |
| Taller de asedio, hospital, universidad | Herrero | 3 |
| Torre de ballesta, cañón, muros fortificados, 2.º ayuntamiento | Universidad | 4–5 |

- ❓ ¿Se permite un **segundo ayuntamiento** (una base lejana) y desde qué nivel?
- ❓ **Reparación:** ¿cuesta el 50 % como en AoE2? (hoy el Constructor repara; hay que ver si cobra).
- 💡 **Guarnición:** meter tropas en torres y castillo (AoE2: ayuntamiento 15, castillo 20, torres 5, mercado 10); el castillo curaría 0.2 por segundo a los de adentro.

### 17.7 Costos, vida y meta

- **Costos:** Imperio hoy cobra en **monedas ($)** (torre $120, arqueros $150, cañón $250, hospital $200, herrero $220, `minera` $180, `tesoro` $300, `verduras` $120, `armeria` $260, muro de madera $15, de piedra $30). AoE2 cobra en **madera, piedra y oro**. 💡 Pasarlos a recursos conforme existan (por ejemplo, torre = madera y piedra; cañón = madera y metal, que ya está previsto en la sección 6). ❓ Cuándo y con qué equivalencias.
- **Vida:** los edificios de Imperio **ya están en una escala parecida a AoE2** (ayuntamiento 2000 frente a 2400; muro de piedra 400 frente a 600). Eso apunta a la **opción B** de 16.9 (números de AoE2 sin dividir) para edificios; ❓ las tropas siguen pendientes.
- **Maravilla:** gana la partida al terminarla, a un costo enorme (1 000 de madera y piedra, y mucho oro). 💡 En Imperio sería una **meta alternativa** a reconstruir el castillo (sección 12, pregunta 2).

### 17.8 Orden sugerido para programarlo (de uno en uno)

1. **Solo datos:** una tabla `EDIFICIOS` en `juego-imperio.js` con costo, vida, población, guarnición y nivel requerido de cada uno, sin cambiar el comportamiento.
2. **Ayuntamiento, casas y población** (secciones 5.5 y 6).
3. **Requisitos y niveles del castillo** (17.6 y 14.7).
4. **Edificios de entrega junto al recurso:** leña y molino.
5. **Cuartel, arquería, establo y taller de asedio** (16.10).
6. **Torres por nivel** (vigilancia → guardia → ballesta) y **puertas** en los muros.
7. **Mercado, universidad y monasterio/sanador.**
8. **Meta:** niveles del castillo y, si se decide, la maravilla.

### 17.9 Preguntas por decidir

1. ¿Se conservan los nombres **arquería / herrero / armería** como en 17.2?
2. ¿Los costos de los edificios pasan de monedas a madera, piedra y oro? ¿Cuándo?
3. ¿Hay segundo ayuntamiento y desde qué nivel?
4. ¿Cuánto cuesta reparar?
5. ¿La maravilla es una meta alternativa o se descarta?
6. ¿Cuánta población da cada casa, el ayuntamiento y cada nivel del castillo?
7. ¿Qué requisitos tiene cada edificio nuevo (17.6)?


---

# Diseño anterior (versión 1)

> Lo que sigue es el diseño que ya estaba escrito. Se ajustará a la nueva dirección de arriba conforme se programe; mientras tanto, si algo contradice a la sección anterior, vale la sección anterior.

## La meta

Al final de la partida el jugador tendrá construido algo bastante grande: un imperio con minas, huertos, defensas y tropas, alrededor de un castillo reparado.

- El **castillo destruido** está junto a tu base. Para dejarlo terminado necesitas juntar y entregar: 🔜
  | Material | Cantidad |
  |---|---|
  | 🪵 Madera | 1000 |
  | 🪨 Piedra | 1000 |
  | 🟡 Oro | 500 |
  | 🟠 Cobre | 500 |
  | 🧥 Piel | 500 |
  | 🥩 Carne | 500 |
  | 🥈 Plata | 500 |
  | ⚫ Carbón | 500 |
- **Ganas** cuando tu castillo queda reconstruido. **Pierdes** si el enemigo termina el suyo antes.
- **No hay límite de tiempo.**
- Puedes atacar y hasta destruir el castillo enemigo, pero eso **no te hace ganar**: solo lo retrasa. Para ganar tienes que reconstruir el tuyo.

## Cómo se empieza

- ✅ Empiezas con **250 monedas** y tu personaje junto al castillo destruido.
- ✅ A un lado del castillo hay un **⛺ refugio**. Las tropas se crean ahí: toca el refugio y elige Recolector, Constructor o Guerrero ($10 cada uno). Salen por su lado sur y caminan a su punto de reunión.
- ✅ Arriba a la izquierda están los botones **🎮 Juegos** y **☰ Menú** (pausa: Continuar / Salir), y a su derecha la barra de recursos: 🪙 monedas, 🥈 plata, 🟠 cobre, ⚫ carbón, 🪵 madera, 🧶 fibra, 🥩 carne y 🧥 piel (4 columnas × 2 filas).
- ✅ Partidas guardadas (varias), sincronizadas con tu cuenta de Google.

## Tu gente

- ✅ **Personaje**: lo mueves con flechas/WASD o tocando el mapa; pica árboles y rocas, fabrica tablones y construye postes, baúles y cajones.
- ✅ **Recolector** (azul, pico): junta recursos y los lleva al almacén.
- ✅ **Constructor** (naranja, martillo): construye y repara edificios.
- ✅ **Guerrero** (morado, espada y escudo): explora y pelea con animales.
- 🔜 **Tropas de exploración**: grupos que salen a pelear con animales para conseguir carne, piel y otros recursos (los guerreros ya pueden cazar; falta la parte de explorar en grupo con misiones).
- ✅ **Grupos**: hasta 15 tropas por grupo (`MAX_GRUPO`). Al reunirse forman una **fila ordenada** (primero guerreros, luego constructores y al final recolectores). En 🎯 los grupos son cuadrados de 4 columnas; con **Seleccionar grupo** tocas el mapa para mandarlo. Al tocar una tropa puedes elegirle grupo (o crear uno nuevo). Tarea de juntar madera o minerales. 🔜 Formar grupos mixtos a gusto (por ejemplo 10 guerreros, 1 constructor y 8 recolectores) con un editor de grupos.

## El mapa

- ✅ **300 × 300 casillas** (antes 98 × 98, y antes 44 × 44). Se cambia en `LADO_MAPA` al inicio de `juego-imperio.js`. Las partidas viejas se abren con su tamaño (44 × 44 o 98 × 98).
- ✅ Tu base está arriba a la izquierda. Quedan reservados 4 sitios para bases enemigas (esquinas y centro): ahí no hay agua y siempre hay llanura, y se les tiende un puente de tierra si el mar las dejara en una isla.
- ✅ **Sin animales hostiles (oso, lobo, guepardo) a menos de 15 casillas de donde apareces.** Los animales que huyen (conejo, lagartija, gallina) sí pueden estar más cerca.

## Recursos y minas

- ✅ Árboles y rocas por el mapa.
- ✅ **75 minas** repartidas por todo el mapa, separadas por al menos 6 casillas (nada de racimos) y siempre alcanzables a pie. Cada base tiene al menos 2 minas a 9–18 casillas.
- ✅ **Cada mina guarda 500 de material: 10 % oro (50), 20 % plata (100), 30 % cobre (150) y 40 % carbón (200).** Al picarla sale un material al azar en proporción a lo que le queda, y al agotarla desaparece. Cada viaje de un recolector lleva un solo material.
- ✅ **Por qué 75:** cada castillo pide 500 de oro y cada mina solo da 50, o sea 10 minas por castillo. Para 5 castillos (el tuyo y 4 enemigos) son 50 minas, más 50 % de margen = 75. Esas 75 dan 3750 de oro, 7500 de plata, 11 250 de cobre y 15 000 de carbón. Si cambias `CASTILLOS`, `MINA_TOTAL` o `MINA_REPARTO`, el número de minas se recalcula solo.
- ✅ **Plata** sale de las minas. 🔜 **Fibra** todavía no se puede conseguir (la barra de recursos la muestra en 0).
- 🔜 **Replantar árboles** con semillas: tardan **5 minutos** en dar frutos.

## Edificios

| Edificio | Qué hace | Estado |
|---|---|---|
| ⛺ Refugio | Aquí se crean las tropas | ✅ |
| 🚩 Poste de imperio | Marca la zona donde puedes poner cofres | ✅ |
| 📦 Baúl y cajones | Guardan materiales | ✅ |
| Almacén | Recibe lo que traen los recolectores | ✅ |
| Torre | Dispara a los enemigos ($120) | ✅ |
| 🏹 Torre de arqueros | $150. Dispara flechas a 9 casillas (10 de daño cada 0.7 s) a enemigos y animales hostiles, y ve más lejos en el mapa (11 casillas) | ✅ |
| 💣 Cañón con ruedas | $250. Dispara a 8 casillas (45 de daño cada 2.5 s) con daño en área: a los cercanos al impacto les hace el 60 % | ✅ |
| 🏥 Hospital | $200, ocupa 2×2. Cura 4 de vida por segundo a tus tropas a 5 casillas | ✅ |
| 🧱 Muros | De madera ($15, vida 150) o de piedra ($30, vida 400): bloquean el paso y se unen con los vecinos | ✅ |
| ⚒️ Herrero | $220, ocupa 2×2. Forja 5 espadas en orden (madera $80, cobre $160, plata $300, oro $500, diamante $800): cada una sube +25 % el golpe del personaje y las tropas | ✅ (🔜 herramientas y costo en materiales) |

### Herrero y mejoras
- ✅ El botón **🏗️ Edificios** (debajo de 🛠️) muestra todos los edificios en cuadrados de colores; los que no alcanzan por dinero llevan 🔒. Un Constructor libre los construye y puede hacer varias obras en fila.
- Entre las herramientas habrá **espadas de 5 niveles**: cada una cuesta más material que la anterior y es mejor.
- **Al mejorar el herrero mejoran las tropas.**
- Los demás edificios también se podrán mejorar poco a poco.

## Los rojos (el enemigo) 🔜

- Son **bots un poco lentos y torpes**, pero tienen **lo mismo que tú**: un castillo que están reconstruyendo y un imperio que crece. Siempre son los rojos.
- También **recogen recursos del mapa**.
- Por el mapa encontrarás **grupos de tropas rojas** que te atacan o te persiguen. Se mueven a tu misma velocidad y **a veces deciden pelear y a veces retirarse**.
- ✅ Hoy el mapa ya tiene animales con conducta propia: oso (te sigue), lobos (en manada), guepardo (decide pelear o huir) y animales que huyen (conejo, lagartija, gallina).

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index-imperio.html` | Pantalla, botones y estilos |
| `juego-imperio.js` | Todo el juego: mapa, unidades, edificios, interfaz y guardado |
| `../compartido/` | Sesión, puntos, progreso en la nube, pantalla completa y estilos comunes (`inmersivo.css` trae los botones 🎮 y ☰) |
