// Ruta: burbujas/juego-burbujas.js
// Juego «Burbujas» (estilo Bubble Shooter). Las REGLAS (rejilla, tiros, especiales, niveles del mapa y dificultades del Modo libre) viven en
// logica-burbujas.js, que también usa el bot de backtracking (bot-burbujas.mjs). Aquí están la pantalla, el sonido, el menú y el progreso.
//
// INICIO CON MAPA, SIN PANTALLA DE INICIO (ESTANDARES-juegos.md, sección 13; referencia: buscaminas/juego-buscaminas.js): al abrir se ve directo el MAPA del país
// del jugador (México si es nuevo), que es el único menú principal (compartido/mapa-niveles.js, un país a la vez): «▶ Jugar / ▶ Continuar» en el centro y arriba
// 🌍 Mapa · 🗂️ Niveles · ♾️ Modo libre · ℹ️ Info. ⚙️ Ajustes está en la esquina de arriba a la izquierda (ocupa el lugar del ☰ en la vista principal) y dentro de las pausas.
// Niveles: mapa solo de países (sección A-bis), 195 países × 20 = 3 900 niveles, con el reparto de dificultad estándar (sección 8).
// Burbujas no tiene monedas ni estrellas (todavía): no lleva chip de monedas ni celebración de estrellas.
// Puntos del portal (sección 12): exactamente 1 por nivel pasado por primera vez (encolarNivel). El Modo libre no da puntos al perfil.

import {
  R, COLS, ALTO, ANCHO, RH, LIMITE_FILA, TIRADOR, MIN_GRADOS, PIEDRA, DIFICULTADES_LIBRE,
  posX, posY, nivelFijo, nivelLibre, sacarDeCola, cambiarCola, nuevoDisparo, pasoDisparo, chocaConTablero, resolverTiro, puntosDeTiro,
} from "./logica-burbujas.js";
import { encolarNivel, leerCola, guardarCola } from "../compartido/cola-puntos.js";
import { crearMenuPausa } from "../compartido/menu-pausa.js";
import { crearEtapas } from "../compartido/etapas-mapa.js";
import { montarMapa } from "../compartido/mapa-niveles.js";
import { dificultadDeNivel } from "../compartido/dificultad-niveles.js";

const ID = "burbujas";

// ---------- AJUSTES ----------
const MOSTRAR_BORRAR_HISTORIAL = true;   // botón «🗑️ Borrar todo el historial» en ⚙️ Ajustes. SOLO PARA PRUEBAS: ponlo en false ANTES de publicar el juego
                                         // (si no, quien lo use puede reiniciar sus niveles y volver a ganar el punto del portal en cada uno)
const POR_ETAPA = 20;                    // niveles por país
const ETAPAS = crearEtapas({ porEtapa: POR_ETAPA, soloPaises: true });   // mapa solo de países: 195 × 20 = 3 900 niveles
const TOTAL = ETAPAS.total;
const NOMBRE_DIF = { facil: "Fácil", normal: "Normal", dificil: "Difícil" };

const COLORES = [                // [luz, base, sombra]
  ["#ff9fb8", "#ff4f7b", "#b8184a"],
  ["#ffe98a", "#ffc20e", "#b88400"],
  ["#a5f0a0", "#3fcf5a", "#16883a"],
  ["#9fd8ff", "#2f9bff", "#1658b8"],
  ["#d9b0ff", "#a455ff", "#6420b8"],
  ["#ffc79a", "#ff8a2b", "#b8500a"],
];
// El fondo es la madera estándar del portal (compartido/fondo-madera.js): el lienzo se deja transparente.
const GRIS_PIEDRA = ["#d6d9df", "#8a8f99", "#454953"];
const ESPECIALES = {
  bomba: { emoji: "💣", c: ["#8a8a8a", "#2d2d2d", "#050505"], texto: "¡Bomba!" },
  arcoiris: { emoji: "🌈", c: null, texto: "¡Arcoíris!" },
  rayo: { emoji: "⚡", c: ["#fff6a0", "#ffd400", "#b88a00"], texto: "¡Rayo!" },
};

// ---------- Sonidos (se generan con WebAudio, no hay archivos) ----------
let audio = null, silencio = false;
try { silencio = localStorage.getItem("burbujas_silencio") === "1"; } catch (e) {}
function ac() {
  if (silencio) return null;
  if (!audio) {
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  }
  if (audio.state === "suspended") audio.resume();
  return audio;
}
function tono(f, dur, o = {}) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + (o.retraso || 0);
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = o.tipo || "sine";
  osc.frequency.setValueAtTime(f, t);
  if (o.hasta) osc.frequency.exponentialRampToValueAtTime(o.hasta, t + dur);
  g.gain.setValueAtTime(o.vol || 0.15, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function ruido(dur, vol = 0.2, corte = 900, retraso = 0) {
  const a = ac(); if (!a) return;
  const n = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(); s.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = corte;
  const g = a.createGain(); g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination);
  s.start(a.currentTime + retraso);
}
const ESCALA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
function sonido(tipo, n = 1) {
  switch (tipo) {
    case "disparo": tono(380, 0.09, { tipo: "triangle", hasta: 760, vol: 0.12 }); break;
    case "posar": tono(180, 0.08, { tipo: "sine", hasta: 120, vol: 0.14 }); break;
    case "reventar":
      for (let i = 0; i < Math.min(n, 7); i++) tono(ESCALA[i], 0.16, { tipo: "triangle", hasta: ESCALA[i] * 1.4, vol: 0.13, retraso: i * 0.05 });
      ruido(0.08, 0.08, 3000); break;
    case "caer":
      for (let i = 0; i < Math.min(n, 5); i++) tono(900 - i * 80, 0.28, { tipo: "sine", hasta: 200, vol: 0.09, retraso: 0.1 + i * 0.06 });
      break;
    case "premio":
      [784, 988, 1175, 1568].forEach((f, i) => tono(f, 0.18, { tipo: "square", vol: 0.07, retraso: i * 0.07 })); break;
    case "bomba": ruido(0.5, 0.45, 700); tono(110, 0.4, { tipo: "sawtooth", hasta: 40, vol: 0.18 }); break;
    case "arcoiris":
      ESCALA.forEach((f, i) => tono(f, 0.2, { tipo: "sine", vol: 0.1, retraso: i * 0.045 })); break;
    case "rayo": tono(1800, 0.25, { tipo: "sawtooth", hasta: 90, vol: 0.14 }); ruido(0.18, 0.2, 5000); break;
    case "nivel":
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tono(f, 0.2, { tipo: "triangle", vol: 0.14, retraso: i * 0.1 })); break;
    case "perder":
      [440, 392, 349, 262].forEach((f, i) => tono(f, 0.35, { tipo: "triangle", vol: 0.15, retraso: i * 0.2 })); break;
    case "cambiar": tono(660, 0.06, { tipo: "square", vol: 0.06 }); break;
  }
}

// ---------- Elementos ----------
const lienzo = document.getElementById("lienzo");
const ctx = lienzo.getContext("2d");
const POS_SIGUIENTE = { x: 52, y: ALTO - 48 };
lienzo.width = ANCHO * 2; lienzo.height = ALTO * 2;   // el doble para que se vea nítido
ctx.scale(2, 2);

const $ = (id) => document.getElementById(id);
const el = (tag, clase, texto) => { const x = document.createElement(tag); if (clase) x.className = clase; if (texto != null) x.textContent = texto; return x; };
const elNivel = $("nivel"), elEtNivel = $("etNivel"), elPuntos = $("puntos"), elRecord = $("record"), btnMenu = $("btn-menu");
const fmt = (x) => Number(x).toLocaleString("es-MX");

// El sonido ya no tiene botón flotante: se cambia desde ⚙️ Ajustes y desde la pausa
function alternarSonido() {
  silencio = !silencio;
  try { localStorage.setItem("burbujas_silencio", silencio ? "1" : "0"); } catch (e) {}
  if (!silencio) sonido("cambiar");
}
const textoSonido = () => (silencio ? "Sonido: silenciado" : "Sonido: activado");
const iconoSonido = () => (silencio ? "🔇" : "🔊");

// ---------- Estado ----------
// estado: "mapa" (lo primero que se ve) | "libre" (opciones del Modo libre) | "jugando" | "gano" (nivel terminado) | "fin" (perdiste)
// T = el tablero (ver logica-burbujas.js). Los colores son números (0..5); los especiales son texto: "bomba", "arcoiris", "rayo".
let T = null, estado = "mapa", modo = "niveles", dif = "normal", ronda = 1, nivel = 1, puntos = 0;
let disparo = null, apuntando = false, angulo = Math.PI / 2;
let pausado = false, infoAbierta = false, mapaEnPrincipal = true;
let caen = [], chispas = [], deslizar = 0, aviso = 0, avisoTexto = "", tic = 0;
let reiniciando = false;   // true mientras se borra el historial: la sincronización con la nube no vuelve a traer lo borrado

// ---------- Progreso: { record, hecho, libre, t } ----------
// record = mejor puntaje en un nivel · hecho = nivel más alto terminado (el siguiente es el que toca; un solo número, sección A-bis)
// libre = mejor marca por dificultad del Modo libre: { muyfacil: { puntos, rondas }, … } · t = cuándo se guardó.
// Se guarda en el dispositivo y se sincroniza con la cuenta (gana el mayor de cada dato). Antes solo se guardaba el récord (clave «burbujas_record»).
const CLAVE = "burbujas_progreso_v1";
const marcaLibre = (m) => {
  const p = Math.max(0, Math.floor(Number(m && m.puntos)) || 0), r = Math.max(0, Math.floor(Number(m && m.rondas)) || 0);
  return p > 0 || r > 0 ? { puntos: p, rondas: r } : null;
};
function normalizar(x) {
  if (typeof x === "number") return { record: x, hecho: 0, libre: {}, t: 0 };   // formato viejo: solo el récord
  if (!x || typeof x !== "object") return null;
  const hecho = Math.min(TOTAL, Math.max(0, Math.floor(Number(x.hecho)) || 0));
  const libre = {};
  for (const d of DIFICULTADES_LIBRE) { const m = marcaLibre(x.libre && x.libre[d.id]); if (m) libre[d.id] = m; }
  return { record: Math.max(0, Number(x.record) || 0), hecho, libre, t: Number(x.t) || 0 };
}
function unir(a, b) {
  if (reiniciando) return null;   // se está borrando todo: no se une nada
  a = normalizar(a); b = normalizar(b);
  if (!a && !b) return null;
  if (!a) return b;
  if (!b) return a;
  const libre = {};
  for (const d of DIFICULTADES_LIBRE) {
    const x = a.libre[d.id], y = b.libre[d.id];
    if (x || y) libre[d.id] = { puntos: Math.max(x ? x.puntos : 0, y ? y.puntos : 0), rondas: Math.max(x ? x.rondas : 0, y ? y.rondas : 0) };
  }
  return { record: Math.max(a.record, b.record), hecho: Math.max(a.hecho, b.hecho), libre, t: Math.max(a.t, b.t) };
}
function leerProgreso() {
  let nuevo = null, viejo = null;
  try { nuevo = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) {}
  try { viejo = Number(localStorage.getItem("burbujas_record")) || 0; } catch (e) {}
  return unir(nuevo, viejo ? { record: viejo } : null) || normalizar({});
}
let prog = leerProgreso();
const recordVisible = () => (modo === "libre" ? (prog.libre[dif] ? prog.libre[dif].puntos : 0) : prog.record);
let nube = null;
function guardarProgreso() {
  prog.t = Date.now();
  try { localStorage.setItem(CLAVE, JSON.stringify(prog)); } catch (e) {}
  if (nube) nube.guardado();
}
// Se sincroniza con la cuenta de Google cuando hay sesión e internet; sin internet el juego funciona igual
import("../compartido/progreso.js").then((m) => {
  nube = m.conectar(ID, {
    clave: CLAVE,
    fusionar: unir,
    alCambiar: (v) => {
      prog = normalizar(v) || prog;
      elRecord.textContent = recordVisible();
      mapa.refrescar();
      if (estado === "libre") pintarLibre();
    },
  });
}).catch(() => {});

// ---------- Perfil (puntos totales del portal): ESTÁNDAR sección 12, exactamente 1 punto por nivel pasado por primera vez ----------
// El punto se anota al instante en el dispositivo (cola) y se envía cuando haya internet y sesión.
function darPuntoNivel() {
  encolarNivel(ID);
  import("../compartido/progreso.js").then((m) => m.vaciarPuntos()).catch(() => {});
}

// ---------- Sesión (chip arriba a la derecha, clase chip-sesion; el inicio de sesión se hace en el portal) ----------
// compartido/jugador.js se carga con import() dinámico: sin internet el juego funciona igual.
function pintarSesion(u) {
  const chip = $("sesion");
  chip.textContent = u ? String(u.displayName || "Mi cuenta") : "Sin sesión";   // un nombre largo se recorta con «…» por la clase chip-sesion
  chip.title = u ? "Sesión de " + (u.displayName || "tu cuenta") : "Inicia sesión desde el portal para guardar tus puntos";
}
pintarSesion(null);
import("../compartido/jugador.js").then((m) => m.alCambiarSesion((u) => pintarSesion(u))).catch(() => {});

// ---------- Pantallas ----------
const dentro = () => estado === "jugando" || estado === "gano" || estado === "fin";
const kNivel = (n) => ETAPAS.etapaDe(n).k;                                   // nivel dentro de su país (1..20)
const nombreNivel = (n) => "Nivel " + kNivel(n) + " · " + ETAPAS.nombreEtapa(n);
const ultimoDelPais = (n) => kNivel(n) === POR_ETAPA;

function etiquetaNivel() {
  elEtNivel.textContent = modo === "niveles" ? "Nivel" : "Ronda";
  elNivel.textContent = modo === "niveles" ? kNivel(nivel) : ronda;
}
function pintarNombre() {
  const d = DIFICULTADES_LIBRE.find((x) => x.id === dif);
  $("nombre-nivel").textContent = modo === "libre" ? "♾️ Modo libre " + (d ? d.emoji : "") : nombreNivel(nivel);
}
// ☰ (13.3): oculto en la vista principal del mapa (ahí se ve ⚙️ en su lugar; nunca los dos a la vez) · «Atrás» en el resto del mapa ·
// «Pausa» en una partida del Modo libre · «Volver al menú principal» en lo demás
function pintarBotonMenu() {
  const sinMenu = estado === "mapa" && mapaEnPrincipal;
  btnMenu.hidden = sinMenu;
  $("btn-ajustes").hidden = !sinMenu;
  const t = estado === "mapa" ? "Atrás" : estado === "jugando" && modo === "libre" ? "Pausa" : "Volver al menú principal";
  btnMenu.title = t; btnMenu.setAttribute("aria-label", t);
}
// Pone una ventana «sobre-tablero» justo encima del lienzo (si casi no se ve, ocupa toda la ventana)
function colocarSobre(v) {
  const r = lienzo.getBoundingClientRect();
  const x0 = Math.max(0, r.left), y0 = Math.max(0, r.top), x1 = Math.min(innerWidth, r.right), y1 = Math.min(innerHeight, r.bottom);
  const poco = x1 - x0 < 120 || y1 - y0 < 120;
  v.style.left = poco ? "0" : x0 + "px"; v.style.top = poco ? "0" : y0 + "px";
  v.style.width = poco ? "100%" : x1 - x0 + "px"; v.style.height = poco ? "100%" : y1 - y0 + "px";
}
addEventListener("resize", () => { if (estado === "gano") colocarSobre($("victoria")); if (estado === "fin") colocarSobre($("fin")); });
function pintarUI() {
  document.body.classList.toggle("en-menu", !dentro());   // fuera de una partida el lienzo se oculta
  $("pantalla-libre").hidden = estado !== "libre";
  $("barra-nivel").hidden = !dentro();
  $("cuadros").hidden = !dentro();
  $("btn-mapa-juego").hidden = modo === "libre";
  $("victoria").hidden = estado !== "gano";
  $("fin").hidden = estado !== "fin";
  if (estado === "gano") colocarSobre($("victoria"));
  if (estado === "fin") colocarSobre($("fin"));
  pintarBotonMenu();
}
// Sale de la partida (si la había) y se queda sin tablero
function soltarPartida() { T = null; disparo = null; apuntando = false; pausado = false; caen = []; chispas = []; deslizar = 0; aviso = 0; }

// ---------- Mapa de niveles estándar (compartido/mapa-niveles.js): solo países, un país a la vez ----------
const mapa = montarMapa({
  prefijo: ID,
  etapas: ETAPAS,
  unPais: true,
  columnas: 4,
  progreso: () => ({ max: Math.min(TOTAL, prog.hecho + 1), hecho: prog.hecho }),
  jugarNivel: iniciarNivel,
  infoNivel: (n) => ({ sub: NOMBRE_DIF[dificultadDeNivel(n, TOTAL)] }),
  etiquetaContinuar: () => (prog.hecho === 0 ? "▶ Jugar" : "▶ Continuar"),
  botonesExtra: [{ icono: "♾️", texto: "Modo libre", clase: "b-morado", fn: () => abrirLibre() }],
  alInfo: () => abrirInfo(),
  alCambiarVista: (esPrincipal) => { mapaEnPrincipal = !!esPrincipal; pintarBotonMenu(); },
  leyenda: "Limpia todas las burbujas de color. Las piedras no cuentan.",
});
// El mapa es lo primero que se ve y el único menú principal: «inicio», «menú principal», «Salir al mapa» y «Mapa» abren esto
function abrirMapa(n, alcanzado) {
  soltarPartida();
  estado = "mapa";
  pintarUI();
  mapa.abrir(n || Math.min(TOTAL, prog.hecho + 1), alcanzado);
  mapaEnPrincipal = mapa.esPrincipal();
  pintarBotonMenu();
}
function irAlMenuPrincipal() { abrirMapa(); }

// ---------- Empezar una partida ----------
function empezar() {
  ac();
  estado = "jugando"; pausado = false; disparo = null; apuntando = false; caen = []; chispas = []; deslizar = 0;
  mapa.cerrar();
  elPuntos.textContent = puntos;
  elRecord.textContent = recordVisible();
  etiquetaNivel(); pintarNombre();
  avisoTexto = (modo === "niveles" ? nombreNivel(nivel) + " · " + NOMBRE_DIF[T.dificultad] : "Ronda " + ronda) + " · " + T.nombre; aviso = 110;
  pintarUI();
}
function iniciarNivel(n) {
  n = Math.floor(Number(n));
  if (!(n >= 1 && n <= TOTAL) || n > prog.hecho + 1) return;
  modo = "niveles"; nivel = n; puntos = 0;
  T = nivelFijo(n, TOTAL, dificultadDeNivel(n, TOTAL));
  empezar();
}
function iniciarLibre(id) {
  modo = "libre"; dif = id; ronda = 1; puntos = 0;
  T = nivelLibre(id, 1);
  empezar();
}

// ---------- ℹ️ Cómo se juega ----------
function abrirInfo() {
  infoAbierta = true;
  $("info").hidden = false;
  try { $("info-cerrar").focus({ preventScroll: true }); } catch (e) {}
}
function cerrarInfo() {
  if (!infoAbierta) return;
  infoAbierta = false;
  $("info").hidden = true;
  if (estado === "jugando") pausado = false;
  btnMenu.blur();
}
$("info-cerrar").addEventListener("click", cerrarInfo);
$("info").addEventListener("click", (e) => { if (e.target === $("info")) cerrarInfo(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && infoAbierta) { e.preventDefault(); e.stopPropagation(); cerrarInfo(); } }, true);

// ---------- Pausa (menú estándar: compartido/menu-pausa.js) ----------
// Niveles (13.6): «¿Salir?» con Seguir jugando / ⚙️ Ajustes / Salir al mapa · Modo libre (13.7): «Pausa» con Seguir jugando / ⚙️ Ajustes / Salir a elegir tablero.
// Se agregan ℹ️ Cómo se juega y ⚙️ Ajustes (el ☰ está a la vista: Ajustes va aquí dentro; al cerrarlos vuelve la pausa).
const extrasPausa = (de) => [
  { icono: "ℹ️", texto: "Cómo se juega", clase: "b-cielo", alElegir: abrirInfo },
  { icono: "⚙️", texto: "Ajustes", clase: "b-cielo", alElegir: () => abrirAjustes({ alCerrar: () => de().abrir() }) },
];
const alAbrirPausa = () => { if (estado === "jugando") { pausado = true; apuntando = false; } };
const alContinuarPausa = () => { pausado = false; btnMenu.blur(); };   // sin foco en ☰, la barra espaciadora no lo vuelve a abrir
const pausaNivel = crearMenuPausa({
  titulo: "¿Salir?", textoContinuar: "Seguir jugando", textoSalir: "Salir al mapa",
  ayudaSalir: "La partida de este nivel se pierde; tu progreso y tu récord se conservan.",
  puedeAbrir: () => estado === "jugando" && modo === "niveles" && !infoAbierta,
  alAbrir: alAbrirPausa, alContinuar: alContinuarPausa,
  extras: () => extrasPausa(() => pausaNivel),
  alSalir: () => { pausado = false; irAlMenuPrincipal(); },
});
const pausaLibre = crearMenuPausa({
  titulo: "Pausa", textoContinuar: "Seguir jugando", textoSalir: "Salir a elegir tablero",
  ayudaSalir: "La partida termina. Tu mejor marca de esta dificultad ya está guardada.",
  puedeAbrir: () => estado === "jugando" && modo === "libre" && !infoAbierta,
  alAbrir: alAbrirPausa, alContinuar: alContinuarPausa,
  extras: () => extrasPausa(() => pausaLibre),
  alSalir: () => { pausado = false; abrirLibre(); },
});
const abrirPausaActual = () => (modo === "libre" ? pausaLibre : pausaNivel).abrir();

// El ☰ es UN solo botón con rótulos distintos (pintarBotonMenu)
btnMenu.addEventListener("click", () => {
  if (estado === "mapa") { if (!mapaEnPrincipal) mapa.principal(); return; }
  if (estado === "jugando") { abrirPausaActual(); return; }
  if (estado === "gano" || estado === "fin") { if (modo === "libre") abrirLibre(); else abrirMapa(nivel, estado === "gano"); return; }
  if (estado === "libre") irAlMenuPrincipal();
});
$("barra-juego").addEventListener("click", () => { if (estado === "jugando") abrirPausaActual(); });
$("btn-mapa-juego").addEventListener("click", () => {
  if (estado === "jugando") abrirPausaActual();
  else if (estado === "gano" || estado === "fin") abrirMapa(nivel, estado === "gano");
});

// ---------- ⚙️ de la esquina (solo se ve en la vista principal del mapa) ----------
$("btn-ajustes").addEventListener("click", () => abrirAjustes());

// ---------- Modo libre (7.2 y 13.7): elige la dificultad (5 botones solo con emoji) y juega ----------
const CLAVE_LIBRE = "burbujas_libre_v1";
let libreDif = "normal";
try { const g = JSON.parse(localStorage.getItem(CLAVE_LIBRE)); if (g && DIFICULTADES_LIBRE.some((d) => d.id === g.d)) libreDif = g.d; } catch (e) {}
function pintarLibre() {
  const fila = $("dif-fila");
  fila.replaceChildren();
  for (const d of DIFICULTADES_LIBRE) {
    const b = el("button", "b3d txt " + (d.id === libreDif ? "b-oro on" : "b-cielo"));
    b.type = "button"; b.title = d.nombre; b.setAttribute("aria-label", d.nombre); b.setAttribute("aria-pressed", String(d.id === libreDif));
    b.append(el("span", "b-ico", d.emoji));
    b.addEventListener("click", () => {
      libreDif = d.id;
      try { localStorage.setItem(CLAVE_LIBRE, JSON.stringify({ d: libreDif })); } catch (e) {}
      pintarLibre();
    });
    fila.appendChild(b);
  }
  const sel = DIFICULTADES_LIBRE.find((d) => d.id === libreDif);
  $("dif-nombre").textContent = sel.emoji + " " + sel.nombre;
  $("nota-libre").textContent = sel.nota + " El Modo libre no da puntos al perfil: solo guarda tu mejor marca.";
  const m = prog.libre[libreDif];
  $("libre-record").textContent = m ? "🏆 Récord " + sel.emoji + ": " + fmt(m.puntos) + " puntos · ronda " + m.rondas : "🏆 Todavía sin récord en esta dificultad";
}
function abrirLibre() {
  soltarPartida();
  mapa.cerrar();
  estado = "libre";
  pintarLibre();
  pintarUI();
}
$("btn-libre-jugar").addEventListener("click", () => iniciarLibre(libreDif));

// ---------- ⚙️ Ajustes (13.8): borrar historial (solo pruebas), madera clara/oscura, sonido y copia de seguridad. Se abren con el ⚙️ de la esquina o desde la pausa ----------
// Borra el progreso de ESTE juego en el dispositivo y, con sesión, lo deja vacío en la cuenta (si no, la sincronización lo volvería a traer).
// NO toca los puntos que el perfil del portal ya recibió. Devuelve true (también en la cuenta), false (no se pudo en la cuenta) o null (sin sesión).
async function borrarHistorial() {
  reiniciando = true;
  const vacio = normalizar({});
  prog = vacio;
  try { for (const k of [CLAVE, "burbujas_record", CLAVE_LIBRE]) localStorage.removeItem(k); } catch (e) {}
  try { guardarCola(leerCola().filter((e) => e.j !== ID)); } catch (e) {}
  try {
    const { auth, db } = await import("../compartido/firebase.js");
    if (!auth || !auth.currentUser || !db) return null;
    const { doc, setDoc, serverTimestamp } = await import("https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js");
    const ref = doc(db, "progreso", auth.currentUser.uid, "juegos", ID);
    await Promise.race([setDoc(ref, { datos: JSON.stringify(vacio), actualizado: serverTimestamp() }), new Promise((_, no) => setTimeout(() => no(new Error("lento")), 8000))]);
    return true;
  } catch (e) { console.warn("borrar historial (nube):", e.code || e.message); return false; }
}

let ajustesAbierto = false;
function abrirAjustes({ alCerrar } = {}) {
  if (ajustesAbierto) return;
  ajustesAbierto = true;
  const foco = document.activeElement;
  const fondo = el("div", "pausa-fondo");
  fondo.setAttribute("role", "dialog"); fondo.setAttribute("aria-modal", "true"); fondo.setAttribute("aria-label", "Ajustes");
  const panel = el("div", "pausa-panel aj-panel");
  const msg = el("p", "aj-nota"); msg.setAttribute("role", "status"); msg.hidden = true;
  const lista = el("div", "pausa-opciones");
  const decir = (t) => { msg.textContent = t; msg.hidden = !t; };
  let ocupado = false;
  const tecla = (e) => { if (e.key === "Escape" && !ocupado) { e.preventDefault(); e.stopPropagation(); cerrar(); } };
  function cerrar() {
    fondo.remove(); removeEventListener("keydown", tecla, true); ajustesAbierto = false;
    try { if (foco && foco.focus) foco.focus({ preventScroll: true }); } catch (e) {}
    if (alCerrar) alCerrar();   // abierto desde una pausa: vuelve la ventana de pausa
  }
  addEventListener("keydown", tecla, true);
  fondo.addEventListener("click", (e) => { if (e.target === fondo && !ocupado) cerrar(); });
  const boton = (icono, texto, clase, fn) => {
    const b = el("button", "b3d txt " + clase); b.type = "button";
    b.append(el("span", "b-ico", icono), el("span", "", texto));
    b.addEventListener("click", fn);
    lista.appendChild(b);
    return b;
  };
  const poner = (b, icono, texto) => { b.firstChild.textContent = icono; b.lastChild.textContent = texto; };

  if (MOSTRAR_BORRAR_HISTORIAL) {
    const TXT = "Borrar todo el historial y reiniciar";
    const borrar = boton("🗑️", TXT, "b-rojo", async () => {
      if (ocupado) return;
      if (!borrar.dataset.seguro) {                // primer toque: pide confirmar (sin confirm())
        borrar.dataset.seguro = "1"; borrar.lastChild.textContent = "¿Seguro? Toca otra vez para borrar TODO";
        decir("Se borran los niveles, récords y marcas del Modo libre (en este dispositivo y en tu cuenta). Es solo para pruebas.");
        setTimeout(() => { if (!ocupado) { delete borrar.dataset.seguro; borrar.lastChild.textContent = TXT; } }, 5000);
        return;
      }
      ocupado = true;
      for (const b of lista.querySelectorAll("button")) b.disabled = true;
      decir("Borrando…");
      const enNube = await borrarHistorial();
      decir(enNube === false ? "Se borró en este dispositivo, pero no se pudo borrar en tu cuenta: al iniciar sesión se volverá a bajar. Reinténtalo con internet." : "✅ Listo. Reiniciando el juego…");
      setTimeout(() => location.reload(), enNube === false ? 3500 : 900);
    });
  }
  const madera = boton("🌙", "Madera oscura", "b-cielo", () => {
    import("../compartido/fondo-madera.js").then((m) => { m.alternarMadera(); poner(madera, m.maderaOscura() ? "☀️" : "🌙", m.maderaOscura() ? "Madera clara" : "Madera oscura"); }).catch(() => decir("No se pudo cambiar la madera."));
  });
  import("../compartido/fondo-madera.js").then((m) => poner(madera, m.maderaOscura() ? "☀️" : "🌙", m.maderaOscura() ? "Madera clara" : "Madera oscura")).catch(() => {});
  const sonidoB = boton(iconoSonido(), textoSonido(), "b-cielo", () => { alternarSonido(); poner(sonidoB, iconoSonido(), textoSonido()); });
  boton("💾", "Copia de seguridad", "b-cielo", () => { cerrar(); import("../compartido/almacen.js").then((m) => m.abrirPanelCopias()).catch(() => {}); });
  const cerrarB = boton("", "Cerrar", "b-cielo", () => cerrar());
  cerrarB.firstChild.remove();
  panel.append(el("h2", "", "⚙️ Ajustes"), msg, lista);
  fondo.appendChild(panel);
  document.body.appendChild(fondo);
  try { lista.querySelector("button").focus({ preventScroll: true }); } catch (e) {}
}

// ---------- Fin de nivel: «Siguiente nivel ▶» encima del tablero (estándar, sección 6) ----------
function mostrarVictoria() {
  $("vicTitulo").textContent = "¡Nivel " + kNivel(nivel) + " completado!";
  $("vicTexto").textContent = fmt(puntos) + " puntos" + (puntos >= prog.record && puntos > 0 ? " · ¡Nuevo récord!" : "") + (ultimoDelPais(nivel) ? " · ¡País completo! 🎉" : "");
  $("vic-sig").hidden = nivel >= TOTAL;   // en el último nivel no hay «Siguiente»
  $("vic-sig").textContent = ultimoDelPais(nivel) ? "🗺️ Ver el mapa ▶" : "Siguiente nivel ▶";
  pintarUI();
}
// Tras el último nivel de un país se vuelve al mapa con el agua subiendo (7.3); en los demás se pasa directo al siguiente
$("vic-sig").addEventListener("click", () => { if (ultimoDelPais(nivel)) abrirMapa(nivel, true); else iniciarNivel(nivel + 1); });
$("vic-rep").addEventListener("click", () => iniciarNivel(nivel));
$("vic-mapa").addEventListener("click", () => abrirMapa(nivel, true));

// ---------- Disparo ----------
function disparar() {
  if (disparo || pausado || estado !== "jugando") return;
  disparo = nuevoDisparo(angulo, sacarDeCola(T));
  sonido("disparo");
}

function soltarChispas(x, y, color) {
  for (let i = 0; i < 7; i++) {
    const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3.5;
    chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, color });
  }
}

function terminarTiro(b) {
  disparo = null;
  const ev = resolverTiro(T, b.color, b.x, b.y);   // todas las reglas del tiro están en logica-burbujas.js
  if (ev.esEspecial) sonido(b.color); else sonido("posar");
  for (const q of ev.quitadas) soltarChispas(q.x, q.y - deslizar, q.v);
  for (const q of ev.caidas) caen.push({ x: q.x, y: q.y - deslizar, vy: -2 - Math.random() * 3, vx: (Math.random() - 0.5) * 3, color: q.v });
  puntos += puntosDeTiro(ev);
  if (ev.n) {
    if (!ev.esEspecial) sonido("reventar", ev.n);
    if (ev.cayeron) sonido("caer", ev.cayeron);
  }
  if (ev.premio) { avisoTexto = ESPECIALES[ev.premio].texto; aviso = 60; sonido("premio"); }
  if (ev.bajo) deslizar = RH;
  if (ev.gano) { nivelLimpio(); return; }
  actualizarMarcador();
  if (ev.perdio) perder();
}

function nivelLimpio() {
  puntos += 200 + Math.min(modo === "niveles" ? nivel : ronda, 40) * 50;
  actualizarMarcador();
  sonido("nivel");
  if (modo === "libre") {   // el Modo libre sigue con otra ronda del mismo tipo
    ronda++;
    T = nivelLibre(dif, ronda);
    disparo = null; caen = []; chispas = []; deslizar = 0;
    etiquetaNivel();
    actualizarMarcador();   // la ronda alcanzada también cuenta para el récord de esta dificultad
    avisoTexto = "Ronda " + ronda + " · " + T.nombre; aviso = 110;
    return;
  }
  const primera = nivel > prog.hecho;   // el punto del portal solo se da la primera vez que se pasa un nivel
  prog.hecho = Math.max(prog.hecho, nivel);
  guardarProgreso();
  if (primera) darPuntoNivel();
  estado = "gano"; apuntando = false;
  mostrarVictoria();
}

function actualizarMarcador() {
  elPuntos.textContent = puntos;
  let cambio = false;
  if (modo === "libre") {   // récord por dificultad: mejor puntaje y ronda más alta
    const m = prog.libre[dif] || { puntos: 0, rondas: 0 };
    if (puntos > m.puntos) { m.puntos = puntos; cambio = true; }
    if (ronda > m.rondas) { m.rondas = ronda; cambio = true; }
    if (cambio) prog.libre[dif] = m;
  } else if (puntos > prog.record) { prog.record = puntos; cambio = true; }
  elRecord.textContent = recordVisible();
  if (cambio) guardarProgreso();
}

function perder() {
  estado = "fin";
  sonido("perder");
  const nuevo = puntos > 0 && puntos >= recordVisible();
  $("finTitulo").textContent = "Se acabó";
  $("finTexto").textContent = "Llegaste " + (modo === "niveles" ? "al nivel " + kNivel(nivel) + " de " + ETAPAS.nombreEtapa(nivel) : "a la ronda " + ronda) + " con " + fmt(puntos) + " puntos" + (nuevo ? ". ¡Nuevo récord!" : ".");
  $("fin-mapa").textContent = modo === "niveles" ? "🗺️ Mapa" : "⚙️ Cambiar dificultad";
  pintarUI();
}
$("otra").addEventListener("click", () => { if (modo === "niveles") iniciarNivel(nivel); else iniciarLibre(dif); });
$("fin-mapa").addEventListener("click", () => { if (modo === "niveles") abrirMapa(); else abrirLibre(); });

// ---------- Entrada ----------
function posicion(e) {
  const rect = lienzo.getBoundingClientRect();
  return { x: (e.clientX - rect.left) * (ANCHO / rect.width), y: (e.clientY - rect.top) * (ALTO / rect.height) };
}
function apuntarA(p) {
  let a = Math.atan2(TIRADOR.y - p.y, p.x - TIRADOR.x);
  const m = (MIN_GRADOS * Math.PI) / 180;
  a = Math.max(m, Math.min(Math.PI - m, a));
  angulo = a;
}
function cambiar() {
  if (disparo) return;
  cambiarCola(T);
  sonido("cambiar");
}
lienzo.addEventListener("pointerdown", (e) => {
  ac();
  if (estado !== "jugando" || pausado || infoAbierta) return;
  const p = posicion(e);
  if (Math.hypot(p.x - POS_SIGUIENTE.x, p.y - POS_SIGUIENTE.y) < 34) { cambiar(); return; }
  lienzo.setPointerCapture(e.pointerId);
  apuntando = true; apuntarA(p);
});
lienzo.addEventListener("pointermove", (e) => { if (apuntando) apuntarA(posicion(e)); });
lienzo.addEventListener("pointerup", () => { if (apuntando) { apuntando = false; disparar(); } });
lienzo.addEventListener("pointercancel", () => { apuntando = false; });
window.addEventListener("keydown", (e) => {
  if (estado !== "jugando" || pausado) return;
  if (e.key === "ArrowLeft") angulo = Math.min(Math.PI - (MIN_GRADOS * Math.PI) / 180, angulo + 0.05);
  if (e.key === "ArrowRight") angulo = Math.max((MIN_GRADOS * Math.PI) / 180, angulo - 0.05);
  if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); disparar(); }
  if (e.key === "x") cambiar();
});

// ---------- Dibujo ----------
function burbuja(x, y, color, escala = 1) {
  const esp = typeof color === "string";
  let r = R * 0.96 * escala;
  if (esp) r *= 1 + 0.05 * Math.sin(tic / 8);   // los especiales «laten»
  let g;
  if (esp && !ESPECIALES[color].c) {                // arcoíris
    g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    ["#ff4f7b", "#ffc20e", "#3fcf5a", "#2f9bff", "#a455ff"].forEach((col, i) => g.addColorStop(i / 4, col));
  } else {
    const [luz, base, sombra] = esp ? ESPECIALES[color].c : color === PIEDRA ? GRIS_PIEDRA : COLORES[color];
    g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, luz); g.addColorStop(0.55, base); g.addColorStop(1, sombra);
  }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  if (esp) {
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = Math.round(r * 1.15) + "px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(ESPECIALES[color].emoji, x, y + 1);
    return;
  }
  if (color === PIEDRA) {   // grietas
    ctx.strokeStyle = "rgba(20,20,30,.55)"; ctx.lineWidth = 2; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, y - r * 0.3); ctx.lineTo(x - r * 0.1, y); ctx.lineTo(x - r * 0.25, y + r * 0.45);
    ctx.moveTo(x - r * 0.1, y); ctx.lineTo(x + r * 0.5, y + r * 0.15);
    ctx.stroke();
    return;
  }
  ctx.fillStyle = "rgba(255,255,255,.75)";
  ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.42, r * 0.28, r * 0.16, -0.6, 0, Math.PI * 2); ctx.fill();
}

function guia() {
  // trayectoria punteada con un rebote en pared
  const b = { x: TIRADOR.x, y: TIRADOR.y, vx: Math.cos(angulo) * 8, vy: -Math.sin(angulo) * 8 };
  ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.strokeStyle = "rgba(40,10,80,.6)"; ctx.lineWidth = 1.5;
  for (let i = 0; i < 160; i++) {
    b.x += b.vx; b.y += b.vy;
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); }
    if (b.x > ANCHO - R) { b.x = ANCHO - R; b.vx = -Math.abs(b.vx); }
    if (chocaConTablero(T, b.x, b.y, deslizar)) break;
    if (i % 3 === 0 && i > 3) { ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  }
}

function dibujar() {
  ctx.clearRect(0, 0, ANCHO, ALTO);   // transparente: se ve la madera del portal

  ctx.fillStyle = "rgba(20,5,50,.7)"; ctx.fillRect(0, 0, ANCHO, 4);   // techo

  // línea de peligro
  const yl = posY(LIMITE_FILA) - R;
  ctx.setLineDash([8, 8]);   // doble trazo (oscuro y claro) para que se vea sobre madera clara y oscura
  ctx.strokeStyle = "rgba(40,10,80,.45)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, yl); ctx.lineTo(ANCHO, yl); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, yl); ctx.lineTo(ANCHO, yl); ctx.stroke();
  ctx.setLineDash([]);

  if (!T) return;
  for (let r = 0; r < T.grid.length; r++) for (let c = 0; c < COLS; c++) {
    if (T.grid[r][c] !== null) burbuja(posX(T, r, c), posY(r) - deslizar, T.grid[r][c]);
  }
  for (const b of caen) burbuja(b.x, b.y, b.color);
  for (const s of chispas) {
    ctx.globalAlpha = Math.max(0, s.vida);
    ctx.fillStyle = (s.color === PIEDRA ? GRIS_PIEDRA : COLORES[s.color])[0];
    ctx.beginPath(); ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (estado === "jugando") {
    if (!disparo) guia();
    // cuántos tiros faltan para que baje el techo
    for (let i = 0; i < T.tirosPorFila; i++) {
      const dx = ANCHO - 20 - i * 14;
      ctx.fillStyle = "rgba(30,10,60,.7)";
      ctx.beginPath(); ctx.arc(dx, ALTO - 20, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < T.tiros ? "#ffe27a" : "rgba(255,255,255,.3)";
      ctx.beginPath(); ctx.arc(dx, ALTO - 20, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    // tirador
    ctx.save(); ctx.translate(TIRADOR.x, TIRADOR.y); ctx.rotate(Math.PI / 2 - angulo);
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.strokeStyle = "rgba(40,10,80,.7)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-9, -R - 22, 18, 40, 8); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#2a0d55"; ctx.beginPath(); ctx.arc(TIRADOR.x, TIRADOR.y, R + 8, 0, Math.PI * 2); ctx.fill();
    if (!disparo) burbuja(TIRADOR.x, TIRADOR.y, T.actual);
    if (disparo) burbuja(disparo.x, disparo.y, disparo.color);
    // siguiente (se puede tocar para cambiar)
    ctx.fillStyle = "#2a0d55"; ctx.beginPath(); ctx.arc(POS_SIGUIENTE.x, POS_SIGUIENTE.y, R + 6, 0, Math.PI * 2); ctx.fill();
    burbuja(POS_SIGUIENTE.x, POS_SIGUIENTE.y, T.siguiente, 0.85);
  }

  if (aviso > 0) {
    ctx.globalAlpha = Math.min(1, aviso / 30);
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "rgba(40,10,80,.8)"; ctx.lineWidth = 6; ctx.lineJoin = "round";
    ctx.font = "800 30px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.strokeText(avisoTexto, ANCHO / 2, ALTO / 2 - 40);
    ctx.fillText(avisoTexto, ANCHO / 2, ALTO / 2 - 40);
    ctx.globalAlpha = 1;
  }
}

// ---------- Ciclo (paso fijo de 1/60 s, igual en pantallas de 60, 90 o 120 Hz) ----------
function paso() {
  tic++;
  if (estado === "jugando" && disparo && pasoDisparo(T, disparo, deslizar)) terminarTiro(disparo);
  if (deslizar > 0) deslizar = Math.max(0, deslizar - 3);
  if (aviso > 0) aviso--;
  for (const b of caen) { b.vy += 0.6; b.y += b.vy; b.x += b.vx; }
  caen = caen.filter((b) => b.y < ALTO + 40);
  for (const s of chispas) { s.x += s.vx; s.y += s.vy; s.vy += 0.15; s.vida -= 0.035; }
  chispas = chispas.filter((s) => s.vida > 0);
}

let ultimo = 0, acum = 0;
function cuadro(ahora) {
  requestAnimationFrame(cuadro);
  if (!ultimo) ultimo = ahora;
  acum = Math.min(acum + (ahora - ultimo), 100);
  ultimo = ahora;
  if (pausado) acum = 0;   // en pausa el reloj del juego no avanza
  else while (acum >= 1000 / 60) { acum -= 1000 / 60; paso(); }
  dibujar();
}

// ---------- Arranque: directo al mapa del país del jugador (sin pantalla de inicio) ----------
elRecord.textContent = prog.record;
abrirMapa();
requestAnimationFrame(cuadro);
