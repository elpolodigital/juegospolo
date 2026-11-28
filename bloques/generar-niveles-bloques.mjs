// Ruta: bloques/generar-niveles-bloques.mjs   (herramienta de Node: NO la carga el juego ni va en sw.js)
// Genera los niveles 31 a 3 900 de «Bloques de madera» y los escribe en niveles-bloques-datos.js.
//   node generar-niveles-bloques.mjs plan                  muestra el PLAN: qué aparece en cada tramo del mapa (sin simular nada)
//   node generar-niveles-bloques.mjs generar <desde> <hasta>   busca con el bot los niveles de ese rango (ej.: generar 31 200). Se puede cortar y repetir: lo ya hecho se salta
//   node generar-niveles-bloques.mjs resumen               cuenta lo generado, los niveles «débiles» y reparte tipos/retos
//   node generar-niveles-bloques.mjs escribir              (se hace solo al terminar `generar`) vuelve a escribir niveles-bloques-datos.js desde la caché
// Orden de trabajo (ESTANDARES-juegos.md, sección 10): estándares del juego completos → ESTE PLAN en constantes → el bot lo soporta → se generan los niveles.
//
// CÓMO FUNCIONA (por cada nivel n):
//   1. especificar(n) arma la fila «ideal» del nivel solo con n (sin azar suelto: semilla por nivel): qué reto (puntos o candados), cuántos cubos, qué dificultad de rondas...
//   2. Se prueban K variantes «sem» (cambian el tablero y las piezas). Con cada una el bot BUENO tiene que ganar entre `lo` y `hi` rondas, y se cuenta cuántas partidas
//      gana un jugador AFICIONADO simulado (regla de oro del README: ningún nivel debe depender de una solución muy específica).
//   3. Si ninguna variante cumple, se relaja la fila (menos meta o menos candados, tablero más despejado) y se reintenta, hasta INTENTOS veces.
//      Lo que no se logra queda marcado «débil» en la caché (niveles-bloques-cache.json): se revisa a mano o se baja su exigencia.
//   4. par = rondas del bot bueno × 1.5 + 1 (3 estrellas), igual que los niveles 1 a 30.
// La caché guarda cada nivel apenas se termina: puedes cortar con Ctrl+C. Para ir más rápido, abre varias terminales con rangos distintos (cada una con su caché: ver --cache).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { jugar, elegirBueno, elegirAficionado } from "./bot-bloques.mjs";
import { mulberry32, probarFila, partidaNivel } from "./niveles-bloques.js";

const AQUI = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opcion = (nombre, def) => { const i = args.indexOf("--" + nombre); return i >= 0 ? args[i + 1] : def; };
const ARCHIVO_CACHE = resolve(AQUI, opcion("cache", "niveles-bloques-cache.json"));
const ARCHIVO_DATOS = resolve(AQUI, "niveles-bloques-datos.js");

// =====================================================================================================================
// PLAN (paso 2 de la sección 10): todas las mecánicas, metas y temas como constantes. Cambiarlas cambia los niveles que se generen DESPUÉS.
// NO cambiar el plan de niveles ya publicados (cambiaría niveles que la gente ya pasó).
// =====================================================================================================================
export const PLAN = {
  total: 3900,            // 195 países × 20 niveles (estándar A-bis)
  aMano: 30,              // niveles 1 a 30: escritos a mano en niveles-bloques.js
  tutorialHasta: 10,      // 1 a 10: solo puntos (tutorial). Los candados empiezan en el 11
  dobles: 101,            // desde este nivel pueden aparecer candados DOBLES (2 capas)
  triples: 301,           // desde este nivel, TRIPLES (3 capas)
  pCandados: [0.6, 0.75], // proporción de niveles de candados (de 11 en adelante): al principio → al final del mapa
  maxCandados: 8,         // bloques con candado por nivel (tope)
  // Rondas que pide un nivel de puntos (con el bot bueno): de n=31 a n=3900. meta ≈ rondas × PTS_RONDA (ritmo medido en los niveles 12 a 30: ~19 puntos por ronda)
  rondasPuntos: [12, 28], ptsRonda: 19.5,
  // Reparto de tipos por tramo de 100 niveles (sección 8): fáciles 50 % → 25 %, normales 40 %, difíciles 10 % → 35 %. Revueltos pero iguales para todos (semilla por nivel)
  facil: [0.5, 0.25], normal: 0.4,
  // Ajuste de cada tipo sobre la fila «normal»: dif (trampas de las rondas) × , limpia (tablero despejado) × , cubos +
  tipos: { facil: { dif: 0.5, limpia: 1.3, cubos: -2 }, normal: { dif: 1, limpia: 1, cubos: 0 }, dificil: { dif: 1.5, limpia: 0.45, cubos: 3 } },
  dif: [0.08, 0.63],      // dificultad base de las rondas (0 = casi cualquier sitio sirve; 1 = casi todo es trampa): de n=1 a n=3900
  limpia: [38, 12],       // preferencia por completar líneas (más = tablero más despejado y nivel más fácil)
  cubos: [10, 20],        // cubos con los que empieza el tablero
  // Búsqueda con el bot
  variantes: 8,           // cuántas «sem» se prueban por intento
  aficionados: 30,        // partidas del jugador aficionado simulado por variante
  minAficionado: 0.2,     // proporción mínima que debe ganar el aficionado (los niveles 11 a 30 daban 12 a 57 %)
  intentos: 4,            // cuántas veces se relaja la fila antes de dejarla «débil»
};
const mezcla = (a, b, t) => a + (b - a) * t;
const acotar = (v, a, b) => Math.max(a, Math.min(b, v));

// Tipo de nivel (fácil / normal / difícil) según la sección 8. Si existe compartido/dificultad-niveles.js se usa ESE (es el estándar) y todos los niveles salen igual en cualquier equipo.
let dificultadDeNivel = null;
try { ({ dificultadDeNivel } = await import("../compartido/dificultad-niveles.js")); } catch (e) { /* sin el archivo compartido: se usa la fórmula de abajo (misma idea, no idéntica) */ }
const USA_COMPARTIDO = !!dificultadDeNivel;
function tipoDe(n, r) {
  if (dificultadDeNivel) return dificultadDeNivel(n, PLAN.total);
  const t = Math.floor((n - 1) / 100) / Math.floor((PLAN.total - 1) / 100), pF = mezcla(PLAN.facil[0], PLAN.facil[1], t), u = r();
  return u < pF ? "facil" : u < pF + PLAN.normal ? "normal" : "dificil";
}

// Fila «ideal» del nivel n (31 en adelante): solo depende de n
export function especificar(n) {
  const r = mulberry32(910000 + n * 7919);
  const p = (n - 1) / (PLAN.total - 1);
  const tipo = tipoDe(n, r), A = PLAN.tipos[tipo];
  const dif = Math.round(acotar(mezcla(PLAN.dif[0], PLAN.dif[1], p) * A.dif, 0, 0.95) * 100) / 100;
  let limpia = Math.round(acotar(mezcla(PLAN.limpia[0], PLAN.limpia[1], p) * A.limpia, 3, 45));
  let cubos = Math.round(acotar(mezcla(PLAN.cubos[0], PLAN.cubos[1], p) + A.cubos + (r() * 2 - 1), 6, 26));
  const esCandados = n > PLAN.tutorialHasta && r() < mezcla(PLAN.pCandados[0], PLAN.pCandados[1], p);
  if (!esCandados) {
    const rondas = mezcla(PLAN.rondasPuntos[0], PLAN.rondasPuntos[1], Math.pow(p, 0.7));
    const variacion = 0.88 + 0.24 * r();   // ±12 % para que niveles seguidos no pidan siempre la misma meta
    return { n, tipo, reto: 0, meta: Math.round((rondas * PLAN.ptsRonda * variacion) / 5) * 5, cubos, dif, limpia, sesgo: 0, sem: 0, par: 0 };
  }
  const c = acotar(2 + Math.floor((n - 11) / 120) + Math.floor(r() * 3) - 1, 1, PLAN.maxCandados);
  const pDoble = n < PLAN.dobles ? 0 : Math.min(0.45, (n - PLAN.dobles + 1) / 1200), pTriple = n < PLAN.triples ? 0 : Math.min(0.25, (n - PLAN.triples + 1) / 3000);
  const capas = [];
  for (let k = 0; k < c; k++) { const u = r(); capas.push(u < pTriple ? 3 : u < pTriple + pDoble ? 2 : 1); }
  if (capas.some((x) => x > 1)) { limpia = Math.min(45, Math.round(limpia * 1.25)); cubos = Math.max(6, cubos - 1); }   // dobles y triples piden más holgura (README)
  return { n, tipo, reto: 1, meta: capas.sort().join(""), cubos, dif, limpia, sesgo: tipo === "facil" ? -1 : tipo === "normal" ? 0 : 1, sem: 0, par: 0 };
}
// Un poco más fácil cada vez que ninguna variante cumple
function relajar(F, intento) {
  const G = { ...F, limpia: Math.min(45, F.limpia + 8), cubos: Math.max(6, F.cubos - 1), dif: Math.max(0, Math.round((F.dif - 0.05) * 100) / 100) };
  if (F.reto === 0) G.meta = Math.max(50, Math.round((F.meta * 0.9) / 5) * 5);
  else { const k = [...String(F.meta)].map(Number).sort(); if (k.length > 1 && intento % 2 === 1) k.pop(); else if (k[k.length - 1] > 1) k[k.length - 1]--; G.meta = k.sort().join(""); }
  return G;
}
// Fila para el juego (ver decodificar en niveles-bloques.js)
const aFilaJuego = (F, sem) => ({ reto: F.reto ? "candados" : "puntos", meta: F.reto ? 0 : F.meta, cand: F.reto ? [...String(F.meta)].map(Number) : undefined, cubos: F.cubos, dif: F.dif, limpia: F.limpia, sesgo: F.sesgo, sem, par: 6 });
// Rondas entre las que tiene que ganar el bot bueno (como `buscar` de bot-bloques.mjs, ajustado a candados dobles y triples)
function rango(F) {
  if (F.reto === 0) return [Math.max(3, Math.round(F.meta / 35)), Math.round(F.meta / 16) + 1];
  const capas = [...String(F.meta)].map(Number).reduce((a, b) => a + b, 0);
  return [4, Math.min(60, 10 + 3 * capas)];
}

function resolverNivel(n) {
  let F = especificar(n), mejorGlobal = null;
  for (let intento = 0; intento < PLAN.intentos; intento++) {
    const [lo, hi] = rango(F);
    let mejor = null;
    for (let sem = 0; sem < PLAN.variantes; sem++) {
      probarFila(n, aFilaJuego(F, sem));
      const bu = jugar(partidaNivel(n, sem), elegirBueno);
      if (!bu.gana || bu.ro < lo || bu.ro > hi) continue;
      let afi = 0;
      for (let k = 0; k < PLAN.aficionados; k++) if (jugar(partidaNivel(n, sem), elegirAficionado).gana) afi++;
      const c = { F, sem, ro: bu.ro, afi: afi / PLAN.aficionados, intento };
      if (!mejor || c.afi > mejor.afi) mejor = c;
      if (c.afi >= PLAN.minAficionado * 1.5) break;     // sobrada: no hace falta seguir probando
    }
    if (mejor && (!mejorGlobal || mejor.afi > mejorGlobal.afi)) mejorGlobal = mejor;
    if (mejor && mejor.afi >= PLAN.minAficionado) break;
    F = relajar(F, intento);
  }
  probarFila(n, null);
  if (!mejorGlobal) return { n, debil: true, F: especificar(n), sem: 0, ro: 0, afi: 0, intento: PLAN.intentos, sinSolucion: true };
  return { n, debil: mejorGlobal.afi < PLAN.minAficionado, ...mejorGlobal };
}

// ----- Caché y archivo de datos -----
const leerCache = () => (existsSync(ARCHIVO_CACHE) ? JSON.parse(readFileSync(ARCHIVO_CACHE, "utf8")) : {});
const guardarCache = (c) => writeFileSync(ARCHIVO_CACHE, JSON.stringify(c));
function fila(x) { const F = x.F; return "[" + [F.reto, F.reto ? JSON.stringify(String(F.meta)) : F.meta, F.cubos, Math.round(F.dif * 100), F.limpia, F.sesgo, x.sem, Math.max(1, Math.ceil(x.ro * 1.5 + 1))].join(",") + "]"; }
function escribirDatos(c) {
  const filas = [];
  for (let n = PLAN.aMano + 1; c[n]; n++) filas.push(fila(c[n]));            // solo el tramo continuo desde el 31: el juego lee EXTRA[n − 31]
  writeFileSync(ARCHIVO_DATOS,
    "// Ruta: bloques/niveles-bloques-datos.js   (GENERADO por generar-niveles-bloques.mjs: no se edita a mano)\n" +
    "// Niveles 31 en adelante. Cada fila: [reto (0 = puntos, 1 = candados), meta o capas de cada candado (texto), cubos, dif × 100, limpia, sesgo, sem, par]\n" +
    "export const EXTRA = [\n" + filas.join(",\n") + (filas.length ? "\n" : "") + "];\n");
  return filas.length;
}

const cmd = args[0];
if (cmd === "plan") {
  console.log("PLAN de " + PLAN.total + " niveles (tipo de nivel: " + (USA_COMPARTIDO ? "compartido/dificultad-niveles.js" : "fórmula local de la sección 8; NO es idéntica a la compartida: genera los niveles definitivos en el repo, donde sí existe") + ")");
  for (const n of [31, 100, 101, 300, 301, 600, 1000, 1500, 2000, 3000, 3900]) {
    const tipos = { facil: 0, normal: 0, dificil: 0 }, c = [0, 0, 0, 0]; let meta = 0, np = 0;
    for (let i = n; i < n + 40 && i <= PLAN.total; i++) { const F = especificar(i); tipos[F.tipo]++; if (F.reto) for (const k of String(F.meta)) c[+k]++; else { meta += F.meta; np++; } }
    const E = especificar(n);
    console.log("n=" + String(n).padStart(4) + " (40 niveles desde aquí) · fáciles " + tipos.facil + " normales " + tipos.normal + " difíciles " + tipos.dificil + " · candados simples/dobles/triples " + c[1] + "/" + c[2] + "/" + c[3] + " · meta de puntos media " + (np ? Math.round(meta / np) : "-") + " · ej.: " + JSON.stringify({ reto: E.reto ? "candados " + E.meta : E.meta + " pts", cubos: E.cubos, dif: E.dif, limpia: E.limpia, tipo: E.tipo }));
  }
} else if (cmd === "generar") {
  const desde = Math.max(PLAN.aMano + 1, Number(args[1]) || PLAN.aMano + 1), hasta = Math.min(PLAN.total, Number(args[2]) || desde);
  const cache = leerCache();
  console.log("Generando niveles " + desde + " a " + hasta + " (caché: " + ARCHIVO_CACHE + ")" + (USA_COMPARTIDO ? "" : " · OJO: tipo de nivel con fórmula local, no la compartida"));
  const t0 = Date.now();
  for (let n = desde; n <= hasta; n++) {
    if (cache[n]) continue;
    const x = resolverNivel(n);
    cache[n] = x; guardarCache(cache);
    const F = x.F;
    console.log("n=" + String(n).padStart(4) + " " + (F.reto ? "candados " + F.meta : F.meta + " pts").padEnd(14) + " " + F.tipo.padEnd(7) + " cubos " + String(F.cubos).padStart(2) + " dif " + F.dif.toFixed(2) + " · sem " + x.sem + " · bueno " + x.ro + " rondas · aficionado " + Math.round(x.afi * 100) + " %" + (x.intento ? " (relajado " + x.intento + "×)" : "") + (x.debil ? "  ⚠ DÉBIL" : ""));
  }
  console.log("Listo en " + Math.round((Date.now() - t0) / 1000) + " s. Filas escritas en niveles-bloques-datos.js: " + escribirDatos(cache));
} else if (cmd === "escribir") {
  console.log("Filas escritas en niveles-bloques-datos.js: " + escribirDatos(leerCache()));
} else if (cmd === "resumen") {
  const c = leerCache(), ns = Object.keys(c).map(Number).sort((a, b) => a - b);
  const debiles = ns.filter((n) => c[n].debil), rel = ns.filter((n) => c[n].intento > 0);
  console.log("Generados: " + ns.length + (ns.length ? " (del " + ns[0] + " al " + ns[ns.length - 1] + ")" : "") + " · relajados: " + rel.length + " · débiles: " + debiles.length + (debiles.length ? " → " + debiles.slice(0, 40).join(", ") : ""));
  const por = { puntos: 0, candados: 0 }; for (const n of ns) por[c[n].F.reto ? "candados" : "puntos"]++;
  console.log("Retos: " + por.puntos + " de puntos · " + por.candados + " de candados · aficionado medio " + (ns.length ? Math.round((ns.reduce((s, n) => s + c[n].afi, 0) / ns.length) * 100) : 0) + " %");
} else console.log("Uso: node generar-niveles-bloques.mjs plan | generar <desde> <hasta> [--cache archivo] | resumen | escribir");
