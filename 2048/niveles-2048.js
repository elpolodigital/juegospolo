// Ruta: 2048/niveles-2048.js          (PROYECTO: 2048, portal Juegos)
// Tamaño del tablero de cada nivel del mapa. No usa document ni Firebase: son solo cuentas.
//
//  • MAPA SOLO DE PAÍSES (ESTANDARES-juegos.md, sección A-bis): 195 países × 20 niveles = 3 900. El país 1 es México y el último, China.
//      configMapa(n) → { tam, puntos }      tablero de tam × tam · puntos = 1 (el punto estándar del portal, sección 12)
//  • SOLO SE SORTEA EL TAMAÑO. Todavía NO hay niveles construidos (metas, fichas iniciales, etc.): eso se decide después.
//
// Reparto (decidido el 29 nov 2026):
//   · Países 1 a 4 (México, Guatemala, Honduras y El Salvador; niveles 1 a 80): TODOS de 3×3.
//   · Países 5 a 195: del 4×4 al 15×15, subiendo poco a poco. Cada país tiene una «ruta» de tamaño (de s0 a s1 a lo largo de sus 20 niveles)
//     y cada país arranca un poco más alto que el anterior terminó (diente de sierra: al cambiar de país el tablero «respira»).
//     La curva es CURVA > 1: al principio el tamaño sube despacio y la subida se acelera hacia el final, así el 15×15 solo aparece en los
//     últimos países y nadie se topa pronto con tableros enormes.
//   · «Sorteo»: cada nivel suma un pequeño azar de ±½ casilla con semilla fija (todos los jugadores ven lo mismo) y, dentro de cada país,
//     los 20 tableros quedan ordenados de menor a mayor (nunca baja el tamaño de un nivel al siguiente dentro de su país).
// NO cambiar las fórmulas, la curva ni la SEMILLA después de publicar: cambiaría el tablero de niveles que ya se jugaron.

export const POR_ETAPA = 20;                    // niveles por país
export const PAISES = 195;                      // 194 de PAISES_BASE + México (compartido/etapas-mapa.js, PAISES_MUNDO)
export const TOTAL_NIVELES = PAISES * POR_ETAPA; // 3 900

const SEMILLA = 20261121;                       // la misma de los demás juegos con mapa de países
export const PAISES_DE_3X3 = 4;                 // los primeros 4 países son todos de 3×3
export const TAM_PEQUENO = 3;
export const TAM_MIN = 4, TAM_MAX = 15;         // del país 5 al último
const CURVA = 1.2;                              // 1 = sube parejo; más de 1 = sube despacio al principio y más rápido al final
const INICIO = [4, 5], FINAL = [13, 15];        // [tamaño al empezar el país, tamaño al terminarlo] del primer país con tablero > 3 y del último
const AZAR = 0.5;                               // ± casillas de azar por nivel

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

const cache = new Map();
// Los 20 tamaños de un país c (0 = México … 194 = China), de menor a mayor
function tamanosDePais(c) {
  if (c < PAISES_DE_3X3) return Array(POR_ETAPA).fill(TAM_PEQUENO);
  const g = (c - PAISES_DE_3X3) / (PAISES - PAISES_DE_3X3 - 1);   // 0 en el país 5, 1 en el último
  const q = Math.pow(g, CURVA);
  const s0 = lerp(INICIO[0], FINAL[0], q), s1 = lerp(INICIO[1], FINAL[1], q);
  const rng = mulberry32(SEMILLA + c * 977);
  const lista = [];
  for (let k = 0; k < POR_ETAPA; k++) {
    const s = lerp(s0, s1, k / (POR_ETAPA - 1)) + (rng() * 2 - 1) * AZAR;
    lista.push(acotar(Math.round(s), TAM_MIN, TAM_MAX));
  }
  return lista.sort((a, b) => a - b);
}

export function configMapa(n) {
  n = acotar(Math.floor(Number(n)) || 1, 1, TOTAL_NIVELES);
  const pais = Math.floor((n - 1) / POR_ETAPA), k = (n - 1) % POR_ETAPA;
  let lista = cache.get(pais);
  if (!lista) { lista = tamanosDePais(pais); cache.set(pais, lista); }
  return { tam: lista[k], puntos: 1 };   // puntos del portal: 1 por nivel, solo la primera vez que se pasa (ESTANDARES-juegos.md, sección 12)
}

// ===== Monedas (solo niveles del mapa; el Modo libre no da) =====
// De 15 a 45 por nivel según el tamaño del tablero (3×3 = 15 … 15×15 = 45), una sola vez por nivel. México (20 niveles de 3×3) paga 300 en total.
// Igual que Buscaminas, las monedas GANADAS no se guardan: son la suma de lo que pagó cada nivel pasado (monedasGanadas(hecho)), así nunca se duplican ni se pierden.
export const monedasDe = (tam) => acotar(Math.round(15 + (tam - TAM_PEQUENO) * 2.5), 15, 45);
const ACUM = [0];
export function monedasGanadas(hecho) {
  const h = acotar(Math.floor(Number(hecho)) || 0, 0, TOTAL_NIVELES);
  while (ACUM.length <= h) ACUM.push(ACUM[ACUM.length - 1] + monedasDe(configMapa(ACUM.length).tam));
  return ACUM[h];
}
