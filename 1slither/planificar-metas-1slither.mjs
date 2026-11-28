// Ruta: 1slither/planificar-metas-1slither.mjs  (herramienta de planeación: NO se sube al service worker y NO está conectada al juego)
// Muestra cómo quedarían las METAS (puntos para pasar cada nivel) con la regla pensada el 26 nov 2026, para decidir antes de generar niveles. Uso:
//     node 1slither/planificar-metas-1slither.mjs [total de niveles, por omisión 3900]
// REGLA:  niveles 1 a 10 = n × 1000 (1000 … 10000).  Del 11 al 95 % del total: de 10 000 hacia 70 000, subiendo con altibajos (≈10 % «retos» +15 a +30 %,
//         ≈20 % «respiros» −15 a −30 %, el resto ±8 %), siempre entre 10 000 y 70 000.  El último 5 %: de 80 000 a 100 000 (el último nivel, 100 000 justos).
// Cada nivel sale igual para todos (semilla por número de nivel). Todo es ajustable arriba: es una propuesta.
const TOTAL = Math.max(20, Math.floor(Number(process.argv[2])) || 3900);
const FRAC_FINALES = 0.05, MIN_MEDIO = 10000, MAX_MEDIO = 70000, MIN_FINAL = 80000, MAX_FINAL = 100000, CURVA = 0.85;

function mulberry32(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const redondear = (v) => Math.round(v / 500) * 500;
const primerFinal = TOTAL - Math.max(3, Math.round(TOTAL * FRAC_FINALES)) + 1;

export function metaDe(n) {
  if (n <= 10) return { n, meta: n * 1000, tipo: "fijo" };
  const r = mulberry32(n * 2246822519 + 3266489917), a = r(), b = r();
  if (n >= primerFinal) {
    const u = (n - primerFinal) / Math.max(1, TOTAL - primerFinal), f = 0.95 + 0.1 * b;
    const meta = n === TOTAL ? MAX_FINAL : Math.min(MAX_FINAL, Math.max(MIN_FINAL, redondear((MIN_FINAL + (MAX_FINAL - MIN_FINAL) * u) * f)));
    return { n, meta, tipo: "final" };
  }
  const u = (n - 10) / (primerFinal - 1 - 10), base = MIN_MEDIO * Math.pow(MAX_MEDIO / MIN_MEDIO, Math.pow(u, CURVA));
  let f = 0.92 + 0.16 * b, tipo = "normal";
  if (a < 0.1) { f = 1.15 + 0.15 * b; tipo = "reto"; } else if (a < 0.3) { f = 0.7 + 0.15 * b; tipo = "respiro"; }
  return { n, meta: Math.min(MAX_MEDIO, Math.max(MIN_MEDIO, redondear(base * f))), tipo };
}

const todos = Array.from({ length: TOTAL }, (_, i) => metaDe(i + 1));
const fmt = (v) => v.toLocaleString("es-MX");
console.log("Metas para " + fmt(TOTAL) + " niveles (los últimos " + fmt(TOTAL - primerFinal + 1) + " son «finales»: 80 000 a 100 000)\n");
console.log("Primeros 14:  " + todos.slice(0, 14).map((x) => fmt(x.meta)).join(" · "));
console.log("Últimos 8:    " + todos.slice(-8).map((x) => fmt(x.meta)).join(" · ") + "\n");
console.log("Por décima del juego (mínimo · mediana · máximo):");
for (let d = 0; d < 10; d++) {
  const trozo = todos.slice(Math.floor(TOTAL * d / 10), Math.floor(TOTAL * (d + 1) / 10)).map((x) => x.meta).sort((x, y) => x - y);
  console.log("  " + String(d * 10).padStart(2) + "–" + String((d + 1) * 10).padStart(3) + " %:  " + fmt(trozo[0]).padStart(8) + " · " + fmt(trozo[trozo.length >> 1]).padStart(8) + " · " + fmt(trozo[trozo.length - 1]).padStart(8));
}
const cuenta = (t) => todos.filter((x) => x.tipo === t).length;
const medios = todos.filter((x) => x.n > 10 && x.tipo !== "final");
console.log("\nTipos: fijos " + cuenta("fijo") + " · normales " + cuenta("normal") + " · retos " + cuenta("reto") + " · respiros " + cuenta("respiro") + " · finales " + cuenta("final"));
let fallos = 0; const ok = (c, m) => { if (!c) { fallos++; console.log("✘ " + m); } };
ok(todos.slice(0, 10).every((x, i) => x.meta === (i + 1) * 1000), "niveles 1 a 10 = n × 1000");
ok(medios.every((x) => x.meta >= MIN_MEDIO && x.meta <= MAX_MEDIO), "los del medio entre 10 000 y 70 000");
ok(todos.filter((x) => x.tipo === "final").every((x) => x.meta >= MIN_FINAL && x.meta <= MAX_FINAL), "los finales entre 80 000 y 100 000");
ok(todos[TOTAL - 1].meta === MAX_FINAL, "el último nivel es de 100 000");
ok(JSON.stringify(todos[500 % TOTAL]) === JSON.stringify(metaDe((500 % TOTAL) + 1)), "determinista");
console.log(fallos ? "\n✘ " + fallos + " fallo(s)" : "\nTodo cumple.");
