// Ruta: ajedrez/niveles-ajedrez.js
// Mapa de niveles del ajedrez (estándar «mapa solo de países», ESTANDARES-juegos.md sección 4A-bis): 195 países × 20 niveles = 3 900 niveles.
// México es el país 1 (niveles 1-20) y el orden de los países es el fijo de PAISES_MUNDO (compartido/etapas-mapa.js).
// Progreso { max, hecho } en localStorage; juego-ajedrez.js lo sincroniza con la cuenta (conectar, id «ajedrez-mapa»).
// NO cambiar el orden de los países ni porEtapa después de publicar (cambia qué nivel es cuál y rompe el progreso).
import { crearEtapas } from "../compartido/etapas-mapa.js";
import { PEON, ALFIL, TORRE, DAMA } from "./logica-ajedrez.js";

export const ETAPAS = crearEtapas({ porEtapa: 20, soloPaises: true });   // 195 países (México primero) × 20 niveles = 3 900
export const CLAVE_MAPA = "ajedrez:mapa";

export function leerMapa() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(CLAVE_MAPA)); } catch (e) {}
  const t = ETAPAS.total;
  const hecho = Math.min(t, Math.max(0, Math.floor(Number(p && p.hecho)) || 0));
  const max = Math.min(t, Math.max(hecho + 1, Math.floor(Number(p && p.max)) || 1));
  return { max, hecho };
}
// Marca el nivel n como superado y abre el siguiente
export function superarNivel(n) {
  const a = leerMapa();
  if (!(n >= 1) || n > a.max) return;
  const p = { hecho: Math.max(a.hecho, n), max: Math.min(ETAPAS.total, Math.max(a.max, n + 1)) };
  try { localStorage.setItem(CLAVE_MAPA, JSON.stringify(p)); } catch (e) {}
}
// Une el progreso local con el de la nube: gana el más alto de cada marca
export const fusionarMapa = (a, b) => (!a && !b ? null : {
  max: Math.max(Number(a && a.max) || 1, Number(b && b.max) || 1),
  hecho: Math.max(Number(a && a.hecho) || 0, Number(b && b.hecho) || 0),
});
// ===== Contenido de los niveles (país 1 = México, niveles 1-20). 24 nov 2026: se borraron los 21 niveles anteriores; estos son los nuevos, de uno en uno =====
// Dos tipos de ejercicio, y en los dos el rival NO mueve nunca:
//  · Práctica (P): tablero completo, el jugador es blancas. Solo se mueven las piezas de «mueven» (los números de pieza de logica-ajedrez.js); no hay coronación, enroque ni «al paso».
//    El nivel se supera la primera vez que el jugador captura una pieza rival con la pieza de «capturaCon»; después puede seguir practicando y el botón «Siguiente nivel» queda a la vista.
//  · Colocar (C): una sola pieza en el centro («centro»; «pieza», por defecto el caballo) y las casillas a las que puede ir en sombra. Al ponerla en una sombra queda fija y sale otra en el centro; se supera al llenar todas.
//    Con «extremos» solo cuentan las casillas del final de cada línea (la reina) y con «lineas» se dibujan esas líneas.
//  · Final (F): rey y piezas contra el rey rival, que SÍ mueve (lo juega la computadora con la dificultad «ia»). Meta «mate» = dar jaque mate; meta «jaque» = dar jaque (con un alfil o un caballo
//    —y con dos caballos— no existe mate forzado, y con una sola pieza menor la partida es tablas por material). El peón del nivel 13 sí puede coronar.
// Meta (campo «meta»): capturaCon:<pieza> | centro:"e4" | (para ejercicios sueltos que se agreguen) llegar:"e4" | limpiar:true | coronar:true | enroque:true | mate:true.
// Partida: contra la computadora con el nivel de dificultad «ia» (1-5) y el color del jugador (constructor G, todavía sin usar).
const INICIO_PRACTICA = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1";
const P = (icono, titulo, txt, obj, mueven, capturaCon) => ({ tuto: true, icono, titulo, txt, obj, fen: INICIO_PRACTICA, mueven, meta: { capturaCon } });
const C = (icono, titulo, txt, obj, fen, meta) => ({ tuto: true, icono, titulo, txt, obj, fen, meta });
const F = (icono, titulo, txt, obj, fen, meta) => ({ tuto: false, icono, titulo, txt, obj, fen, ia: 3, color: 1, meta });
const G = (ia, color, txt) => ({ tuto: false, icono: "⚔️", titulo: "Partida fácil", txt, ia, color });
export const LISTA = [
  P("♟", "Peones", "El peón avanza una casilla (dos desde su fila inicial) y captura en diagonal. Las demás piezas no se mueven y el rival tampoco: experimenta. Come una pieza para pasar de nivel.", "Mueve los peones", [PEON], PEON),
  P("♜", "Torres", "Abre camino con los peones y saca las torres. La torre se mueve en línea recta y no salta piezas. Come una pieza con la torre para pasar de nivel.", "Mueve las torres", [PEON, TORRE], TORRE),
  P("♝", "Alfiles", "Abre camino con los peones y saca los alfiles. El alfil se mueve en diagonal y no salta piezas. Come una pieza con el alfil para pasar de nivel.", "Mueve los alfiles", [PEON, ALFIL], ALFIL),
  C("♞", "Caballo", "El caballo salta en L. Las sombras marcan a dónde puede ir: ponlo en cada una. Las piezas colocadas ya no se mueven y aparece otro caballo en el centro.", "Coloca el caballo en cada casilla marcada", "8/8/8/8/4N3/8/8/8 w - - 0 1", { centro: "e4" }),
  C("♛", "Reina", "La reina se mueve en línea recta y en diagonal, las casillas que quieras. Las líneas marcan a dónde puede llegar: lleva la reina al final de cada una. Las reinas colocadas ya no se mueven y aparece otra en el centro.", "Lleva la reina al final de cada línea", "8/8/8/8/4Q3/8/8/8 w - - 0 1", { centro: "e4", pieza: DAMA, extremos: true, lineas: true }),
  // Finales (6-13): rey y piezas contra el rey rival, que se mueve. Rey rival en e5 (en el 13, en e8 con tu rey y tu peón adelantados).
  F("♜", "Dos torres", "Tu rey y tus dos torres contra el rey rival, que sí se mueve. Usa las torres para encerrarlo contra un borde y da jaque mate.", "Da jaque mate al rey rival con las dos torres", "8/8/8/4k3/8/8/8/R3K2R w - - 0 1", { mate: true }),
  F("♝", "Dos alfiles", "Tu rey y tus dos alfiles (uno por cada color de casilla) contra el rey rival. Empújalo a una esquina con los alfiles y tu rey, y da jaque mate.", "Da jaque mate al rey rival con los dos alfiles", "8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1", { mate: true }),
  F("♞", "Dos caballos", "Tu rey y tus dos caballos contra el rey rival. Con dos caballos no se puede forzar el mate, así que aquí basta con dar jaque. Cuida que el rey rival no se coma un caballo.", "Da jaque al rey rival con los caballos", "8/8/8/4k3/8/8/8/1N2K1N1 w - - 0 1", { jaque: true }),
  F("♛", "Rey y reina", "Tu rey y tu reina contra el rey rival. Acórralo sin dejarlo sin jugadas (serían tablas) y da jaque mate.", "Da jaque mate al rey rival con la reina", "8/8/8/4k3/8/8/8/3QK3 w - - 0 1", { mate: true }),
  F("♜", "Rey y torre", "Tu rey y tu torre contra el rey rival. Ve empujándolo hacia un borde con el rey y la torre, y da jaque mate.", "Da jaque mate al rey rival con la torre", "8/8/8/4k3/8/8/8/R3K3 w - - 0 1", { mate: true }),
  F("♞", "Rey y caballo", "Tu rey y tu caballo contra el rey rival. Un caballo solo no puede dar mate, así que aquí basta con dar jaque. Cuida que el rey rival no se coma tu caballo.", "Da jaque al rey rival con el caballo", "8/8/8/4k3/8/8/8/4K1N1 w - - 0 1", { jaque: true }),
  F("♝", "Rey y alfil", "Tu rey y tu alfil contra el rey rival. Un alfil solo no puede dar mate, así que aquí basta con dar jaque. Cuida que el rey rival no se coma tu alfil.", "Da jaque al rey rival con el alfil", "8/8/8/4k3/8/8/8/4KB2 w - - 0 1", { jaque: true }),
  F("♟", "Rey y peón", "Tu rey y tu peón contra el rey rival. Lleva el peón hasta la última fila para coronarlo (acompáñalo con tu rey) y después da jaque mate.", "Corona el peón y da jaque mate al rey rival", "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1", { mate: true }),
];
export const datosNivel = (n) => LISTA[n - 1] || null;
