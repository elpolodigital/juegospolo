// Ruta: bombas/juego-bombas.js
// Juego «Bombas» (estilo Bomberman). Las REGLAS viven en logica-bombas.js; aquí están la pantalla, el sonido, los controles, los menús y el progreso.
// INICIO CON MAPA (ESTANDARES-juegos.md, sección 13): SIN pantalla de inicio. Al abrir se ve directo el mapa de un solo país donde va el jugador (México si es nuevo), con «▶ Jugar» en el centro
// y 🌍 Mapa · 🗂️ Niveles · ♾️ Modo libre · ℹ️ Info arriba (compartido/mapa-niveles.js con unPais). Ese mapa ES el menú principal: el ☰ y «salir» siempre llevan a él; ⚙️ Ajustes va en la esquina, en el lugar del ☰.
// Mapa solo de países (sección 4A-bis): 195 países × 20 niveles = 3 900. Los niveles NO se generan todavía (sección 10): al tocar uno se avisa «🚧 Los niveles todavía no están creados».

import { DURACION_FUEGO, DIFICULTADES_LIBRE, BOTS, MAX_BOMBAS, MAX_ALCANCE, MAX_VIDAS, PASO_JUGADOR, NIVELES_VELOCIDAD, nuevaRonda, paso, puertaAbierta } from "./logica-bombas.js";
import { encolarPuntos, leerCola, guardarCola } from "../compartido/cola-puntos.js";
import { crearMenuPausa } from "../compartido/menu-pausa.js";
import { crearEtapas } from "../compartido/etapas-mapa.js";
import { montarMapa } from "../compartido/mapa-niveles.js";

const ID = "bombas";

// ---------- AJUSTES ----------
const MOSTRAR_BORRAR_HISTORIAL = true;   // BOTÓN TEMPORAL DE PRUEBAS en ⚙️ Ajustes («Borrar todo el historial y reiniciar»). DEBE quedar en false antes de publicar el juego (sección 13.8)
const PUNTOS_POR_PERFIL = 25;    // 1 punto al perfil por cada 25 del juego (solo si LIBRE_DA_PUNTOS)
const LIBRE_DA_PUNTOS = false;   // estándar: el Modo libre no da puntos al perfil
const POR_ETAPA = 20;            // niveles por país (195 países × 20 = 3 900, sección 4A-bis)
const NIVELES_CREADOS = 0;       // cuántos niveles existen ya (0 = ninguno, ver sección 10 de los estándares)
const ETAPAS = crearEtapas({ porEtapa: POR_ETAPA, soloPaises: true });
const TOTAL = ETAPAS.total;
const TAM = 40;                  // píxeles lógicos por casilla
const VIS_C = 13, VIS_F = 11;    // casillas que se ven a la vez: los mapas más grandes (hasta 40×40) se siguen con una cámara
const ANCHO = VIS_C * TAM, ALTO = VIS_F * TAM;

// ---------- Sonidos (WebAudio, sin archivos) ----------
let audio = null, silencio = false;
try { silencio = localStorage.getItem("bombas_silencio") === "1"; } catch (e) {}
function ac() {
  if (silencio) return null;
  if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (audio.state === "suspended") audio.resume();
  return audio;
}
function tono(f, dur, o = {}) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + (o.retraso || 0), osc = a.createOscillator(), g = a.createGain();
  osc.type = o.tipo || "sine";
  osc.frequency.setValueAtTime(f, t);
  if (o.hasta) osc.frequency.exponentialRampToValueAtTime(o.hasta, t + dur);
  g.gain.setValueAtTime(o.vol || 0.12, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function sonido(tipo) {
  switch (tipo) {
    case "poner": tono(220, 0.08, { tipo: "triangle", hasta: 160 }); break;
    case "explota": tono(120, 0.35, { tipo: "sawtooth", hasta: 40, vol: 0.18 }); break;
    case "bloque": tono(300, 0.06, { tipo: "square", hasta: 150, vol: 0.05 }); break;
    case "enemigo": tono(500, 0.2, { tipo: "triangle", hasta: 200 }); break;
    case "puerta": [392, 523, 659].forEach((f, i) => tono(f, 0.12, { tipo: "triangle", vol: 0.08, retraso: i * 0.07 })); break;
    case "vida": [523, 659, 784, 1047, 1319].forEach((f, i) => tono(f, 0.12, { tipo: "triangle", vol: 0.09, retraso: i * 0.06 })); break;
    case "escudo": tono(900, 0.08, { tipo: "square", vol: 0.07 }); tono(500, 0.3, { tipo: "triangle", hasta: 250, vol: 0.12, retraso: 0.05 }); break;   // 🛡️ se rompe
    case "item": [660, 880, 1100].forEach((f, i) => tono(f, 0.1, { tipo: "square", vol: 0.06, retraso: i * 0.06 })); break;
    case "muerte": tono(400, 0.5, { tipo: "sawtooth", hasta: 70, vol: 0.14 }); break;
    case "gano": [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.2, { tipo: "triangle", retraso: i * 0.1 })); break;
    case "perdio": [440, 392, 349, 262].forEach((f, i) => tono(f, 0.35, { tipo: "triangle", vol: 0.15, retraso: i * 0.2 })); break;
    case "cambiar": tono(660, 0.06, { tipo: "square", vol: 0.06 }); break;
  }
}

// ---------- Elementos ----------
const $ = (id) => document.getElementById(id);
const lienzo = $("lienzo"), ctx = lienzo.getContext("2d");
lienzo.width = ANCHO * 2; lienzo.height = ALTO * 2;
ctx.scale(2, 2);
const elVidas = $("vidas"), elPuntos = $("puntos"), elRecord = $("record"), elSonido = $("sonido"), btnMenu = $("btn-menu"), elSesion = $("sesion");
function pintarBotonSonido() { elSonido.textContent = silencio ? "🔇" : "🔊"; elSonido.setAttribute("aria-label", silencio ? "Activar sonido" : "Silenciar"); }
pintarBotonSonido();
elSonido.addEventListener("click", () => {
  silencio = !silencio;
  try { localStorage.setItem("bombas_silencio", silencio ? "1" : "0"); } catch (e) {}
  pintarBotonSonido(); sonido("cambiar");
});

// ---------- Estado ----------
// estado (la pantalla): "mapa" (el menú principal; lo primero que se ve) | "libre" (opciones del Modo libre) | "jugando" | "fin" (perdiste)
let E = null, estado = "mapa", modo = "libre", ronda = 1, nivel = 1;
let pausado = false, enviadosPerfil = 0, destello = 0, reiniciando = false;

// ---------- Modo libre: dificultad elegida (se recuerda en el dispositivo; clave _v1 para que entre en la copia de almacen.js) ----------
const CLAVE_LIBRE = "bombas_libre_v1";
let dif = "normal";
try { const g = JSON.parse(localStorage.getItem(CLAVE_LIBRE)); if (g && DIFICULTADES_LIBRE.some((d) => d.id === g.d)) dif = g.d; } catch (e) {}
const guardarLibre = () => { try { localStorage.setItem(CLAVE_LIBRE, JSON.stringify({ d: dif })); } catch (e) {} };
const difActual = () => DIFICULTADES_LIBRE.find((d) => d.id === dif) || DIFICULTADES_LIBRE[2];

// ---------- Progreso: { record, libre: { "<id de dificultad>": mejor puntaje }, hecho (nivel más alto pasado, un solo número), t } ----------
// «record» = el mejor puntaje de cualquier dificultad. El récord que se ve en el juego es el de la dificultad elegida (sección 7.2).
const CLAVE = "bombas_progreso_v1";
function normalizar(x) {
  if (!x || typeof x !== "object") return null;
  const hecho = Math.min(TOTAL, Math.max(0, Math.floor(Number(x.hecho)) || 0));
  const libre = {};
  for (const d of DIFICULTADES_LIBRE) { const v = Math.max(0, Math.floor(Number(x.libre && x.libre[d.id])) || 0); if (v) libre[d.id] = v; }
  const record = Math.max(0, Math.floor(Number(x.record)) || 0, ...Object.values(libre));
  return { record, libre, hecho, t: Number(x.t) || 0 };
}
function unir(a, b) {
  if (reiniciando) return null;                    // se está borrando todo: no se une nada
  a = normalizar(a); b = normalizar(b);
  if (!a || !b) return a || b || null;
  const libre = {};
  for (const d of DIFICULTADES_LIBRE) { const v = Math.max(a.libre[d.id] || 0, b.libre[d.id] || 0); if (v) libre[d.id] = v; }
  return { record: Math.max(a.record, b.record), libre, hecho: Math.max(a.hecho, b.hecho), t: Math.max(a.t, b.t) };
}
function leerProgreso() { try { return normalizar(JSON.parse(localStorage.getItem(CLAVE))) || normalizar({}); } catch (e) { return normalizar({}); } }
let prog = leerProgreso();
let nube = null;
function guardarProgreso() {
  prog.t = Date.now();
  try { localStorage.setItem(CLAVE, JSON.stringify(prog)); } catch (e) {}
  if (nube) nube.guardado();
}
import("../compartido/progreso.js").then((m) => {
  nube = m.conectar(ID, {
    clave: CLAVE, fusionar: unir,
    alCambiar: (v) => { prog = normalizar(v) || prog; mapa.refrescar(); if (estado === "libre") pintarLibre(); if (E) marcadores(); },
  });
}).catch(() => {});

// ---------- Perfil (puntos totales del portal) ----------
function darPuntosPerfil(n) {
  if (!(n > 0)) return;
  encolarPuntos(ID, n);
  import("../compartido/progreso.js").then((m) => m.vaciarPuntos()).catch(() => {});
}
function enviarPerfilLibre() {
  if (!LIBRE_DA_PUNTOS || modo !== "libre" || !E) return;
  const debe = Math.floor(E.puntos / PUNTOS_POR_PERFIL) - enviadosPerfil;
  if (debe <= 0) return;
  enviadosPerfil += debe;
  darPuntosPerfil(debe);
}

// ---------- Instalar SOLO este juego (manifest-bombas.webmanifest + sw-bombas.js; no baja ningún otro juego del portal; sección 13.9) ----------
// ES_APP_SOLA = abierto desde SU PROPIO ícono instalado (start_url trae «?app=1»; se recuerda en sessionStorage por si se recarga). Ahí el portal no existe:
// se oculta 🎮 (llevaría fuera del alcance de la app) y «Sin sesión» pasa a ser un botón para iniciar sesión (sin portal no habría dónde hacerlo).
// Abierto dentro de la app del portal o en el navegador, todo sigue como siempre.
const ES_APP_SOLA = (() => {
  try { if (new URLSearchParams(location.search).has("app")) sessionStorage.setItem("bombas_app", "1"); } catch (e) {}
  let marca = false; try { marca = sessionStorage.getItem("bombas_app") === "1"; } catch (e) {}
  return marca && (matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true);
})();
if (ES_APP_SOLA) $("btn-portal").hidden = true;
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw-bombas.js", { scope: "./" }).catch(() => {});

const yaEnApp = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;
let eventoInstalar = (window.__pwa && window.__pwa.evento) || null;
let notaInstalar = () => {};                      // la fija la ventana de Ajustes mientras está abierta (muestra el mensaje ahí dentro)
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); eventoInstalar = e; });
addEventListener("appinstalled", () => { eventoInstalar = null; notaInstalar("✅ Listo: busca «Bombas» en tu pantalla de inicio."); });
async function instalarJuego() {
  if (eventoInstalar) { const e = eventoInstalar; eventoInstalar = null; e.prompt(); await e.userChoice.catch(() => {}); return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const otraApp = /FBAN|FBAV|Instagram|WhatsApp|MicroMessenger|TikTok|Snapchat|Line\/|; wv\)/i.test(navigator.userAgent);
  notaInstalar(ios ? "En iPhone/iPad: toca Compartir (el cuadro con la flecha) y luego «Agregar a pantalla de inicio»."
    : otraApp ? "Estás en el navegador interno de otra app (WhatsApp, Facebook, Instagram…) y ahí no se puede instalar. Toca ⋮ y elige «Abrir en Chrome»."
    : "Abre el menú de Chrome (⋮) y elige «Instalar aplicación» o «Agregar a la pantalla de inicio». Si no aparece, comprueba que no estés en modo incógnito y que Chrome esté actualizado.");
}

// ---------- Sesión: chip arriba a la derecha. En el navegador solo muestra quién eres (el acceso con Google está en el portal); en la app instalada sola es un botón ----------
let haySesion = false;
elSesion.textContent = ES_APP_SOLA ? "👤 Iniciar sesión" : "Sin sesión";
elSesion.classList.toggle("tocable", ES_APP_SOLA);
elSesion.addEventListener("click", async () => {
  if (!ES_APP_SOLA || haySesion) return;
  try { await (await import("../compartido/jugador.js")).entrar(); }
  catch (e) { aviso("No se pudo iniciar sesión. Revisa tu conexión."); }
});
import("../compartido/jugador.js").then(({ alCambiarSesion }) =>
  alCambiarSesion((u) => {
    haySesion = !!u;
    elSesion.textContent = u ? (u.displayName || "Jugador") : ES_APP_SOLA ? "👤 Iniciar sesión" : "Sin sesión";
    elSesion.classList.toggle("tocable", ES_APP_SOLA && !u);
  })
).catch(() => {});

// Aviso corto flotante (el juego no usa alert ni confirm)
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
const el = (tag, clase, texto) => { const x = document.createElement(tag); if (clase) x.className = clase; if (texto != null) x.textContent = texto; return x; };

// ---------- Pantallas ----------
// «mapa» (el mapa dibuja su propia pantalla encima de todo) · «libre» (opciones del Modo libre) · «jugando» · «fin»
let mapaEnPrincipal = true;                        // ¿el mapa está en su vista principal (la del país)? Ahí el ☰ no se ve: el mapa ES el menú principal
function pintarBotonMenu() {
  const enMapa = estado === "mapa";
  const sinMenu = enMapa && mapaEnPrincipal;       // vista principal del mapa: el ☰ no se ve y el ⚙️ ocupa su lugar (nunca los dos a la vez)
  btnMenu.hidden = sinMenu;
  $("btn-ajustes").hidden = !sinMenu;
  const texto = enMapa ? "Atrás" : estado === "jugando" && modo === "libre" ? "Pausa" : "Volver al menú principal";   // tabla de la sección 13.3
  btnMenu.title = texto; btnMenu.setAttribute("aria-label", texto);
}
function mostrar(p) {
  estado = p;
  if (p !== "mapa") mapa.cerrar();
  $("pantalla-libre").hidden = p !== "libre";
  const enJuego = p === "jugando" || p === "fin";
  $("barra-nivel").hidden = !enJuego;
  $("cuadros-datos").hidden = !enJuego;
  $("btn-mapa-juego").hidden = modo === "libre";   // el 🗺️ solo en los niveles
  $("fin").hidden = p !== "fin";
  document.body.classList.toggle("en-menu", !enJuego);
  document.body.classList.toggle("jugando", p === "jugando");
  if (p === "libre") pintarLibre();
  pintarBotonMenu();
}
const nombreNivel = (i) => { const e = ETAPAS.etapaDe(i + 1); return "Nivel " + e.k + " · " + ETAPAS.nombreEtapa(i + 1); };
function marcadores() {
  $("nombre-nivel").textContent = modo === "niveles" ? nombreNivel(nivel - 1) : "♾️ Modo libre " + difActual().emoji + " · Ronda " + ronda;
  elVidas.textContent = E ? E.vidas : 0;
  elPuntos.textContent = E ? E.puntos : 0;
  if (E && modo === "libre" && E.puntos > (prog.libre[dif] || 0)) { prog.libre[dif] = E.puntos; prog.record = Math.max(prog.record, E.puntos); guardarProgreso(); }
  elRecord.textContent = modo === "libre" ? (prog.libre[dif] || 0) : prog.record;
}
function empezar() {
  ac();
  pausado = false; dirs.length = 0; quiereBomba = false;
  mostrar("jugando"); marcadores(); centrarCamara(true);
}
function iniciarLibre() {
  modo = "libre"; ronda = 1; enviadosPerfil = 0;
  E = nuevaRonda(dif, 1);
  empezar();
}
// Los niveles del mapa todavía no existen (sección 10 de los estándares): se avisa y no se abre nada.
function iniciarNivel(n) {
  if (!(n >= 1 && n <= TOTAL) || n > prog.hecho + 1) return;
  if (n > NIVELES_CREADOS) { aviso("🚧 Los niveles todavía no están creados"); return; }
  // Cuando existan: modo = "niveles"; nivel = n; E = construir({ …parámetros del nivel… }); empezar();   y al ganar: encolarNivel(ID) + celebración + mapa.abrir(n, true)
}
// n = nivel cuyo país se abre (por defecto, el que toca); alcanzado = true abre la vista principal de su zona (se ve subir el agua)
function abrirMapa(n, alcanzado) {
  mostrar("mapa");
  mapa.abrir(n || Math.min(TOTAL, prog.hecho + 1), alcanzado);
  pintarBotonMenu();
}
// Salir de una partida: se conservan el progreso y el récord, la partida en curso se pierde
function salirDePartida() { pausado = false; enviarPerfilLibre(); E = null; dirs.length = 0; }

// ---------- Mapa de niveles estándar (compartido/mapa-niveles.js, solo países): se ve el país donde va el jugador; 🗺️ Mapa = el mundo con los países abiertos ----------
const mapa = montarMapa({
  prefijo: ID,
  etapas: ETAPAS,
  unPais: true,                                    // abre el país donde va el jugador; los 20 niveles de un país van en 4 columnas × 5 filas
  columnas: 4,
  etiquetaContinuar: () => (prog.hecho === 0 ? "▶ Jugar" : "▶ Continuar"),
  botonesExtra: [{ icono: "♾️", texto: "Modo libre", clase: "b-morado", fn: () => mostrar("libre") }],   // el Modo libre se abre desde el mapa
  alCambiarVista: (esPrincipal) => { mapaEnPrincipal = esPrincipal; pintarBotonMenu(); },   // el ☰ se rotula según la vista
  progreso: () => ({ hecho: prog.hecho, max: Math.min(TOTAL, prog.hecho + 1) }),
  jugarNivel: iniciarNivel,
  infoNivel: (n) => (n > NIVELES_CREADOS ? { sub: "🚧", aria: "todavía no está creado" } : { sub: "" }),
  leyenda: "Encuentra la puerta 🚪 escondida bajo un bloque y entra cuando no quede ningún monstruo.",
  alInfo: () => abrirInfo(),
});

// ---------- Pausa (compartido/menu-pausa.js) ----------
// Mientras la ventana está abierta el juego se detiene. Niveles: «¿Salir?» (13.6). Modo libre: «Pausa» con «Salir a elegir dificultad» (13.7).
function alAbrirPausa() { pausado = true; dirs.length = 0; }
function reanudar() { pausado = false; btnMenu.blur(); }
// ⚙️ Ajustes dentro de las pausas (13.6 y 13.7): el ☰ está a la vista, así que Ajustes va aquí. La pausa NO se suelta: al cerrar Ajustes vuelve a abrirse
const extraAjustes = (pausa) => () => [{ icono: "⚙️", texto: "Ajustes", clase: "b-cielo", alElegir: () => abrirAjustes({ alCerrar: () => pausa().abrir() }) }];
const pausaLibre = crearMenuPausa({
  titulo: "Pausa",
  textoContinuar: "Seguir jugando",
  textoSalir: "Salir a elegir dificultad",
  ayudaSalir: "La partida termina; se guarda tu récord.",
  puedeAbrir: () => estado === "jugando" && modo === "libre",
  alAbrir: alAbrirPausa, alContinuar: reanudar,
  extras: extraAjustes(() => pausaLibre),
  alSalir: () => { salirDePartida(); mostrar("libre"); },
});
const pausaNivel = crearMenuPausa({
  titulo: "¿Salir?",
  textoContinuar: "Seguir jugando",
  textoSalir: "Salir al mapa",
  ayudaSalir: "Se pierde lo avanzado en este nivel.",
  puedeAbrir: () => estado === "jugando" && modo === "niveles",
  alAbrir: alAbrirPausa, alContinuar: reanudar,
  extras: extraAjustes(() => pausaNivel),
  alSalir: () => { salirDePartida(); abrirMapa(); },
});
$("barra-juego").addEventListener("click", () => (modo === "libre" ? pausaLibre : pausaNivel).abrir());
$("btn-mapa-juego").addEventListener("click", () => pausaNivel.abrir());   // 🗺️: pregunta «¿Salir?» y, si se confirma, abre el mapa
// ☰ (13.3): en una partida abre su pausa; en una vista interna del mapa vuelve «Atrás» al país; en las demás pantallas vuelve al menú principal (el mapa)
btnMenu.addEventListener("click", () => {
  if (estado === "mapa" && !mapa.esPrincipal()) mapa.principal();
  else if (estado === "jugando") (modo === "libre" ? pausaLibre : pausaNivel).abrir();
  else abrirMapa();
});

// ---------- Ventanas con el estilo de la pausa (.pausa-fondo + .pausa-panel): «Cómo se juega» y ⚙️ Ajustes. Sin confirm() ----------
function ventana(titulo, aria, alCerrar) {
  const foco = document.activeElement;
  const fondo = el("div", "pausa-fondo");
  fondo.setAttribute("role", "dialog"); fondo.setAttribute("aria-modal", "true"); fondo.setAttribute("aria-label", aria);
  const panel = el("div", "pausa-panel aj-panel");
  panel.appendChild(el("h2", "", titulo));
  fondo.appendChild(panel);
  let cerrada = false, bloqueada = () => false;
  function cerrar() {
    if (cerrada) return;
    cerrada = true;
    fondo.remove(); removeEventListener("keydown", tecla, true);
    try { if (foco && foco.focus) foco.focus({ preventScroll: true }); } catch (e) {}
    alCerrar();
  }
  const tecla = (e) => { if (e.key === "Escape" && !bloqueada()) { e.preventDefault(); e.stopPropagation(); cerrar(); } };   // en captura: la pausa no debe abrirse encima
  addEventListener("keydown", tecla, true);
  fondo.addEventListener("click", (e) => { if (e.target === fondo && !bloqueada()) cerrar(); });
  document.body.appendChild(fondo);
  return { panel, cerrar, bloquear: (f) => { bloqueada = f; } };
}
function botonVentana(lista, icono, texto, clase, fn) {
  const b = el("button", "b3d txt " + clase); b.type = "button";
  if (icono) b.appendChild(el("span", "b-ico", icono));
  b.appendChild(el("span", "", texto));
  b.addEventListener("click", fn);
  lista.appendChild(b);
  return b;
}

let infoAbierta = false;
function abrirInfo() {
  if (infoAbierta) return;
  infoAbierta = true;
  const v = ventana("💣 Cómo se juega", "Cómo se juega", () => { infoAbierta = false; if (estado === "jugando") reanudar(); });
  const t = el("div", "info-texto");
  for (const s of [
    "Muévete con las flechas o WASD (en el celular, con la cruz) y pon una bomba con el espacio o el botón 💣.",
    "La bomba explota a los 2 segundos en cruz y rompe los bloques. ¡Aléjate!",
    "Algunos bloques esconden mejoras: 💣 (hasta " + MAX_BOMBAS + " bombas a la vez), 🔥 (la llama llega hasta " + MAX_ALCANCE + " casillas) y ⚡ (más velocidad, " + NIVELES_VELOCIDAD + " niveles).",
    "❤️ da una vida extra (hasta " + MAX_VIDAS + ") y 🛡️ te protege de UN golpe de llama o de monstruo: se rompe y te da 1 segundo para escapar. Son poco comunes.",
    "La llama atraviesa las cajas: con alcance 2 rompe hasta 2 cajas seguidas, con 3 hasta 3, y así. Solo los muros fijos la detienen. Con mucho alcance, ¡cuidado con quedarte en su línea!",
    "Bajo un bloque se esconde la puerta 🚪: rómpelo, elimina a todos los monstruos y entra para pasar de ronda.",
    "Hay 5 tipos de monstruos: 🎈 globo, 🐛 gusano, 👻 fantasma, 🤖 robot (huye de las bombas) y 😈 demonio (te busca y pone sus propias bombas).",
  ]) t.appendChild(el("p", "", s));
  const lista = el("div", "pausa-opciones");
  const ok = botonVentana(lista, "▶", "Entendido", "b-verde", () => v.cerrar());
  v.panel.append(t, lista);
  try { ok.focus({ preventScroll: true }); } catch (e) {}
}

// ----- ⚙️ Ajustes (con el ⚙️ de la esquina en la vista principal del mapa, o desde la pausa): instalar solo este juego, madera clara/oscura, copia de seguridad y, mientras duren las pruebas, borrar el historial -----
// Borra en este dispositivo el progreso y el Modo libre elegido, quita de la cola los puntos pendientes de este juego y, con sesión, deja vacío el progreso de la cuenta
// (si no, la sincronización lo volvería a traer). NO toca los puntos que el perfil del portal ya recibió. Devuelve true (también en la cuenta), false (no se pudo en la cuenta) o null (sin sesión).
async function borrarHistorial() {
  reiniciando = true;
  const vacio = normalizar({});
  prog = vacio;
  try { for (const k of [CLAVE, CLAVE_LIBRE]) localStorage.removeItem(k); } catch (e) {}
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
function abrirAjustes({ alCerrar } = {}) {   // alCerrar: se llama al cerrar (así la pausa vuelve a abrirse)
  if (ajustesAbierto) return;
  ajustesAbierto = true;
  let ocupado = false;
  const v = ventana("⚙️ Ajustes", "Ajustes", () => { ajustesAbierto = false; notaInstalar = () => {}; if (alCerrar) alCerrar(); });
  v.bloquear(() => ocupado);
  const msg = el("p", "aj-nota"); msg.setAttribute("role", "status"); msg.hidden = true;
  const lista = el("div", "pausa-opciones");
  const decir = (t) => { msg.textContent = t; msg.hidden = !t; };
  v.panel.append(msg, lista);
  notaInstalar = decir;
  // 📲 Instalar solo este juego (si ya estás dentro de una app instalada no tiene sentido ofrecerlo)
  if (!yaEnApp) botonVentana(lista, "📲", "Instalar solo este juego", "b-azulmarino", instalarJuego);
  // 🌙/☀️ Madera clara/oscura (el botón flotante está oculto con data-madera-boton="oculto")
  const bMadera = botonVentana(lista, "🌙", "Madera oscura", "b-oro", () => {});
  bMadera.hidden = true;
  import("../compartido/fondo-madera.js").then((m) => {
    const pintar = () => { bMadera.firstChild.textContent = m.maderaOscura() ? "☀️" : "🌙"; bMadera.lastChild.textContent = m.maderaOscura() ? "Madera clara" : "Madera oscura"; };
    bMadera.addEventListener("click", () => { m.alternarMadera(); pintar(); });
    pintar(); bMadera.hidden = false;
  }).catch(() => {});
  botonVentana(lista, "💾", "Copia de seguridad", "b-azul", () => {
    import("../compartido/almacen.js").then((m) => m.abrirPanelCopias()).catch(() => decir("No se pudo abrir la copia de seguridad."));
  });
  if (MOSTRAR_BORRAR_HISTORIAL) {
    const TXT = "Borrar todo el historial y reiniciar";
    const borrar = botonVentana(lista, "🗑️", TXT, "b-rojo", async () => {
      if (ocupado) return;
      if (!borrar.dataset.seguro) {                // primer toque: pide confirmar (sin confirm())
        borrar.dataset.seguro = "1"; borrar.lastChild.textContent = "¿Seguro? Toca otra vez para borrar TODO";
        decir("Se borran los niveles pasados, los récords y el Modo libre elegido (en este dispositivo y en tu cuenta). Es solo para pruebas.");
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
  botonVentana(lista, "", "Cerrar", "b-cielo", () => v.cerrar());   // sin icono (13.8)
}

// ---------- Modo libre (13.7): pantalla propia, abierta desde el botón «♾️ Modo libre» de arriba del mapa ----------
$("btn-ajustes").addEventListener("click", () => abrirAjustes());   // ⚙️ de la esquina (solo se ve en la vista principal del mapa)
addEventListener("keydown", (e) => { if (e.key === "Escape" && estado === "libre") { e.preventDefault(); abrirMapa(); } });   // Esc en el Modo libre = volver al mapa
// Modo libre: pantalla propia, sin niveles. Grupo «Dificultad» (5 botones solo con emoji; el elegido b-oro on, los demás b-cielo), la nota, el récord de la dificultad y ▶ Jugar.
function pintarLibre() {
  const df = $("dif-fila");
  df.replaceChildren();
  for (const d of DIFICULTADES_LIBRE) {
    const b = el("button", "b3d txt " + (d.id === dif ? "b-oro on" : "b-cielo"));
    b.type = "button";
    b.appendChild(el("span", "b-ico", d.emoji));
    b.title = d.nombre; b.setAttribute("aria-label", d.nombre); b.setAttribute("aria-pressed", String(d.id === dif));
    b.addEventListener("click", () => { dif = d.id; guardarLibre(); sonido("cambiar"); pintarLibre(); });
    df.appendChild(b);
  }
  const d = difActual(), monstruos = d.bots.reduce((a, b) => a + b, 0);
  $("dif-nombre").textContent = d.emoji + " " + d.nombre + " · " + d.cols + "×" + d.filas + " casillas · " + monstruos + " monstruos · " + d.vidas + " vidas";
  $("nota-libre").textContent = "Cada ronda el mapa crece y se suma un monstruo del nivel más alto. Ganar aquí no da monedas ni puntos al perfil: solo guarda tu mejor marca.";
  const r = prog.libre[dif] || 0;
  $("libre-record").textContent = r ? "🏆 Récord " + d.emoji + ": " + r + " puntos" : "🏆 Aún sin récord en esta dificultad";
}
$("btn-libre-jugar").addEventListener("click", () => { guardarLibre(); iniciarLibre(); });

// ---------- Fin de partida («sobre el tablero», sección 6) ----------
function perder() {
  enviarPerfilLibre();
  $("finTitulo").textContent = "Se acabó";
  $("finTexto").textContent = "Llegaste a la ronda " + ronda + " con " + E.puntos + " puntos" + (E.puntos > 0 && E.puntos >= (prog.libre[dif] || 0) ? ". ¡Nuevo récord!" : ".");
  mostrar("fin");
}
$("otra").addEventListener("click", iniciarLibre);
$("fin-libre").addEventListener("click", () => mostrar("libre"));
$("fin-menu").addEventListener("click", () => abrirMapa());

// ---------- Entrada: teclado y cruz táctil ----------
const dirs = [];             // direcciones pulsadas; manda la última
let quiereBomba = false;
const TECLAS = { ArrowRight: "1,0", d: "1,0", D: "1,0", ArrowLeft: "-1,0", a: "-1,0", A: "-1,0", ArrowDown: "0,1", s: "0,1", S: "0,1", ArrowUp: "0,-1", w: "0,-1", W: "0,-1" };
const soltar = (k) => { const i = dirs.indexOf(k); if (i >= 0) dirs.splice(i, 1); };
addEventListener("keydown", (e) => {
  if (estado !== "jugando" || pausado) return;
  if (TECLAS[e.key]) { e.preventDefault(); soltar(TECLAS[e.key]); dirs.push(TECLAS[e.key]); }
  else if (e.key === " " || e.key === "b" || e.key === "B") { e.preventDefault(); if (!e.repeat) quiereBomba = true; }
});
addEventListener("keyup", (e) => { if (TECLAS[e.key]) soltar(TECLAS[e.key]); });
addEventListener("blur", () => { dirs.length = 0; });
for (const b of document.querySelectorAll("#cruz button")) {
  const k = b.dataset.d;
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); ac(); b.setPointerCapture(e.pointerId); soltar(k); dirs.push(k); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(ev, () => soltar(k));
}
$("bomba").addEventListener("pointerdown", (e) => { e.preventDefault(); ac(); quiereBomba = true; });

// ---------- Dibujo ----------
const MEJORAS = { bomba: "💣", fuego: "🔥", vel: "⚡", escudo: "🛡️", vida: "❤️" };
const cam = { x: 0, y: 0 };   // esquina superior izquierda de lo que se ve, en casillas
function rect(c, f, color, m = 0) { ctx.fillStyle = color; ctx.fillRect(c * TAM + m, f * TAM + m, TAM - 2 * m, TAM - 2 * m); }
function emoji(txt, x, y, tam) { ctx.font = tam + "px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(txt, x, y + 1); }
const centro = (ente) => { const k = ente.paso ? ente.t / ente.paso : 0; return { x: (ente.x + (ente.ox - ente.x) * k + 0.5) * TAM, y: (ente.y + (ente.oy - ente.y) * k + 0.5) * TAM }; };
// Hacia dónde mira la cámara: sigue al jugador y no se sale del mapa (si el mapa es más chico que la vista, queda centrado)
function metaCamara() {
  const p = centro(E.jugador);
  const eje = (pos, vis, total) => (total <= vis ? (total - vis) / 2 : Math.max(0, Math.min(total - vis, pos / TAM - vis / 2)));
  return { x: eje(p.x, VIS_C, E.cols), y: eje(p.y, VIS_F, E.filas) };
}
function centrarCamara(brusco) {
  if (!E) return;
  const m = metaCamara();
  if (brusco) { cam.x = m.x; cam.y = m.y; } else { cam.x += (m.x - cam.x) * 0.18; cam.y += (m.y - cam.y) * 0.18; }
}

function dibujar() {
  ctx.clearRect(0, 0, ANCHO, ALTO);
  if (!E) return;
  centrarCamara(false);
  ctx.save();
  ctx.translate(-cam.x * TAM, -cam.y * TAM);
  const c0 = Math.max(0, Math.floor(cam.x) - 1), c1 = Math.min(E.cols - 1, Math.ceil(cam.x + VIS_C) + 1);
  const f0 = Math.max(0, Math.floor(cam.y) - 1), f1 = Math.min(E.filas - 1, Math.ceil(cam.y + VIS_F) + 1);
  for (let f = f0; f <= f1; f++) for (let c = c0; c <= c1; c++) {
    const v = E.grid[f][c];
    if (v === 1) { rect(c, f, "#4b3f66"); rect(c, f, "#6f6190", 3); rect(c, f, "#5a4d7a", 7); }
    else {
      rect(c, f, (c + f) % 2 ? "#7bc96f" : "#6fbf64");
      if (v === 2) { rect(c, f, "#8a5a2b", 2); rect(c, f, "#b67b3e", 5); ctx.fillStyle = "#8a5a2b"; ctx.fillRect(c * TAM + 5, f * TAM + TAM / 2 - 1, TAM - 10, 2); ctx.fillRect(c * TAM + TAM / 2 - 1, f * TAM + 5, 2, TAM - 10); }
    }
  }
  // puerta: aparece al romper el bloque que la tapa; brilla cuando ya se puede entrar (sin monstruos vivos)
  const P = E.puerta;
  if (P.visible) {
    const abierta = puertaAbierta(E);
    ctx.globalAlpha = abierta ? 1 : 0.55;
    if (abierta) { ctx.fillStyle = "rgba(255,230,120," + (0.35 + 0.2 * Math.sin(E.tic / 8)) + ")"; ctx.fillRect(P.x * TAM, P.y * TAM, TAM, TAM); }
    emoji("🚪", (P.x + 0.5) * TAM, (P.y + 0.5) * TAM, 28);
    ctx.globalAlpha = 1;
  }
  for (const i of E.items) emoji(MEJORAS[i.tipo], (i.x + 0.5) * TAM, (i.y + 0.5) * TAM, 24);
  for (const b of E.bombas) {
    const late = 1 + 0.08 * Math.sin(b.t / 5) + (b.t < 40 ? 0.08 : 0);
    ctx.fillStyle = b.dueno ? "#5a1230" : "#1c1c22"; ctx.beginPath(); ctx.arc((b.x + 0.5) * TAM, (b.y + 0.55) * TAM, TAM * 0.36 * late, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.arc((b.x + 0.4) * TAM, (b.y + 0.42) * TAM, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.t % 10 < 5 ? "#ffd23f" : "#ff6b3d"; ctx.beginPath(); ctx.arc((b.x + 0.62) * TAM, (b.y + 0.18) * TAM, 4, 0, Math.PI * 2); ctx.fill();
  }
  for (const q of E.fuegos) {
    const a = Math.min(1, q.t / (DURACION_FUEGO * 0.6));
    ctx.globalAlpha = a; rect(q.x, q.y, "#ff7a1a", 2); rect(q.x, q.y, "#ffd23f", 9); ctx.globalAlpha = 1;
  }
  for (const e of E.enemigos) { const p = centro(e); emoji(BOTS[e.nivel].emoji, p.x, p.y, 28); }
  const p = centro(E.jugador);
  if (E.inv % 12 < 8) emoji("🧑‍🚀", p.x, p.y, 28);   // parpadea mientras es invulnerable
  if (E.escudo) {                                  // 🛡️ puesto: aro azul que late alrededor del jugador
    const l = 19 + Math.sin(E.tic / 8) * 1.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, l, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(120,200,255,.22)"; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(150,220,255,.95)"; ctx.stroke();
  }
  ctx.restore();
  // mejoras y monstruos que quedan (esquina de arriba a la izquierda del tablero)
  ctx.font = "700 14px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  const vel = PASO_JUGADOR - E.jugador.paso + 1;   // nivel de velocidad, de 1 a NIVELES_VELOCIDAD
  const texto = "💣 " + E.maxBombas + "/" + MAX_BOMBAS + "  🔥 " + E.alcance + "/" + MAX_ALCANCE + "  ⚡ " + vel + "/" + NIVELES_VELOCIDAD + (E.escudo ? "  🛡️" : "") + "  👾 " + E.enemigos.length;
  ctx.fillStyle = "rgba(30,10,60,.75)"; ctx.fillRect(0, 0, Math.ceil(ctx.measureText(texto).width) + 16, 26);
  ctx.fillStyle = "#fff"; ctx.fillText(texto, 8, 14);
  if (destello > 0) { ctx.fillStyle = "rgba(255,255,255," + destello / 40 + ")"; ctx.fillRect(0, 0, ANCHO, ALTO); }
}

// ---------- Ciclo (paso fijo de 1/60 s, igual en pantallas de 60, 90 o 120 Hz) ----------
function cuadro1() {
  if (estado !== "jugando" || !E) return;
  const d = dirs.length ? dirs[dirs.length - 1].split(",").map(Number) : [0, 0];
  const eventos = paso(E, { dx: d[0], dy: d[1], bomba: quiereBomba });
  quiereBomba = false;
  let cambio = false;
  for (const ev of eventos) {
    cambio = true;
    if (ev.tipo === "explota") destello = Math.max(destello, 6);
    if (ev.tipo === "item" && ev.item === "vida") sonido("vida");
    else if (["poner", "explota", "bloque", "enemigo", "item", "muerte", "puerta", "escudo"].includes(ev.tipo)) sonido(ev.tipo);
    if (ev.tipo === "gano") { sonido("gano"); rondaLimpia(); }
    if (ev.tipo === "perdio") { sonido("perdio"); marcadores(); perder(); return; }
  }
  if (cambio) marcadores();
}
// Modo libre: tras limpiar la ronda empieza otra más difícil, conservando vidas, puntos y mejoras
function rondaLimpia() {
  ronda++;
  E = nuevaRonda(dif, ronda, Math.random, E);
  dirs.length = 0;
  marcadores(); centrarCamara(true);
}

let ultimo = 0, acum = 0;
function cuadro(ahora) {
  requestAnimationFrame(cuadro);
  if (!ultimo) ultimo = ahora;
  acum = Math.min(acum + (ahora - ultimo), 100);
  ultimo = ahora;
  if (pausado) acum = 0;
  else while (acum >= 1000 / 60) { acum -= 1000 / 60; if (destello > 0) destello--; cuadro1(); }
  dibujar();
}

abrirMapa();   // lo primero que se ve: el país donde va el jugador (México si es nuevo), con «▶ Jugar» o «▶ Continuar» en el centro
requestAnimationFrame(cuadro);
