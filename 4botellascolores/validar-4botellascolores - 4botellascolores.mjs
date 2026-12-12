// Ruta: 4botellascolores/validar-4botellascolores.mjs
// Uso (en la carpeta 4botellascolores/, con Node 18+):  node validar-4botellascolores.mjs [nivel]   o   node validar-4botellascolores.mjs desde hasta
// Con un solo nivel muestra la solución completa; con rango (o sin nada = los 3 900) solo da el resumen.
// Para cada nivel: 1) lo resuelve con backtracking, 2) REPRODUCE la solución con las reglas reales del juego,
// 3) cuenta cuántos primeros movimientos no lo arruinan (si son >= 2, hay al menos 2 formas distintas de resolverlo).
import { crear, resolver, puedeVerter, verter, resuelto } from "./logica-4botellascolores.js";
import { NIVELES, NIVELES_POR_MUNDO } from "./niveles-4botellascolores.js";

const LIMITE = 300000;
const a2 = process.argv[3] ? Number(process.argv[3]) : 0;
const solo = process.argv[2] && !a2 ? Number(process.argv[2]) : 0;
const desde = a2 ? Number(process.argv[2]) : 1, hasta = a2 || NIVELES.length;
let revisados = 0;
let sinSolucion = [], pocasFormas = [];
NIVELES.forEach((n, i) => {
  if (solo ? solo !== i + 1 : i + 1 < desde || i + 1 > hasta) return;
  revisados++;
  const est = crear(n), cap = n.capacidad;
  const sol = resolver(est, cap, LIMITE);
  let valida = false;
  if (sol) { // reproducir la solución
    const h = est.map((b) => b.slice());
    for (const [a, b] of sol) verter(h, a, b, cap);
    valida = resuelto(h, cap);
  }
  if (!valida) { sinSolucion.push(i + 1); console.log("❌ nivel", i + 1, "sin solución comprobada"); return; }
  let buenos = 0;
  buscar: for (let a = 0; a < est.length; a++) for (let b = 0; b < est.length; b++) {
    if (a === b || !puedeVerter(est[a], est[b], cap)) continue;
    const h = est.map((x) => x.slice());
    verter(h, a, b, cap);
    if (resolver(h, cap, LIMITE)) { buenos++; if (!solo && buenos >= 2) break buscar; }
  }
  if (buenos < 2) pocasFormas.push(i + 1);
  if (solo) console.log("nivel", i + 1, "pasos:", sol.length, "primeros movimientos que no pierden:", buenos, "\nsolución (origen→destino, botellas 1-based):", sol.map(([a, b]) => (a + 1) + "→" + (b + 1)).join(" "));
});
const cuenta = (f) => { const m = {}; NIVELES.forEach((n) => { const k = f(n); m[k] = (m[k] || 0) + 1; }); return JSON.stringify(m); };
console.log("\nBotellas (total):", cuenta((n) => n.botellas));
console.log("Capacidad:", cuenta((n) => n.capacidad));
console.log("Botellas vacías:", cuenta((n) => n.botellas - n.colores));
console.log("Países:", Math.ceil(NIVELES.length / NIVELES_POR_MUNDO), "de", NIVELES_POR_MUNDO, "niveles (se esperan 195 × 20 = 3 900)", NIVELES.length === 3900 ? "✅" : "❌ hay " + NIVELES.length);
console.log("Tipos:", cuenta((n) => n.tipo), "· con niebla:", NIVELES.filter((n) => n.oculto).length);
console.log("\nNiveles revisados:", revisados);
console.log("Sin solución:", sinSolucion.length ? sinSolucion.join(", ") : "ninguno ✅");
console.log("Con menos de 2 formas de empezar:", pocasFormas.length ? pocasFormas.join(", ") : "ninguno ✅");
