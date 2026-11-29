// Ruta: 2048/bot-2048.mjs
// Herramienta de desarrollo (NO se carga en el juego ni va en sw.js). Ejecutar con:   node 2048/bot-2048.mjs [tamaños] [movimientos máximos]
//   p. ej.  node bot-2048.mjs 3,4,5,8,15 20000
// Juega 2048 con LAS MISMAS REGLAS que juego-2048.js (sale un 2 con 90 % y un 4 con 10 %, una ficha nueva tras cada movimiento que cambia algo,
// cada ficha se suma una sola vez por movimiento, el juego termina cuando no hay movimientos) y mide hasta dónde llega un jugador atento.
// Dos jugadores: «al azar» (un jugador que no piensa) y «atento» (mira unos movimientos hacia adelante y cuida las esquinas y los huecos).
// Si cambias las reglas de juego-2048.js, cámbialas también aquí (mover y fichaNueva).
const PROB_4 = 0.1;
const args = process.argv.slice(2);
const TAMANOS = (args[0] || "3,4,5,6,8,10,15").split(",").map(Number);
const MAX_MOV = Number(args[1]) || 20000;

// Semilla fija: los resultados se pueden repetir
let s = 12345;
const rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Tablero = arreglo plano de N*N con el valor de cada ficha (0 = vacío). dir: 0 arriba, 1 derecha, 2 abajo, 3 izquierda (igual que el juego)
function mover(g, N, dir) {
  const r = g.slice();
  let ganado = 0, cambio = false;
  for (let i = 0; i < N; i++) {
    const idx = [];
    for (let k = 0; k < N; k++) idx.push(dir === 3 ? i * N + k : dir === 1 ? i * N + (N - 1 - k) : dir === 0 ? k * N + i : (N - 1 - k) * N + i);
    const vals = idx.map((j) => g[j]).filter((v) => v);
    const out = [];
    for (let k = 0; k < vals.length; k++) {
      if (k + 1 < vals.length && vals[k] === vals[k + 1]) { out.push(vals[k] * 2); ganado += vals[k] * 2; k++; } else out.push(vals[k]);
    }
    for (let k = 0; k < N; k++) { const v = out[k] || 0; if (r[idx[k]] !== v) cambio = true; r[idx[k]] = v; }
  }
  return { g: r, ganado, cambio };
}
function fichaNueva(g) {
  const libres = [];
  for (let i = 0; i < g.length; i++) if (!g[i]) libres.push(i);
  if (!libres.length) return;
  g[libres[Math.floor(rnd() * libres.length)]] = rnd() < PROB_4 ? 4 : 2;
}
const hayMovimiento = (g, N) => [0, 1, 2, 3].some((d) => mover(g, N, d).cambio);

// ----- Jugador atento: evalúa cada tablero con una «ruta de serpiente» (lo grande en una esquina, bajando en zigzag) y huecos libres -----
const serpientes = new Map();
function pesos(N) {
  if (serpientes.has(N)) return serpientes.get(N);
  const w = new Array(N * N);
  let p = 0;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const cc = r % 2 === 0 ? c : N - 1 - c; w[r * N + cc] = Math.pow(0.5, p++ / Math.max(1, N / 2)); }
  serpientes.set(N, w);
  return w;
}
function valor(g, N) {
  const w = pesos(N);
  let sum = 0, libres = 0, juntas = 0;
  for (let i = 0; i < g.length; i++) {
    if (!g[i]) { libres++; continue; }
    sum += g[i] * w[i];
    const c = i % N;
    if (c + 1 < N && g[i] === g[i + 1]) juntas++;
    if (i + N < g.length && g[i] === g[i + N]) juntas++;
  }
  const maxv = Math.max(...g);
  return sum + (libres * maxv * 0.1) + juntas * maxv * 0.05;
}
// Mira «prof» movimientos (promedia unas fichas nuevas posibles en cada uno)
function mejorValor(g, N, prof, muestras) {
  if (prof === 0) return valor(g, N);
  let mejor = -Infinity;
  for (let d = 0; d < 4; d++) {
    const m = mover(g, N, d);
    if (!m.cambio) continue;
    const libres = []; for (let i = 0; i < m.g.length; i++) if (!m.g[i]) libres.push(i);
    let tot = 0, n = 0;
    const intentos = Math.min(muestras, libres.length);
    for (let k = 0; k < intentos; k++) {
      const h = m.g.slice(); h[libres[Math.floor(rnd() * libres.length)]] = rnd() < PROB_4 ? 4 : 2;
      tot += mejorValor(h, N, prof - 1, muestras); n++;
    }
    const v = n ? tot / n : valor(m.g, N);
    if (v > mejor) mejor = v;
  }
  return mejor === -Infinity ? 0 : mejor;   // sin movimientos = muy malo
}
function eligeAtento(g, N) {
  const prof = N <= 4 ? 2 : N <= 6 ? 1 : 0, muestras = N <= 4 ? 4 : 3;
  let mejor = -1, mv = -Infinity;
  for (let d = 0; d < 4; d++) {
    const m = mover(g, N, d);
    if (!m.cambio) continue;
    const v = prof === 0 ? valor(m.g, N) : mejorValor(m.g, N, prof, muestras);
    if (v > mv) { mv = v; mejor = d; }
  }
  return mejor;
}
function eligeAzar(g, N) {
  const ok = [0, 1, 2, 3].filter((d) => mover(g, N, d).cambio);
  return ok.length ? ok[Math.floor(rnd() * ok.length)] : -1;
}

function partida(N, elige) {
  let g = new Array(N * N).fill(0); fichaNueva(g); fichaNueva(g);
  let puntos = 0, mov = 0;
  while (mov < MAX_MOV) {
    const d = elige(g, N);
    if (d < 0) break;
    const m = mover(g, N, d);
    g = m.g; puntos += m.ganado; fichaNueva(g); mov++;
  }
  return { mov, puntos, mayor: Math.max(...g), terminada: !hayMovimiento(g, N) };
}

const mediana = (a) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
function resumen(res) {
  return {
    mov: Math.round(mediana(res.map((r) => r.mov))),
    puntos: Math.round(mediana(res.map((r) => r.puntos))),
    mayor: mediana(res.map((r) => r.mayor)),
    mejorMayor: Math.max(...res.map((r) => r.mayor)),
    vivas: res.filter((r) => !r.terminada).length,
  };
}

console.log(`Tope por partida: ${MAX_MOV} movimientos. «vivas» = partidas que siguieron sin perder al llegar al tope.\n`);
console.log("tablero | jugador | partidas | mov (mediana) | puntos (mediana) | ficha mayor (mediana / mejor) | vivas");
for (const N of TAMANOS) {
  const partidasAzar = N <= 5 ? 200 : 20, partidasAtento = N <= 4 ? 40 : N <= 6 ? 15 : 6;
  for (const [nombre, elige, cuantas] of [["al azar", eligeAzar, partidasAzar], ["atento", eligeAtento, partidasAtento]]) {
    const res = []; for (let i = 0; i < cuantas; i++) res.push(partida(N, elige));
    const r = resumen(res);
    console.log(`${String(N + "×" + N).padEnd(7)} | ${nombre.padEnd(7)} | ${String(cuantas).padStart(8)} | ${String(r.mov).padStart(13)} | ${String(r.puntos).padStart(16)} | ${String(r.mayor).padStart(6)} / ${String(r.mejorMayor).padEnd(7)} | ${r.vivas}/${cuantas}`);
  }
}
