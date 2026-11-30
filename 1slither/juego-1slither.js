// Ruta: 1slither/juego-1slither.js
// «Slither»: tú y bots en una arena redonda. Come bolitas para crecer; si tu cabeza toca el cuerpo de otra serpiente o la orilla, mueres
// y te conviertes en comida. Los ajustes están aquí arriba.
const ID = "slither";

// ---------- AJUSTES ----------
let R = 2600;                 // radio de la arena (lo fija el mapa elegido: ver MAPAS)
let NUM_BOTS = 24;
let NUM_COMIDA = 1500;        // bolitas fijas repartidas por la arena
const M0 = 10;                // masa inicial (define el largo)
const M_MIN = 12;             // al acelerar no se baja de esta masa
const VEL = 190, VEL_TURBO = 330;   // px por segundo
const GIRO = 4.2;             // rad/s de giro (las grandes giran menos)
const DRENA = 1.4;            // masa que gasta el turbo por segundo
const V_COMIDA = 0.35;        // masa por bolita normal
const V_CADAVER = 0.7;        // fracción de la masa que suelta una serpiente al morir
const DURA_SUELTA = 70;       // segundos que duran en el suelo las bolitas sueltas
const CAS = 200;              // tamaño de casilla de búsqueda de comida
const PUNTOS_POR_MASA = 10;   // 1 punto de perfil por cada 10 de masa máxima (menos el primero)
const PUNTOS_LIBRE = false;   // ESTÁNDAR (ESTANDARES-juegos.md, 7.2): el Modo libre no da puntos de perfil (si no, se podría repetir sin límite). true = la regla antigua
let NUM_ESPECIALES = 30;      // bolitas doradas repartidas por la arena (poco frecuentes)
const V_ESPECIAL = V_COMIDA * 10;   // una dorada vale 10 bolitas normales
const ESPERA_ESPECIAL = [8, 22];    // segundos que tarda en reaparecer (en otro sitio) una dorada que se comieron
// 3 MAPAS (el pequeño es el de siempre). Comida y bots crecen con el AREA para que la densidad sea la misma.
const MAPAS = [
  { nombre: "Pequeño", R: 2600, bots: 24, comida: 1500, dorados: 30 },
  { nombre: "Mediano", R: 3800, bots: 36, comida: 3200, dorados: 64 },
  { nombre: "Grande", R: 5200, bots: 50, comida: 6000, dorados: 120 },
];
// 5 DIFICULTADES de los bots (estándar 7.2: 😁 😬 😐 😡 😈). Fácil, Normal y Difícil son EXACTAMENTE las de siempre (la Normal es el comportamiento original);
// Muy fácil y Demoníaco son nuevas y por ahora solo se usan en el Modo libre.
//   espera [a, b]: cada cuántos segundos piensa un bot = a + azar·b (menos = reacciona más rápido)
//   look: qué tan lejos ven (peligros, presas y comida) · caza: probabilidad de perseguir a una presa
//   turbo: a qué distancia de su presa aceleran (0 = nunca) · giro y vel: multiplicadores de su giro y su velocidad
//   rea [a, b]: segundos que tardan en reaparecer tras morir (a + azar·b) · masa: multiplicador del tamaño con el que nacen
const DIFICULTADES = [
  { emoji: "😁", nombre: "Muy fácil", nota: "Bots lentos y despistados: casi no te persiguen.", espera: [0.4, 0.2], look: 0.5, caza: 0.05, turbo: 0, giro: 0.7, vel: 0.86, rea: [6, 5], masa: 0.3 },
  { emoji: "😬", nombre: "Fácil", nota: "Bots tranquilos que casi no cazan.", espera: [0.28, 0.14], look: 0.7, caza: 0.25, turbo: 0, giro: 0.8, vel: 0.92, rea: [4, 4], masa: 0.5 },
  { emoji: "😐", nombre: "Normal", nota: "Bots como los de siempre.", espera: [0.09, 0.07], look: 1.1, caza: 0.75, turbo: 340, giro: 1.03, vel: 1.01, rea: [2, 3], masa: 1.1 },
  { emoji: "😡", nombre: "Difícil", nota: "Bots rápidos que cazan con turbo.", espera: [0.045, 0.035], look: 1.6, caza: 0.97, turbo: 430, giro: 1.15, vel: 1.06, rea: [1, 1.5], masa: 1.8 },
  { emoji: "😈", nombre: "Demoníaco", nota: "Bots casi perfectos: ven lejos, cazan siempre y nacen enormes.", espera: [0.025, 0.025], look: 1.9, caza: 1, turbo: 500, giro: 1.22, vel: 1.09, rea: [0.6, 1], masa: 2.5 },
];
// Los NIVELES (niveles-1slither.js) siguen con 3 dificultades de bots: 0 Fácil · 1 Normal · 2 Difícil. DIF_NIVEL las pasa a su lugar en DIFICULTADES (😬 😐 😡),
// así los 22 600 niveles y la tabla CALIBRACION NO cambian. Si algún día los niveles usan las 5, se cambia aquí y en niveles-1slither.js a la vez.
const DIF_NIVEL = [1, 2, 3];
const NOMBRE_DIF_NIVEL = ["fáciles", "normales", "difíciles"];
let cfg = { v: 2, dif: 2, mapa: 0 }, DIF = DIFICULTADES[2], mundoCfg = "";
let nivel = null;   // el nivel que se está jugando (de niveles-1slither.js); null = Juego libre
const difDe = (c) => (c === nivel ? DIF_NIVEL[c.dif] : c.dif);   // índice en DIFICULTADES de una configuración (un nivel o el Modo libre)
const claveCfg = () => { const c = nivel || cfg; return difDe(c) + "-" + c.mapa + "-" + (c.bots || MAPAS[c.mapa].bots); };   // incluye los bots: si cambian, se rearma el mundo
// «slither_config» guardada antes de las 5 dificultades (sin «v: 2») tenía dif 0 Fácil · 1 Normal · 2 Difícil: se pasa a la lista nueva (+1). Sin dato: Normal.
try {
  const g = JSON.parse(localStorage.getItem("slither_config")) || {}, d = Math.floor(g.dif);
  cfg = { v: 2, dif: g.v === 2 ? (d >= 0 && d <= 4 ? d : 2) : (d >= 0 && d <= 2 ? d + 1 : 2), mapa: Math.max(0, Math.min(2, Math.floor(g.mapa))) || 0 };
} catch (e) {}
function aplicarConfig() {
  const c = nivel || cfg, M = MAPAS[c.mapa];
  R = M.R; GW = Math.ceil(2 * R / CAS); NUM_BOTS = c.bots || M.bots;   // un nivel puede traer su propia cantidad de bots (si no, la del mapa)
  NUM_COMIDA = M.comida; NUM_ESPECIALES = M.dorados; DIF = DIFICULTADES[difDe(c)];
}

const NOMBRES = ["Pepe","Lupita","Chuy","Nacho","Tona","Memo","Paco","Rosa","Beto","Güero","Mapache","Tlacuache","Colibrí","Ajolote","Nopal","Jaguar","Coyote","Quetzal","Churro","Taco","Elote","Mole","Pozole","Tamal","Piñata","Mariachi","Chile","Frijol","Mango","Tejón","Chapulín","Alebrije","Tejocote","Mezcal","Conejo","Venado","Zopilote","Ocelote","Cenzontle","Guajolote","Camote","Jícama","Tuna","Mamey","Chayote","Atole","Birria","Tlayuda","Cajeta","Pulque","Huarache","Sombrero","Tianguis","Tecolote"];

import { encolarPuntos, encolarNivel } from "../compartido/local.js"; // encolarPuntos solo lo usa la regla antigua del Modo libre (PUNTOS_LIBRE = false)
import { crearMenuPausa } from "../compartido/interfaz.js";
import { crearEtapas } from "../compartido/datos-mapa.js";
import { montarMapa } from "../compartido/mapa-niveles.js";
import { nivelDe, TOTAL, POR_ETAPA, abrev, monedasHasta } from "./niveles-1slither.js";

// ---------- Elementos y récord ----------
const $ = (id) => document.getElementById(id);
const lienzo = $("lienzo"), ctx = lienzo.getContext("2d");
let W = 0, H = 0, dpr = 1;
function ajustar() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr); }
addEventListener("resize", ajustar); ajustar();

const puntaje = (m) => Math.round(m * 10);
// Progreso: { record, max, hecho, gastadas } = récord del Juego libre, nivel más alto abierto, más alto terminado y monedas gastadas (hoy no hay tienda: siempre 0).
// MONEDAS: el saldo NO se guarda como número, es monedasHasta(hecho) − gastadas (niveles-1slither.js): así se une bien entre aparatos y no se cobra dos veces un nivel. Local primero y sincronizado
// con la cuenta (compartido/nube.js); al unir gana el mayor de cada dato. (Antes el récord era un número suelto en «slither_record».)
const CLAVE_PROG = "slither_progreso_v1";
const LIMITE_PROG = 22600;   // tope del PROGRESO guardado (no de los niveles que existen hoy): si luego vuelven los 22 600 niveles, nadie pierde lo que ya pasó
const HAY_MAPA = true;       // el mapa (México primero) es el menú principal aunque hoy solo exista el nivel 1
const entero = (v, a, b, d) => Math.max(a, Math.min(b, Math.floor(Number(v)) || d));
// rapida = récords de la Partida rápida por dificultad de los bots: { 1: 😬 Fácil, 2: 😐 Normal, 3: 😡 Difícil } (índices de DIFICULTADES). Lo guardado antes, sin «rapida», se lee como 0.
const normProg = (p) => { if (typeof p === "number") p = { record: p }; p = p || {}; const r = p.rapida || {}; return { record: entero(p.record, 0, 1e9, 0), max: entero(p.max, 1, LIMITE_PROG, 1), hecho: entero(p.hecho, 0, LIMITE_PROG, 0), gastadas: entero(p.gastadas, 0, 1e9, 0), rapida: { 1: entero(r[1], 0, 1e9, 0), 2: entero(r[2], 0, 1e9, 0), 3: entero(r[3], 0, 1e9, 0) } }; };
const unirProg = (a, b) => {
  if (a == null && b == null) return null;
  a = normProg(a); b = normProg(b);
  return { record: Math.max(a.record, b.record), max: Math.max(a.max, b.max), hecho: Math.max(a.hecho, b.hecho), gastadas: Math.max(a.gastadas, b.gastadas), rapida: { 1: Math.max(a.rapida[1], b.rapida[1]), 2: Math.max(a.rapida[2], b.rapida[2]), 3: Math.max(a.rapida[3], b.rapida[3]) } };
};
let prog = normProg(null);
try { const g = localStorage.getItem(CLAVE_PROG); prog = normProg(g ? JSON.parse(g) : Number(localStorage.getItem("slither_record")) || null); } catch (e) {}
let record = prog.record;
let rapida = null;   // 1, 2 o 3 = Partida rápida con esa dificultad de bots; null = Modo libre o un nivel
const recordActual = () => (rapida ? prog.rapida[rapida] : record);   // el récord que se ve y se bate en la partida de ahora
const nivelActual = () => Math.min(prog.max, TOTAL);   // el nivel que se juega al «Continuar» (nunca pasa de los que existen)
const pintarRecord = () => { $("record").textContent = nivel ? "" : "Récord: " + Math.round(recordActual()); };
// Monedas (chip dorado arriba a la derecha, visible en todo menos jugando)
const fmtNum = (x) => Number(x).toLocaleString("es-MX");
const totalMonedas = () => Math.max(0, monedasHasta(Math.min(prog.hecho, TOTAL)) - prog.gastadas);
const pintarMonedas = () => { const n = $("monedas-n"); if (n) n.textContent = fmtNum(totalMonedas()); };
pintarMonedas();
let nube = null;
function guardarProg() {
  prog.record = Math.max(prog.record, record);
  try { localStorage.setItem(CLAVE_PROG, JSON.stringify(prog)); } catch (e) {}
  if (nube) nube.guardado();
}
pintarRecord();
import("../compartido/nube.js").then((m) => {
  nube = m.conectar(ID, {
    clave: CLAVE_PROG,
    fusionar: unirProg,
    alCambiar: (v) => { prog = normProg(v); record = prog.record; pintarRecord(); pintarMonedas(); pintarOpciones(); pintarRapida(); mapaNiveles.refrescar(); },
  });
}).catch(() => {});
try { $("nombre").value = localStorage.getItem("slither_nombre") || ""; } catch (e) {}

// ---------- Utilidades ----------
const azar = (a, b) => a + Math.random() * (b - a);
// TAMAÑO DEL CUERPO vs PUNTAJE. El puntaje es la masa × 10 (puntaje) y NO tiene tope: sigue subiendo hasta las metas de 100 000. Lo que tiene tope es el TAMAÑO del cuerpo, que crece
// cada vez más despacio para que el gusano sea grande pero no ocupe todo el mapa. Hasta 268 de masa (2 680 puntos) el radio es el de siempre (8 + 1.1·√masa, llega a 26 px); desde ahí
// sigue creciendo suave hacia R_TOPE (38 px; ≈ 99 % del tope a 100 000 puntos). El largo (segmentos) también se limita en píxeles (LARGO_MAX_PX) para que, al engordar, no se alargue de más.
// Para los puntajes de antes (hasta 2 680) todo queda IGUAL que antes, así que el balance de los niveles actuales no cambia.
const R_BASE = 26, M_BASE = 268, R_TOPE = 38, ESCALA_R = 3000, LARGO_MAX_PX = 4400;
const rad = (m) => (m <= M_BASE ? 8 + Math.sqrt(m) * 1.1 : R_BASE + (R_TOPE - R_BASE) * (1 - Math.exp(-(m - M_BASE) / ESCALA_R)));
const nseg = (m) => Math.min(220, 12 + Math.floor(m * 1.2), Math.floor(LARGO_MAX_PX / (rad(m) * 0.6)));
const angDif = (a, b) => { const d = b - a; return Math.atan2(Math.sin(d), Math.cos(d)); };
function puntoArena(margen) { const a = Math.random() * 6.2832, d = Math.sqrt(Math.random()) * (R - margen); return { x: Math.cos(a) * d, y: Math.sin(a) * d }; }

// ---------- Estado ----------
let serps = [], jug = null, estado = "mapa", pausado = false;   // estado: mapa (el mapa de México/país: MENÚ PRINCIPAL, con la partida de los bots detrás) | inicio (Modo libre) | jugando | fin
let pendEsp = [];   // momentos en que reaparecen las doradas comidas
let t = 0, t0 = 0, maxM = 0, matados = 0, enviados = 0;
let cam = { x: 0, y: 0, z: 0.8 };
let tabla = [], tTabla = 0, rango = 0, tSuelta = 0;

// ---------- Comida (casillas) ----------
let GW = Math.ceil(2 * R / CAS);
let casillas = [], sueltas = [];
const idx = (x, y) => Math.max(0, Math.min(GW - 1, Math.floor((y + R) / CAS))) * GW + Math.max(0, Math.min(GW - 1, Math.floor((x + R) / CAS)));
function meter(p) { p.k = idx(p.x, p.y); casillas[p.k].push(p); }
function quitar(p) { const a = casillas[p.k], i = a.indexOf(p); if (i >= 0) { a[i] = a[a.length - 1]; a.pop(); } p.comido = true; }
function ponerEspecial() { const q = puntoArena(60); meter({ x: q.x, y: q.y, v: V_ESPECIAL, h: 48, k: 0, esp: true }); }
function crearComida() {
  casillas = Array.from({ length: GW * GW }, () => []); sueltas = []; pendEsp = [];
  for (let i = 0; i < NUM_ESPECIALES; i++) ponerEspecial();
  for (let i = 0; i < NUM_COMIDA; i++) { const q = puntoArena(30); meter({ x: q.x, y: q.y, v: V_COMIDA, h: Math.floor(Math.random() * 360), k: 0 }); }
}
function soltar(x, y, v, h, vence) { const p = { x, y, v, h, k: 0, comido: false, vence }; meter(p); sueltas.push(p); }
function comerComida(s) {
  const hd = s.pts[0], er = rad(s.m) * 1.5 + 10;
  const x0 = Math.max(0, Math.floor((hd.x - er + R) / CAS)), x1 = Math.min(GW - 1, Math.floor((hd.x + er + R) / CAS));
  const y0 = Math.max(0, Math.floor((hd.y - er + R) / CAS)), y1 = Math.min(GW - 1, Math.floor((hd.y + er + R) / CAS));
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    const a = casillas[cy * GW + cx];
    for (let i = a.length - 1; i >= 0; i--) {
      const p = a[i];
      if ((p.x - hd.x) ** 2 + (p.y - hd.y) ** 2 < er * er) {
        s.m += p.v; s.rot = 0;
        if (p.esp) { quitar(p); pendEsp.push(t + azar(ESPERA_ESPECIAL[0], ESPERA_ESPECIAL[1])); } else if (p.vence) quitar(p); else { a[i] = a[a.length - 1]; a.pop(); const q = puntoArena(30); p.x = q.x; p.y = q.y; meter(p); }
      }
    }
  }
}
const MARGEN_COMIDA = 260;   // los bots no van por comida que esté a menos de esto de la orilla (ahí se estrellaban)
function comidaCerca(hd, rd, no) {
  const lim2 = (R - MARGEN_COMIDA) * (R - MARGEN_COMIDA);
  const x0 = Math.max(0, Math.floor((hd.x - rd + R) / CAS)), x1 = Math.min(GW - 1, Math.floor((hd.x + rd + R) / CAS));
  const y0 = Math.max(0, Math.floor((hd.y - rd + R) / CAS)), y1 = Math.min(GW - 1, Math.floor((hd.y + rd + R) / CAS));
  let mejor = null, md = rd * rd;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (const p of casillas[cy * GW + cx]) {
    if (p === no || p.x * p.x + p.y * p.y > lim2) continue;
    const d = (p.x - hd.x) ** 2 + (p.y - hd.y) ** 2 + (1 - Math.min(3, p.v) / 4) * 4000;
    if (d < md) { md = d; mejor = p; }
  }
  return mejor;
}

// ---------- Serpientes ----------
function crearSerp(x, y, ang, m, bot, nombre) {
  const s = { bot, nombre, h: Math.floor(Math.random() * 360), m, ang, tgt: ang, turbo: false, pts: [], muerta: false, tc: 0, prox: 0, rea: 0, rot: 0, vaga: 0, evita: null, evitaHasta: 0, objetivo: null, rumbo: null, rumboHasta: 0 };
  const sp = rad(m) * 0.6;
  for (let i = 0; i < nseg(m); i++) s.pts.push({ x: x - Math.cos(ang) * i * sp, y: y - Math.sin(ang) * i * sp });
  serps.push(s);
  return s;
}
// DÓNDE nace un bot: nunca a la vista del jugador. Antes nacía en cualquier punto, también encima del jugador, y su cuerpo (invisible un instante) podía matarlo sin que viera nada.
// Reglas (para un bot que reaparece en plena partida): (1) fuera del círculo que contiene toda la pantalla, según el zoom de ahora, más un colchón para su cuerpo y para que no
// entre a la vista enseguida; (2) lo mismo respecto de la cabeza del jugador (la cámara va un poco detrás de ella); (3) lejos de las demás serpientes. Si no hay sitio, espera y reintenta.
const COLCHON_APARICION = 380;   // px más allá del borde de la pantalla
const LEJOS_DE_SERPIENTES = 350; // px mínimos hasta el cuerpo de cualquier serpiente
function puntoDeAparicion(inicial) {
  const vista = Math.hypot(W, H) / 2 / Math.max(0.2, Math.min(cam.z, 1.2)) + COLCHON_APARICION;   // radio de «lo que se ve» + colchón
  const cab = jug && !jug.muerta ? jug.pts[0] : null;
  let mejor = null, md = -1;
  for (let i = 0; i < 40; i++) {
    const q = puntoArena(300);
    if (!inicial) {
      if (Math.hypot(q.x - cam.x, q.y - cam.y) < vista) continue;
      if (cab && Math.hypot(q.x - cab.x, q.y - cab.y) < vista) continue;
    }
    let d = Infinity;
    for (const o of serps) { if (o.muerta) continue; for (let k = 0; k < o.pts.length; k += 3) { const p = o.pts[k], dd = (p.x - q.x) ** 2 + (p.y - q.y) ** 2; if (dd < d) d = dd; } }
    if (d > LEJOS_DE_SERPIENTES * LEJOS_DE_SERPIENTES) return q;
    if (d > md) { md = d; mejor = q; }
  }
  return inicial ? (mejor || puntoArena(300)) : null;   // al armar el mundo siempre hay punto; en plena partida, si no hay sitio fuera de la vista, no nace todavía
}
function aparecerBot(b, inicial) {
  const q = puntoDeAparicion(inicial);
  if (!q) { b.rea = 0.5; return; }   // sin sitio fuera de la vista: reintenta en medio segundo (sigue muerto)
  const nueva = crearSerp(q.x, q.y, Math.random() * 6.2832, M0 + Math.pow(Math.random(), 3) * 80 * DIF.masa, true, b.nombre);
  Object.assign(b, nueva); serps.pop(); if (!serps.includes(b)) serps.push(b); b.rea = 0;
}
function mover(s, dt) {
  const r = rad(s.m), sp = r * 0.6, n = nseg(s.m);
  const giro = GIRO * Math.max(0.45, 1 - r / 60) * (s.bot ? DIF.giro : 1) * dt, d = angDif(s.ang, s.tgt);
  const paso = Math.max(-giro, Math.min(giro, d)); s.ang += paso;
  if (s.bot) s.rot = Math.max(0, (s.rot || 0) + Math.abs(paso) - ROT_DECAE * dt);   // cuánto ha girado sin comer: si es mucho, está dando vueltas
  if (s.m <= M_MIN) s.turbo = false;
  const v = (s.turbo ? VEL_TURBO : VEL) * (s.bot ? DIF.vel : 1), hd = s.pts[0];
  hd.x += Math.cos(s.ang) * v * dt; hd.y += Math.sin(s.ang) * v * dt;
  while (s.pts.length < n) s.pts.push({ x: s.pts[s.pts.length - 1].x, y: s.pts[s.pts.length - 1].y });
  s.pts.length = n;
  for (let i = 1; i < n; i++) {
    const p = s.pts[i], q = s.pts[i - 1], dx = p.x - q.x, dy = p.y - q.y, l = Math.hypot(dx, dy);
    if (l > sp) { p.x = q.x + dx / l * sp; p.y = q.y + dy / l * sp; }
  }
  if (s.turbo) {
    s.m -= DRENA * dt; s.tc -= dt;
    if (s.tc <= 0) { s.tc = 0.25; const c = s.pts[n - 1]; soltar(c.x, c.y, DRENA * 0.25 * 0.6, s.h, t + DURA_SUELTA); }
  }
}
function chocó(s) {
  const hd = s.pts[0], r = rad(s.m);
  if (Math.hypot(hd.x, hd.y) > R - r * 0.3) return true;
  for (const o of serps) {
    if (o === s || o.muerta) continue;
    const ro = rad(o.m), lim = o.pts.length * ro * 0.6 + ro + r, oh = o.pts[0];
    if (Math.abs(oh.x - hd.x) > lim || Math.abs(oh.y - hd.y) > lim) continue;
    const um = (ro + r) * 0.8, um2 = um * um;
    for (let i = 1; i < o.pts.length; i += 2) { const p = o.pts[i]; if ((p.x - hd.x) ** 2 + (p.y - hd.y) ** 2 < um2) return true; }
  }
  return false;
}
function morirSerp(s, culpable) {
  s.muerta = true;
  const n = s.pts.length, v = Math.max(0.5, s.m * V_CADAVER / (n / 2));
  for (let i = 0; i < n; i += 2) { const p = s.pts[i]; soltar(p.x + azar(-8, 8), p.y + azar(-8, 8), v, s.h, t + DURA_SUELTA); }
  if (s === jug) finalizar();
  else s.rea = DIF.rea[0] + Math.random() * DIF.rea[1];
}

// ---------- Cerebro de los bots ----------
// Cada bot decide cada pocas décimas de segundo, por prioridad: 1) no chocar con la orilla, 2) esquivar cuerpos, 3) cazar una presa, 4) ir por comida a la vista,
// 5) si no hay nada que comer cerca, PATRULLAR: elige un punto lejano del mapa (mejor si tiene mucha comida) y va a revisarlo, serpenteando un poco.
// Anti-vueltas: si gira mucho sin comer (rodea una bolita que no alcanza a tomar, o una presa que no atrapa) se rinde, olvida ese objetivo unos segundos y se va a patrullar.
const ROT_VUELTAS = 5.2;   // radianes girados sin comer a partir de los cuales se considera que da vueltas (≈ una vuelta casi completa)
const ROT_DECAE = 0.8;     // rad/s que se «olvidan»: girar poco a poco para esquivar no cuenta como dar vueltas
function nuevoRumbo(s) {   // elige a dónde ir a «revisar el mapa»: 5 puntos al azar, lejos de aquí; gana el que tenga más comida alrededor
  const hd = s.pts[0]; let mejor = null, mp = -1;
  for (let i = 0; i < 5; i++) {
    const q = puntoArena(350);
    if ((q.x - hd.x) ** 2 + (q.y - hd.y) ** 2 < 500 * 500) continue;
    const k = idx(q.x, q.y); let n = 0;
    for (const j of [k, k - 1, k + 1, k - GW, k + GW]) if (casillas[j]) n += casillas[j].length;
    n += Math.random() * 4;
    if (n > mp) { mp = n; mejor = q; }
  }
  s.rumbo = mejor || puntoArena(350);
  s.rumboHasta = t + azar(6, 12);
}
function pensar(s) {
  const hd = s.pts[0], r = rad(s.m), look = (90 + r * 4) * DIF.look, c = Math.cos(s.ang), sn = Math.sin(s.ang);
  s.turbo = false;
  if (Math.hypot(hd.x, hd.y) > R - 320) { s.tgt = Math.atan2(-hd.y, -hd.x); return; }
  let peligro = 0, cruz = 0, presa = null, dp = 520;   // de cerca (menos de la mitad de la vista) ve también de lado; de lejos, solo al frente
  for (const o of serps) {
    if (o === s || o.muerta) continue;
    const ro = rad(o.m), oh = o.pts[0], dh = Math.hypot(oh.x - hd.x, oh.y - hd.y);
    if (dh > look + o.pts.length * ro * 0.6 + ro) continue;
    for (let i = 0; i < o.pts.length; i += 2) {
      const p = o.pts[i], dx = p.x - hd.x, dy = p.y - hd.y, d = Math.hypot(dx, dy) || 1;
      if (d < look + ro && (dx * c + dy * sn) / d > (d < (look + ro) * 0.5 ? -0.15 : 0.25)) { const w = 1 - d / (look + ro); if (w > peligro) { peligro = w; cruz = c * dy - sn * dx; } }
    }
    if (o.m < s.m * 0.8 && dh < dp) { presa = o; dp = dh; }
  }
  if (peligro > 0) { s.tgt = s.ang + (cruz > 0 ? -1.5 : 1.5) * (peligro > 0.5 ? 1.4 : 1); return; }   // con el peligro encima gira más fuerte
  const vagando = t < s.vaga;   // se rindió con algo: por unos segundos no persigue presas ni comida, solo patrulla
  if (!vagando && presa && s.m > 20 && Math.random() < DIF.caza) {       // intenta cerrarle el paso
    let px = presa.pts[0].x + Math.cos(presa.ang) * 180, py = presa.pts[0].y + Math.sin(presa.ang) * 180;   // dónde estará la presa; nunca se apunta fuera de la arena
    const dd = Math.hypot(px, py), lim = R - 300; if (dd > lim) { px *= lim / dd; py *= lim / dd; }
    s.tgt = Math.atan2(py - hd.y, px - hd.x);
    s.turbo = dp < DIF.turbo && s.m > 30; return;
  }
  if (!vagando) {
    const f = comidaCerca(hd, (450 + r * 4) * DIF.look, t < s.evitaHasta ? s.evita : null);
    if (f) { s.objetivo = f; s.tgt = Math.atan2(f.y - hd.y, f.x - hd.x); return; }
  }
  // nada que comer cerca (o está rindiéndose): patrulla hacia un punto lejano, serpenteando
  if (!s.rumbo || t > s.rumboHasta || (s.rumbo.x - hd.x) ** 2 + (s.rumbo.y - hd.y) ** 2 < 220 * 220) nuevoRumbo(s);
  s.tgt = Math.atan2(s.rumbo.y - hd.y, s.rumbo.x - hd.x) + Math.sin(t * 1.7 + s.h) * 0.35;
}
// Orilla: ANTES de cada paso, un bot que se acerca a la orilla yendo hacia afuera gira hacia el centro. El margen crece con su velocidad (turbo) y con lo mal que gira
// (las serpientes grandes giran peor), así siempre le alcanza para dar la vuelta. Se revisa en cada cuadro, no solo cuando «piensa».
function margenOrilla(s) {
  const r = rad(s.m), v = (s.turbo ? VEL_TURBO : VEL) * DIF.vel, g = GIRO * Math.max(0.45, 1 - r / 60) * DIF.giro;
  return 150 + 2.4 * v / g + r * 2 + v * 0.3;
}
function guardarOrilla(s) {
  const hd = s.pts[0];
  if (Math.hypot(hd.x, hd.y) < R - margenOrilla(s)) return;
  if (hd.x * Math.cos(s.ang) + hd.y * Math.sin(s.ang) <= 0) return;   // ya va hacia adentro
  s.tgt = Math.atan2(-hd.y, -hd.x); s.turbo = false;
}
function revisarVueltas(s) {   // se llama cada cuadro para los bots vivos
  if (!s.bot || s.rot < ROT_VUELTAS) return;
  s.rot = 0; s.vaga = t + azar(3, 5.5); s.evita = s.objetivo; s.evitaHasta = t + 8; s.objetivo = null;
  nuevoRumbo(s); s.prox = 0;   // piensa ya, con el nuevo rumbo
}

// ---------- Entrada ----------
const teclas = {};
let raton = { x: 0, y: 0, activo: false }, joy = null, turboRaton = false, turboBtn = false, turboTecla = false;
function anguloEntrada() {
  const x = (teclas.der ? 1 : 0) - (teclas.izq ? 1 : 0), y = (teclas.abajo ? 1 : 0) - (teclas.arriba ? 1 : 0);
  if (x || y) return Math.atan2(y, x);
  if (joy) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy; return Math.hypot(dx, dy) > 8 ? Math.atan2(dy, dx) : null; }
  if (raton.activo) { const dx = raton.x - W / 2, dy = raton.y - H / 2; return Math.hypot(dx, dy) > 10 ? Math.atan2(dy, dx) : null; }
  return null;
}
const pos = (e) => { const b = lienzo.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
lienzo.addEventListener("pointerdown", (e) => {
  const p = pos(e);
  if (e.pointerType === "mouse") { raton = { ...p, activo: true }; turboRaton = true; return; }
  lienzo.setPointerCapture(e.pointerId); joy = { ox: p.x, oy: p.y, x: p.x, y: p.y };
});
lienzo.addEventListener("pointermove", (e) => {
  const p = pos(e);
  if (e.pointerType === "mouse") raton = { ...p, activo: true }; else if (joy) { joy.x = p.x; joy.y = p.y; }
});
const soltarPuntero = (e) => { if (e.pointerType === "mouse") turboRaton = false; else joy = null; };
lienzo.addEventListener("pointerup", soltarPuntero); lienzo.addEventListener("pointercancel", soltarPuntero);
const mapa = { ArrowLeft: "izq", a: "izq", A: "izq", ArrowRight: "der", d: "der", D: "der", ArrowUp: "arriba", w: "arriba", W: "arriba", ArrowDown: "abajo", s: "abajo", S: "abajo" };
addEventListener("keydown", (e) => {
  if (e.target && e.target.tagName === "INPUT") return;
  if (mapa[e.key]) { teclas[mapa[e.key]] = true; e.preventDefault(); }
  if (e.key === " ") { turboTecla = true; e.preventDefault(); }
});
addEventListener("keyup", (e) => { if (mapa[e.key]) teclas[mapa[e.key]] = false; if (e.key === " ") turboTecla = false; });
addEventListener("blur", () => { for (const k in teclas) teclas[k] = false; joy = null; turboRaton = turboTecla = turboBtn = false; });
const bt = $("turbo");
bt.addEventListener("pointerdown", (e) => { e.preventDefault(); turboBtn = true; });
for (const ev of ["pointerup", "pointerleave", "pointercancel"]) bt.addEventListener(ev, () => { turboBtn = false; });

// ---------- Partida y menús ----------
function crearMundo() {
  aplicarConfig(); mundoCfg = claveCfg();
  serps = []; crearComida();
  for (let i = 0; i < NUM_BOTS; i++) { const b = { nombre: NOMBRES[i % NOMBRES.length] }; aparecerBot(b, true); }
}
function menuBoton() {   // 🎮 · ☰ (Pausa en partida, «Atrás» en el resto; oculto en la vista principal del mapa) · ⚙️ (solo en la vista principal del mapa, en el lugar del ☰)
  const sinMenu = estado === "mapa" && mapaPrincipal;
  document.body.dataset.estado = estado;
  document.body.dataset.vistaMapa = sinMenu ? "principal" : "otra";   // el CSS del HTML deja ver la partida de fondo solo en la vista principal
  $("btn-menu").hidden = sinMenu; $("btn-ajustes").hidden = !sinMenu;
  const t = estado === "jugando" ? "Pausa" : "Atrás";
  $("btn-menu").title = t; $("btn-menu").setAttribute("aria-label", t);
}
const limpiar = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, lienzo.width, lienzo.height); };   // sin partida a la vista: se ve la madera
const mostrar = (id, si) => { $(id).hidden = !si; };
// Punto de aparición del jugador lejos de las demás serpientes (así nadie nace encima de un bot)
function puntoSeguro() {
  let mejor = null, md = -1;
  for (let i = 0; i < 25; i++) {
    const q = puntoArena(600); let d = Infinity;
    for (const s of serps) { if (s.muerta) continue; for (let k = 0; k < s.pts.length; k += 3) { const p = s.pts[k], dd = (p.x - q.x) ** 2 + (p.y - q.y) ** 2; if (dd < d) d = dd; } }
    if (d > 500 * 500) return q;
    if (d > md) { md = d; mejor = q; }
  }
  return mejor;
}
function iniciar(n, r) {   // n = número de nivel; sin n = Juego libre; r = 1, 2 o 3 (sin n) = Partida rápida con esa dificultad
  rapida = n ? null : (r || null); if (rapida) cfg.dif = rapida;
  nivel = n ? nivelDe(n) : null;
  if (mundoCfg !== claveCfg()) crearMundo();   // el nivel trae sus propios bots y su propio mapa
  let nombre;
  if (n) { try { nombre = localStorage.getItem("slither_nombre"); } catch (e) {} nombre = nombre || "Jugador"; }
  else { nombre = ($("nombre").value || "").trim().slice(0, 14) || "Jugador"; try { localStorage.setItem("slither_nombre", nombre); } catch (e) {} }
  pintarRecord(); if (nivel) $("largo").textContent = "Puntos: " + puntaje(M0) + " / " + nivel.meta;
  if (jug) { jug.muerta = true; serps = serps.filter((s) => s !== jug); }
  const q = puntoSeguro();
  jug = crearSerp(q.x, q.y, Math.random() * 6.2832, M0, false, nombre);
  cam.x = q.x; cam.y = q.y;
  estado = "jugando"; pausado = false; t0 = t; maxM = M0; matados = 0; enviados = 0;
  mostrar("inicio", false); mostrar("fin", false); mostrar("rapida", false); mostrar("ajustes", false); mapaNiveles.cerrar(); bt.classList.add("activo"); menuBoton();
}
function enviarPerfil() {
  if (nivel || !PUNTOS_LIBRE) return 0;   // en los niveles los puntos del perfil los da pasar el nivel (victoria), no la masa; el Modo libre no da
  const debe = Math.max(0, Math.floor(maxM / PUNTOS_POR_MASA) - 1) - enviados;
  if (debe <= 0) return 0;
  enviados += debe; encolarPuntos(ID, debe);
  import("../compartido/nube.js").then((m) => m.vaciarPuntos()).catch(() => {});
  return debe;
}
const tiempoTxt = () => { const seg = Math.round(t - t0); return Math.floor(seg / 60) + ":" + String(seg % 60).padStart(2, "0"); };
function botonesFin(enNivel, gano) {   // «Siguiente nivel», «Mapa de niveles» y «Cambiar mapa y bots» según el modo
  const hay = enNivel && gano && nivel.n < TOTAL;
  $("sig").hidden = !hay;
  $("otra").className = "b3d txt " + (hay ? "b-azul" : "grande b-verde");   // el primer botón de la ventana es el más grande
  $("otra").innerHTML = enNivel ? (gano ? '<span class="b-ico">🔄</span>&nbsp;Repetir nivel' : '<span class="b-ico">🔁</span>&nbsp;Reintentar') : '<span class="b-ico">🔄</span>&nbsp;Jugar otra vez';
  $("aMapa").hidden = !(enNivel || rapida);
  $("aMapa").innerHTML = '<span class="b-ico">🗺️</span>&nbsp;Mapa';
  $("aAjustes").hidden = enNivel || !!rapida;
}
function finalizar() {   // el jugador murió
  if (estado !== "jugando") return;
  estado = "fin"; bt.classList.remove("activo");
  const pts = Math.max(0, Math.floor(maxM / PUNTOS_POR_MASA) - 1);
  enviarPerfil();
  $("finTitulo").textContent = "Te chocaron";
  if (nivel) {
    $("finTexto").textContent = "Llegaste a " + puntaje(maxM) + " de los " + nivel.meta + " puntos de la meta · Tiempo: " + tiempoTxt() + " · Serpientes derrotadas: " + matados + ".";
  } else {
    $("finTexto").textContent = "Puntos máximos: " + puntaje(maxM) + " · Tiempo: " + tiempoTxt() +
      " · Serpientes derrotadas: " + matados + (PUNTOS_LIBRE && pts ? " · +" + pts + " puntos para tu perfil (se envían cuando haya internet y hayas entrado con Google)" : "") +
      (puntaje(maxM) >= recordActual() && maxM > M0 ? ". ¡Nuevo récord!" : ".");
  }
  botonesFin(!!nivel, false);
  mostrar("fin", true); menuBoton();
}
function victoria() {   // llegó a la meta del nivel
  const n = nivel.n, primera = n > prog.hecho;
  estado = "fin"; bt.classList.remove("activo");
  jug.muerta = true; serps = serps.filter((s) => s !== jug);
  let pts = 0;
  const monedas = primera ? nivel.monedas : 0;   // monedas solo la PRIMERA vez que se pasa el nivel (15 / 30 / 45 según los bots)
  if (primera) {
    prog.hecho = n; pts = 1; encolarNivel(ID); // 1 punto del portal por nivel pasado por primera vez (ESTANDARES-juegos.md, sección 12). Antes: meta ÷ 40 (de 6 a 50)
    import("../compartido/nube.js").then((m) => m.vaciarPuntos()).catch(() => {});
  }
  prog.max = Math.max(prog.max, Math.min(TOTAL, n + 1));
  guardarProg(); pintarMonedas();
  $("finTitulo").textContent = "🎉 ¡Nivel " + n + " superado!";
  $("finTexto").textContent = "Meta: " + nivel.meta + " puntos · Tiempo: " + tiempoTxt() + " · Serpientes derrotadas: " + matados +
    (pts ? " · 💰 +" + monedas + " monedas · +1 punto para tu perfil (se envía cuando haya internet y hayas entrado con Google)" : " · (nivel repetido: no da monedas ni puntos de perfil)") + (n >= TOTAL ? " · Por ahora es el último nivel creado: pronto vendrán más." : "");
  botonesFin(true, true);
  mostrar("fin", true); menuBoton();
}
// Cada salida de la partida termina en uno de dos sitios: el mapa (menú principal) o la pantalla de Modo libre
function salirPartida() {
  enviarPerfil();
  if (jug) { jug.muerta = true; serps = serps.filter((s) => s !== jug); jug = null; }
  pausado = false; rapida = null; bt.classList.remove("activo");
  for (const id of ["fin", "inicio", "info", "rapida", "ajustes"]) mostrar(id, false);
  mapaNiveles.cerrar();
  limpiar();
}
// MENÚ PRINCIPAL = el mapa (sin pantalla de inicio, secciones 13.1 y 13.2): el país donde va el jugador (México primero) con «▶ Jugar / Continuar» en el centro y,
// DETRÁS, la partida de los bots como si fuera un gameplay. La partida de fondo usa la configuración del nivel al que se jugaría, así «Jugar» no rearma el mundo.
let mapaPrincipal = true;   // ¿el mapa está en su vista principal (el país)? En las vistas internas (🌍 Mapa, 🗂️ Niveles) no se simula ni se dibuja: se ve la madera
function verFondo() { jug = null; pausado = false; nivel = nivelDe(nivelActual()); if (mundoCfg !== claveCfg()) crearMundo(); }
function abrirMapa(n) {   // n = nivel cuyo país se abre (por defecto, el que toca)
  salirPartida(); verFondo();
  estado = "mapa"; mapaPrincipal = true; menuBoton(); pintarMonedas();
  mapaNiveles.abrir(n || nivelActual());
}
const irAlMenu = () => abrirMapa(nivelActual());
function irALibre() {   // MODO LIBRE
  salirPartida(); nivel = null; pintarRecord(); pintarOpciones();
  estado = "inicio"; mostrar("inicio", true); menuBoton();
}
// Aviso corto flotante (el juego no usa alert)
let avisoT = 0;
function aviso(texto) {
  let a = $("aviso-flotante");
  if (!a) {
    a = document.createElement("div"); a.id = "aviso-flotante"; a.setAttribute("role", "status");
    a.style.cssText = "position:fixed;left:50%;bottom:calc(70px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147481000;max-width:calc(100% - 32px);padding:10px 16px;border-radius:14px;background:#1e2025;color:#f1f2f4;border:1px solid #7c5cff;font:700 .9rem system-ui,sans-serif;text-align:center";
    document.body.appendChild(a);
  }
  a.textContent = texto; a.hidden = false;
  clearTimeout(avisoT); avisoT = setTimeout(() => { a.hidden = true; }, 2600);
}
// Pausa estándar (7.5, 13.8). Niveles: Continuar · 🔄 Reiniciar nivel · 📋 Niveles · ⚙️ Ajustes · 🚪 Menú principal. Modo libre: Continuar · ⚙️ Ajustes · «Salir a elegir mapa y bots».
const pausa = crearMenuPausa({
  boton: $("btn-menu"), puedeAbrir: () => estado === "jugando",
  alAbrir: () => { pausado = true; }, alContinuar: () => { pausado = false; },
  extras: () => [
    ...(nivel ? [
      { icono: "🔄", texto: "Reiniciar nivel", clase: "b-azul", ayuda: "Vuelves a empezar este nivel con tus puntos de antes.", alElegir: () => { pausado = false; iniciar(nivel.n); } },
      { icono: "📋", texto: "Niveles", clase: "b-azul", ayuda: "Vas al mapa. Se pierde lo avanzado en este nivel.", alElegir: () => abrirMapa(nivel.n) },
    ] : []),
    { icono: "⚙️", texto: "Ajustes", clase: "b-azul", ayuda: "Música, sonidos, madera y copia de seguridad. La partida sigue en pausa.", alElegir: () => abrirAjustes(true) },
  ],
  get textoSalir() { return nivel || rapida ? "Menú principal" : "Salir a elegir mapa y bots"; },
  ayudaSalir: () => (nivel ? "Se pierde lo avanzado en este nivel." : rapida ? "La partida termina; tu mejor puntaje se guarda en el récord de esta dificultad." : "La partida termina; tu mejor puntaje se guarda en el récord."),
  alSalir: () => (nivel || rapida ? irAlMenu() : irALibre()),
});
// ☰ fuera de una partida = «Atrás»: en una vista interna del mapa vuelve a la principal; en el Modo libre o los resultados, al mapa (en partida lo atiende la pausa)
$("btn-menu").addEventListener("click", () => {
  if (estado === "jugando") return;
  if (estado === "mapa" && !mapaPrincipal) mapaNiveles.principal(); else irAlMenu();
});
$("aAjustes").addEventListener("click", irALibre);

// ---------- Ventanas: ⚡ Partida rápida y ⚙️ Ajustes (sobre el mapa, o desde ☰ Pausa) ----------
function abrirDialogo(id) { mostrar(id, true); const b = $(id).querySelector("button:not(:disabled):not([hidden])"); try { b.focus({ preventScroll: true }); } catch (e) {} }
function abrirRapida() { pintarRapida(); abrirDialogo("rapida"); }
let ajustesDePausa = false, usuarioNube = null, notaT = 0;
function notaAjustes(txt) { const n = $("aj-nota"); n.textContent = txt || ""; n.hidden = !txt; clearTimeout(notaT); if (txt) notaT = setTimeout(() => { n.hidden = true; }, 9000); }
function pintarMadera() { const osc = document.documentElement.classList.contains("oscura"), b = $("a-madera"); b.querySelector(".b-ico").textContent = osc ? "☀️" : "🌙"; b.lastElementChild.textContent = osc ? "Madera clara" : "Madera oscura"; }
function abrirAjustes(dePausa) {
  ajustesDePausa = !!dePausa;
  notaAjustes(""); pintarAjustes(); pintarMadera();
  $("a-salir-sesion").hidden = !usuarioNube;
  $("a-instalar").hidden = true;   // solo se muestra si tiene sentido instalar (no dentro de la app ya instalada)
  import("./instalar-1slither.js").then((m) => { $("a-instalar").hidden = !m.puedeInstalar(); }).catch(() => {});
  abrirDialogo("ajustes");
}
function cerrarAjustes() {   // abierto desde la pausa, al cerrar vuelve la ventana de pausa (la partida sigue detenida)
  if ($("ajustes").hidden) return;
  mostrar("ajustes", false);
  const volver = ajustesDePausa && estado === "jugando"; ajustesDePausa = false;
  if (volver) pausa.abrir();
}
$("btn-ajustes").addEventListener("click", () => abrirAjustes(false));
for (const id of ["rapida", "ajustes"]) {
  $(id).addEventListener("click", (e) => { if (e.target === $(id) || e.target.closest("[data-cerrar]")) { if (id === "ajustes") cerrarAjustes(); else mostrar(id, false); } });
}
addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("ajustes").hidden) { e.preventDefault(); e.stopImmediatePropagation(); cerrarAjustes(); return; }
  if (!$("rapida").hidden) { e.preventDefault(); e.stopImmediatePropagation(); mostrar("rapida", false); }
}, true);
for (const k of [1, 2, 3]) $("r-dif" + k).addEventListener("click", () => {   // 1 😬 Fácil · 2 😐 Normal · 3 😡 Difícil (índices de DIFICULTADES); mapa: el último elegido en el Modo libre
  cfg.dif = k;
  try { localStorage.setItem("slither_config", JSON.stringify(cfg)); } catch (e) {}
  mostrar("rapida", false); iniciar(undefined, k);
});
$("a-instalar").addEventListener("click", async () => {
  try { const m = await import("./instalar-1slither.js"); notaAjustes(await m.instalar()); } catch (e) { notaAjustes("No se pudo abrir la instalación. Inténtalo otra vez."); }
});
$("a-madera").addEventListener("click", () => { import("../compartido/fondo-madera.js").then((m) => { m.alternarMadera(); pintarMadera(); }).catch(() => {}); });
$("a-copia").addEventListener("click", () => {
  import("../compartido/local.js").then((m) => { cerrarAjustes(); m.abrirPanelCopias(); }).catch(() => notaAjustes("Sin conexión: ábrelo con internet una vez para usar la copia de seguridad."));
});
$("a-salir-sesion").addEventListener("click", () => {
  import("../compartido/nube.js").then((m) => m.salir()).then(() => cerrarAjustes()).catch(() => notaAjustes("No se pudo cerrar la sesión."));
});
$("jugar").addEventListener("click", () => iniciar());
$("otra").addEventListener("click", () => iniciar(nivel ? nivel.n : undefined, rapida));
$("sig").addEventListener("click", () => iniciar(nivel.n + 1));
$("aMapa").addEventListener("click", () => (nivel && HAY_MAPA ? irAlMapa(nivel.n) : irAlMenu()));
$("nombre").addEventListener("keydown", (e) => { if (e.key === "Enter") iniciar(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && estado === "jugando") enviarPerfil(); });
addEventListener("pagehide", () => { if (estado === "jugando") enviarPerfil(); });

// ---------- Actualización ----------
function actualizar(dt) {
  t += dt;
  if (jug && !jug.muerta && estado === "jugando") {
    const a = anguloEntrada(); if (a !== null) jug.tgt = a;
    jug.turbo = (turboRaton || turboBtn || turboTecla) && jug.m > M_MIN;
  }
  for (const s of serps) {
    if (s.muerta) { if (s.bot && (s.rea -= dt) <= 0) aparecerBot(s); continue; }
    if (s.bot && t >= s.prox) { pensar(s); s.prox = t + DIF.espera[0] + Math.random() * DIF.espera[1]; }
    if (s.bot) guardarOrilla(s);
    mover(s, dt); comerComida(s); revisarVueltas(s);
  }
  // choques (el primero que choca cae; se revisa con las posiciones ya movidas)
  const caen = serps.filter((s) => !s.muerta && chocó(s));
  for (const s of caen) {
    morirSerp(s);
    if (s !== jug && jug && !jug.muerta) { const c = jug.pts[0], h = s.pts[0]; if (Math.hypot(c.x - h.x, c.y - h.y) < 700) matados++; }
  }
  serps = serps.filter((s) => !s.muerta || s.bot);
  if (pendEsp.length) { const k = pendEsp.findIndex((x) => t >= x); if (k >= 0) { pendEsp.splice(k, 1); ponerEspecial(); } }
  if (t >= tSuelta) { tSuelta = t + 3; sueltas = sueltas.filter((p) => { if (p.comido) return false; if (t > p.vence) { quitar(p); return false; } return true; }); }

  if (estado === "jugando" && jug && !jug.muerta) {
    if (jug.m > maxM) maxM = jug.m;
    if (!nivel && puntaje(maxM) > recordActual()) { if (rapida) prog.rapida[rapida] = puntaje(maxM); else record = puntaje(maxM); pintarRecord(); guardarProg(); }
    $("largo").textContent = "Puntos: " + puntaje(jug.m) + (nivel ? " / " + nivel.meta : rango ? " · Puesto " + rango : "");
    if (nivel && puntaje(jug.m) >= nivel.meta) victoria();
  }
  if (t >= tTabla) {
    tTabla = t + 0.4;
    const l = serps.filter((s) => !s.muerta).map((s) => ({ nombre: s.nombre, m: s.m, yo: s === jug })).sort((a, b) => b.m - a.m);
    tabla = l.slice(0, 8);
    const i = l.findIndex((x) => x.yo); rango = i >= 0 ? i + 1 : 0;
    if (i >= 8) tabla.push(l[i]);
  }
  // cámara: sigue tu cabeza (o a la más larga en los menús)
  let f = jug && !jug.muerta ? jug : null;
  if (!f) for (const s of serps) if (!s.muerta && (!f || s.m > f.m)) f = s;
  if (f) {
    const hd = f.pts[0], zo = (Math.min(W, H) / 620) * Math.max(0.42, 1.05 - (rad(f.m) - 11) * 0.03);
    cam.x += (hd.x - cam.x) * Math.min(1, dt * 8); cam.y += (hd.y - cam.y) * Math.min(1, dt * 8); cam.z += (zo - cam.z) * Math.min(1, dt * 2);
  }
}

// ---------- Dibujo ----------
function dibujarSerp(s, vx0, vx1, vy0, vy1) {
  const r = rad(s.m), n = s.pts.length;
  for (let i = n - 1; i >= 0; i--) {
    const p = s.pts[i];
    if (p.x < vx0 - r || p.x > vx1 + r || p.y < vy0 - r || p.y > vy1 + r) continue;
    if (s.turbo && i % 2 === 0) { ctx.fillStyle = "hsla(" + s.h + ",90%,70%,.22)"; ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.5, 0, 6.2832); ctx.fill(); }
    ctx.fillStyle = "hsl(" + s.h + ",78%," + ((i % 6 < 3 ? 52 : 44) + (s.turbo ? 10 : 0)) + "%)";
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.fill();
  }
  const hd = s.pts[0], c = Math.cos(s.ang), sn = Math.sin(s.ang), e = r * 0.5;
  for (const lado of [-1, 1]) {
    const ex = hd.x + c * r * 0.45 - sn * lado * e, ey = hd.y + sn * r * 0.45 + c * lado * e;
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex, ey, r * 0.33, 0, 6.2832); ctx.fill();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(ex + c * r * 0.12, ey + sn * r * 0.12, r * 0.17, 0, 6.2832); ctx.fill();
  }
  if (r * cam.z > 7) {
    const tam = 13 / cam.z; ctx.font = "700 " + tam + "px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.lineWidth = tam * 0.16; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineJoin = "round";
    ctx.strokeText(s.nombre, hd.x, hd.y - r - 8 / cam.z); ctx.fillStyle = "#fff"; ctx.fillText(s.nombre, hd.x, hd.y - r - 8 / cam.z);
  }
}
function dibujar() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);   // transparente: se ve la madera
  const z = cam.z;
  ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cam.x * z), dpr * (H / 2 - cam.y * z));
  const vx0 = cam.x - W / 2 / z, vx1 = cam.x + W / 2 / z, vy0 = cam.y - H / 2 / z, vy1 = cam.y + H / 2 / z;
  // arena redonda con cuadrícula
  ctx.fillStyle = "#10151f"; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.2832); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.2832); ctx.clip();
  ctx.strokeStyle = "#192233"; ctx.lineWidth = 2; ctx.beginPath();
  const G = 110;
  for (let x = Math.floor(vx0 / G) * G; x <= vx1; x += G) { ctx.moveTo(x, vy0); ctx.lineTo(x, vy1); }
  for (let y = Math.floor(vy0 / G) * G; y <= vy1; y += G) { ctx.moveTo(vx0, y); ctx.lineTo(vx1, y); }
  ctx.stroke(); ctx.restore();
  ctx.strokeStyle = "#ff5c7a"; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(0, 0, R + 7, 0, 6.2832); ctx.stroke();
  // comida
  const cx0 = Math.max(0, Math.floor((vx0 + R) / CAS)), cx1 = Math.min(GW - 1, Math.floor((vx1 + R) / CAS));
  const cy0 = Math.max(0, Math.floor((vy0 + R) / CAS)), cy1 = Math.min(GW - 1, Math.floor((vy1 + R) / CAS));
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) for (const p of casillas[cy * GW + cx]) {
    if (p.vence && t > p.vence - 5 && Math.floor(t * 8) % 2) continue;
    if (p.esp) { // bolita dorada: grande, con brillo que late
      const l = 1 + 0.18 * Math.sin(t * 5 + p.x);
      ctx.fillStyle = "rgba(255,214,64,.28)"; ctx.beginPath(); ctx.arc(p.x, p.y, 24 * l, 0, 6.2832); ctx.fill();
      ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, 6.2832); ctx.fill();
      ctx.fillStyle = "#fff6bf"; ctx.beginPath(); ctx.arc(p.x - 3.5, p.y - 3.5, 4, 0, 6.2832); ctx.fill();
      continue;
    }
    ctx.fillStyle = "hsl(" + p.h + ",90%,62%)"; ctx.beginPath(); ctx.arc(p.x, p.y, 4 + Math.min(8, p.v * 4), 0, 6.2832); ctx.fill();
  }
  // serpientes (las más cortas primero)
  for (const s of serps.filter((q) => !q.muerta).sort((a, b) => a.m - b.m)) dibujarSerp(s, vx0, vx1, vy0, vy1);
  // capa de pantalla
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (nivel && estado === "jugando" && t - t0 < 4) {   // al empezar un nivel: qué hay que hacer
    ctx.globalAlpha = Math.min(1, 4 - (t - t0)); ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(0, H * 0.3, W, 70);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "800 22px system-ui, sans-serif"; ctx.fillText("Nivel " + nivel.n + " · llega a " + nivel.meta + " puntos", W / 2, H * 0.3 + 25);
    ctx.font = "600 14px system-ui, sans-serif"; ctx.fillText("Bots " + NOMBRE_DIF_NIVEL[nivel.dif] + " · mapa " + MAPAS[nivel.mapa].nombre.toLowerCase(), W / 2, H * 0.3 + 52);
    ctx.globalAlpha = 1;
  }
  if (estado === "mapa") return;   // detrás del mapa solo se ve la partida de los bots: sin tabla ni minimapa
  const bx = W - 160, by = 62;
  ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.roundRect(bx - 6, by, 156, 24 + tabla.length * 18, 10); ctx.fill();
  ctx.font = "700 13px system-ui, sans-serif"; ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.fillText("Mejores", bx + 72, by + 13);
  tabla.forEach((f, i) => {
    const y = by + 33 + i * 18;
    ctx.fillStyle = f.yo ? "#ffe066" : "#e6ebff"; ctx.font = (f.yo ? "800 " : "600 ") + "12px system-ui, sans-serif";
    ctx.textAlign = "left"; ctx.fillText((i < 8 ? i + 1 : rango) + ". " + f.nombre.slice(0, 11), bx, y);
    ctx.textAlign = "right"; ctx.fillText(String(puntaje(f.m)), bx + 144, y);
  });
  if (estado === "jugando" && jug && !jug.muerta) {       // minimapa redondo (arriba del botón ⛶)
    const S = 46, mx = W - S - 14, my = H - S - 78, k = S / R;
    ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.beginPath(); ctx.arc(mx, my, S, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#ffe066"; ctx.beginPath(); ctx.arc(mx + jug.pts[0].x * k, my + jug.pts[0].y * k, 3, 0, 6.2832); ctx.fill();
  }
  if (joy) {
    ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 60, 0, 6.2832); ctx.stroke();
    const l = Math.min(60, Math.hypot(joy.x - joy.ox, joy.y - joy.oy)), a = Math.atan2(joy.y - joy.oy, joy.x - joy.ox);
    ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.arc(joy.ox + Math.cos(a) * l, joy.oy + Math.sin(a) * l, 20, 0, 6.2832); ctx.fill();
  }
}

// ---------- Ciclo ----------
let ultimo = 0;
function cuadro(ahora) {
  requestAnimationFrame(cuadro);
  if (!ultimo) ultimo = ahora;
  const dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora;
  if (estado === "inicio" || (estado === "mapa" && !mapaPrincipal)) return;   // pantallas sobre la madera (Modo libre y vistas internas del mapa): no se simula ni se dibuja
  if (!pausado) actualizar(dt);
  dibujar();
}
// ---------- Info (ventana estándar «Cómo se juega»), mapa de niveles y Modo libre ----------
// El mapa (compartido/mapa-niveles.js, solo países: 195 × 20 = 3 900 niveles posibles, hoy solo existe el 1) es el menú principal; el Modo libre y la Partida rápida se abren desde él.
let previoInfo = null;
function abrirInfo() { previoInfo = document.activeElement; mostrar("info", true); try { $("infoVolver").focus({ preventScroll: true }); } catch (e) {} }
function cerrarInfo() { if ($("info").hidden) return; mostrar("info", false); try { if (previoInfo && previoInfo.focus) previoInfo.focus({ preventScroll: true }); } catch (e) {} }
$("infoVolver").addEventListener("click", cerrarInfo);
$("info").addEventListener("click", (e) => { if (e.target === $("info")) cerrarInfo(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("info").hidden) { e.preventDefault(); e.stopImmediatePropagation(); cerrarInfo(); } }, true);
function jugarNivel(n) {
  if (n > TOTAL) { aviso("🚧 Este nivel todavía no existe"); return; }
  iniciar(n);   // iniciar cierra el mapa
}
const mapaNiveles = montarMapa({
  prefijo: ID,
  etapas: crearEtapas({ porEtapa: POR_ETAPA, soloPaises: true }),   // 195 países × 20 niveles = 3 900 (México primero; hoy solo existe el nivel 1)
  unPais: true,        // se abre el país donde va el jugador; 🗺️ Mapa = el mundo y, al tocar un país, sus 20 niveles
  columnas: 4,
  etiquetaContinuar: () => (prog.hecho === 0 ? "▶ Jugar" : "▶ Continuar"),
  botonesExtra: [
    { icono: "⚡", texto: "Partida rápida", clase: "b-oro", fn: abrirRapida },
    { icono: "♾️", texto: "Modo libre", clase: "b-morado", fn: irALibre },
  ],
  progreso: () => ({ max: nivelActual(), hecho: Math.min(prog.hecho, TOTAL) }),
  jugarNivel,
  // el color indica los bots, el número la meta de puntos y la letra el mapa
  infoNivel: (n) => {
    if (n > TOTAL) return { sub: "🚧", clase: "b-gris", aria: "todavía no está creado" };
    const L = nivelDe(n);
    return { sub: abrev(L.meta) + " " + "PMG"[L.mapa], clase: ["b-verde", "b-azul", "b-rojo"][L.dif],
      aria: "bots " + NOMBRE_DIF_NIVEL[L.dif] + ", mapa " + MAPAS[L.mapa].nombre.toLowerCase() + ", meta " + L.meta + " puntos, " + L.monedas + " monedas" };
  },
  leyenda: "Color = bots (verde fáciles · azul normales · rojo difíciles) · número = puntos de meta · P / M / G = tamaño del mapa",
  alInfo: abrirInfo,
  avisoPrincipal: () => "Nivel " + nivelActual() + ": llega a " + nivelDe(nivelActual()).meta + " puntos",
  alCambiarVista: (esPrincipal) => { mapaPrincipal = esPrincipal; menuBoton(); },
});
// ---------- Opciones del Modo libre: dificultad de los bots y tamaño del mapa (elegido b-oro on, resto b-cielo) ----------
const NUM_OPCIONES = { dif: DIFICULTADES.length, mapa: MAPAS.length };
function pintarOpciones() {
  for (const g of ["dif", "mapa"]) for (let i = 0; i < NUM_OPCIONES[g]; i++) { const b = $("op-" + g + i); b.className = "b3d txt " + (cfg[g] === i ? "b-oro on" : "b-cielo"); b.setAttribute("aria-pressed", String(cfg[g] === i)); }
  DIFICULTADES.forEach((d, i) => { const b = $("op-dif" + i); b.title = d.nombre; b.setAttribute("aria-label", "Bots " + d.nombre.toLowerCase()); });
  const M = MAPAS[cfg.mapa], D = DIFICULTADES[cfg.dif];
  $("dif-nombre").textContent = D.emoji + " " + D.nombre + " · " + D.nota;
  $("infoOp").textContent = "Mapa " + M.nombre.toLowerCase() + " con " + M.bots + " bots. En el Modo libre no hay metas ni puntos de perfil.";
  $("libreRecord").textContent = "🏆 Récord: " + Math.round(record);
}
for (const g of ["dif", "mapa"]) for (let i = 0; i < NUM_OPCIONES[g]; i++) $("op-" + g + i).addEventListener("click", () => {
  if (cfg[g] === i) return;
  cfg[g] = i;
  try { localStorage.setItem("slither_config", JSON.stringify(cfg)); } catch (e) {}
  pintarOpciones();   // el mundo se arma al darle a Jugar (iniciar compara la combinación)
});
// ---------- Sesión: «👤 Iniciar sesión» (arriba a la derecha, en el mapa y el Modo libre). Se carga con import() para que el juego funcione sin internet ----------
import("../compartido/nube.js").then((m) => {
  m.alCambiarSesion((u) => {
    usuarioNube = u;
    const b = $("btn-sesion");
    b.textContent = u ? "👤 " + (u.displayName || "Jugador").split(" ")[0].slice(0, 12) : "👤 Iniciar sesión";
    b.title = u ? "Tu sesión de Google (para cerrarla: ⚙️ Ajustes)" : "Iniciar sesión con Google";
    $("a-salir-sesion").hidden = !u;
  });
  $("btn-sesion").addEventListener("click", async () => {
    try { if (usuarioNube) abrirAjustes(false); else await m.entrar(); } catch (e) { console.warn("sesión:", e.code || e.message); }
  });
}).catch(() => { $("btn-sesion").addEventListener("click", () => { const b = $("btn-sesion"); b.textContent = "Sin conexión"; setTimeout(() => { b.textContent = "👤 Iniciar sesión"; }, 2500); }); });
// ---------- Ajustes de sonido (en ⚙️ Ajustes): 🎵 música y 🔊 sonidos. Se guardan en el aparato (slither_ajustes_v1). OJO: Slither todavía NO tiene sonido; cuando se agregue,
// el código de audio debe revisar «ajustes.musica» y «ajustes.sonidos» antes de sonar (y llamar a pintarAjustes() si cambian desde otro sitio). ----------
const CLAVE_AJUSTES = "slither_ajustes_v1";
let ajustes = { musica: true, sonidos: true };
try { const g = JSON.parse(localStorage.getItem(CLAVE_AJUSTES)) || {}; ajustes = { musica: g.musica !== false, sonidos: g.sonidos !== false }; } catch (e) {}
function pintarAjustes() {
  const filas = [["a-musica", "musica", "🎵", "Silenciar música", "Música silenciada (tocar para activar)"], ["a-sonidos", "sonidos", "🔊", "Silenciar sonidos", "Sonidos silenciados (tocar para activar)"]];
  for (const [id, k, ico, textoOn, textoOff] of filas) {
    const b = $(id), on = ajustes[k];
    b.className = "b3d txt " + (on ? "b-azul" : "b-cielo");
    b.querySelector(".b-ico").textContent = on ? ico : "🔇";
    b.lastElementChild.textContent = on ? textoOn : textoOff;
    b.setAttribute("aria-pressed", String(!on));   // pulsado = silenciado
  }
}
for (const [id, k] of [["a-musica", "musica"], ["a-sonidos", "sonidos"]]) $(id).addEventListener("click", () => {
  ajustes[k] = !ajustes[k];
  try { localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(ajustes)); } catch (e) {}
  pintarAjustes();
});
// ---------- Partida rápida: cada dificultad enseña su récord ----------
function pintarRapida() { for (const k of [1, 2, 3]) { $("r-rec" + k).textContent = "🏆 " + (prog.rapida[k] || 0); $("r-dif" + k).setAttribute("aria-label", "Bots " + DIFICULTADES[k].nombre.toLowerCase() + ". " + DIFICULTADES[k].nota + " Récord: " + (prog.rapida[k] || 0)); $("r-dif" + k).title = DIFICULTADES[k].nombre + ": " + DIFICULTADES[k].nota; } }
pintarOpciones(); pintarAjustes(); pintarRapida();
// Arranque: SIN pantalla de inicio. Se ve la portada animada (~1,5 s, del HTML) y debajo ya está el mapa de México, con la partida de los bots detrás.
abrirMapa(nivelActual());
requestAnimationFrame(cuadro);

// ---------- Herramienta de desarrollo: calibración de las metas (no hace nada si la dirección no termina en #calibrar) ----------
// Abre index-1slither.html#calibrar y en la consola:   await __calibrar(50, 12)
// Simula «minutos» de juego por cada combinación de mapa y bots con «pilotos» jugadores automáticos (la IA de los bots, nivel Normal, que
// reaparecen al morir) y mide el PICO de Largo de cada vida. Devuelve la tabla CALIBRACION lista para pegar en niveles-1slither.js. README-1slither.md.
if (location.hash === "#calibrar") {
  const sonda = async (mapa, dif, minutos, pilotos) => {
    const guardado = cfg; cfg = { dif, mapa }; nivel = null; crearMundo();
    const normal = DIFICULTADES[2], real = DIF, picos = [];   // la piloto piensa como un bot Normal
    const nuevo = () => { const q = puntoSeguro(), s = crearSerp(q.x, q.y, Math.random() * 6.2832, M0, false, "piloto"); s.t0 = t; s.pico = M0; s.prox = 0; return s; };
    let pil = Array.from({ length: pilotos }, nuevo);
    const pasos = Math.round(minutos * 60 / 0.016);
    for (let i = 0; i < pasos; i++) {
      for (const s of pil) if (!s.muerta && t >= s.prox) { DIF = normal; pensar(s); DIF = real; s.prox = t + 0.1 + Math.random() * 0.08; }
      actualizar(0.016);
      pil = pil.map((s) => { if (s.m > s.pico) s.pico = s.m; if (!s.muerta) return s; picos.push([puntaje(s.pico), Math.round(t - s.t0)]); return nuevo(); });
      if (i % 3000 === 0) await new Promise((r) => setTimeout(r));
    }
    cfg = guardado; crearMundo();
    return picos;
  };
  window.__sonda = sonda;
  // completa = false (por omisión): mide las 3 dificultades que usan los NIVELES (Fácil, Normal, Difícil) y devuelve CALIBRACION[mapa][3] lista para pegar en niveles-1slither.js.
  // completa = true: mide las 5 (Muy fácil … Demoníaco) y devuelve [mapa][5] (solo hace falta si algún día los niveles usan las 5).
  window.__calibrar = async (minutos = 50, pilotos = 12, completa = false) => {
    const lista = completa ? DIFICULTADES.map((_, d) => d) : DIF_NIVEL;
    const T = MAPAS.map(() => []); let vidas = 0;
    for (let m = 0; m < MAPAS.length; m++) for (let k = 0; k < lista.length; k++) {
      const a = (await sonda(m, lista[k], minutos, pilotos)).map((x) => x[0]).sort((x, y) => x - y); vidas += a.length;
      T[m][k] = Array.from({ length: 19 }, (_, i) => Math.round(a[Math.min(a.length - 1, Math.floor(((i + 1) / 20) * a.length))] / 10) * 10);
      console.log(MAPAS[m].nombre, DIFICULTADES[lista[k]].nombre, a.length + " vidas");
    }
    console.log("vidas medidas:", vidas);
    return JSON.stringify(T);
  };
}
