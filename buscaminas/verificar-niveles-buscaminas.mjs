// Ruta: buscaminas/verificar-niveles-buscaminas.mjs
// Herramienta de desarrollo (NO se carga en el juego ni va en sw.js). Ejecutar con:   node buscaminas/verificar-niveles-buscaminas.mjs
// Revisa los 3 900 niveles del mapa y las combinaciones del Modo libre de niveles-buscaminas.js. Termina con código 1 si algo falla.
//   · 3 900 niveles = 195 países × 20; cada tablero entra en la pantalla (6–16 columnas × 8–22 filas) y deja la primera casilla y sus vecinas libres (minas ≤ casillas − 9)
//   · dentro de cada país no hay tableros repetidos y las minas nunca bajan de un nivel al siguiente
//   · reparto de dificultad: México 20 fáciles; países 2 a 195: 8 normales, fáciles de 10 a 5 y difíciles de 2 a 7
//   · el cálculo es determinista (el nivel n siempre da lo mismo)
import { configMapa, configLibre, TAMANOS, DENSIDADES, POR_ETAPA, TOTAL_NIVELES, PAISES } from "./niveles-buscaminas.js";

let fallos = 0;
const mal = (m) => { fallos++; if (fallos <= 15) console.log("FALLO:", m); };
const t0 = performance.now();
const todos = [];
for (let n = 1; n <= TOTAL_NIVELES; n++) todos.push(configMapa(n));
console.log(`Niveles calculados: ${todos.length} (${Math.round(performance.now() - t0)} ms)`);
if (TOTAL_NIVELES !== 3900 || PAISES * POR_ETAPA !== 3900) mal("el total no es 3 900");

const suma = { f: 0, n: 0, d: 0 };
for (let p = 0; p < PAISES; p++) {
  const L = todos.slice(p * POR_ETAPA, (p + 1) * POR_ETAPA), vistos = new Set(), c = { f: 0, n: 0, d: 0 };
  L.forEach((x, k) => {
    const area = x.cols * x.filas, id = `país ${p + 1} nivel ${k + 1}`;
    if (x.cols < 6 || x.cols > 16 || x.filas < 8 || x.filas > 22) mal(`${id}: tamaño fuera de rango ${x.cols}×${x.filas}`);
    if (x.minas < 5 || x.minas > area - 9) mal(`${id}: ${x.minas} minas en ${area} casillas`);
    if (x.puntos !== 1) mal(`${id}: puntos ≠ 1`);
    const clave = `${x.cols}×${x.filas}:${x.minas}`;
    if (vistos.has(clave)) mal(`país ${p + 1}: tablero repetido ${clave}`);
    vistos.add(clave);
    if (k && x.minas < L[k - 1].minas) mal(`${id}: las minas bajan`);
    c[x.dif]++; suma[x.dif]++;
  });
  if (p === 0 && c.f !== POR_ETAPA) mal("México no tiene sus 20 niveles fáciles");
  if (p > 0 && c.n !== 8) mal(`país ${p + 1}: ${c.n} normales (deben ser 8)`);
  if (p === 1 && !(c.f === 10 && c.d === 2)) mal("el país 2 debe tener 10 fáciles, 8 normales y 2 difíciles");
  if (p === PAISES - 1 && !(c.f === 5 && c.d === 7)) mal("el país 195 debe tener 5 fáciles, 8 normales y 7 difíciles");
}
const pct = (k) => ((100 * suma[k]) / TOTAL_NIVELES).toFixed(1) + " %";
console.log(`Dificultad: ${suma.f} fáciles (${pct("f")}) · ${suma.n} normales (${pct("n")}) · ${suma.d} difíciles (${pct("d")})`);

const fmt = (n) => { const x = configMapa(n); return `  nivel ${String(n).padStart(4)}: ${x.cols}×${x.filas} · ${String(x.minas).padStart(3)} minas (${Math.round((100 * x.minas) / (x.cols * x.filas))} %) · ${x.dif}`; };
console.log("Muestras:"); for (const n of [1, 20, 21, 481, 500, 1000, 2000, 3000, 3881, 3900]) console.log(fmt(n));

const a = JSON.stringify(todos.slice(480, 500)), b = JSON.stringify(Array.from({ length: 20 }, (_, i) => configMapa(481 + i)));
if (a !== b) mal("el cálculo no es determinista");

for (const d of Object.keys(DENSIDADES)) TAMANOS.forEach((t, i) => {
  const c = configLibre(i + 1, d);
  if (c.minas < 5 || c.minas > c.cols * c.filas - 9 || c.cols !== t.cols || c.filas !== t.filas) mal(`Modo libre ${d} tablero ${i + 1}: valores fuera de rango`);
});
console.log("Modo libre (minas por tablero 1 a 10):");
for (const d of Object.keys(DENSIDADES)) console.log("  " + d.padEnd(9), TAMANOS.map((_, i) => configLibre(i + 1, d).minas).join(" "));

console.log(fallos ? `\n❌ ${fallos} fallo(s)` : "\n✅ Todo en orden");
process.exit(fallos ? 1 : 0);
