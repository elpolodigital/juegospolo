// Ruta: bloques/juego-bloques.js
// Bloques de madera: arrastra cada una de las 3 piezas al tablero de 8×8. Cada fila o columna completa se limpia.
// Cada ronda trae piezas que SÍ caben, pero con trampas: poner una en otro hueco válido puede dejar sin sitio a las demás.
// Pierdes cuando ninguna de las piezas que te quedan cabe en el tablero. La lógica y el generador están en logica-bloques.js.
// Zonas: ♾️ Modo libre (5 dificultades) y 🗺️ Niveles fijos (cada nivel tiene un reto: llegar a N puntos o eliminar bloques con candado). Sus reglas están en niveles-bloques.js.
//
// INICIO CON MAPA (ESTANDARES-juegos.md, sección 13, versión del 27 nov 2026; referencia: Buscaminas):
//   SIN pantalla de inicio: al abrir se ve directo el MAPA del país del jugador (México si es nuevo) y ese mapa es el único menú principal (mapa solo de países, 20 niveles por país).
//   Arriba del mapa: 🌍 Mapa · 🗂️ Niveles · ♾️ Modo libre · ℹ️ Info; en el centro del país «▶ Jugar» / «▶ Continuar». ⚙️ Ajustes va en la esquina, en el lugar del ☰ (nunca se ven a la vez).
//   Madera clara/oscura de fondo (el canvas es transparente; el cambio de madera está en ⚙️ Ajustes), 🎮 y ☰ cuadrados, chip de sesión arriba a la derecha, ⛶ abajo a la derecha.
//   Dentro de un nivel: 🗺️ + botón verde con el nombre (los dos abren «¿Salir?»), tres cuadros azules y el fin de nivel «sobre el tablero» (sección 6).
// Guardado (todo en el dispositivo, claves _v1 para que entren en la copia de seguridad de compartido/almacen.js):
//   bloques_partida_v1  partida en curso del Modo libre (se continúa desde la pantalla del Modo libre)
//   bloques_nivel_v1    partida en curso de un nivel (si recargas a la mitad, «Jugar» la continúa; «Salir al mapa» la descarta)
//   bloques_libre_v1    última dificultad elegida en el Modo libre
//   bloques_record_v1   { mejor (Normal), facil, dificil, muyfacil, demoniaco, est: [estrellas del nivel 1, 2…] }: se sincroniza con la cuenta
import { encolarNivel, encolarPuntos, leerCola, guardarCola } from "../compartido/cola-puntos.js";
import { crearEtapas } from "../compartido/etapas-mapa.js";
import { montarMapa } from "../compartido/mapa-niveles.js";
import { crearMenuPausa } from "../compartido/menu-pausa.js";
import { crearCelebracion } from "../compartido/celebracion-estrellas.js";
import { N, FORMAS, cabe, hayLugar, colocar, capas, puntosJugada } from "./logica-bloques.js";
import { DIFICULTADES, ORDEN_DIF, POR_ETAPA, NIVELES_FIJOS, RETOS, nivelFijo, estrellasDe, monedasDe, partidaInfinita, partidaNivel, avanzarRonda, actualizarObj, restantes, cumplido } from "./niveles-bloques.js";

const ID = "bloques", CLAVE_PARTIDA = "bloques_partida_v1", CLAVE_NIVEL = "bloques_nivel_v1", CLAVE_RECORD = "bloques_record_v1", CLAVE_LIBRE = "bloques_libre_v1";
const PUNTOS_LIBRE = false;                      // ESTÁNDAR 7.2: el Modo libre NO da puntos al perfil (solo guarda el récord). true = vuelve a pagar «puntosPor» de cada dificultad (como antes de este cambio)
const MOSTRAR_BORRAR_HISTORIAL = false;          // botón de PRUEBAS en ⚙️ Ajustes (13.8). El juego YA está publicado (no está en EN_DESARROLLO de juegos.js): debe quedar en false. Ponlo en true solo en tu equipo para probar
let reiniciando = false;                         // true mientras se borra el historial: la sincronización con la nube no vuelve a traer lo borrado
const ETAPAS = crearEtapas({ porEtapa: POR_ETAPA, soloPaises: true });   // 195 países (México primero) × 20 niveles = 3 900 lugares; hoy solo existen los de NIVELES_FIJOS (el resto sale con 🚧)
const TOTAL = ETAPAS.total;
const W = 480, H = 720, CELL = 50, BX = 40, BY = 156;       // lienzo y tablero (8 × 50 = 400 px)
const SLOT_Y = 572, SLOT_CY = 640, ESC = 0.52, ELEVAR = 95; // bandeja de piezas; la pieza arrastrada se muestra por encima del dedo
const cv = document.getElementById("lienzo"), ctx = cv.getContext("2d");
const $ = (id) => document.getElementById(id);
const fmt = (x) => Number(x).toLocaleString("es-MX");
const TODOS = new URLSearchParams(location.search).has("todos"); // ?todos abre todos los niveles creados para probar

// ----- Aviso corto flotante (el juego no usa alert ni confirm) -----
let avisoT = 0;
function aviso(texto) {
  let a = $("aviso-flotante");
  if (!a) {
    a = document.createElement("div");
    a.id = "aviso-flotante";
    a.setAttribute("role", "status");
    a.style.cssText = "position:fixed;left:50%;bottom:calc(70px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147481000;max-width:calc(100% - 32px);padding:10px 16px;border-radius:14px;background:#1e2025;color:#f1f2f4;border:1px solid #7c5cff;font:700 .9rem system-ui,sans-serif;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.45)";
    document.body.appendChild(a);
  }
  a.textContent = texto; a.hidden = false;
  clearTimeout(avisoT); avisoT = setTimeout(() => { a.hidden = true; }, 2600);
}

// ----- Partida y récord -----
// Une dos récords (el de este dispositivo y el de la nube): gana el mayor de cada marca y la mayor estrella de cada nivel
const CLAVES_REC = ORDEN_DIF.map((d) => DIFICULTADES[d].clave);
const unirRecord = (a, b) => {
  if (!a && !b) return null;
  a = a || {}; b = b || {};
  const r = {};
  for (const k of CLAVES_REC) { const v = Math.max(Number(a[k]) || 0, Number(b[k]) || 0); if (v) r[k] = v; }
  const n = Math.max(Array.isArray(a.est) ? a.est.length : 0, Array.isArray(b.est) ? b.est.length : 0);
  if (n) { r.est = []; for (let i = 0; i < n; i++) r.est[i] = Math.max((a.est && a.est[i]) | 0, (b.est && b.est[i]) | 0); }
  return r;
};
// Lee una partida guardada. modo «i» (infinito, bloques_partida_v1) o «n» (nivel, bloques_nivel_v1); devuelve null si no hay o no sirve
function cargarPartida(modo) {
  try {
    const o = JSON.parse(localStorage.getItem(modo === "n" ? CLAVE_NIVEL : CLAVE_PARTIDA));
    if (o && Array.isArray(o.tab) && (o.tab.length === N || o.tab.length === 2 * N || o.tab.length === 3 * N) && o.tab.every((v) => Number.isInteger(v) && v >= 0 && v < 256) &&
        Array.isArray(o.pz) && o.pz.length === 3 && o.pz.every((v) => v === null || !!FORMAS[v])) {
      const tab = o.tab.slice(); while (tab.length < 3 * N) tab.push(0); // partidas guardadas antes de los candados (8 números) o antes de los dobles y triples (16)
      const base = { tab, pz: o.pz, pt: o.pt | 0, ro: (o.ro | 0) || 1, env: o.env | 0 };
      if (modo === "n") {
        if (o.m !== "n" || o.v !== 2) return null;
        const L = nivelFijo(o.n | 0, o.sem);
        if (!L) return null;
        const obj = Array.isArray(o.obj) && o.obj.length === N && o.obj.every((v) => Number.isInteger(v) && v >= 0 && v < 256) ? o.obj : null;
        if (L.reto === "candados" && !obj) return null;
        return { ...base, m: "n", n: o.n | 0, sem: L.sem, v: 2, obj, lin: o.lin | 0 };
      }
      if (o.m === "n") return null;                                  // una partida de nivel guardada por la versión anterior en esta clave: ya no se usa aquí
      return { ...base, m: "i", d: DIFICULTADES[o.d] ? o.d : "normal" }; // las de antes de las dificultades cuentan como Normal
    }
  } catch (e) {}
  return null;
}
function leerRecord() { try { return unirRecord(JSON.parse(localStorage.getItem(CLAVE_RECORD)), null); } catch (e) { return null; } }
let S = null;                                      // partida en juego (null hasta que se empieza una)
let REC = leerRecord() || {}, nube = null, vaciar = null, fin = false;
const estrellasDeNivel = (n) => (REC.est && REC.est[n - 1]) | 0;
// Nivel más alto pasado (0 = ninguno). Los niveles se abren en orden, así que todos los anteriores cuentan como pasados
function hechoMax() { const e = REC.est || []; for (let i = e.length - 1; i >= 0; i--) if (e[i] > 0) return i + 1; return 0; }
const desbloqueado = (n) => (TODOS ? n <= NIVELES_FIJOS : n <= hechoMax() + 1);
function nombreNivel(n) { const e = ETAPAS.etapaDe(n); return "Nivel " + e.k + " · " + ETAPAS.nombreEtapa(n); }   // «Nivel 3 · México»
const estrellasTxt = (e) => "★".repeat(e) + "☆".repeat(3 - e);

function guardarPartida() { if (!S || fin) return; try { localStorage.setItem(S.m === "n" ? CLAVE_NIVEL : CLAVE_PARTIDA, JSON.stringify(S)); } catch (e) {} }
const quitarGuardada = (m) => { try { localStorage.removeItem(m === "n" ? CLAVE_NIVEL : CLAVE_PARTIDA); } catch (e) {} };
function guardarRecord() {
  REC = unirRecord(REC, null) || {};
  try { localStorage.setItem(CLAVE_RECORD, JSON.stringify(REC)); } catch (e) {}
  if (nube) nube.guardado();
}
// Puntos de perfil del Modo libre: solo si PUNTOS_LIBRE (por defecto NO, estándar 7.2). Se anotan siempre y se envían en cuanto se puede
function pagar(minimo = 1) { // minimo: junta puntos para no mandar muchos envíos chicos (al terminar siempre se manda todo)
  if (!PUNTOS_LIBRE || !S || S.m !== "i") return;
  const debe = Math.floor(S.pt / DIFICULTADES[S.d].puntosPor) - S.env;
  if (debe >= minimo) { S.env += debe; encolarPuntos(ID, debe); try { if (vaciar) vaciar(); } catch (e) {} }
}
function cierre() { // al terminar, reiniciar o salir: récord y puntos al día
  if (!S || S.m !== "i") return;
  const k = DIFICULTADES[S.d].clave;
  if (S.pt > (REC[k] || 0)) { REC[k] = S.pt; guardarRecord(); }
  pagar();
}
import("../compartido/progreso.js").then((m) => {
  vaciar = m.vaciarPuntos;
  nube = m.conectar(ID, {
    clave: CLAVE_RECORD,
    fusionar: (a, b) => (reiniciando ? null : unirRecord(a, b)),   // se está borrando todo: no se une nada
    alCambiar: (u) => { REC = unirRecord(REC, u) || REC; pintarChip(); mapa.refrescar(); if (pantalla === "libre") pintarLibre(); },
  });
}).catch(() => {});
// Chip de sesión (arriba a la derecha). jugador.js se carga con import() para que el juego abra sin internet
import("../compartido/jugador.js").then(({ alCambiarSesion }) =>
  alCambiarSesion((u) => { const t = u ? (u.displayName || "Jugador") : "Sin sesión"; $("sesion").textContent = t.length > 16 ? t.slice(0, 15) + "…" : t; })
).catch(() => {});

// ----- Sonido sencillo -----
let ac = null;
function sonido(f, d = 0.08, tipo = "triangle", v = 0.05) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d);
  } catch (e) {}
}
// En iPhone el audio solo se activa dentro de un toque o tecla: se despierta en el primero que haya
const despertarAudio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (e) {} };
for (const ev of ["pointerup", "click", "keydown"]) addEventListener(ev, despertarAudio, true);

// ----- Estado de la interfaz -----
let pantalla = "mapa";          // "mapa" | "libre" | "juego" (arranca en el mapa: no hay pantalla de inicio)
let mapaEnPrincipal = true;      // ¿el mapa está en su vista principal (la del país)? Ahí el ☰ no se ve: el mapa ES el menú principal
let arr = null;                  // pieza que se está arrastrando: { i, x, y, id } (x, y en coordenadas del lienzo)
let parts = [], textos = [], flashes = [], dlg = false, pausado = false;
let libreDif = "normal";         // dificultad elegida en el Modo libre
try { const g = JSON.parse(localStorage.getItem(CLAVE_LIBRE)); if (g && DIFICULTADES[g.d]) libreDif = g.d; } catch (e) {}
const guardarLibre = () => { try { localStorage.setItem(CLAVE_LIBRE, JSON.stringify({ d: libreDif })); } catch (e) {} };
const hayMovimiento = () => S.pz.some((id) => id !== null && hayLugar(S.tab, FORMAS[id]));

// ----- Mapa de niveles (estándar 13.4): se ve el país donde vas, con su contorno que se llena de agua; 🗺️ Mapa = el mundo con los países abiertos -----
const mapa = montarMapa({
  prefijo: ID,
  etapas: ETAPAS,
  unPais: true,
  columnas: 4,                                     // los 20 niveles de un país: 4 columnas × 5 filas
  etiquetaContinuar: () => (hechoMax() === 0 ? "▶ Jugar" : "▶ Continuar"),
  botonesExtra: [{ icono: "♾️", texto: "Modo libre", clase: "b-morado", fn: () => mostrar("libre") }],
  alInfo: () => mostrarInfo(),                     // ℹ️ Info: «Cómo se juega»
  alCambiarVista: (esPrincipal) => { mapaEnPrincipal = esPrincipal; pintarBotonMenu(); },
  progreso: () => { const h = hechoMax(); return { hecho: h, max: TODOS ? Math.max(NIVELES_FIJOS, h + 1) : Math.min(TOTAL, h + 1) }; },
  jugarNivel: (n) => jugarNivel(n),
  infoNivel: (n) => {
    const L = nivelFijo(n);
    if (!L) return { sub: "🚧", aria: "todavía no está creado" };
    const e = estrellasDeNivel(n);
    return { sub: e ? estrellasTxt(e) : RETOS[L.reto].icono, aria: e ? e + " de 3 estrellas" : "reto: " + RETOS[L.reto].titulo };
  },
  resumenEstrellas: (desde, hasta) => {            // línea «⭐ 6 / 15» del país (solo cuenta los niveles que ya existen)
    let hay = 0, ganadas = 0;
    for (let n = desde; n <= hasta; n++) if (nivelFijo(n)) { hay++; ganadas += estrellasDeNivel(n); }
    return hay ? "<span>⭐ " + ganadas + " / " + hay * 3 + "</span>" : "";
  },
});
// ----- Monedas (estándar 3) y celebración de estrellas (13.5) -----
// Monedas = lo que pagó cada nivel pasado (monedasDe, 15 a 45, una sola vez): se calcula con los niveles pasados, así se sincroniza solo. Todavía no se gastan en nada.
function totalMonedas() { let t = 0; const e = REC.est || []; for (let i = 0; i < e.length; i++) if (e[i] > 0) t += monedasDe(i + 1); return t; }
function pintarChip(valor) { // valor = número a mostrar mientras las monedas «viajan» al chip; sin valor (o null) = el total real
  const ico = document.createElement("span"); ico.className = "moneda";
  $("monedas").replaceChildren(ico, document.createTextNode(fmt(valor ?? totalMonedas())));
}
function ubicarMonedas() { // arriba a la derecha (bajo la sesión) y, dentro de una partida, a la izquierda del 🗺️ en la barra de arriba
  const chip = $("monedas"), enBarra = pantalla === "juego", destino = enBarra ? $("barra-nivel") : document.querySelector(".hud-der");
  if (chip.parentNode === destino) return;
  if (enBarra) destino.prepend(chip); else destino.appendChild(chip);
}
const cel = crearCelebracion({ mapa, chipMonedas: () => $("monedas"), totalMonedas, pintarMonedas: (v) => pintarChip(v) });   // compartido/celebracion-estrellas.js: totalMonedas() ya incluye las ganadas
// n = nivel cuyo país se abre (por defecto, el que toca); alcanzado = true abre la vista principal de su país (se ve subir el agua)
function abrirMapa(n, alcanzado) { mostrar("mapa"); mapa.abrir(n || Math.min(TOTAL, hechoMax() + 1), alcanzado); }

// ----- Pantallas y ☰ (13.1 y 13.3) -----
function pintarBotonMenu() {
  const enMapa = pantalla === "mapa", sinMenu = enMapa && mapaEnPrincipal;              // vista principal del mapa = lo primero que se ve
  $("btn-menu").hidden = sinMenu;                                                       // ☰ oculto ahí...
  $("btn-ajustes").hidden = !sinMenu;                                                   // ...y ⚙️ ocupa su lugar (nunca los dos a la vez)
  const texto = enMapa ? "Atrás" : pantalla === "juego" && S && S.m === "i" ? "Pausa" : "Volver al menú principal";
  $("btn-menu").innerHTML = '<span class="b-ico">☰</span>';                             // cuadrado, solo icono: el texto va en title y aria-label
  $("btn-menu").title = texto; $("btn-menu").setAttribute("aria-label", texto);
}
function mostrar(nombre) {
  pantalla = nombre;
  if (nombre !== "mapa") mapa.cerrar();
  $("pantalla-libre").hidden = nombre !== "libre";
  $("escena").hidden = nombre !== "juego";
  $("barra-nivel").hidden = nombre !== "juego";
  $("cuadros").hidden = nombre !== "juego";
  if (nombre !== "juego") { ocultarSobre(); arr = null; }
  ubicarMonedas(); pintarBotonMenu();
  if (nombre === "libre") pintarLibre();
  if (nombre === "juego") { pintarNombre(); colocarSobre(); }
}
function pintarNombre() {
  if (!S) return;
  $("nombre-nivel").textContent = S.m === "n" ? nombreNivel(S.n) : "♾️ Modo libre " + DIFICULTADES[S.d].icono;
  $("btn-mapa-juego").hidden = S.m !== "n";                                             // el 🗺️ solo en los niveles (el Modo libre no tiene mapa)
  const t = S.m === "n" ? "Salir al mapa" : "Pausa"; $("barra-juego").title = t; $("barra-juego").setAttribute("aria-label", t);
}
// Los tres cuadros azules: Puntos · Ronda · Reto (nivel) o Récord (Modo libre). Solo se escribe lo que cambió
const cache = {};
function poner3(id, v) { v = String(v); if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } }
function pintarDatos() {
  if (!S) return;
  poner3("d-pts", fmt(S.pt)); poner3("d-ronda", S.ro);
  if (S.m === "n") { const L = nivelFijo(S.n), h = RETOS[L.reto].hud(S, L); poner3("d-rot3", "Reto"); poner3("d-3", h.icono + " " + h.txt); }
  else { poner3("d-rot3", "Récord"); poner3("d-3", fmt(Math.max(REC[DIFICULTADES[S.d].clave] || 0, S.pt))); }
}

// ----- Modo libre (7.2 y 13.7): primero «Dificultad» (5 emojis), nota, récord y ▶ Jugar (y ⏩ Continuar si hay una partida a medias) -----
function pintarLibre() {
  const df = $("dif-fila");
  df.replaceChildren();
  ORDEN_DIF.forEach((id) => {
    const D = DIFICULTADES[id], b = document.createElement("button");
    b.type = "button";
    b.className = "b3d txt " + (id === libreDif ? "b-oro on" : "b-cielo");
    b.innerHTML = '<span class="b-ico">' + D.icono + "</span>";
    b.title = D.nombre; b.setAttribute("aria-label", D.nombre); b.setAttribute("aria-pressed", String(id === libreDif));
    b.addEventListener("click", () => { libreDif = id; guardarLibre(); pintarLibre(); });
    df.appendChild(b);
  });
  const D = DIFICULTADES[libreDif], r = REC[D.clave] || 0;
  $("dif-nombre").textContent = D.icono + " " + D.nombre + " · " + D.nota;
  $("libre-nota").textContent = PUNTOS_LIBRE ? "Los puntos que ganas aquí suman a tu perfil." : "Ganar aquí no da monedas ni puntos al perfil: solo guarda tu récord.";
  $("libre-record").textContent = r ? "🏆 Récord " + D.nombre + " " + D.icono + ": " + fmt(r) : "🏆 Aún sin récord en " + D.nombre + " " + D.icono;
  const g = cargarPartida("i");
  $("btn-libre-continuar").hidden = !g;
  if (g) $("txt-continuar").textContent = "Continuar · " + DIFICULTADES[g.d].icono + " " + fmt(g.pt);
}

// ----- Colocar -----
function celdaDe(f, x, y) { // casilla (esquina superior izquierda) donde caería la pieza arrastrada
  const c = Math.round((x - (f.w * CELL) / 2 - BX) / CELL), r = Math.round((y - ELEVAR - (f.h * CELL) / 2 - BY) / CELL);
  return { r, c, ok: cabe(S.tab, f, r, c) };
}
function nuevaRonda() { // las reglas de cada zona están en avanzarRonda (niveles-bloques.js); aquí solo se avisa de los candados nuevos
  for (const [r, c] of avanzarRonda(S)) textos.push({ x: BX + (c + 0.5) * CELL, y: BY + (r + 0.5) * CELL, t: "🔒", vida: 1.2 });
  pagar(5);
}
function poner(i, f, r, c) {
  const res = colocar(S.tab, f, r, c);
  const ganados = puntosJugada(f, res), faltaAntes = S.obj ? restantes(S) : 0;
  S.tab = res.t; S.pz[i] = null; S.pt += ganados;
  if (S.m === "n") { S.lin += res.lineas; actualizarObj(S); }
  if (res.lineas) {
    flashes.push({ filas: res.filas, cols: res.cols, vida: 0.4 });
    const cel = (rr, cc, color) => { for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28, v = 50 + Math.random() * 120; parts.push({ x: BX + (cc + 0.5) * CELL, y: BY + (rr + 0.5) * CELL, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, vida: 0.6, c: color }); } };
    for (const rr of res.filas) for (let cc = 0; cc < N; cc++) cel(rr, cc);
    for (let cc = 0; cc < N; cc++) if ((res.cols >> cc) & 1) for (let rr = 0; rr < N; rr++) cel(rr, cc);
    for (const [rr, cc] of res.rotos) cel(rr, cc, "#aeb6c0"); // candado roto
    sonido(520 + 120 * Math.min(4, res.lineas), 0.28, "triangle", 0.07);
    if (res.rotos.length) sonido(240, 0.12, "square", 0.06);
  } else sonido(300, 0.08, "square", 0.04);
  textos.push({ x: BX + (c + f.w / 2) * CELL, y: BY + (r + f.h / 2) * CELL, t: "+" + ganados, vida: 0.9 });
  if (S.obj && restantes(S) < faltaAntes) { // se eliminó un bloque con candado del todo
    textos.push({ x: BX + (c + f.w / 2) * CELL, y: BY + (r + f.h / 2) * CELL - 28, t: "🔓", vida: 1.1 });
    setTimeout(() => sonido(780, 0.2, "triangle", 0.06), 120);
  }
  if (S.m === "n" && cumplido(S)) { ganar(); return; }
  if (S.pz.every((x) => x === null)) nuevaRonda();
  else if (!hayMovimiento()) { terminar(); return; }
  guardarPartida();
}

// ----- Fin de nivel / de partida «sobre el tablero» (sección 6) -----
// La ventana (.sobre-tablero de compartido/inmersivo.css) se pone encima del cuadro del tablero y no bloquea nada: «Siguiente nivel ▶» (o el botón principal) va primero y es el más grande.
const boton = (color, attr, txt, grande) => '<button class="b3d txt ' + (grande ? "grande " : "") + color + '" ' + attr + ">" + txt + "</button>";
function mostrarSobre(titulo, cuerpo, principal, otros) {
  $("sobre").innerHTML = '<div class="sobre-texto"><h2>' + titulo + "</h2>" + cuerpo + "</div>" + (principal || "") + '<div class="sobre-fila">' + otros + "</div>";
  $("sobre").hidden = false;
  colocarSobre();
}
function ocultarSobre() { $("sobre").hidden = true; }
function colocarSobre() { // ventana = rectángulo del tablero en pantalla, recortado a la ventana; si casi no se ve, toda la ventana
  const s = $("sobre");
  if (s.hidden) return;
  const r = cv.getBoundingClientRect();
  const kx = r.width / W, ky = r.height / H;
  const izq = Math.max(0, r.left + (BX - 14) * kx), arriba = Math.max(0, r.top + (BY - 14) * ky);
  const der = Math.min(innerWidth, r.left + (BX + N * CELL + 14) * kx), abajo = Math.min(innerHeight, r.top + (BY + N * CELL + 14) * ky);
  const ok = r.width > 0 && der - izq >= 120 && abajo - arriba >= 120;
  s.style.left = ok ? izq + "px" : "0"; s.style.top = ok ? arriba + "px" : "0";
  s.style.width = ok ? der - izq + "px" : "100%"; s.style.height = ok ? abajo - arriba + "px" : "100%";
}
addEventListener("resize", colocarSobre);

function terminar() {
  fin = true; arr = null;
  const inf = S.m === "i", k = inf ? DIFICULTADES[S.d].clave : "";
  const nuevo = inf && S.pt > (REC[k] || 0) && S.pt > 0;
  cierre();
  quitarGuardada(S.m);
  sonido(130, 0.5, "sawtooth", 0.05);
  mostrarSobre("Sin espacio",
    '<p>Ya no cabe ninguna de tus piezas.</p><div class="grande-num">' + fmt(S.pt) + "</div><p>" +
    (inf ? (nuevo ? "¡Nuevo récord! 👑" : "Récord " + DIFICULTADES[S.d].nombre + ": " + fmt(REC[k] || 0)) : RETOS[nivelFijo(S.n).reto].falta(S, nivelFijo(S.n))) + "</p>",
    boton("b-verde", "data-rep", inf ? "Jugar de nuevo" : "Reintentar", true),
    inf ? boton("b-cielo", "data-libre", "⚙️ Cambiar dificultad") : boton("b-cielo", "data-mapa", "🗺️ Mapa"));
  pintarBotonMenu();
}
function ganar() { // meta del nivel fijo cumplida: ya NO hay panel de victoria (como en Deslizante): celebración de estrellas → el mapa con «Continuar»
  fin = true; arr = null;
  const e = estrellasDe(S.n, S.ro), antes = estrellasDeNivel(S.n), n = S.n;
  if (e > antes) { REC.est = REC.est || []; for (let i = 0; i < n; i++) REC.est[i] = REC.est[i] | 0; REC.est[n - 1] = e; guardarRecord(); }
  const monedas = antes ? 0 : monedasDe(n);                                         // monedas y punto de perfil: solo la primera vez que se pasa el nivel
  if (!antes) { encolarNivel(ID); try { if (vaciar) vaciar(); } catch (err) {} }    // ESTÁNDAR 12: 1 punto de perfil
  quitarGuardada("n");
  sonido(660, 0.25, "triangle", 0.07); setTimeout(() => sonido(880, 0.3, "triangle", 0.07), 160);
  pintarBotonMenu();
  cel.celebrar({ estrellas: e, monedas, abrirMapa: () => abrirMapa(n, true) });
}
$("sobre").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.rep !== undefined) reiniciar();
  else if (d.mapa !== undefined) abrirMapa();
  else if (d.libre !== undefined) mostrar("libre");
});

// ----- Empezar, continuar y reiniciar -----
function empezar(P, intro = false) { // empieza (o continúa) una partida; guarda antes el récord y los puntos de la que había. intro: cartel del reto (niveles fijos)
  cierre(); cel.quitar(); cel.quitarTexto();   // si venías de una celebración, el texto «N estrellas» desaparece al instante
  S = P; fin = false; arr = null; parts = []; textos = []; flashes = []; pausado = false;
  ocultarSobre(); pintarNombre(); pintarBotonMenu(); pintarDatos();
  if (S.pz.every((x) => x === null)) nuevaRonda();
  if (!hayMovimiento()) { terminar(); return; }
  guardarPartida();
  if (intro && S.m === "n") cartelNivel();
}
const reiniciar = () => empezar(S.m === "n" ? partidaNivel(S.n) : partidaInfinita(S.d));   // «Repetir» / «Reintentar»: directo, sin cartel
function jugarNivel(n) { // n = número de nivel (1 a 3 900). Si había una partida de ese mismo nivel a medias (recargaste la página), la continúa
  if (!(n >= 1 && n <= TOTAL)) return;
  if (!nivelFijo(n)) { aviso("🚧 Los niveles todavía no están creados"); return; }
  if (!desbloqueado(n)) return;
  const g = cargarPartida("n");
  mostrar("juego");
  if (g && g.n === n) empezar(g); else empezar(partidaNivel(n), true);
}
function jugarLibre(continuar) {
  const g = continuar ? cargarPartida("i") : null;
  mostrar("juego");
  empezar(g || partidaInfinita(libreDif));
}

// ----- Ventana de cartel y de Ajustes (mismo estilo que la pausa: .pausa-fondo + .pausa-panel; sin confirm()) -----
let ventanaAbierta = null;
function abrirVentana({ titulo, html = "", botones, alCerrar }) {
  if (ventanaAbierta) return ventanaAbierta;
  dlg = true;
  const foco = document.activeElement;
  const el = (tag, clase, texto) => { const x = document.createElement(tag); if (clase) x.className = clase; if (texto != null) x.textContent = texto; return x; };
  const fondo = el("div", "pausa-fondo");
  fondo.setAttribute("role", "dialog"); fondo.setAttribute("aria-modal", "true"); fondo.setAttribute("aria-label", titulo);
  const panel = el("div", "pausa-panel aj-panel");
  const cuerpo = el("div", "cuerpo"); cuerpo.innerHTML = html;
  const msg = el("p", "aj-nota"); msg.setAttribute("role", "status"); msg.hidden = true;
  const lista = el("div", "pausa-opciones");
  let ocupado = false;
  const v = {
    decir: (t) => { msg.textContent = t; msg.hidden = !t; },
    ocupar: (x) => { ocupado = x; for (const b of lista.querySelectorAll("button")) b.disabled = x; },
    cerrar() {
      fondo.remove(); removeEventListener("keydown", tecla, true); ventanaAbierta = null; dlg = false;
      try { if (foco && foco.focus) foco.focus({ preventScroll: true }); } catch (e) {}
      if (alCerrar) alCerrar();
    },
  };
  const tecla = (e) => { if (e.key === "Escape" && !ocupado) { e.preventDefault(); e.stopImmediatePropagation(); v.cerrar(); } };   // en captura: la pausa no debe abrirse encima
  addEventListener("keydown", tecla, true);
  fondo.addEventListener("click", (e) => { if (e.target === fondo && !ocupado) v.cerrar(); });
  for (const b of botones) {
    const x = el("button", "b3d txt " + (b.clase || "b-cielo")); x.type = "button";
    if (b.icono) x.append(el("span", "b-ico", b.icono));
    x.append(el("span", "", b.texto));
    x.addEventListener("click", () => { if (ocupado) return; if (b.cerrar !== false) v.cerrar(); if (b.fn) b.fn(v, x); });
    lista.appendChild(x);
  }
  panel.append(el("h2", "", titulo), cuerpo, msg, lista);
  fondo.appendChild(panel);
  document.body.appendChild(fondo);
  try { lista.querySelector("button").focus({ preventScroll: true }); } catch (e) {}
  return (ventanaAbierta = v);
}
function cartelNivel() { // instrucciones del reto antes de jugar el nivel
  const L = nivelFijo(S.n), R = RETOS[L.reto];
  abrirVentana({ titulo: nombreNivel(S.n), html: '<p class="reto">' + R.icono + " <b>" + R.titulo + "</b></p>" + R.texto(L), botones: [{ icono: "▶", texto: "¡Jugar!", clase: "b-verde" }] });
}

// ----- Pausa y «¿Salir?» (13.6 y 7.5; menú-pausa.js) -----
// Niveles: «Seguir jugando» · «Salir al mapa» (lo avanzado en ese nivel se pierde). Modo libre: «Seguir jugando» · «Salir a elegir dificultad» (la partida queda guardada).
const alAbrirPausa = () => { pausado = true; arr = null; };
const alSeguir = () => { pausado = false; };
const pausaSalir = crearMenuPausa({
  titulo: "¿Salir?",
  textoContinuar: "Seguir jugando",
  textoSalir: "Salir al mapa",
  ayudaSalir: "Se pierde lo avanzado en este nivel.",
  extras: () => [{ icono: "⚙️", texto: "Ajustes", clase: "b-cielo", alElegir: () => abrirAjustes({ alCerrar: () => pausaSalir.abrir() }) }],   // el ☰ está a la vista: Ajustes va aquí dentro
  puedeAbrir: () => pantalla === "juego" && !!S && S.m === "n" && !fin && !dlg,
  alAbrir: alAbrirPausa,
  alContinuar: alSeguir,
  alSalir: () => { pausado = false; quitarGuardada("n"); abrirMapa(); },
});
const pausaLibre = crearMenuPausa({
  titulo: "Pausa",
  textoContinuar: "Seguir jugando",
  textoSalir: "Salir a elegir dificultad",
  ayudaSalir: "Tu partida queda guardada: la continúas desde el Modo libre.",
  extras: () => [{ icono: "⚙️", texto: "Ajustes", clase: "b-cielo", alElegir: () => abrirAjustes({ alCerrar: () => pausaLibre.abrir() }) }],
  puedeAbrir: () => pantalla === "juego" && !!S && S.m === "i" && !fin && !dlg,
  alAbrir: alAbrirPausa,
  alContinuar: alSeguir,
  alSalir: () => { pausado = false; cierre(); guardarPartida(); mostrar("libre"); },
});
function abrirSalida() { // botón verde del nombre, 🗺️ y ☰ dentro de una partida
  if (dlg || !S) return;
  if (fin) { if (S.m === "n") abrirMapa(); else mostrar("libre"); return; }     // la partida ya terminó: no hay nada que perder
  (S.m === "n" ? pausaSalir : pausaLibre).abrir();
}
$("barra-juego").addEventListener("click", abrirSalida);
$("btn-mapa-juego").addEventListener("click", abrirSalida);
$("btn-menu").addEventListener("click", () => {
  if (pantalla === "mapa" && !mapaEnPrincipal) mapa.principal();                // vistas internas del mapa: «Atrás» sube al país
  else if (pantalla === "juego") abrirSalida();
  else abrirMapa();                                                             // opciones del Modo libre: «Volver al menú principal» = el mapa
});

// ----- Modo libre: Esc vuelve al mapa (en el mapa lo maneja el propio mapa; en una partida, el menú de pausa) -----
addEventListener("keydown", (e) => { if (e.key === "Escape" && pantalla === "libre" && !dlg) { e.preventDefault(); abrirMapa(); } });
$("btn-libre-jugar").addEventListener("click", () => jugarLibre(false));
$("btn-libre-continuar").addEventListener("click", () => jugarLibre(true));

// ----- ⚙️ Ajustes (13.8): 💾 Copia de seguridad · 🗑️ Borrar historial (solo pruebas) · Cerrar -----
// BORRAR TODO EL HISTORIAL (temporal: ver MOSTRAR_BORRAR_HISTORIAL). Borra en este dispositivo el récord, las estrellas, las partidas y la dificultad elegida, quita de la cola los puntos
// pendientes de este juego y, con sesión, deja vacío el progreso de la cuenta. NO toca los puntos que el perfil del portal ya recibió.
// Devuelve true (también se borró en la cuenta), false (no se pudo borrar en la cuenta) o null (no había sesión).
async function borrarHistorial() {
  reiniciando = true;
  REC = {}; S = null;
  try { for (const k of [CLAVE_RECORD, CLAVE_PARTIDA, CLAVE_NIVEL, CLAVE_LIBRE]) localStorage.removeItem(k); } catch (e) {}
  try { guardarCola(leerCola().filter((e) => e.j !== ID)); } catch (e) {}
  try {
    const { auth, db } = await import("../compartido/firebase.js");
    if (!auth || !auth.currentUser || !db) return null;
    const { doc, setDoc, serverTimestamp } = await import("https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js");
    const ref = doc(db, "progreso", auth.currentUser.uid, "juegos", ID);
    await Promise.race([setDoc(ref, { datos: JSON.stringify({}), actualizado: serverTimestamp() }), new Promise((_, no) => setTimeout(() => no(new Error("lento")), 8000))]);
    return true;
  } catch (e) { console.warn("borrar historial (nube):", e.code || e.message); return false; }
}
function abrirAjustes({ alCerrar } = {}) { // desde el ⚙️ de la esquina (vista principal del mapa) o desde ☰ → Ajustes dentro de una partida (al cerrar vuelve la pausa)
  const oscura = () => document.documentElement.classList.contains("oscura");
  const botones = [
    { icono: oscura() ? "☀️" : "🌙", texto: oscura() ? "Madera clara" : "Madera oscura", clase: "b-oro", cerrar: false, fn: (v, x) =>
      import("../compartido/fondo-madera.js").then((m) => { m.alternarMadera(); x.firstChild.textContent = oscura() ? "☀️" : "🌙"; x.lastChild.textContent = oscura() ? "Madera clara" : "Madera oscura"; }).catch(() => {}) },
    { icono: "💾", texto: "Copia de seguridad", clase: "b-oro", fn: () => import("../compartido/almacen.js").then((m) => m.abrirPanelCopias()).catch(() => aviso("No se pudo abrir la copia de seguridad.")) },
  ];
  if (MOSTRAR_BORRAR_HISTORIAL) {
    const TXT = "Borrar todo el historial y reiniciar";
    botones.push({ icono: "🗑️", texto: TXT, clase: "b-rojo", cerrar: false, fn: async (v, x) => {
      if (!x.dataset.seguro) {                       // primer toque: pide confirmar (sin confirm())
        x.dataset.seguro = "1"; x.lastChild.textContent = "¿Seguro? Toca otra vez para borrar TODO";
        v.decir("Se borran el récord, las estrellas de los niveles y las partidas (en este dispositivo y en tu cuenta). Es solo para pruebas.");
        setTimeout(() => { delete x.dataset.seguro; x.lastChild.textContent = TXT; }, 5000);
        return;
      }
      v.ocupar(true); v.decir("Borrando…");
      const enNube = await borrarHistorial();
      v.decir(enNube === false ? "Se borró en este dispositivo, pero no se pudo borrar en tu cuenta: al iniciar sesión se volverá a bajar. Reinténtalo con internet." : "✅ Listo. Reiniciando el juego…");
      setTimeout(() => location.reload(), enNube === false ? 3500 : 900);
    } });
  }
  botones.push({ texto: "Cerrar", clase: "b-cielo" });
  abrirVentana({ titulo: "⚙️ Ajustes", botones, alCerrar });
}
// ℹ️ Info (botón del mapa): «Cómo se juega»
function mostrarInfo() {
  abrirVentana({
    titulo: "ℹ️ Cómo se juega",
    html: "<p>Arrastra cada una de las 3 piezas al tablero de 8×8 (no se giran). Cada fila o columna completa se limpia y da puntos; varias a la vez dan mucho más.</p>" +
      "<p>Cada ronda trae piezas que sí caben, pero con trampas: dónde las pongas importa. Pierdes cuando ninguna pieza cabe.</p>" +
      "<p>Los bloques con candado 🔒 piden completar su línea 1, 2 o 3 veces (según sus capas) antes de desaparecer.</p>" +
      "<p>Cada nivel tiene un reto: llegar a cierta cantidad de puntos o eliminar los bloques marcados con candado. Cada país tiene 20 niveles y se abren en orden.</p>" +
      "<p>Las monedas (de 15 a 45) y el punto del perfil se dan solo la primera vez que pasas un nivel. Las estrellas dependen de las rondas que uses: 3 si llegas al par. El Modo libre no da monedas ni puntos: solo guarda tu récord.</p>",
    botones: [{ icono: "👍", texto: "Entendido", clase: "b-verde" }],
  });
}
$("btn-ajustes").addEventListener("click", () => abrirAjustes());   // ⚙️ de la esquina (solo se ve en la vista principal del mapa)

// ----- Entrada: arrastrar piezas -----
const aLienzo = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height }; };
cv.addEventListener("contextmenu", (e) => e.preventDefault());
cv.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (!S || fin || dlg || pausado || arr) return;
  const p = aLienzo(e);
  if (p.y < SLOT_Y - 24) return;
  const i = Math.min(2, Math.max(0, Math.floor(p.x / (W / 3))));
  if (S.pz[i] === null) return;
  arr = { i, x: p.x, y: p.y, id: e.pointerId };
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  sonido(420, 0.05, "square", 0.02);
});
cv.addEventListener("pointermove", (e) => {
  if (!arr || e.pointerId !== arr.id) return;
  const p = aLienzo(e); arr.x = p.x; arr.y = p.y;
});
function soltar(e) {
  if (!arr || e.pointerId !== arr.id) return;
  const i = arr.i, f = FORMAS[S.pz[i]], d = celdaDe(f, arr.x, arr.y);
  arr = null;
  if (d.ok) poner(i, f, d.r, d.c); else sonido(160, 0.1, "square", 0.03);
}
cv.addEventListener("pointerup", soltar);
cv.addEventListener("pointercancel", () => { arr = null; });
addEventListener("pagehide", () => { cierre(); guardarPartida(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { cierre(); guardarPartida(); } });

// ----- Dibujo (el canvas es TRANSPARENTE: la madera clara u oscura de fondo la pone compartido/fondo-madera.js) -----
function rr(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function bloque(x, y, s, a = 1) {
  ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(x, y, x, y + s);
  g.addColorStop(0, "#f6da95"); g.addColorStop(1, "#e0af55");
  ctx.fillStyle = "rgba(90,50,15,.45)"; rr(x + 1, y + 2, s - 2, s - 2, s * 0.09); ctx.fill(); // sombra
  ctx.fillStyle = g; rr(x + 1, y + 1, s - 3, s - 3, s * 0.09); ctx.fill();
  ctx.strokeStyle = "rgba(255,246,214,.75)"; ctx.lineWidth = Math.max(1, s * 0.04); rr(x + 2, y + 2, s - 5, s - 5, s * 0.07); ctx.stroke();
  ctx.strokeStyle = "rgba(160,100,40,.28)"; ctx.lineWidth = 1;
  for (const k of [0.3, 0.55, 0.78]) { ctx.beginPath(); ctx.moveTo(x + s * 0.12, y + s * k); ctx.lineTo(x + s * 0.88, y + s * k + 1); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
// Colores por número de capas: 1 = hierro gris, 2 = acero azul, 3 = hierro morado. Además se dibujan tantos puntitos abajo como capas (para distinguirlos sin depender del color)
const CAPAS = { 1: ["#b4bcc6", "#6f7883", "#3f464e", "#2b2f35"], 2: ["#a9cdf2", "#4f7fb8", "#1f4068", "#17304d"], 3: ["#d2b0f5", "#7a4bb3", "#38195f", "#2a1247"] };
function bloqueCandado(x, y, s, k = 1) { // bloque de hierro con candado: pierde una capa cada vez que se completa su línea
  const [c1, c2, borde, oscuro] = CAPAS[k] || CAPAS[1];
  const g = ctx.createLinearGradient(x, y, x, y + s);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = "rgba(40,45,52,.55)"; rr(x + 1, y + 2, s - 2, s - 2, s * 0.09); ctx.fill();
  ctx.fillStyle = g; rr(x + 1, y + 1, s - 3, s - 3, s * 0.09); ctx.fill();
  ctx.strokeStyle = borde; ctx.lineWidth = Math.max(2, s * (0.05 + 0.015 * k)); rr(x + 3, y + 3, s - 7, s - 7, s * 0.07); ctx.stroke();
  const cx = x + s / 2 - 1, cy = y + s / 2 + (k > 1 ? 0 : 2);
  ctx.strokeStyle = oscuro; ctx.lineWidth = s * 0.075; ctx.beginPath(); ctx.arc(cx, cy - s * 0.07, s * 0.135, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = oscuro; rr(cx - s * 0.2, cy - s * 0.06, s * 0.4, s * 0.3, s * 0.05); ctx.fill();
  ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(cx, cy + s * 0.06, s * 0.04, 0, 6.2832); ctx.fill(); ctx.fillRect(cx - s * 0.015, cy + s * 0.06, s * 0.03, s * 0.09);
  if (k > 1) for (let i = 0; i < k; i++) { ctx.fillStyle = oscuro; ctx.beginPath(); ctx.arc(x + s / 2 - 1 + (i - (k - 1) / 2) * s * 0.17, y + s - s * 0.13, s * 0.055, 0, 6.2832); ctx.fill(); ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(x + s / 2 - 1 + (i - (k - 1) / 2) * s * 0.17, y + s - s * 0.13, s * 0.03, 0, 6.2832); ctx.fill(); }
}
function marcaObjetivo(x, y, s) { // aro rojo: este bloque hay que eliminarlo del todo (también cuando ya no le quedan candados)
  ctx.strokeStyle = "#ff4d2e"; ctx.lineWidth = Math.max(2, s * 0.06); rr(x + 1.5, y + 1.5, s - 4, s - 4, s * 0.1); ctx.stroke();
  ctx.fillStyle = "#ff4d2e"; ctx.beginPath(); ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + s * 0.3, y + 2); ctx.lineTo(x + 2, y + s * 0.3); ctx.closePath(); ctx.fill();
}
function forma(f, x0, y0, s, a = 1) { for (const [r, c] of f.celdas) bloque(x0 + c * s, y0 + r * s, s, a); }
function texto(t, x, y, tam, color) { ctx.font = "800 " + tam + "px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(60,30,10,.85)"; ctx.strokeText(t, x, y); ctx.fillStyle = color; ctx.fillText(t, x, y); }

function dibujar() {
  ctx.clearRect(0, 0, W, H);                       // transparente: se ve la madera de fondo
  // tablero
  ctx.fillStyle = "#8a5226"; rr(BX - 14, BY - 14, N * CELL + 28, N * CELL + 28, 16); ctx.fill();
  ctx.fillStyle = "#d39a52"; rr(BX - 11, BY - 11, N * CELL + 22, N * CELL + 22, 14); ctx.fill();
  ctx.fillStyle = "#3e2414"; rr(BX - 6, BY - 6, N * CELL + 12, N * CELL + 12, 10); ctx.fill();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if ((S.tab[r] >> c) & 1) {
      const k = capas(S.tab, r, c);
      if (k) bloqueCandado(BX + c * CELL, BY + r * CELL, CELL, k); else bloque(BX + c * CELL, BY + r * CELL, CELL);
      if (S.obj && ((S.obj[r] >> c) & 1)) marcaObjetivo(BX + c * CELL, BY + r * CELL, CELL);
    }
    else { ctx.fillStyle = "#4a2a18"; rr(BX + c * CELL + 1, BY + r * CELL + 1, CELL - 2, CELL - 2, 5); ctx.fill(); }
  }
  for (const fl of flashes) { ctx.globalAlpha = Math.min(1, fl.vida * 2.5); ctx.fillStyle = "#fff6c8"; for (const r of fl.filas) ctx.fillRect(BX, BY + r * CELL, N * CELL, CELL); for (let c = 0; c < N; c++) if ((fl.cols >> c) & 1) ctx.fillRect(BX + c * CELL, BY, CELL, N * CELL); }
  ctx.globalAlpha = 1;
  // sombra de dónde caería la pieza (y las líneas que limpiaría)
  if (arr) {
    const f = FORMAS[S.pz[arr.i]], d = celdaDe(f, arr.x, arr.y);
    if (d.ok) {
      const res = colocar(S.tab, f, d.r, d.c);
      ctx.fillStyle = "rgba(255,236,140,.32)";
      for (const r of res.filas) ctx.fillRect(BX, BY + r * CELL, N * CELL, CELL);
      for (let c = 0; c < N; c++) if ((res.cols >> c) & 1) ctx.fillRect(BX + c * CELL, BY, CELL, N * CELL);
      for (const [r, c] of f.celdas) bloque(BX + (d.c + c) * CELL, BY + (d.r + r) * CELL, CELL, 0.55);
    }
  }
  // bandeja: una tabla oscura (así las piezas claras se ven sobre madera clara y oscura); las piezas que ya no caben se ven apagadas
  ctx.fillStyle = "#8a5226"; rr(BX - 14, SLOT_Y - 10, N * CELL + 28, 150, 16); ctx.fill();
  ctx.fillStyle = "#3e2414"; rr(BX - 8, SLOT_Y - 4, N * CELL + 16, 138, 11); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const id = S.pz[i]; if (id === null || (arr && arr.i === i)) continue;
    const f = FORMAS[id], s = CELL * ESC, cx = (W / 6) * (2 * i + 1);
    forma(f, cx - (f.w * s) / 2, SLOT_CY - (f.h * s) / 2, s, hayLugar(S.tab, f) ? 1 : 0.35);
  }
  if (arr) { const f = FORMAS[S.pz[arr.i]]; forma(f, arr.x - (f.w * CELL) / 2, arr.y - ELEVAR - (f.h * CELL) / 2, CELL, 0.96); }
  // efectos
  for (const q of parts) { ctx.globalAlpha = Math.max(0, q.vida * 1.6); ctx.fillStyle = q.c || "#f2c765"; ctx.fillRect(q.x - 3, q.y - 3, 6, 6); }
  ctx.globalAlpha = 1;
  for (const t of textos) { ctx.globalAlpha = Math.min(1, t.vida * 2); texto(t.t, t.x, t.y, 26, "#fff4d6"); }
  ctx.globalAlpha = 1;
}
function actualizar(dt) {
  for (const q of parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 300 * dt; q.vida -= dt; }
  parts = parts.filter((q) => q.vida > 0);
  for (const t of textos) { t.y -= 34 * dt; t.vida -= dt; }
  textos = textos.filter((t) => t.vida > 0);
  for (const f of flashes) f.vida -= dt;
  flashes = flashes.filter((f) => f.vida > 0);
}
let ultimo = performance.now();
function bucle(t) {
  const dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t;
  if (pantalla === "juego" && S) { actualizar(dt); dibujar(); pintarDatos(); }   // fuera de una partida no se dibuja nada
  requestAnimationFrame(bucle);
}

// ----- Arranque -----
pintarChip();
abrirMapa();   // lo primero que se ve: el país donde va el jugador (México si es nuevo), con «▶ Jugar» o «▶ Continuar» en el centro
requestAnimationFrame(bucle);
