// Ruta: explotacolores/logica-explotacolores.js
// Lógica pura (sin document ni Firebase) de «Explota colores»: tablero de 15 columnas × 8 filas (el tamaño estándar de este juego).
// Cada celda es { c: color (0..n-1), y: fila visual (decimal), v: velocidad de caída }. La lógica decide DÓNDE queda cada bloque (su fila en el
// arreglo); «y» solo la usa el dibujo para animar la caída (los bloques nuevos nacen con y negativa, arriba del tablero).

export const COLUMNAS = 15;
export const FILAS = 8;
export const MIN_GRUPO = 3;                 // desde 3 bloques del mismo color juntos (arriba/abajo/izquierda/derecha) se pueden quitar; una PAREJA no se puede tocar (es el estorbo del juego)
export const MIN_JUNTOS = 2;                // pero casi nunca debe haber un bloque SOLO: siempre al menos de a dos (quitarSolitarios)
// COLORES Y DIFICULTAD DEL TABLERO. Tres palancas, una por número de colores (3 a 7), que deciden qué tan grandes salen los grupos de un mismo color:
//   EVITAR  probabilidad de que un bloque nuevo tome un color que NINGÚN vecino tiene (rompe cúmulos: más parejas —que no se pueden tocar— y grupos chicos). Más = más difícil.
//   PEGAR   probabilidad de que un bloque nuevo copie el color de su vecino de grupo más grande (hace cúmulos). Más = más fácil.
//   CUMULO  tope duro: un bloque nuevo nunca forma un grupo mayor que esto (evita un solo cúmulo gigante).
//   UNIR    cómo se une un bloque que quedó SOLO: "menor" = al vecino de grupo más chico (parejas y grupos chicos), "mayor" = al más grande, "azar".
// Siempre: casi 0 bloques solos (quitarSolitarios). Con 3 colores casi no se puede bajar más: con tan pocos colores el azar ya junta bloques.
// Medido con una simulación (500 jugadas por dificultad, jugando siempre el grupo más grande, como un jugador rápido; ver README): tamaño medio del grupo que toca
// ANTES → AHORA:  3 colores 33 → 25 · 4: 27 → 15 · 5: 22 → 11 · 6: 20 → 9 · 7: 18 → 8. Para NO perder tiempo hacen falta (toques/s) 0,5–0,9 → 1,1–1,7 y para la zona de fuego 1,2–2,2 → 1,6–4,9.
export const EVITAR = { 3: 0.2, 4: 0, 5: 0, 6: 0, 7: 0 };
export const PEGAR = { 3: 0.55, 4: 0.35, 5: 0.15, 6: 0.15, 7: 0.15 };
export const CUMULO = { 3: 16, 4: 12, 5: 16, 6: 16, 7: 12 };
export const DIFICULTADES = [               // en Modo libre: más colores = grupos más difíciles de encontrar. Las 5 estándar (ESTANDARES-juegos.md, 7.2)
  { id: "muyfacil", emoji: "😁", nombre: "Muy fácil", colores: 3, nota: "3 colores: casi todo se puede quitar." },
  { id: "facil", emoji: "😬", nombre: "Fácil", colores: 4, nota: "4 colores: grupos grandes con facilidad." },
  { id: "normal", emoji: "😐", nombre: "Normal", colores: 5, nota: "5 colores: hay que buscar los grupos." },
  { id: "dificil", emoji: "😡", nombre: "Difícil", colores: 6, nota: "6 colores: los grupos escasean." },
  { id: "demoniaco", emoji: "😈", nombre: "Demoníaco", colores: 7, nota: "7 colores: el más difícil." },   // antes «Experto»; el récord se guarda por número de colores, así que no cambia
];

const nueva = (colores, azar, y) => ({ c: -1, y, v: 0, de: 0, tr: 1 });   // de/tr: color anterior y avance (0→1) del fundido cuando un bloque VIEJO cambia de color   // el color se pone después (colorear), mirando a los vecinos
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const RECOLOREAR_VISIBLES = true;    // true: un bloque suelto que ya se ve cambia de color (fundido corto) para unirse a un vecino. En la simulación: ~1 por clic

// Tablero lleno; todos los bloques nacen arriba y caen
export function crearTablero(colores, azar = Math.random) {
  const t = [], nuevas = new Set();
  for (let r = 0; r < FILAS; r++) {
    t.push([]);
    for (let c = 0; c < COLUMNAS; c++) { const k = nueva(colores, azar, r - FILAS - 2 - Math.floor(azar() * 4)); t[r].push(k); nuevas.add(k); }
  }
  colorear(t, nuevas, colores, azar);
  asegurarJugada(t, azar);
  return t;
}

// COLORES CON CÚMULOS: los bloques nuevos no se pintan al azar puro (saldrían casi todos sueltos). De abajo hacia arriba y de izquierda a derecha, cada
// uno copia el color de un vecino ya puesto con probabilidad PEGAR (si no, color al azar). Después quitarSolitarios() arregla los que quedaron sueltos.
// Resultado: casi nunca hay bloques solos, hay parejas y, sobre todo, cúmulos de 3 a 6. Los bloques que YA se ven en el tablero no cambian de color.
function colorear(t, nuevas, colores, azar) {
  const sinColor = new Set(nuevas);
  for (let r = FILAS - 1; r >= 0; r--) for (let c = 0; c < COLUMNAS; c++) {
    const k = t[r][c];
    if (!nuevas.has(k)) continue;
    let mejor = -1, tam = 0;
    const vecinos = new Set();                     // colores de los vecinos ya coloreados (para EVITAR)                       // el vecino ya coloreado con el grupo más grande (a esta altura ya hay colores a su alrededor)
    for (const [di, dj] of DIRS) {
      const x = r + di, y = c + dj;
      if (x < 0 || y < 0 || x >= FILAS || y >= COLUMNAS || sinColor.has(t[x][y])) continue;
      vecinos.add(t[x][y].c);
      const g = grupoEn(t, x, y).length;
      if (g >= (CUMULO[colores] ?? 8)) continue;                        // un cúmulo que ya es enorme no sigue creciendo: así salen VARIOS grandes y no uno gigante
      const n = g + azar() * 0.5;                           // el azar solo desempata
      if (n > tam) { tam = n; mejor = t[x][y].c; }
    }
    const libres = [];                             // colores distintos a los de todos sus vecinos
    for (let q = 0; q < colores; q++) if (!vecinos.has(q)) libres.push(q);
    if (libres.length && azar() < (EVITAR[colores] ?? 0)) k.c = libres[Math.floor(azar() * libres.length)];   // EVITAR: a propósito NO junta colores
    else k.c = mejor >= 0 && azar() < (PEGAR[colores] ?? 0.5) ? mejor : Math.floor(azar() * colores);
    // TOPE DURO: si el color elegido forma un grupo mayor que CUMULO, se prueban los demás colores (y si todos pasan del tope, se queda el que forme el grupo más chico)
    const tope = CUMULO[colores] ?? 8;
    let n = grupoEn(t, r, c).length;
    if (n > tope) {
      const elegido = k.c, otros = [];
      for (let q = 0; q < colores; q++) if (q !== elegido) otros.push(q);
      for (let i = otros.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [otros[i], otros[j]] = [otros[j], otros[i]]; }   // en orden al azar
      let mejorC = elegido, mejorN = n;
      for (const q of otros) { k.c = q; n = grupoEn(t, r, c).length; if (n < mejorN) { mejorN = n; mejorC = q; if (n <= tope) break; } }
      k.c = mejorC;
    }
    sinColor.delete(k);
  }
  quitarSolitarios(t, nuevas, azar);
}

// Color con el que un bloque suelto se une a un vecino. UNIR: "mayor" = al vecino de grupo más grande (cúmulos grandes), "menor" = al más pequeño (parejas), "azar".
export const UNIR = { modo: "menor" };
function colorDeUnion(t, r, c, azar) {
  let vec = [];
  for (const [di, dj] of DIRS) {
    const x = r + di, y = c + dj;
    if (x >= 0 && y >= 0 && x < FILAS && y < COLUMNAS) vec.push({ col: t[x][y].c, n: UNIR.modo === "azar" ? 0 : grupoEn(t, x, y).length });
  }
  if (UNIR.modo !== "azar") { const objetivo = (UNIR.modo === "mayor" ? Math.max : Math.min)(...vec.map((v) => v.n)); vec = vec.filter((v) => v.n === objetivo); }
  return vec[Math.floor(azar() * vec.length)].col;
}

// Un bloque suelto (sin vecino de su color): si es nuevo, toma el color de un vecino. Si es viejo (ya se ve en el tablero), primero se intenta que un vecino
// NUEVO tome su color (invisible); si no hay, el bloque suelto cambia de color con un fundido corto (k.de → k.c, k.tr de 0 a 1) para unirse a un vecino.
// Se repite unas pasadas porque cada arreglo puede dejar suelto a otro. Con RECOLOREAR_VISIBLES = false los bloques ya visibles nunca cambian (pero quedan más sueltos).
function quitarSolitarios(t, nuevas, azar) {
  for (let pasada = 0; pasada < 8; pasada++) {
    let cambio = false;
    for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLUMNAS; c++) {
      if (grupoEn(t, r, c).length >= MIN_JUNTOS) continue;
      const k = t[r][c], vec = [];
      for (const [di, dj] of DIRS) { const x = r + di, y = c + dj; if (x >= 0 && y >= 0 && x < FILAS && y < COLUMNAS) vec.push(t[x][y]); }
      if (nuevas.has(k)) { k.c = colorDeUnion(t, r, c, azar); cambio = true; continue; }
      const nv = vec.filter((v) => nuevas.has(v));
      if (nv.length) { nv[Math.floor(azar() * nv.length)].c = k.c; cambio = true; continue; }
      if (!RECOLOREAR_VISIBLES) continue;
      const cn = colorDeUnion(t, r, c, azar);
      if (cn !== k.c) { k.de = k.c; k.tr = 0; k.c = cn; cambio = true; }
    }
    if (!cambio) break;
  }
}

// Grupo de bloques del mismo color que tocan a (r, c): [[r, c], …] (vacío si no hay celda)
export function grupoEn(t, r, c) {
  const a = t[r] && t[r][c];
  if (!a) return [];
  const visto = new Set([r * COLUMNAS + c]), pila = [[r, c]], g = [];
  while (pila.length) {
    const [i, j] = pila.pop();
    g.push([i, j]);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = i + di, y = j + dj, k = x * COLUMNAS + y;
      if (x < 0 || y < 0 || x >= FILAS || y >= COLUMNAS || visto.has(k) || t[x][y].c !== a.c) continue;
      visto.add(k); pila.push([x, y]);
    }
  }
  return g;
}

// Todos los grupos jugables: Uint8Array con el tamaño del grupo de cada celda si es ≥ MIN_GRUPO (0 si no). Sirve para resaltarlos.
export function tamanosJugables(t) {
  const m = new Uint8Array(FILAS * COLUMNAS);
  for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLUMNAS; c++) {
    if (m[r * COLUMNAS + c]) continue;
    const g = grupoEn(t, r, c);
    if (g.length >= MIN_GRUPO) for (const [i, j] of g) m[i * COLUMNAS + j] = Math.min(255, g.length);
  }
  return m;
}

// Puntos de un grupo: cada bloque roto vale PUNTOS_BLOQUE (3 → 30, 10 → 100, 20 → 200). Es lineal a propósito: la zona de fuego (2 000 puntos en 5 s)
// se consigue con MUCHOS toques rápidos y no con un solo grupo enorme.
export const PUNTOS_BLOQUE = 10;
export const puntosGrupo = (n) => (n >= MIN_GRUPO ? n * PUNTOS_BLOQUE : 0);

// Quita el grupo, baja los de arriba y rellena con bloques nuevos que caen desde arriba. Todo es instantáneo en la lógica: se puede
// volver a tocar al momento, aunque los bloques todavía se vean cayendo.
export function quitarGrupo(t, grupo, colores, azar = Math.random) {
  for (const [r, c] of grupo) t[r][c] = null;
  const nuevas = new Set();
  for (let c = 0; c < COLUMNAS; c++) {
    const quedan = [];
    for (let r = FILAS - 1; r >= 0; r--) if (t[r][c]) quedan.push(t[r][c]);
    for (let r = FILAS - 1, k = 0; r >= 0; r--, k++) {
      if (k < quedan.length) t[r][c] = quedan[k];
      else { const n = nueva(colores, azar, -(k - quedan.length) - 1); t[r][c] = n; nuevas.add(n); }   // el más bajo de los nuevos nace justo sobre el tablero
    }
  }
  colorear(t, nuevas, colores, azar);
  asegurarJugada(t, azar);
}

export function hayJugada(t) {
  for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLUMNAS; c++) if (grupoEn(t, r, c).length >= MIN_GRUPO) return true;
  return false;
}

// Si por mala suerte no queda ningún grupo, se pinta uno (MIN_GRUPO bloques en fila) en un lugar al azar: nunca te quedas sin jugadas
export function asegurarJugada(t, azar = Math.random) {
  if (hayJugada(t)) return;
  const r = Math.floor(azar() * FILAS), c = Math.floor(azar() * (COLUMNAS - MIN_GRUPO + 1));
  const color = t[r][c].c;
  for (let k = 1; k < MIN_GRUPO; k++) t[r][c + k].c = color;
}
