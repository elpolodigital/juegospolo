// Ruta: 1slither/niveles-1slither.js
// NIVELES de «Slither». DE MOMENTO SOLO HAY UNO (25 nov 2026): el principal. Los 22 600 niveles generados con semilla se quitaron mientras se afina el juego
// (la copia anterior de este archivo, con el generador, calibración y techos, sigue en tu repositorio / respaldo). No usa document (se prueba en Node: verificar-1slither.mjs).
//
// Cada nivel = { n, etapa, k, dif, mapa, bots, meta, monedas, reto, respiro, techo }
//   • El OBJETIVO es siempre de puntos: llegar a «meta» de Largo (el número que se ve en pantalla) sin que te choquen.
//   • dif  (0 Fácil · 1 Normal · 2 Difícil) = dificultad de los BOTS; el juego la pasa a 😬 😐 😡 con DIF_NIVEL = [1, 2, 3] (juego-1slither.js).
//   • mapa (0 Pequeño · 1 Mediano · 2 Grande) = tamaño de la arena (MAPAS en juego-1slither.js).
//   • bots = cuántos bots hay en el nivel (si falta, los del mapa: 24 / 36 / 50).
// Para AGREGAR un nivel: añade una línea a NIVELES (el orden es el número del nivel). TOTAL se calcula solo. El mapa (menú principal) se muestra siempre; los niveles que aún no existen salen con 🚧.
// Si ya hay jugadores con progreso, no cambies los niveles que existen: verían otro nivel con el mismo número.
//
// MAPA (estándar 4A-bis, 29 nov 2026): 195 países × 20 niveles = 3 900 niveles posibles (el 1.º país es México: niveles 1 a 20). Hoy solo existe el 1.
// MONEDAS (29 nov 2026): cada nivel da monedas la PRIMERA vez que se pasa: 15 (bots Fácil) · 30 (Normal) · 45 (Difícil), dentro del rango 15–45 de los demás juegos.
//   El saldo NO se guarda como número: es «monedas de los niveles pasados» (monedasHasta(hecho), siempre igual para todos) menos lo gastado (slither_progreso_v1.gastadas).
//   Así se une bien entre aparatos (el nivel pasado y lo gastado solo suben) y no se puede cobrar dos veces un nivel. Si cambias MONEDAS_POR_DIF cambia el saldo de todos: hazlo antes de publicar niveles.

export const POR_ETAPA = 20;          // niveles por país del mapa estándar (195 países × 20 = 3 900)
export const NUM_PAISES = 195;
export const TOTAL_MAPA = POR_ETAPA * NUM_PAISES;   // 3 900: los niveles que el mapa puede mostrar (los que existen son TOTAL)
export const MONEDAS_POR_DIF = [15, 30, 45];   // monedas del nivel según los bots: 0 Fácil · 1 Normal · 2 Difícil

export const NIVELES = [
  { n: 1, dif: 0, mapa: 0, bots: 32, meta: 1000 },   // bots Fácil · mapa Pequeño · 32 bots (antes 24) · 1000 puntos (antes 250)
];
export const TOTAL = NIVELES.length;

export function nivelDe(n) {
  n = Math.max(1, Math.min(TOTAL, Math.floor(Number(n)) || 1));
  const x = NIVELES[n - 1];
  return { n, etapa: Math.floor((n - 1) / POR_ETAPA), k: ((n - 1) % POR_ETAPA) + 1, dif: x.dif, mapa: x.mapa, bots: x.bots, meta: x.meta, monedas: MONEDAS_POR_DIF[x.dif], reto: false, respiro: false, techo: false };
}
// Monedas que dan, sumados, los niveles 1 a n (solo los que existen). El saldo del jugador = monedasHasta(nivel más alto pasado) − lo gastado.
export function monedasHasta(n) {
  n = Math.max(0, Math.min(TOTAL, Math.floor(Number(n)) || 0));
  let s = 0;
  for (let i = 0; i < n; i++) s += MONEDAS_POR_DIF[NIVELES[i].dif];
  return s;
}
// Los puntos de perfil que da pasar el nivel por primera vez: 1 (estándar, ESTANDARES-juegos.md sección 12). Ya no lo usa el juego; se deja por compatibilidad.
export const puntosNivel = () => 1;
// 1200 → «1.2k»
export const abrev = (v) => (v >= 1000 ? (v / 1000).toFixed(v % 1000 === 0 ? 0 : 1).replace(/\.0$/, "") + "k" : String(v));
