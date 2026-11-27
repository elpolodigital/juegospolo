// Ruta: 1slither/niveles-1slither.js
// NIVELES de «Slither». DE MOMENTO SOLO HAY UNO (25 nov 2026): el principal. Los 22 600 niveles generados con semilla se quitaron mientras se afina el juego
// (la copia anterior de este archivo, con el generador, calibración y techos, sigue en tu repositorio / respaldo). No usa document (se prueba en Node: verificar-1slither.mjs).
//
// Cada nivel = { n, etapa, k, dif, mapa, bots, meta, reto, respiro, techo }
//   • El OBJETIVO es siempre de puntos: llegar a «meta» de Largo (el número que se ve en pantalla) sin que te choquen.
//   • dif  (0 Fácil · 1 Normal · 2 Difícil) = dificultad de los BOTS; el juego la pasa a 😬 😐 😡 con DIF_NIVEL = [1, 2, 3] (juego-1slither.js).
//   • mapa (0 Pequeño · 1 Mediano · 2 Grande) = tamaño de la arena (MAPAS en juego-1slither.js).
//   • bots = cuántos bots hay en el nivel (si falta, los del mapa: 24 / 36 / 50).
// Para AGREGAR un nivel: añade una línea a NIVELES (el orden es el número del nivel). TOTAL se calcula solo. El mapa de niveles (📋) aparece solo cuando TOTAL > 1.
// Si ya hay jugadores con progreso, no cambies los niveles que existen: verían otro nivel con el mismo número.

export const POR_ETAPA = 100;   // niveles por etapa del mapa estándar (se usará cuando haya más niveles)

export const NIVELES = [
  { n: 1, dif: 0, mapa: 0, bots: 32, meta: 1000 },   // bots Fácil · mapa Pequeño · 32 bots (antes 24) · 1000 puntos (antes 250)
];
export const TOTAL = NIVELES.length;

export function nivelDe(n) {
  n = Math.max(1, Math.min(TOTAL, Math.floor(Number(n)) || 1));
  const x = NIVELES[n - 1];
  return { n, etapa: Math.floor((n - 1) / POR_ETAPA), k: ((n - 1) % POR_ETAPA) + 1, dif: x.dif, mapa: x.mapa, bots: x.bots, meta: x.meta, reto: false, respiro: false, techo: false };
}
// Los puntos de perfil que da pasar el nivel por primera vez: 1 (estándar, ESTANDARES-juegos.md sección 12). Ya no lo usa el juego; se deja por compatibilidad.
export const puntosNivel = () => 1;
// 1200 → «1.2k»
export const abrev = (v) => (v >= 1000 ? (v / 1000).toFixed(v % 1000 === 0 ? 0 : 1).replace(/\.0$/, "") + "k" : String(v));
