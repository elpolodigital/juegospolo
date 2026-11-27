// Ruta: supervivencia/generador-zona-supervivencia.js
// LÓGICA (sin document, sin Firebase): coloca los recursos de una ZONA de farmeo en una rejilla n×n, con las cantidades de
// zonas-supervivencia.js (que salen del wiki de Last Day on Earth, ver README 6.3). NO dibuja ni entra a la zona: eso lo hace el juego.
//   const z = generarZona("caliza-verde", semilla);   // semilla opcional (entero); la misma semilla da siempre la misma zona
//   z → { id, n, piso, objetos, dano, inicio: {x, y}, conteo }
//     piso / objetos / dano   Uint8Array(n * n), índice  j * n + i  (igual que en la base). objetos usa los códigos de COD.
//     inicio                  dónde aparece el personaje (en el borde que mira hacia la base), con un claro alrededor
//     conteo                  cuántos de cada código se pusieron (lo que pide la tabla ZONAS, para comprobar)
// Qué cuenta cada campo de `recursos` de la zona (ver zonas-supervivencia.js):
//   rocas → vultos de piedra (COD.VULTO, pico) · caliza → piedras sueltas (COD.PIEDRA, a mano) · hierro → rocas de hierro (COD.HIERRO, pico)
//   arbolesVivos → pinos (COD.PINO, hacha) · fibra → matas de fibra (COD.FIBRA) · bayas → arbustos de bayas (COD.ARBUSTO)
//   arbolesMuertos → todavía no existen como objeto (se ignoran; ver AVISOS)
import { zona } from "./zonas-supervivencia.js";

// Códigos de «objetos» (los mismos que la tabla OBJ de juego-supervivencia.js; el 7 es nuevo)
export const COD = { ROBLE: 1, PINO: 2, PIEDRA: 3, FIBRA: 4, ARBUSTO: 5, VULTO: 6, HIERRO: 7 };
const BLOQUEAN = new Set([COD.ROBLE, COD.PINO, COD.ARBUSTO, COD.VULTO, COD.HIERRO]);   // el personaje no pasa por ellos

export const CLARO_INICIO = 3;      // radio (casillas) del claro alrededor de donde aparece el personaje
export const SEPARACION = 2;        // dos recursos que bloquean nunca quedan pegados (ni en diagonal): siempre hay paso entre ellos
export const HIERRO_LEJOS = 7;      // el hierro nunca está a menos de esto del inicio (es lo más valioso: hay que adentrarse)

export const AVISOS = [];           // cosas que la zona pidió y no se pudieron poner (se llena en cada llamada)

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Dónde aparece el personaje: en el borde que mira a la base. La zona está al `rumbo` de la base, así que se entra por el lado contrario.
function inicioDe(rumbo, n) {
  const c = Math.floor(n / 2), d = CLARO_INICIO;
  return { oeste: { x: n - 1 - d, y: c }, este: { x: d, y: c }, norte: { x: c, y: n - 1 - d }, sur: { x: c, y: d } }[rumbo] || { x: c, y: c };
}

export function generarZona(id, semilla = (Math.random() * 4294967296) >>> 0) {
  const z = zona(id);
  if (!z || !z.lado || !z.recursos) throw new RangeError("generarZona: la zona «" + id + "» no existe o no tiene tamaño (todavía está vacía)");
  const n = z.lado, r = z.recursos, rnd = mulberry32(semilla);
  const piso = new Uint8Array(n * n), objetos = new Uint8Array(n * n), dano = new Uint8Array(n * n);
  const inicio = inicioDe(z.rumbo, n);
  AVISOS.length = 0;
  if (r.arbolesMuertos) AVISOS.push(r.arbolesMuertos + " árbol(es) muerto(s) ignorados: ese objeto todavía no existe");
  if (r.bayas) AVISOS.push("bayas: se colocan como arbustos de bayas (código 5)");

  const dentro = (i, j) => i >= 0 && j >= 0 && i < n && j < n;
  const distInicio = (i, j) => Math.hypot(i + 0.5 - (inicio.x + 0.5), j + 0.5 - (inicio.y + 0.5));
  // ¿Se puede poner un recurso aquí? Libre, fuera del claro, y (si bloquea) sin otro que bloquee pegado
  function sitioBueno(i, j, cod, lejos) {
    if (!dentro(i, j) || objetos[j * n + i] || distInicio(i, j) < Math.max(CLARO_INICIO, lejos)) return false;
    if (!BLOQUEAN.has(cod)) return true;
    for (let b = j - SEPARACION + 1; b <= j + SEPARACION - 1; b++) for (let a = i - SEPARACION + 1; a <= i + SEPARACION - 1; a++)
      if (dentro(a, b) && BLOQUEAN.has(objetos[b * n + a])) return false;
    return true;
  }
  // Pone `cuantos` recursos. «Mejor candidato»: de varios sitios al azar elige el más lejos de los demás recursos, así quedan
  // bien repartidos (el wiki dice que en esta zona los recursos están «más dispersos, con mucho espacio libre»).
  function poner(cod, cuantos, lejos = 0) {
    let puestos = 0;
    for (; puestos < (cuantos | 0); puestos++) {
      let mejor = null, dMejor = -1;
      for (let intento = 0; intento < 14; intento++) {
        const i = Math.floor(rnd() * n), j = Math.floor(rnd() * n);
        if (!sitioBueno(i, j, cod, lejos)) continue;
        let d = Infinity;
        for (let k = 0; k < objetos.length; k++) if (objetos[k]) { const o = Math.hypot((k % n) - i, ((k / n) | 0) - j); if (o < d) d = o; }
        if (d > dMejor) { dMejor = d; mejor = [i, j]; }
      }
      if (!mejor) {   // el azar no encontró sitio: se busca en orden (solo pasa si la zona está muy llena)
        for (let j = 0; j < n && !mejor; j++) for (let i = 0; i < n && !mejor; i++) if (sitioBueno(i, j, cod, lejos)) mejor = [i, j];
      }
      if (!mejor) break;
      objetos[mejor[1] * n + mejor[0]] = cod;
    }
    if (puestos < (cuantos | 0)) AVISOS.push("no cupieron " + (cuantos - puestos) + " de código " + cod);
  }
  // Orden: primero lo que bloquea (necesita espacio) y lo más valioso, y al final lo suelto
  poner(COD.HIERRO, r.hierro, HIERRO_LEJOS);
  poner(COD.VULTO, r.rocas);
  poner(COD.PINO, r.arbolesVivos);
  poner(COD.ARBUSTO, r.bayas);
  poner(COD.PIEDRA, r.caliza);
  poner(COD.FIBRA, r.fibra);

  const conteo = {};
  for (let k = 0; k < objetos.length; k++) if (objetos[k]) conteo[objetos[k]] = (conteo[objetos[k]] || 0) + 1;
  return { id, n, piso, objetos, dano, inicio, conteo, semilla };
}
