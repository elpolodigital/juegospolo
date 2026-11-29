// Ruta: 2agario/niveles-2agario.js
// NIVELES de «Agario»: 3 900 (195 países × 20), generados con semilla: el nivel n es SIEMPRE el mismo para todos. No usa document (se prueba en Node: verificar-2agario.mjs).
//
// Hay 3 TIPOS de nivel (ESTANDARES-juegos.md, sección 10: las mecánicas son constantes de este archivo):
//   "masa"   llega a «meta» de masa sin que te coman. Bots Fácil / Normal / Difícil (los índices 1, 2 y 3 de DIFICULTADES en juego-2agario.js: DIF_MASA).
//   "tiempo" sobrevive «meta» segundos. Los bots te acosan cada vez más: ACOSO (te siguen · te persiguen mucho · te cazan sin parar).
//   "buscar" encuentra y cómete a UN bot con nombre propio («obj» elige el nombre) que huye de ti y no se deja alcanzar fácil. BUSQUEDA (3 dificultades).
// Cada nivel = { n, etapa, k, tipo, dif, meta, tema, obj }  (meta = 0 en «buscar»).  «dif» (0, 1, 2) = dificultad dentro de su tipo.  «tema» = TEMAS[tema]: cuántas bolas azules hay y si hay portales.
//
// REPARTO (etapa por etapa, con cuentas EXACTAS y el orden sorteado con semilla):
//   Tipos:        etapa 1 (México) solo masa · etapa 2: 16 masa + 4 tiempo · etapa 3: 14 + 4 + 2 buscar · desde la etapa 4: 12 masa + 5 tiempo + 3 buscar. El primer nivel de cada país siempre es de masa.
//   Dificultad:   por tramos de 100 niveles (5 países): 50/40/10 % Fácil/Normal/Difícil al principio hasta 25/40/35 % al final (sección 8). Los 20 niveles de México son todos Fáciles.
//   Metas:        masa de 80 a 700 y tiempo de 45 s a 5 min, creciendo con el avance, con altibajos (~10 % «retos», ~20 % «respiros») y sin pasar del TECHO de cada dificultad.
// Calibradas el 29 nov 2026 con el jugador automático (30 vidas por dificultad; un piso: una persona lo hace mejor, porque se divide y usa portales). Para volver a medir:
//   node 2agario/verificar-2agario.mjs calibrar 30 1 2 3 · acoso 10 420 · buscar 8 300
// Si ya hay jugadores con progreso NO cambies nada de aquí (ni TECHO_*, ni MASA_*, ni TIEMPO_*, ni BUSQUEDA/ACOSO): verían otro nivel con el mismo número.

export const POR_ETAPA = 20;
export const NUM_ETAPAS = 195;
export const TOTAL = POR_ETAPA * NUM_ETAPAS;   // 3 900

export const DIF_MASA = [1, 2, 3];             // dif 0/1/2 de un nivel de masa → índice en DIFICULTADES (😬 😐 😡)

// Bots que acosan: «ganas» = ganas de perseguirte (1 = igual que a cualquier otro), «alcance» = a qué distancia empiezan a perseguirte (×), «insiste» = cuánto tiempo no se rinden (×)
export const ACOSO = [
  { emoji: "😠", nombre: "Te siguen", bots: 45, ganas: 0.7, vel: 0.96, alcance: 1.2, insiste: 1.5, nota: "Varios bots te siguen un buen rato." },
  { emoji: "🤬", nombre: "Te persiguen mucho", bots: 55, ganas: 1.1, vel: 1, alcance: 1.6, insiste: 2.5, nota: "Más bots, te ven de lejos y casi no se rinden." },
  { emoji: "👿", nombre: "Te cazan sin parar", bots: 70, ganas: 1.8, vel: 1.04, alcance: 2.2, insiste: 4, nota: "70 bots que te cazan sin descanso y corren más que tú." },
];
// Buscar a un bot: «fuga» = velocidad del bot buscado (1 = como cualquier bot), «masaObj» = su masa (tienes que ser 25 % más grande para comértelo)
export const BUSQUEDA = [
  { emoji: "😬", nombre: "Fácil", bots: 30, ganas: 0.3, vel: 0.91, fuga: 0.8, masaObj: 110, nota: "Pocos bots y el buscado es chico y lento." },
  { emoji: "😐", nombre: "Normal", bots: 45, ganas: 0.5, vel: 0.96, fuga: 0.87, masaObj: 160, nota: "El buscado es más grande y se aleja mejor." },
  { emoji: "😡", nombre: "Difícil", bots: 60, ganas: 0.8, vel: 1, fuga: 0.92, masaObj: 210, nota: "Muchos bots y el buscado corre casi como tú." },
];
// Temas de cada país (por etapa): cuántas bolas azules hay y si aparecen portales
export const TEMAS = [
  { nombre: "Clásico", orbes: 14, portales: true },
  { nombre: "Pocas bolas azules", orbes: 6, portales: true },
  { nombre: "Lluvia de bolas azules", orbes: 30, portales: true },
  { nombre: "Sin portales", orbes: 14, portales: false },
];
// Quién va en cada etapa: [masa, tiempo, buscar] niveles
const TIPOS_ETAPA = (e) => (e === 0 ? [20, 0, 0] : e === 1 ? [16, 4, 0] : e === 2 ? [14, 4, 2] : [12, 5, 3]);
export const MEZCLA_INI = [50, 40, 10], MEZCLA_FIN = [25, 40, 35];   // % Fácil / Normal / Difícil: primer y último tramo de 100 niveles
export const MASA_INI = 80, MASA_FIN = 700, TIEMPO_INI = 45, TIEMPO_FIN = 300;
export const TECHO_MASA = [750, 650, 550];   // por dificultad (Fácil · Normal · Difícil). Jugador automático, 30 vidas: llega a 600 de masa el 37 % (Fácil), 30 % (Normal) y 10 % (Difícil), y tarda ~6 min; el techo queda donde una persona lo logra en pocos minutos
export const TECHO_TIEMPO = [300, 240, 180];   // segundos, por nivel de acoso. Jugador automático, 10 vidas: «te siguen» 8 de 10 llegan a 240 s y la mediana pasa de 420 s; «persiguen mucho» 5 de 10 llegan a 240 s; «cazan sin parar» 5 de 10 llegan a 120 s y 3 de 10 a 240 s (mediana 137 s). Una persona lo hace mejor
const CURVA = 0.9;

function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function barajar(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const redondear = (v) => (v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 50) * 50);
const redondear5 = (v) => Math.max(30, Math.round(v / 5) * 5);

// Cuántos Fácil/Normal/Difícil lleva el tramo de 100 niveles k (método del mayor residuo; suman 100)
export function mezclaTramo(k, tramos = TOTAL / 100) {
  const u = tramos > 1 ? k / (tramos - 1) : 0;
  const p = MEZCLA_INI.map((v, i) => v + (MEZCLA_FIN[i] - v) * u), c = p.map(Math.floor);
  let falta = 100 - c.reduce((a, b) => a + b, 0);
  const orden = p.map((v, i) => ({ i, r: v - Math.floor(v) })).sort((a, b) => b.r - a.r || b.i - a.i);
  for (let j = 0; falta > 0; j++, falta--) c[orden[j % 3].i]++;
  return c;
}
function difsTramo(k) {
  const rng = mulberry32(k * 104729 + 7), d = [];
  mezclaTramo(k).forEach((n, i) => { for (let j = 0; j < n; j++) d.push(i); });
  barajar(d, rng);
  if (k === 0) { // los 20 niveles de México son todos Fáciles: se intercambian con fáciles de más adelante
    for (let i = 0; i < POR_ETAPA; i++) if (d[i] !== 0) { const j = d.findIndex((x, q) => q >= POR_ETAPA && x === 0); [d[i], d[j]] = [d[j], d[i]]; }
  }
  return d;
}
function tiposEtapa(e) {
  const rng = mulberry32(e * 7919 + 13), [m, t, b] = TIPOS_ETAPA(e), a = [];
  for (let i = 0; i < m; i++) a.push("masa");
  for (let i = 0; i < t; i++) a.push("tiempo");
  for (let i = 0; i < b; i++) a.push("buscar");
  barajar(a, rng);
  const q = a.indexOf("masa"); [a[0], a[q]] = [a[q], a[0]];   // el primer nivel de cada país es de masa
  return a;
}
function nivelDe(n, difs, tipos) {
  const e = Math.floor((n - 1) / POR_ETAPA), k = (n - 1) % POR_ETAPA;
  const tipo = tipos[e][k], dif = difs[Math.floor((n - 1) / 100)][(n - 1) % 100];
  const u = (n - 1) / (TOTAL - 1), r = mulberry32(n * 2246822519 + 3266489917), a = r(), b = r();
  let f = 1;
  if (n > 5) f = a < 0.1 ? 1.2 + 0.2 * b : a < 0.3 ? 0.7 + 0.15 * b : 0.9 + 0.2 * b;   // reto / respiro / normal
  let meta = 0;
  if (tipo === "masa") meta = Math.min(redondear(MASA_INI * Math.pow(MASA_FIN / MASA_INI, Math.pow(u, CURVA)) * f), TECHO_MASA[dif]);
  else if (tipo === "tiempo") meta = Math.min(redondear5(TIEMPO_INI * Math.pow(TIEMPO_FIN / TIEMPO_INI, Math.pow(u, CURVA)) * f), TECHO_TIEMPO[dif]);
  return { n, etapa: e, k: k + 1, tipo, dif, meta: tipo === "buscar" ? 0 : Math.max(tipo === "masa" ? 60 : 30, meta), tema: e % TEMAS.length, obj: Math.floor(r() * 1000) };
}
function generar() {
  const tramos = TOTAL / 100, difs = [], tipos = [];
  for (let k = 0; k < tramos; k++) difs.push(difsTramo(k));
  for (let e = 0; e < NUM_ETAPAS; e++) tipos.push(tiposEtapa(e));
  return Array.from({ length: TOTAL }, (_, i) => nivelDe(i + 1, difs, tipos));
}
export const NIVELES = generar();

// Monedas que da cada nivel la primera vez (el estándar pide de 15 a 45): 15 + 10 por dificultad + 5 si no es de masa
export const monedasDe = (i) => { const x = NIVELES[i]; return x ? 15 + 10 * x.dif + (x.tipo === "masa" ? 0 : 5) : 15; };

// Estrellas del nivel (1 a 6: 1-3 doradas, 4-6 moradas; ver terminarNivel en juego-2agario.js). PROVISIONAL.
//   masa    tiempo que tardaste en llegar a la meta (más rápido, más estrellas)
//   tiempo  la masa con la que terminaste (más grande, más estrellas)
//   buscar  tiempo que tardaste en encontrarlo
export function escalonDe(L, { seg = 0, masa = 0 } = {}) {
  const cuenta = (v, umbrales, menorEsMejor) => { let e = 1; for (let i = 0; i < umbrales.length; i++) if (menorEsMejor ? v <= umbrales[i] : v >= umbrales[i]) e = i + 2; return Math.min(6, e); };
  if (L.tipo === "masa") { const T = L.meta * 1.2; return cuenta(seg, [T * 0.8, T * 0.6, T * 0.45, T * 0.35, T * 0.25], true); }
  if (L.tipo === "tiempo") { const M = Math.max(60, L.meta * 0.8); return cuenta(masa, [M * 0.5, M, M * 1.6, M * 2.4, M * 3.5], false); }
  return cuenta(seg, [240, 180, 130, 90, 60], true);
}
export const abrev = (v) => (v >= 1000 ? (v / 1000).toFixed(v % 1000 === 0 ? 0 : 1).replace(/\.0$/, "") + "k" : String(v));
export const mmss = (s) => Math.floor(s / 60) + ":" + String(Math.round(s) % 60).padStart(2, "0");
