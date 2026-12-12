// Ruta: 4botellascolores/generar-4botellascolores.mjs
// Genera niveles-4botellascolores.js: 3 900 niveles = 195 países × 20 (mapa solo de países, ESTANDARES-juegos.md A-bis).
// Se corre en tu compu (Node 18+), NO lo carga el juego:
//   node generar-4botellascolores.mjs                       (todos los niveles; tarda unos minutos)
//   node generar-4botellascolores.mjs --desde 1 --hasta 500 --salida parte1.json    (solo un rango, para repartir el trabajo)
//   node generar-4botellascolores.mjs --unir parte1.json parte2.json ...            (junta las partes y escribe niveles-4botellascolores.js)
// Cada nivel es DETERMINISTA (solo depende de su número), así que da igual cómo se reparta: el resultado es el mismo.
//
// Un nivel solo se acepta si:
//   1) el solucionador de logica-4botellascolores.js lo resuelve (y la solución se reproduce con las reglas reales), y
//   2) al menos 2 primeros movimientos distintos no lo arruinan (hay mínimo 2 formas de empezar a resolverlo).
//
// DIFICULTAD (ESTANDARES-juegos.md, sección 8): el reparto fácil / normal / difícil va de 50 / 40 / 10 % en los primeros 100 niveles
// a 25 / 40 / 35 % en los últimos 100, cambiando linealmente tramo por tramo (un tramo = 100 niveles). Dentro de cada tramo van revueltos
// con una semilla fija. Qué significa cada tipo está en TIPOS_NIVEL (logica-4botellascolores.js).
// NO CAMBIAR DESPUÉS DE PUBLICAR: cambiar el reparto, las semillas o las fórmulas cambia niveles que los jugadores ya pasaron.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { crear, resolver, puedeVerter, verter, resuelto, azarSemilla, TIPOS_NIVEL } from "./logica-4botellascolores.js";

const AQUI = dirname(fileURLToPath(import.meta.url));
const ARCHIVO = join(AQUI, "niveles-4botellascolores.js");
const TOTAL = 3900, POR_PAIS = 20, TRAMO = 100;
const LIMITE = 60000;        // nodos máximos del solucionador por nivel
const LIMITE_FORMAS = 15000; // nodos máximos al probar cada primer movimiento
const MIN_FORMAS = 2;
const SEMILLA_TIPOS = 20261124;

// ---------- Tipo de cada nivel (fácil / normal / difícil) ----------
function repartoDeTramo(k, tramos) { // cuántos de cada tipo tiene el tramo k (0 a tramos-1)
  const t = tramos > 1 ? k / (tramos - 1) : 0;
  const faciles = Math.round(100 * (0.5 - 0.25 * t));
  const dificiles = Math.round(100 * (0.1 + 0.25 * t));
  return { facil: faciles, dificil: dificiles, normal: 100 - faciles - dificiles };
}
function tiposDeTodos() {
  const tramos = Math.ceil(TOTAL / TRAMO), lista = [];
  for (let k = 0; k < tramos; k++) {
    const rep = repartoDeTramo(k, tramos), g = [];
    for (const tipo of ["facil", "normal", "dificil"]) for (let i = 0; i < rep[tipo]; i++) g.push(tipo);
    const r = azarSemilla(SEMILLA_TIPOS + k * 101);
    for (let i = g.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [g[i], g[j]] = [g[j], g[i]]; }
    lista.push(...g);
  }
  // Los 10 primeros niveles siempre son fáciles (para aprender): se intercambian de lugar con fáciles del resto del primer tramo,
  // así el reparto del tramo no cambia.
  for (let i = 0; i < 10; i++) {
    if (lista[i] === "facil") continue;
    const j = lista.findIndex((t, q) => q >= 10 && q < TRAMO && t === "facil");
    if (j >= 0) [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista.slice(0, TOTAL);
}

// ---------- Comprobaciones ----------
function formas(est, cap) { // primeros movimientos que no arruinan el nivel
  let n = 0;
  for (let a = 0; a < est.length; a++) for (let b = 0; b < est.length; b++) {
    if (a === b || !puedeVerter(est[a], est[b], cap)) continue;
    const h = est.map((x) => x.slice());
    verter(h, a, b, cap);
    if (resolver(h, cap, LIMITE_FORMAS)) { n++; if (n >= MIN_FORMAS) return n; }
  }
  return n;
}
function valido(n) {
  const est = crear(n), cap = n.capacidad;
  const sol = resolver(est, cap, LIMITE);
  if (!sol) return false;
  const h = est.map((b) => b.slice());
  for (const [a, b] of sol) verter(h, a, b, cap);
  return resuelto(h, cap) && formas(est, cap) >= MIN_FORMAS;
}

// ---------- Un nivel ----------
function generarNivel(num, tipo) {
  const r = azarSemilla(num * 7919 + 13);
  const p = (num - 1) / (TOTAL - 1);                         // avance en el mapa, de 0 a 1
  const [lo, hi] = TIPOS_NIVEL[tipo].capas;                  // rango de capas totales (colores × capacidad) del tipo
  const prog = Math.max(0, Math.min(1, 0.75 * p + 0.25 * r()));
  const objetivo = lo + (hi - lo) * prog;
  const niebla = num > 10 && r() < TIPOS_NIVEL[tipo].probNiebla * (0.25 + 0.75 * p);   // la niebla es rara al principio y se vuelve más común
  const objetivoReal = niebla ? objetivo * 0.8 : objetivo;   // con niebla se ve menos: se piden menos capas
  // botellas vacías preferidas: fácil 2 (3 en los primeros niveles), normal 1, difícil 1 hacia el final y 2 al principio
  const preferidas = tipo === "facil" ? (p < 0.03 ? 3 : 2) : tipo === "normal" ? 1 : (r() < 0.25 + 0.6 * p ? 1 : 2);
  const orden = preferidas === 1 ? [1, 2] : preferidas === 3 ? [3, 2] : [2, 3];
  for (const vacias of orden) {
    const combos = [];
    for (let t = 5; t <= 10; t++) for (let c = 3; c <= 8; c++) {
      const col = t - vacias;
      if (col < 3) continue;
      const d = (col * c - objetivoReal) / 6;
      combos.push({ t, c, col, peso: Math.exp(-d * d) });
    }
    for (let intento = 0; intento < 14; intento++) {
      let total = combos.reduce((a, x) => a + x.peso, 0);
      if (!(total > 0)) { combos.forEach((q) => (q.peso = 1)); total = combos.length; }
      let x = r() * total, el = combos[0];
      for (const q of combos) { x -= q.peso; if (x <= 0) { el = q; break; } }
      for (let a = 0; a < 20; a++) {
        const n = { botellas: el.t, colores: el.col, capacidad: el.c, semilla: num * 1000 + a * 7 + 3 };
        if (niebla) n.oculto = true;
        if (valido(n)) return { ...n, tipo };
      }
      el.peso = 0; // si esta forma no dio resultado, prueba otra
    }
  }
  throw new Error("No se pudo generar el nivel " + num + " (" + tipo + ")");
}

// ---------- Escritura ----------
function escribir(niveles) {
  const viejo = readFileSync(ARCHIVO, "utf8");
  const i = viejo.indexOf("// 16 colores vivos");
  if (i < 0) throw new Error("No encontré «// 16 colores vivos» en " + ARCHIVO);
  const cola = viejo.slice(i).replace(/export const NIVELES_POR_MUNDO = \d+;/, "export const NIVELES_POR_MUNDO = " + POR_PAIS + ";");
  const cuenta = { facil: 0, normal: 0, dificil: 0 }; let nieb = 0;
  for (const n of niveles) { cuenta[n.tipo]++; if (n.oculto) nieb++; }
  let txt = "// Ruta: 4botellascolores/niveles-4botellascolores.js\n" +
    "// ARCHIVO GENERADO por generar-4botellascolores.mjs: no se edita a mano (se pierde al volver a generar).\n" +
    "// Cada nivel: botellas (5 a 10 en total; las que sobran de «colores» quedan vacías), colores (distintos), capacidad (capas por botella, 3 a 8),\n" +
    "// semilla (fija la mezcla), tipo (facil | normal | dificil: da las monedas y se muestra en el nivel) y «oculto: true» = modo niebla.\n" +
    "// " + niveles.length + " niveles = 195 países × 20 (mapa solo de países). Cada uno tiene solución comprobada y al menos 2 formas de empezar a resolverlo.\n" +
    "// Reparto: " + cuenta.facil + " fáciles, " + cuenta.normal + " normales, " + cuenta.dificil + " difíciles; " + nieb + " con niebla.\n" +
    "export const NIVELES = [\n";
  for (const n of niveles)
    txt += "  { botellas: " + n.botellas + ", colores: " + n.colores + ", capacidad: " + n.capacidad + ", semilla: " + n.semilla + ", tipo: \"" + n.tipo + "\"" + (n.oculto ? ", oculto: true" : "") + " },\n";
  txt += "];\n\n" + cola;
  writeFileSync(ARCHIVO, txt);
  console.log("Escribí", niveles.length, "niveles en", ARCHIVO, "·", JSON.stringify(cuenta), "· niebla:", nieb);
}

// ---------- Programa ----------
const args = process.argv.slice(2);
const val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
if (args.includes("--unir")) {
  const partes = args.slice(args.indexOf("--unir") + 1).flatMap((f) => JSON.parse(readFileSync(f, "utf8")));
  partes.sort((a, b) => a.num - b.num);
  if (partes.length !== TOTAL || partes.some((n, i) => n.num !== i + 1)) throw new Error("Faltan niveles: hay " + partes.length + " de " + TOTAL);
  escribir(partes);
} else {
  const tipos = tiposDeTodos();
  const desde = Number(val("--desde") || 1), hasta = Number(val("--hasta") || TOTAL), salida = val("--salida");
  const t0 = Date.now(), hechos = [];
  for (let n = desde; n <= hasta; n++) {
    hechos.push({ num: n, ...generarNivel(n, tipos[n - 1]) });
    if (n % 100 === 0) console.log("Nivel", n, "listo (" + ((Date.now() - t0) / 1000).toFixed(0) + " s)");
  }
  if (salida) { writeFileSync(salida, JSON.stringify(hechos)); console.log("Escribí", hechos.length, "niveles en", salida); }
  else if (desde === 1 && hasta === TOTAL) escribir(hechos);
  else console.log("Rango parcial: usa --salida archivo.json para guardarlo");
}
