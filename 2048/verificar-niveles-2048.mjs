// Ruta: 2048/verificar-niveles-2048.mjs
// Herramienta de desarrollo (NO se carga en el juego ni va en sw.js). Ejecutar con:   node 2048/verificar-niveles-2048.mjs
// Revisa el sorteo de tamaños de niveles-2048.js y enseña cómo quedó repartido. Termina con código 1 si algo falla.
import { configMapa, POR_ETAPA, PAISES, TOTAL_NIVELES, PAISES_DE_3X3, TAM_MIN, TAM_MAX, monedasDe, monedasGanadas } from "./niveles-2048.js";

let fallos = 0;
const mal = (m) => { fallos++; if (fallos <= 15) console.log("FALLO:", m); };
const todos = [];
for (let n = 1; n <= TOTAL_NIVELES; n++) todos.push(configMapa(n).tam);
if (TOTAL_NIVELES !== 3900 || PAISES * POR_ETAPA !== 3900) mal("el total no es 3 900");

// 1) Los primeros 4 países (80 niveles) son todos de 3×3 y el resto va de 4×4 a 15×15
for (let n = 1; n <= PAISES_DE_3X3 * POR_ETAPA; n++) if (todos[n - 1] !== 3) mal(`nivel ${n}: debería ser 3×3 y es ${todos[n - 1]}×${todos[n - 1]}`);
for (let n = PAISES_DE_3X3 * POR_ETAPA + 1; n <= TOTAL_NIVELES; n++) { const t = todos[n - 1]; if (t < TAM_MIN || t > TAM_MAX) mal(`nivel ${n}: tamaño fuera de rango ${t}`); }
// 2) Dentro de cada país nunca baja el tamaño; el primer nivel del país 5 es 4×4 y el último de China es 15×15
for (let p = 0; p < PAISES; p++) for (let k = 1; k < POR_ETAPA; k++) if (todos[p * POR_ETAPA + k] < todos[p * POR_ETAPA + k - 1]) mal(`país ${p + 1}: el tamaño baja en el nivel ${k + 1}`);
if (todos[PAISES_DE_3X3 * POR_ETAPA] !== 4) mal("el primer nivel del país 5 debe ser 4×4");
if (todos[TOTAL_NIVELES - 1] !== 15) mal("el último nivel debe ser 15×15");
// 3) Ningún país arranca mucho más abajo que donde terminó el anterior, ni sube más de 2 casillas de golpe entre países seguidos
for (let p = PAISES_DE_3X3 + 1; p < PAISES; p++) {
  const ant = todos[p * POR_ETAPA - 1], ini = todos[p * POR_ETAPA];
  if (ini > ant + 1) mal(`país ${p + 1}: arranca en ${ini}×${ini} y el anterior terminó en ${ant}×${ant}`);
}
// 4) Es determinista
for (const n of [1, 81, 400, 2000, 3900]) if (configMapa(n).tam !== todos[n - 1]) mal(`nivel ${n}: el resultado cambia entre llamadas`);

// 5) Monedas: México paga 300, de 15 a 45 por nivel y el total acumulado coincide con la suma nivel por nivel
if (monedasGanadas(POR_ETAPA) !== 300) mal("México debería pagar 300 monedas y paga " + monedasGanadas(POR_ETAPA));
let suma = 0; for (let n = 1; n <= TOTAL_NIVELES; n++) { const m = monedasDe(configMapa(n).tam); suma += m; if (m < 15 || m > 45) mal(`nivel ${n}: monedas fuera de 15 a 45 (${m})`); }
if (suma !== monedasGanadas(TOTAL_NIVELES)) mal("monedasGanadas no coincide con la suma");
console.log("Monedas: México = " + monedasGanadas(POR_ETAPA) + " · todo el juego = " + suma + "\n");

// Resumen
const cuenta = {};
for (const t of todos) cuenta[t] = (cuenta[t] || 0) + 1;
console.log("Niveles por tamaño:");
for (const t of Object.keys(cuenta).sort((a, b) => a - b)) console.log(`  ${String(t).padStart(2)}×${String(t).padEnd(2)}  ${String(cuenta[t]).padStart(4)} niveles (${((100 * cuenta[t]) / TOTAL_NIVELES).toFixed(1)} %)`);
console.log("\nPrimer país (número) donde aparece cada tamaño:");
for (let t = 3; t <= TAM_MAX; t++) console.log(`  ${String(t).padStart(2)}×${t}: país ${Math.floor(todos.indexOf(t) / POR_ETAPA) + 1} (nivel ${todos.indexOf(t) + 1})`);
console.log("\nAsí se ve cada ~10 países (los 20 niveles del país):");
for (const p of [1, 4, 5, 6, 10, 20, 40, 60, 80, 100, 120, 140, 160, 175, 185, 190, 195]) console.log(`  país ${String(p).padStart(3)}: ${todos.slice((p - 1) * POR_ETAPA, p * POR_ETAPA).join(" ")}`);
const media = (a, b) => (todos.slice((a - 1) * POR_ETAPA, b * POR_ETAPA).reduce((s, x) => s + x, 0) / ((b - a + 1) * POR_ETAPA)).toFixed(1);
console.log(`\nTamaño medio: países 5-50 → ${media(5, 50)} · 51-100 → ${media(51, 100)} · 101-150 → ${media(101, 150)} · 151-195 → ${media(151, 195)}`);
console.log(fallos ? `\n${fallos} FALLOS` : "\nTodo bien.");
process.exit(fallos ? 1 : 0);
