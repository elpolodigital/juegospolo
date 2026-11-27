// Pruebas en consola: node prueba-zona.mjs   (solo lógica; no prueba el dibujo ni el juego)
import assert from "node:assert/strict";
import { generarZona, COD, CLARO_INICIO, HIERRO_LEJOS, SEPARACION } from "./generador-zona-supervivencia.js";
import { zona, validarZonas } from "./zonas-supervivencia.js";
import { item } from "./datos-supervivencia.js";

assert.deepEqual(validarZonas(), []);
const R = zona("caliza-verde").recursos;
assert.deepEqual([R.rocas, R.caliza, R.hierro, R.arbolesVivos, R.fibra], [25, 20, 5, 7, 10]);   // lo que dice el wiki (fibra: estimada)

const BLOQUEAN = [COD.ROBLE, COD.PINO, COD.ARBUSTO, COD.VULTO, COD.HIERRO];
for (let semilla = 1; semilla <= 200; semilla++) {
  const z = generarZona("caliza-verde", semilla), n = z.n;
  assert.equal(n, 30); assert.equal(z.objetos.length, 900);
  // cantidades exactas
  assert.equal(z.conteo[COD.VULTO], 25); assert.equal(z.conteo[COD.PIEDRA], 20); assert.equal(z.conteo[COD.HIERRO], 5);
  assert.equal(z.conteo[COD.PINO], 7); assert.equal(z.conteo[COD.FIBRA], 10); assert.equal(z.conteo[COD.ARBUSTO], undefined);
  // el inicio está dentro, al este (la zona está al oeste de la base), y con un claro libre
  assert.ok(z.inicio.x > n / 2 && z.inicio.y === 15);
  for (let k = 0; k < 900; k++) {
    const i = k % n, j = (k / n) | 0, d = Math.hypot(i - z.inicio.x, j - z.inicio.y);
    if (z.objetos[k]) assert.ok(d >= CLARO_INICIO - 0.01, "recurso dentro del claro: " + semilla);
    if (z.objetos[k] === COD.HIERRO) assert.ok(d >= HIERRO_LEJOS - 0.01, "hierro demasiado cerca del inicio");
  }
  // ningún par de recursos que bloquean queda pegado (ni en diagonal)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (!BLOQUEAN.includes(z.objetos[j * n + i])) continue;
    for (let b = -SEPARACION + 1; b < SEPARACION; b++) for (let a = -SEPARACION + 1; a < SEPARACION; a++) {
      if (!a && !b) continue;
      const x = i + a, y = j + b;
      if (x >= 0 && y >= 0 && x < n && y < n) assert.ok(!BLOQUEAN.includes(z.objetos[y * n + x]), "bloqueos pegados: " + semilla);
    }
  }
  // todo lo que no bloquea es alcanzable desde el inicio (casillas libres conectadas, 4 direcciones)
  const visto = new Uint8Array(900), cola = [z.inicio.y * n + z.inicio.x]; visto[cola[0]] = 1;
  while (cola.length) {
    const k = cola.pop(), i = k % n, j = (k / n) | 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = i + a, y = j + b, q = y * n + x;
      if (x < 0 || y < 0 || x >= n || y >= n || visto[q] || BLOQUEAN.includes(z.objetos[q])) continue;
      visto[q] = 1; cola.push(q);
    }
  }
  for (let k = 0; k < 900; k++) if (z.objetos[k] && !BLOQUEAN.includes(z.objetos[k])) assert.ok(visto[k], "recurso inalcanzable: " + semilla);
  // todo recurso que bloquea tiene alguna casilla vecina alcanzable (se puede golpear)
  for (let k = 0; k < 900; k++) if (BLOQUEAN.includes(z.objetos[k])) {
    const i = k % n, j = (k / n) | 0;
    assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const x = i + a, y = j + b; return x >= 0 && y >= 0 && x < n && y < n && visto[y * n + x]; }), "recurso encerrado: " + semilla);
  }
}
// misma semilla = misma zona; otra semilla = otra distinta
assert.deepEqual(generarZona("caliza-verde", 7).objetos, generarZona("caliza-verde", 7).objetos);
assert.notDeepEqual(generarZona("caliza-verde", 7).objetos, generarZona("caliza-verde", 8).objetos);
// zonas vacías o inexistentes avisan en vez de inventar
assert.throws(() => generarZona("bunker-alfa", 1), RangeError);
assert.throws(() => generarZona("no-existe", 1), RangeError);
// el mineral y el tope: 5 rocas × 3 = 15 de hierro en toda la zona (menos de una pila de 20)
assert.equal(item("hierro").apila, 20);
console.log("PRUEBAS DE LA ZONA PASARON (200 semillas)");
