// Ruta: buscaminas/niveles-buscaminas.js
// Tamaño y minas de cada nivel. No usa document ni Firebase: son solo cuentas.
//
//  • NIVELES DEL MAPA (compartido/mapa-niveles.js, mapa solo de países: ESTANDARES-juegos.md, sección A-bis):
//      195 países × 20 niveles = 3 900. El país 1 es México (niveles 1 a 20) y el último, China (niveles 3 881 a 3 900).
//      configMapa(n) → { cols, filas, minas, dif, puntos }      dif = "f" fácil · "n" normal · "d" difícil · puntos = 1 (el punto estándar del portal)
//  • MODO LIBRE: 10 tamaños × 5 dificultades (😁 😬 😐 😡 😈), a elegir libremente.
//      configLibre(n, dificultad) → { cols, filas, minas }
//
// Un nivel del mapa no es un tablero fijo (las minas se colocan al primer toque, para que la primera casilla siempre sea segura):
// el nivel solo decide el TAMAÑO y CUÁNTAS minas hay. Es una cuenta fija: el nivel n siempre da lo mismo, igual para todos los jugadores.
// NO cambiar las fórmulas ni la SEMILLA después de publicar: cambiaría el tablero de niveles que ya se jugaron.
//
// Cómo se reparte (igual que Puzle deslizante, ver su sortear-niveles-deslizante.mjs):
//   · Dificultad POR PAÍS (20 niveles cada uno). México: sus 20 niveles son fáciles. Países 2 a 195: siempre 8 normales; los fáciles bajan
//     de 10 a 5 y los difíciles suben de 2 a 7 (≈ 50/40/10 % → 25/40/35 %). Van revueltos dentro del país con semilla fija.
//   · Tamaño: cada país trae una «ruta» (área y densidad de minas que suben de su nivel 1 a su nivel 20) y cada país arranca un poco más alto
//     que el anterior (diente de sierra: al cambiar de país vuelve a «respirar»). México empieza en 6×8 con 5 minas; China termina cerca de 16×22 con ~27 % de minas.
//   · La dificultad inclina el tablero: los fáciles salen un poco más chicos y con menos minas; los difíciles, un poco más grandes y con más.
//   · Dentro de cada país los 20 tableros son distintos entre sí y van ordenados por minas (nunca baja la cantidad de un nivel al siguiente).

export const POR_ETAPA = 20;                 // niveles por país
export const PAISES = 195;                   // 194 de PAISES_BASE + México (compartido/etapas-mapa.js, PAISES_MUNDO)
export const TOTAL_NIVELES = PAISES * POR_ETAPA;   // 3 900

const SEMILLA = 20261121;                    // la misma de los demás juegos con mapa de países

// ----- Límites que caben en una pantalla de celular (casilla mínima de 14 px) -----
const COLS_MIN = 6, COLS_MAX = 16, FILAS_MIN = 8, FILAS_MAX = 22;
const MINAS_MIN = 5;
const FORMA_MIN = 0.6, FORMA_MAX = 0.85;     // columnas / filas (tablero alto, como en vertical)
const DENS_MIN = 0.06, DENS_MAX = 0.28;      // densidad de minas posible de un tablero del mapa (como antes: los últimos niveles rondan el 27 %)

const acotar = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Números al azar con semilla fija (todos los jugadores ven lo mismo)
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Todos los tableros posibles (se calcula una sola vez)
let CANDIDATOS = null;
function candidatos() {
  if (CANDIDATOS) return CANDIDATOS;
  CANDIDATOS = [];
  for (let cols = COLS_MIN; cols <= COLS_MAX; cols++) for (let filas = FILAS_MIN; filas <= FILAS_MAX; filas++) {
    const forma = cols / filas, area = cols * filas;
    if (forma < FORMA_MIN || forma > FORMA_MAX) continue;
    const mMax = Math.min(area - 9, Math.round(area * DENS_MAX));    // area − 9: la primera casilla y sus vecinas siempre quedan libres
    for (let minas = MINAS_MIN; minas <= mMax; minas++) {
      if (minas / area < DENS_MIN) continue;
      CANDIDATOS.push({ cols, filas, minas, area, dens: minas / area });
    }
  }
  return CANDIDATOS;
}

// «Ruta» de un país c (0 = México … 194 = China): área y densidad al empezar (a0, d0) y al terminar (a1, d1) sus 20 niveles
function ruta(c) {
  const g = c / (PAISES - 1);
  return { a0: 48 + 232 * g, a1: 100 + 252 * g, d0: 0.10 + 0.12 * g, d1: 0.15 + 0.12 * g };
}

// Dificultad de los 20 niveles de un país (revueltos con semilla fija). México: todos fáciles.
function dificultades(c) {
  if (c === 0) return Array(POR_ETAPA).fill("f");
  const t = (c - 1) / (PAISES - 2);                      // los países 2 a 195 suben parejo de 50/40/10 a 25/40/35
  const f = Math.round(lerp(10, 5, t)), n = 8, d = POR_ETAPA - n - f;
  const bolsa = [...Array(f).fill("f"), ...Array(n).fill("n"), ...Array(d).fill("d")];
  const rng = mulberry32(SEMILLA + c * 101);
  for (let i = bolsa.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [bolsa[i], bolsa[j]] = [bolsa[j], bolsa[i]]; }
  return bolsa;
}

// Cuánto se inclina el tablero según la dificultad: [área, densidad]
const INCLINA = { f: [0.92, 0.85], n: [1, 1], d: [1.08, 1.15] };

const cache = new Map();
function construirPais(c) {
  const { a0, a1, d0, d1 } = ruta(c);
  const ra = Math.max(a1 - a0, 20), rd = Math.max(d1 - d0, 0.02);
  const cand = candidatos(), usado = new Uint8Array(cand.length), dif = dificultades(c), res = [];
  for (let k = 0; k < POR_ETAPA; k++) {
    const t = k / (POR_ETAPA - 1), [ia, id] = INCLINA[dif[k]];
    const A = lerp(a0, a1, t) * ia, D = lerp(d0, d1, t) * id;
    let mejor = -1, mejorD = Infinity;
    for (let i = 0; i < cand.length; i++) {
      if (usado[i]) continue;
      const x = cand[i], dist = ((x.area - A) / ra) ** 2 + ((x.dens - D) / rd) ** 2;
      if (dist < mejorD) { mejorD = dist; mejor = i; }
    }
    usado[mejor] = 1;
    const x = cand[mejor];
    res.push({ cols: x.cols, filas: x.filas, minas: x.minas, dif: dif[k] });
  }
  // Ordenados por minas (y, a igual de minas, por tamaño): nunca baja la cantidad de minas de un nivel al siguiente
  res.sort((x, y) => x.minas - y.minas || x.cols * x.filas - y.cols * y.filas);
  return res;
}

export function configMapa(n) {
  n = acotar(Math.floor(Number(n)) || 1, 1, TOTAL_NIVELES);
  const pais = Math.floor((n - 1) / POR_ETAPA), k = (n - 1) % POR_ETAPA;
  let lista = cache.get(pais);
  if (!lista) { lista = construirPais(pais); cache.set(pais, lista); }
  const c = lista[k];
  return { ...c, puntos: 1, monedas: monedasDe(c.minas) };   // puntos del portal: 1 por nivel, solo la primera vez que se pasa (ESTANDARES-juegos.md, sección 12)
}

// ===== Monedas (solo niveles del mapa; el Modo libre no da) =====
// De 15 a 45 por nivel según sus minas, una sola vez por nivel. México (20 niveles) paga 300 en total; todo el juego, 92 295.
export const monedasDe = (minas) => acotar(Math.round(10 + 0.35 * minas), 15, 45);

// Total de monedas ganadas al haber pasado los niveles 1..hecho (el saldo = esto − lo gastado en boosts). Se guarda una suma acumulada por nivel.
const ACUM = [0];
export function monedasGanadas(hecho) {
  const h = acotar(Math.floor(Number(hecho)) || 0, 0, TOTAL_NIVELES);
  while (ACUM.length <= h) ACUM.push(ACUM[ACUM.length - 1] + monedasDe(configMapa(ACUM.length).minas));
  return ACUM[h];
}

// ===== Estrellas por tiempo (solo adorno; 6 escalones) =====
// Tiempo base = 3 s + 0.22 s por casilla + 0.55 s por mina. Escalón 1 = pasar el nivel; 2 = menos del doble del base; 3 = menos del base (doradas);
// 4, 5 y 6 = menos del 75 %, 60 % y 45 % del base (moradas). Valores propuestos: ajustar el 3, el 0.22 y el 0.55 según cómo se sienta al jugar.
const BASE_SEG = 3, SEG_CASILLA = 0.22, SEG_MINA = 0.55;
// Devuelve [límite del escalón 1 (sin límite), límite 2, … límite 6] en segundos enteros; se pide «menos de».
export function limitesEstrellas(c) {
  const base = BASE_SEG + SEG_CASILLA * c.cols * c.filas + SEG_MINA * c.minas;
  return [Infinity, 2 * base, base, 0.75 * base, 0.6 * base, 0.45 * base].map((x) => (x === Infinity ? x : Math.round(x)));
}
// Escalón (1 a 6) que da pasar el tablero c en seg segundos
export function escalonPorTiempo(c, seg) {
  const l = limitesEstrellas(c);
  let t = 1;
  for (let i = 1; i < l.length; i++) if (seg < l[i]) t = i + 1;
  return t;
}

// ===== Modo libre: 10 tamaños × 5 dificultades =====
export const TAMANOS = [
  { cols: 8,  filas: 10 },
  { cols: 9,  filas: 12 },
  { cols: 10, filas: 13 },
  { cols: 10, filas: 15 },
  { cols: 11, filas: 16 },
  { cols: 12, filas: 17 },
  { cols: 13, filas: 18 },
  { cols: 14, filas: 19 },
  { cols: 15, filas: 20 },
  { cols: 16, filas: 22 },
];
// Claves de dificultad (en orden de 😁 a 😈). «facil», «medio» y «dificil» conservan su densidad de antes, así los récords ya guardados siguen valiendo.
export const DENSIDADES = { muyfacil: 0.08, facil: 0.12, medio: 0.18, dificil: 0.24, demoniaco: 0.30 };

export function configLibre(n, dificultad) {
  const t = TAMANOS[acotar(Math.floor(Number(n)) || 1, 1, TAMANOS.length) - 1], total = t.cols * t.filas;
  const minas = acotar(Math.round(total * (DENSIDADES[dificultad] || DENSIDADES.facil)), MINAS_MIN, total - 9);
  return { cols: t.cols, filas: t.filas, minas };
}
