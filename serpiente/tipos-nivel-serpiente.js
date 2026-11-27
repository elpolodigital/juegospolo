// Ruta: serpiente/tipos-nivel-serpiente.js
// TIPOS DE NIVEL de Serpiente y cómo se reparten en el mapa (22 600 niveles = 226 etapas de 100). Solo las BASES: todavía no hay niveles.
// No usa document ni red. El detalle de cada tipo está en README-serpiente.md (sección 3).
//
//   tipoDeNivel(n)        → "clasico" | "estrecho" | "llave" | "negra" | "portales" | "rapido" | "oscuro"
//   perfilDeNivel(n, total) → { tipo, dificultad }   (dificultad = "facil" | "normal" | "dificil", de compartido/dificultad-niveles.js)
//
// REGLA GLOBAL de todos los niveles: el borde del tablero SIEMPRE es mortal (en los portales, solo las puertas dejan pasar).
//
// Reparto: cada 10 niveles seguidos (1-10, 11-20…) traen SIEMPRE la misma receta, así que cada etapa de 100 lleva:
//   30 clásicos · 20 pasillos y obstáculos · 10 de cada uno de los otros cinco (llave, bola negra, portales, rápido, oscuro).
//   Cada tipo especial aparece una vez cada 10 niveles: se ve seguido, sin rachas largas del mismo tipo.
// - El primer nivel de cada decena (1, 11, 21…) es SIEMPRE clásico: un respiro; y el último nunca es clásico.
// - Nunca hay dos niveles seguidos del mismo tipo (salvo los niveles 1 y 2, que son dos clásicos de práctica al arrancar).
// - El orden dentro de cada decena sale de una semilla fija: es igual para todos los jugadores.
// - Los primeros 10 niveles del juego tienen un orden fijo que estrena los tipos de uno en uno (el último, los portales, en el nivel 10).
// - No cambies la receta ni las semillas después de publicar: cambiarías el tipo de niveles que los jugadores ya pasaron.
import { dificultadDeNivel } from "../compartido/dificultad-niveles.js";

export const TIPOS = {
  clasico:  { nombre: "Clásico", icono: "🐍", resumen: "Come bolitas y crece; borde mortal" },
  estrecho: { nombre: "Pasillos y obstáculos", icono: "🧱", resumen: "Bloques y zonas estrechas para pasar" },
  llave:    { nombre: "Llave", icono: "🔑", resumen: "Una llave abre la fruta especial, pero hay que tener cierto largo para tomarla" },
  negra:    { nombre: "Bola negra", icono: "⚫", resumen: "Aparece cerca (nunca justo enfrente) y deja a la serpiente en su largo mínimo, sin matarla" },
  portales: { nombre: "Portales", icono: "🌀", resumen: "Dos tableros en uno, uno girado o invertido: entras por un lado y sales por otro" },
  rapido:   { nombre: "Rápido", icono: "⚡", resumen: "Velocidad muy alta, difícil de controlar" },
  oscuro:   { nombre: "Oscuro", icono: "🌑", resumen: "Solo se ve alrededor de la cabeza" },
};

// Cuántos niveles de cada tipo hay en cada 10 niveles (suman 10)
export const RECETA_DECENA = { clasico: 3, estrecho: 2, llave: 1, negra: 1, portales: 1, rapido: 1, oscuro: 1 };
export const NIVELES_POR_DECENA = 10;
export const NIVELES_POR_ETAPA = 100;

// Orden fijo de los 10 primeros niveles del juego (estrena los tipos poco a poco)
const INTRO = ["clasico", "clasico", "estrecho", "llave", "clasico", "negra", "estrecho", "rapido", "oscuro", "portales"];
// Orden de emergencia si el sorteo no encontrara uno válido (no debería pasar)
const RESPALDO = ["clasico", "estrecho", "llave", "clasico", "negra", "rapido", "clasico", "oscuro", "estrecho", "portales"];

function mulberry32(a) { // generador con semilla: mismos números para todos
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function barajar(lista, azar) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
}
// Reglas de orden dentro de una decena: empieza clásico, no termina clásico y no hay dos iguales seguidos
function valida(l) {
  if (l[0] !== "clasico" || l[l.length - 1] === "clasico") return false;
  for (let i = 1; i < l.length; i++) if (l[i] === l[i - 1]) return false;
  return true;
}

const memoria = new Map(); // número de decena (0 = niveles 1-10) → sus 10 tipos
function decena(g) {
  let lista = memoria.get(g);
  if (lista) return lista;
  if (g === 0) lista = INTRO.slice();
  else {
    const azar = mulberry32(g * 104729 + 977);
    const resto = [];
    for (const [tipo, cuantos] of Object.entries(RECETA_DECENA)) for (let i = 0; i < cuantos; i++) resto.push(tipo);
    resto.splice(resto.indexOf("clasico"), 1); // el primer clásico ya va en la posición 0
    for (let intento = 0; intento < 5000 && !lista; intento++) {
      barajar(resto, azar);
      const prueba = ["clasico", ...resto];
      if (valida(prueba)) lista = prueba;
    }
    if (!lista) lista = RESPALDO.slice();
  }
  memoria.set(g, lista);
  return lista;
}

// Tipo del nivel n (1, 2, 3…)
export function tipoDeNivel(n) {
  n = Math.max(1, Math.floor(Number(n)) || 1);
  return decena(Math.floor((n - 1) / NIVELES_POR_DECENA))[(n - 1) % NIVELES_POR_DECENA];
}

// Tipo + dificultad (fácil/normal/difícil) del nivel n. El juego usa la dificultad para ajustar el tipo (ver README-serpiente.md, sección 3)
export function perfilDeNivel(n, total) {
  return { tipo: tipoDeNivel(n), dificultad: dificultadDeNivel(n, total) };
}
