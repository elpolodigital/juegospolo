// Ruta: explotacolores/juego-explotacolores.js
// «Explota colores» (id de puntos: explotacolores). Toca un grupo de 3 o más bloques del mismo color y se quita al instante;
// los de arriba caen y llegan bloques nuevos, también muy rápido. Una PAREJA no se puede tocar. Tablero estándar de 15 × 8.
// TIEMPO: empiezas con 15 s (el reloj corre desde tu primer toque) y cada grupo que rompes suma un poco. Si juntas muchos puntos muy rápido
// (2 000 en 5 s) se enciende la 🔥 ZONA DE FUEGO: llamas alrededor de la pantalla y puntos ×2.
//
// INICIO CON MAPA (estándar «estilo Deslizante», ESTANDARES-juegos.md, sección 13): al abrir se ve UNA vez la pantalla de inicio
// (♾️ Modo libre · ▶ Jugar · 🗺️ Mapa · ⚙️ Ajustes); de ahí en adelante el menú principal es el MAPA de países (195 × 20 = 3 900 niveles).
// Los niveles TODAVÍA NO EXISTEN: el mapa funciona completo y cada nivel muestra 🚧 (ver NIVELES_CREADOS y jugarNivel).
import { COLUMNAS, FILAS, MIN_GRUPO, DIFICULTADES, crearTablero, grupoEn, tamanosJugables, puntosGrupo, quitarGrupo } from "./logica-explotacolores.js";
import { crearEtapas } from "../compartido/etapas-mapa.js";
import { montarMapa } from "../compartido/mapa-niveles.js";
import { crearMenuPausa } from "../compartido/menu-pausa.js";
import { leerCola, guardarCola } from "../compartido/cola-puntos.js";

const ID = "explotacolores", CLAVE = "explotacolores_progreso_v1", CLAVE_LIBRE = "explotacolores_libre_v1";
// ----- Tiempo (igual en todos los niveles y en el Modo libre) -----
const TIEMPO_INICIAL = 15;      // segundos con los que empiezas; el reloj no corre hasta tu primer toque
const TIEMPO_MAX = 30;          // lo máximo que se puede acumular (la barra se ve llena con esto)
const SEG_BASE = 0.2;           // al romper un grupo ganas  SEG_BASE + SEG_POR_BLOQUE × (bloques del grupo)  segundos…
const SEG_POR_BLOQUE = 0.05;    // …(de 3 → +0,35 s · de 10 → +0,7 s) pero nunca más de SEG_MAX por toque: así un grupo enorme no regala tiempo sin límite
const SEG_MAX = 0.9;
// ----- 🔥 Zona de fuego: muchos puntos muy rápido = llamas alrededor de la pantalla y puntos ×2 -----
const FUEGO_PUNTOS = 2000;      // se enciende al juntar esta cantidad de puntos (sin contar el ×2)…
const FUEGO_VENTANA = 5;        // …en esta cantidad de segundos de juego
const FUEGO_SALIR = 1000;       // y se apaga cuando, en esos mismos segundos, ya llevas menos de esto
const FUEGO_X = 2;              // multiplicador de puntos mientras está encendido
const GRAVEDAD = 170, V_MAX = 45;               // filas/s² y filas/s: una columna entera cae en ~0,4 s
const COLORES = ["#ff2b3f", "#1f8bff", "#12e04a", "#ffe11a", "#b83dff", "#ff8a00", "#00e0ff"];   // rojo, azul, verde, amarillo, morado, naranja, cian: saturados al máximo
const FORMAS = ["●", "▲", "■", "◆", "★", "♥", "✚"]; // además del color, cada color tiene su figura (ayuda si no distingues colores)

const ETAPAS = crearEtapas({ porEtapa: 20, soloPaises: true });   // 195 países (México primero) × 20 niveles = 3 900 (estándar A-bis)
const TOTAL = ETAPAS.total;
const $ = (id) => document.getElementById(id);
const lienzo = $("tablero"), ctx = lienzo.getContext("2d");
const fcv = $("fuego"), fctx = fcv.getContext("2d");   // llamas de toda la pantalla (a media resolución: son borrosas y así pesan menos)

// Estado. pantalla: "pantalla-inicio" | "pantalla-libre" | "juego" | "mapa".  fase (solo en «juego»): "juego" | "fin".  modo: "libre" | "nivel".
let pantalla = "pantalla-inicio", fase = "juego", modo = "libre";
let dif = DIFICULTADES[2], t = null, jug = null, puntos = 0, tiempo = TIEMPO_INICIAL, vivo = 0, empezo = false, pausado = false;
let fuego = false, intensidad = 0, eventos = [], chispas = [];   // zona de fuego: ¿encendida?, qué tan visible está (0 a 1), puntos recientes {t, p} y partículas
let spr = [];                                    // un dibujo ya pintado de cada color (se rehace al cambiar el tamaño)
let pops = [], geo = { cel: 20, w: 0, h: 0 };
let reiniciando = false;                          // true mientras se borra el historial: la sincronización no vuelve a traer lo borrado

// ----- Progreso local primero: { m: { "<colores>": mejor puntaje }, hechos: nivel más alto pasado (0 = ninguno), t } -----
// «hechos» es UN solo número (los niveles se abren en orden). Lo guardado antes de agregar el mapa no lo traía: se lee como 0.
const obj = (x) => (x && typeof x === "object" ? x : {});
function limpiar(p) {
  if (!p || typeof p !== "object") return null;
  const m = {};
  for (const k in obj(p.m)) { const v = Math.floor(Number(p.m[k])); if (v > 0) m[k] = v; }
  return { m, hechos: Math.max(0, Math.min(TOTAL, Math.floor(Number(p.hechos)) || 0)), t: Number(p.t) || 0 };
}
let prog = { m: {}, hechos: 0, t: 0 }, nube = null;
try { prog = limpiar(JSON.parse(localStorage.getItem(CLAVE))) || prog; } catch (e) {}
function guardarProg() {
  prog.t = Date.now();
  try { localStorage.setItem(CLAVE, JSON.stringify(prog)); } catch (e) {}
  if (nube) nube.guardado();
}
const hechoMax = () => prog.hechos;               // nivel más alto pasado (0 = ninguno)
const mejorDe = (colores) => Number(prog.m[colores]) || 0;
function guardarRecord(colores, p) {
  if (p <= mejorDe(colores)) return false;
  prog.m[colores] = p;
  guardarProg();
  return true;
}
import("../compartido/progreso.js").then((m) => {
  nube = m.conectar(ID, {
    clave: CLAVE,
    fusionar: (a, b) => {
      if (reiniciando) return null;               // se está borrando todo: no se une nada
      a = limpiar(a); b = limpiar(b);
      if (!a && !b) return null;
      return { m: m.unirMaximos(a && a.m, b && b.m) || {}, hechos: Math.max(a ? a.hechos : 0, b ? b.hechos : 0), t: Math.max(a ? a.t : 0, b ? b.t : 0) };
    },
    alCambiar: (v) => {                           // la nube trajo algo nuevo: se redibuja lo que esté a la vista
      prog = limpiar(v) || prog;
      mapa.refrescar();
      if (pantalla === "pantalla-libre") pintarLibre();
      if (pantalla === "juego") chips();
    },
  });
  nube.guardado();                                // sube lo que ya hubiera en el dispositivo
}).catch(() => {});

// ----- Sesión (13.3: chip arriba a la derecha; sin Firebase no pasa nada) -----
let haySesion = false, jugadorMod = null;
import("../compartido/jugador.js").then((j) => {
  jugadorMod = j;
  j.alCambiarSesion((u) => {
    haySesion = !!u;
    $("sesion").textContent = u ? (u.displayName || "Jugador") : "👤 Iniciar sesión";
    $("sesion").classList.toggle("tocable", !u);
  });
}).catch(() => { $("sesion").textContent = "Sin sesión"; });
$("sesion").addEventListener("click", async () => {
  if (haySesion) return;
  if (!jugadorMod) { aviso("Sin conexión: no se puede iniciar sesión ahora"); return; }
  try { await jugadorMod.entrar(); } catch (e) { aviso("No se pudo iniciar sesión. Revisa tu conexión."); }
});

function aviso(texto) {
  const a = $("aviso"); a.textContent = texto; a.hidden = false;
  clearTimeout(aviso.t); aviso.t = setTimeout(() => (a.hidden = true), 2400);
}

// ----- Instalar SOLO este juego (manifest-explotacolores.webmanifest + sw-explotacolores.js; no baja ningún otro juego del portal) -----
// ES_APP_SOLA = abierto desde SU PROPIO ícono instalado (start_url trae «?app=1»; se recuerda en sessionStorage por si se recarga). Ahí el portal no existe:
// se oculta 🎮 (llevaría fuera del alcance de la app). Abierto dentro de la app del portal o en el navegador, todo sigue como siempre.
const ES_APP_SOLA = (() => {
  try { if (new URLSearchParams(location.search).has("app")) sessionStorage.setItem("explotacolores_app", "1"); } catch (e) {}
  let marca = false; try { marca = sessionStorage.getItem("explotacolores_app") === "1"; } catch (e) {}
  return marca && (matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true);
})();
if (ES_APP_SOLA) $("btn-portal").hidden = true;
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw-explotacolores.js", { scope: "./" }).catch(() => {});

const yaEnApp = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;
let eventoInstalar = (window.__pwa && window.__pwa.evento) || null;
let notaInstalar = () => {};                      // la fija la ventana de Ajustes mientras está abierta (muestra el mensaje ahí dentro)
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); eventoInstalar = e; });
addEventListener("appinstalled", () => { eventoInstalar = null; notaInstalar("✅ Listo: busca «Explota colores» en tu pantalla de inicio."); });
async function instalarJuego() {
  if (eventoInstalar) { const e = eventoInstalar; eventoInstalar = null; e.prompt(); await e.userChoice.catch(() => {}); return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const otraApp = /FBAN|FBAV|Instagram|WhatsApp|MicroMessenger|TikTok|Snapchat|Line\/|; wv\)/i.test(navigator.userAgent);
  notaInstalar(ios ? "En iPhone/iPad: toca Compartir (el cuadro con la flecha) y luego «Agregar a pantalla de inicio»."
    : otraApp ? "Estás en el navegador interno de otra app (WhatsApp, Facebook, Instagram…) y ahí no se puede instalar. Toca ⋮ y elige «Abrir en Chrome»."
    : "Abre el menú de Chrome (⋮) y elige «Instalar aplicación» o «Agregar a la pantalla de inicio». Si no aparece, comprueba que no estés en modo incógnito y que Chrome esté actualizado.");
}

// ----- Mapa de niveles (13.4): se ve solo el país donde vas; 🗺️ Mapa = el mundo con los países abiertos -----
let mapaEnPrincipal = true;
const mapa = montarMapa({
  prefijo: ID,
  etapas: ETAPAS,
  unPais: true,
  columnas: 4,                                    // los 20 niveles de un país: 4 columnas × 5 filas
  etiquetaContinuar: () => (hechoMax() === 0 ? "▶ Jugar" : "▶ Continuar"),
  botonesExtra: [{ icono: "♾️", texto: "Modo libre", clase: "b-morado", fn: () => mostrar("pantalla-libre") }],
  alCambiarVista: (esPrincipal) => { mapaEnPrincipal = esPrincipal; pintarBotonMenu(); },
  progreso: () => { const h = hechoMax(); return { hecho: h, max: Math.min(TOTAL, h + 1) }; },
  jugarNivel: (n) => jugarNivel(n - 1),
  infoNivel: (n) => (n > NIVELES_CREADOS ? { sub: "🚧", aria: "todavía no está creado" } : { sub: "", aria: "" }),   // cuando haya niveles: mejor puntaje, estrellas…
});
// n = nivel cuya etapa se abre (por defecto, el que toca); alcanzado = true abre la vista principal de su país (se ve subir el agua)
function abrirMapa(n, alcanzado) { mostrar("mapa"); mapa.abrir(n || Math.min(TOTAL, hechoMax() + 1), alcanzado); pintarBotonMenu(); }

// ----- Pantallas y botón ☰ (13.3) -----
function pintarBotonMenu() {
  const b = $("btn-menu");
  const enMapa = pantalla === "mapa";
  b.hidden = pantalla === "pantalla-inicio" || (enMapa && mapa.esPrincipal());   // ni en el inicio ni en la vista principal del mapa
  const texto = enMapa ? "Atrás" : pantalla === "juego" && modo === "libre" && fase === "juego" ? "Pausa" : "Volver al menú principal";
  b.title = texto; b.setAttribute("aria-label", texto);
}
function mostrar(nombre) {                        // nombre: "pantalla-inicio" | "pantalla-libre" | "juego" | "mapa" | "inicio" (= abrir el mapa)
  if (nombre === "inicio") { abrirMapa(); return; }
  pantalla = nombre;
  for (const p of ["pantalla-inicio", "pantalla-libre"]) $(p).hidden = p !== nombre;
  const juego = nombre === "juego";
  lienzo.hidden = !juego; $("barra-nivel").hidden = !juego; $("cuadros").hidden = !juego; $("racha").hidden = !juego; $("fin").hidden = true;
  $("hud-sesion").hidden = false;
  if (!juego) { $("giro").hidden = true; apagarFuego(); soltarOrientacion(); }
  if (nombre !== "mapa") mapa.cerrar();
  pintarBotonMenu();
  if (nombre === "pantalla-libre") pintarLibre();
  if (juego) acomodar();
}

$("btn-menu").addEventListener("click", () => {
  if (pantalla === "mapa") { if (!mapa.esPrincipal()) mapa.principal(); }                       // «Atrás» dentro del mapa
  else if (pantalla === "juego" && fase === "juego") (modo === "libre" ? pausaLibre : pausaSalir).abrir();
  else mostrar("inicio");                                                                        // Modo libre, resultado: al mapa
});
$("btn-inicio-jugar").addEventListener("click", () => { if (hechoMax() === 0) abrirMapa(1); else jugarNivel(Math.min(TOTAL, hechoMax() + 1) - 1); });
$("btn-inicio-libre").addEventListener("click", () => mostrar("pantalla-libre"));
$("btn-inicio-mapa").addEventListener("click", () => abrirMapa());
$("btn-inicio-ajustes").addEventListener("click", () => abrirAjustes());

// ----- Modo libre (13.7): 5 dificultades estándar (= número de colores) -----
let libreDif = 2;                                  // índice de DIFICULTADES (Normal)
try { const g = JSON.parse(localStorage.getItem(CLAVE_LIBRE)); if (g && DIFICULTADES[g.d]) libreDif = g.d; } catch (e) {}
const guardarLibre = () => { try { localStorage.setItem(CLAVE_LIBRE, JSON.stringify({ d: libreDif })); } catch (e) {} };

function pintarLibre() {
  const fila = $("dif-fila");
  fila.replaceChildren();
  DIFICULTADES.forEach((d, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "b3d txt " + (i === libreDif ? "b-oro on" : "b-cielo");
    b.innerHTML = '<span class="b-ico">' + d.emoji + "</span>";
    b.title = d.nombre; b.setAttribute("aria-label", d.nombre); b.setAttribute("aria-pressed", String(i === libreDif));
    b.addEventListener("click", () => { libreDif = i; guardarLibre(); pintarLibre(); });
    fila.appendChild(b);
  });
  const d = DIFICULTADES[libreDif];
  $("dif-nombre").textContent = d.emoji + " " + d.nombre + " · " + d.nota;
  $("libre-nota").textContent = "Empiezas con " + TIEMPO_INICIAL + " s y cada grupo que rompes suma un poco. Las parejas no se pueden tocar. Si juntas " + FUEGO_PUNTOS.toLocaleString("es") + " puntos en " + FUEGO_VENTANA + " s entras a la 🔥 zona de fuego: puntos ×" + FUEGO_X + ". Aquí no hay monedas ni puntos al perfil: solo se guarda tu récord.";
  const r = mejorDe(d.colores);
  $("libre-record").textContent = r ? "🏆 Récord " + d.emoji + ": " + r.toLocaleString("es") : "🏆 Aún sin récord en esta dificultad";
}
$("btn-libre-jugar").addEventListener("click", () => iniciar(DIFICULTADES[libreDif]));
$("b-otra").addEventListener("click", () => iniciar(dif));
$("b-cambiar").addEventListener("click", () => mostrar("pantalla-libre"));

function iniciar(d) {                              // arranca una ronda de Modo libre
  dif = d; libreDif = DIFICULTADES.indexOf(d); guardarLibre();
  modo = "libre"; fase = "juego";
  t = crearTablero(d.colores); jug = tamanosJugables(t);
  puntos = 0; tiempo = TIEMPO_INICIAL; vivo = 0; empezo = false; pausado = false; pops = [];
  apagarFuego();
  $("nombre-nivel").textContent = "♾️ Modo libre " + d.emoji;
  $("barra-juego").title = "Pausa";
  $("btn-mapa-juego").hidden = true;               // el 🗺️ solo en los niveles
  mostrar("juego"); chips();
}

// Los niveles todavía no existen. Cuando existan: modo = "nivel"; fase = "juego"; armar el tablero del nivel; poner su nombre en #nombre-nivel y mostrar el 🗺️ (13.6).
function jugarNivel(i) {
  if (!(i >= 0 && i < TOTAL) || i > hechoMax()) return;
  if (i + 1 > NIVELES_CREADOS) { aviso("🚧 Los niveles todavía no están creados"); return; }
}

// ----- Pausas (13.6 y 13.7): el cronómetro y los toques se detienen mientras la ventana está abierta -----
const alAbrir = () => { pausado = true; }, alContinuar = () => { pausado = false; };
const pausaLibre = crearMenuPausa({
  titulo: "Pausa",
  textoContinuar: "Seguir jugando",
  textoSalir: "Salir a elegir tablero",
  ayudaSalir: "Se pierde el puntaje de esta ronda.",
  puedeAbrir: () => pantalla === "juego" && modo === "libre" && fase === "juego",
  alAbrir, alContinuar,
  alSalir: () => { pausado = false; mostrar("pantalla-libre"); },
});
const pausaSalir = crearMenuPausa({                // «¿Salir?» de un nivel (se usará cuando existan los niveles)
  titulo: "¿Salir?",
  textoContinuar: "Seguir jugando",
  textoSalir: "Salir al mapa",
  ayudaSalir: "Se pierde lo avanzado en este nivel.",
  puedeAbrir: () => pantalla === "juego" && modo === "nivel" && fase === "juego",
  alAbrir, alContinuar,
  alSalir: () => { pausado = false; mostrar("inicio"); },
});
$("barra-juego").addEventListener("click", () => (modo === "libre" ? pausaLibre : pausaSalir).abrir());
$("btn-mapa-juego").addEventListener("click", () => pausaSalir.abrir());

// ----- Tamaño y posición: el tablero estándar es 15×8 (casi 2:1, como una pantalla de PC) y se agranda lo más posible -----
// Encima va la barra de tiempo. Nunca pisa la barra superior, los cuadros ni los botones fijos de las esquinas de abajo (🌙 y ⛶).
const ALTO_RACHA = 26;
function acomodar() {
  const W = innerWidth, H = innerHeight, dpr = devicePixelRatio || 1;
  const bajo = matchMedia("(orientation: landscape) and (max-height: 560px)").matches;   // celular horizontal: barra y cuadros pasan a una columna a la izquierda (inmersivo.css)
  $("hud-sesion").hidden = bajo;                    // en una pantalla tan baja el chip de sesión estorba arriba a la derecha: se oculta durante la partida
  const izq = bajo ? 250 : 4;
  const arriba = bajo ? 8 : Math.ceil($("cuadros").getBoundingClientRect().bottom) + 8;
  const esquinas = [{ x: 0, y: H - 64, w: 64, h: 64 }, { x: W - 64, y: H - 64, w: 64, h: 64 }];
  const choca = (g) => esquinas.some((e) => !(g.x + g.w <= e.x || e.x + e.w <= g.x || g.y + g.h <= e.y || e.y + e.h <= g.y));
  const poner = (der, abajo) => {                   // el tablero más grande que cabe dejando «der» px a la derecha y «abajo» px abajo
    const cel = Math.max(10, Math.floor(Math.min((W - izq - der) / COLUMNAS, (H - arriba - abajo - ALTO_RACHA) / FILAS)));
    const w = cel * COLUMNAS, h = cel * FILAS;
    const centrado = Math.round((W - w) / 2);
    const x = centrado >= izq ? centrado : Math.round(izq + (W - izq - der - w) / 2);
    const y0 = Math.round(arriba + (W < H ? 12 : Math.max(0, (H - arriba - abajo - h - ALTO_RACHA) / 2)));   // celular vertical: pegado a los cuadros; si no, centrado
    return { cel, w, h, x, y0, y: y0 + ALTO_RACHA };
  };
  // se prueba lo más grande primero; solo si choca con un botón de las esquinas se deja espacio
  const g = [poner(4, 8), poner(64, 8), poner(4, 64)].map((c) => ({ ...c, choca: choca(c) })).sort((a, b) => a.choca - b.choca || b.cel - a.cel)[0];
  const { cel, w, h, x, y0, y } = g;
  Object.assign(lienzo.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
  lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  geo = { cel, w, h };
  hacerSprites(cel, dpr);
  Object.assign($("racha").style, { left: x + "px", top: y0 + 2 + "px", width: w + "px" });
  Object.assign($("fin").style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
  fcv.width = Math.ceil(W / 2); fcv.height = Math.ceil(H / 2);
  // En un celular vertical el tablero queda limitado por el ancho: se ofrece ponerlo en horizontal (también basta con girar el celular)
  const girar = $("giro");
  girar.hidden = !(matchMedia("(pointer: coarse)").matches && W < H);
  girar.style.top = Math.min(y + h + 14, H - 130) + "px";
}
addEventListener("resize", () => { if (pantalla === "juego") acomodar(); });

// Poner el celular en horizontal (Android con Chrome: necesita pantalla completa; iPhone/iPad no lo permiten: ahí solo se avisa que giren el celular)
async function ponerHorizontal() {
  try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); } catch (e) {}
  try { await screen.orientation.lock("landscape"); }
  catch (e) { aviso("Gira tu celular de lado para jugar en horizontal 📱"); }
}
function soltarOrientacion() { try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {} }
$("giro").addEventListener("click", ponerHorizontal);

// Un dibujo por color (degradado, borde, brillo y figura), pintado una vez por tamaño: dibujar 300 bloques por cuadro sale casi gratis
function tono(hex, t) {                             // t > 0 aclara hacia el blanco, t < 0 oscurece hacia el negro
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(t >= 0 ? v + (255 - v) * t : v * (1 + t)));
  return "rgb(" + c.join(",") + ")";
}
function hacerSprites(cel, dpr) {
  const px = Math.max(1, Math.round(cel * dpr));
  spr = COLORES.map((col, i) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = px;
    const g = cv.getContext("2d");
    g.scale(px / cel, px / cel);                    // se dibuja en unidades de celda
    const m = cel * 0.05, s = cel - 2 * m, r = cel * 0.24;
    const gr = g.createLinearGradient(0, m, 0, m + s);
    gr.addColorStop(0, tono(col, 0.4)); gr.addColorStop(0.5, col); gr.addColorStop(1, tono(col, -0.2));
    g.fillStyle = gr;
    g.beginPath(); g.roundRect(m, m, s, s, r); g.fill();
    g.lineWidth = Math.max(1, cel * 0.045); g.strokeStyle = tono(col, -0.45); g.stroke();
    g.fillStyle = "rgba(255,255,255,.42)";          // brillo de arriba
    g.beginPath(); g.roundRect(m + s * 0.1, m + s * 0.08, s * 0.8, s * 0.3, r * 0.7); g.fill();
    g.fillStyle = "rgba(255,255,255,.72)"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold " + Math.floor(cel * 0.44) + "px system-ui, sans-serif";
    g.fillText(FORMAS[i], cel / 2, cel / 2 + cel * 0.05);
    return cv;
  });
}

const poner = (el, txt) => { if (el.textContent !== txt) el.textContent = txt; };   // no toca el DOM si no cambió (se llama en cada cuadro)
function chips() {
  poner($("c-puntos"), puntos.toLocaleString("es"));
  poner($("c-tiempo"), Math.max(0, Math.ceil(tiempo)) + " s");
  const r = mejorDe(dif.colores);
  poner($("c-record"), r ? r.toLocaleString("es") : "–");
}
function pintarTiempo() {                           // ancho y color de la barra: rojo casi vacía, amarillo a la mitad, verde llena; naranja ardiente en la zona de fuego
  const p = Math.max(0, Math.min(1, tiempo / TIEMPO_MAX)), rell = $("racha-rell"), hue = Math.round(p * 120);
  rell.style.width = p * 100 + "%";
  rell.style.background = fuego ? "linear-gradient(180deg,#ffe36b,#ff5a00)" : "linear-gradient(180deg,hsl(" + hue + ",100%,68%),hsl(" + hue + ",100%,46%))";
  $("racha").classList.toggle("peligro", tiempo < 5 && empezo && !fuego);
  $("racha").classList.toggle("fuego", fuego);
  poner($("racha-txt"), (fuego ? "🔥 ZONA DE FUEGO ×" + FUEGO_X + " · " : "⏱️ ") + Math.max(0, Math.ceil(tiempo)) + " s");
}

// ----- 🔥 Zona de fuego -----
// Se mide con los puntos BASE (sin el ×2) ganados en los últimos FUEGO_VENTANA segundos de juego (el reloj de «vivo»: no cuenta pausas ni el rato antes del primer toque).
function actualizarFuego() {
  while (eventos.length && eventos[0].t < vivo - FUEGO_VENTANA) eventos.shift();
  let s = 0;
  for (const e of eventos) s += e.p;
  if (!fuego && s >= FUEGO_PUNTOS) {
    fuego = true;
    poner($("lab-puntos"), "Puntos 🔥×" + FUEGO_X);
    pops.push({ x: geo.w / 2, y: geo.h / 2, t: 0, txt: "🔥 ¡ZONA DE FUEGO! ×" + FUEGO_X, grande: true, dur: 1.4 });
  } else if (fuego && s < FUEGO_SALIR) {
    fuego = false;
    poner($("lab-puntos"), "Puntos");
  }
}
function apagarFuego() {                            // al empezar, terminar o salir: todo a cero y sin llamas
  fuego = false; intensidad = 0; eventos = []; chispas = [];
  poner($("lab-puntos"), "Puntos");
  fctx.clearRect(0, 0, fcv.width, fcv.height);
}
const MOVIMIENTO_REDUCIDO = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Llamas en los bordes de TODA la pantalla: un resplandor que late y chispas que suben (abajo) o se meten (a los lados). Sube y baja suavemente (intensidad)
function dibujarFuego(dt) {
  intensidad = Math.max(0, Math.min(1, intensidad + (fuego ? dt / 0.4 : -dt / 0.7)));
  const W = fcv.width, H = fcv.height;
  fctx.clearRect(0, 0, W, H);
  if (intensidad <= 0) { chispas.length = 0; return; }
  const esc = H / 360, ancho = Math.min(W, H) * 0.22;
  const a = 0.5 * intensidad * (0.85 + 0.15 * Math.sin(performance.now() / 90));
  const borde = (x0, y0, x1, y1, rx, ry, rw, rh) => {
    const g = fctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(255,120,0," + a + ")"); g.addColorStop(0.45, "rgba(255,50,0," + a * 0.4 + ")"); g.addColorStop(1, "rgba(255,50,0,0)");
    fctx.fillStyle = g; fctx.fillRect(rx, ry, rw, rh);
  };
  borde(0, H, 0, H - ancho * 1.5, 0, H - ancho * 1.5, W, ancho * 1.5);
  borde(0, 0, ancho, 0, 0, 0, ancho, H);
  borde(W, 0, W - ancho, 0, W - ancho, 0, ancho, H);
  borde(0, 0, 0, ancho * 0.7, 0, 0, W, ancho * 0.7);
  if (MOVIMIENTO_REDUCIDO) return;                  // sin chispas si la persona pidió menos movimiento
  for (let n = Math.round(dt * 240 * intensidad + Math.random()); n > 0 && chispas.length < 220; n--) {
    const lado = Math.random(), s = { vida: 0, max: 0.5 + Math.random() * 0.7, r: (10 + Math.random() * 18) * esc };
    s.vida = s.max;
    if (lado < 0.55) Object.assign(s, { x: Math.random() * W, y: H + 4, vx: (Math.random() - 0.5) * 20 * esc, vy: -(60 + Math.random() * 150) * esc });
    else if (lado < 0.78) Object.assign(s, { x: -4, y: H * (0.3 + Math.random() * 0.7), vx: (20 + Math.random() * 60) * esc, vy: -(50 + Math.random() * 150) * esc });
    else Object.assign(s, { x: W + 4, y: H * (0.3 + Math.random() * 0.7), vx: -(20 + Math.random() * 60) * esc, vy: -(50 + Math.random() * 150) * esc });
    chispas.push(s);
  }
  fctx.globalCompositeOperation = "lighter";
  chispas = chispas.filter((s) => {
    s.vida -= dt; if (s.vida <= 0) return false;
    s.x += s.vx * dt; s.y += s.vy * dt;
    const f = s.vida / s.max, r = s.r * (0.5 + f * 0.8), col = f > 0.65 ? "255,230,120" : f > 0.35 ? "255,140,20" : "230,40,10";
    const g = fctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
    g.addColorStop(0, "rgba(" + col + "," + 0.6 * f * intensidad + ")"); g.addColorStop(1, "rgba(" + col + ",0)");
    fctx.fillStyle = g; fctx.beginPath(); fctx.arc(s.x, s.y, r, 0, 6.2832); fctx.fill();
    return true;
  });
  fctx.globalCompositeOperation = "source-over";
}

// ----- Toque: responde al instante, sin esperar a que termine ninguna caída -----
lienzo.addEventListener("pointerdown", (e) => {
  if (pantalla !== "juego" || fase !== "juego" || pausado) return;
  e.preventDefault();
  const b = lienzo.getBoundingClientRect(), cel = geo.cel;
  const c = Math.floor((e.clientX - b.left) / cel), py = (e.clientY - b.top) / cel;
  if (c < 0 || c >= COLUMNAS) return;
  let r = -1; // el bloque que SE VE bajo el dedo (aunque todavía esté cayendo)
  for (let i = 0; i < FILAS; i++) { const y = t[i][c].y; if (py >= y && py < y + 1) { r = i; break; } }
  if (r < 0) return;
  const g = grupoEn(t, r, c);
  if (g.length < MIN_GRUPO) { pops.push({ x: (c + .5) * cel, y: py * cel, t: 0, txt: "✖", mal: true }); return; }
  empezo = true;
  const base = puntosGrupo(g.length);                         // cada bloque roto vale PUNTOS_BLOQUE (10)
  eventos.push({ t: vivo, p: base });
  actualizarFuego();                                          // este toque ya cuenta para encender la zona de fuego (y entonces también se dobla)
  const p = base * (fuego ? FUEGO_X : 1);
  puntos += p;
  tiempo = Math.min(TIEMPO_MAX, tiempo + Math.min(SEG_MAX, SEG_BASE + SEG_POR_BLOQUE * g.length));   // romper bloques suma tiempo, poquito a poquito
  pops.push({ x: (c + .5) * cel, y: py * cel, t: 0, txt: "+" + p, fuego });
  quitarGrupo(t, g, dif.colores);
  jug = tamanosJugables(t);
  chips();
});

function terminar() {
  fase = "fin";
  const nuevo = guardarRecord(dif.colores, puntos);
  tiempo = 0; fuego = false; poner($("lab-puntos"), "Puntos"); pintarTiempo();
  $("fin-puntos").textContent = "⭐ " + puntos.toLocaleString("es");
  $("fin-tiempo").textContent = "⏱️ Aguantaste " + Math.floor(vivo) + " s";
  $("fin-record").textContent = nuevo ? "🏆 ¡Nuevo récord!" : "🏆 Tu récord: " + mejorDe(dif.colores).toLocaleString("es");
  $("fin").hidden = false;
  chips(); pintarBotonMenu();
}

// ----- Bucle: física de caída, tiempo, zona de fuego y dibujo -----
let previo = performance.now();
function cuadro(ahora) {
  const dt = Math.min(0.05, (ahora - previo) / 1000); previo = ahora;
  if (pantalla === "juego" && t) {
    if (!pausado) {
      for (let r = FILAS - 1; r >= 0; r--) for (let c = 0; c < COLUMNAS; c++) {
        const k = t[r][c];
        if (k.y < r) { k.v = Math.min(V_MAX, k.v + GRAVEDAD * dt); k.y = Math.min(r, k.y + k.v * dt); if (k.y >= r) k.v = 0; }
        if (k.tr < 1) k.tr = Math.min(1, k.tr + dt / 0.16);   // fundido de un bloque suelto que cambió de color
      }
      for (const p of pops) p.t += dt;
      pops = pops.filter((p) => p.t < (p.dur || 0.7));
      if (fase === "juego" && empezo) {
        vivo += dt; tiempo -= dt;                              // el reloj corre desde el primer toque
        actualizarFuego();
        if (tiempo <= 0) terminar();
      }
    }
    chips(); pintarTiempo();
    dibujar();
    dibujarFuego(pausado ? 0 : dt);
  }
  requestAnimationFrame(cuadro);
}

function dibujar() {
  const { cel, w, h } = geo;
  ctx.clearRect(0, 0, w, h); // transparente: se ve la madera
  ctx.fillStyle = "rgba(25,14,6,.55)";
  ctx.beginPath(); ctx.roundRect(0, 0, w, h, 10); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLUMNAS; c++) {
    const k = t[r][c], x = c * cel, y = k.y * cel;
    if (y + cel < 0) continue;
    ctx.globalAlpha = jug[r * COLUMNAS + c] > 0 ? 1 : 0.72;   // un bloque que quedó solo (no se puede quitar) se ve un poco apagado
    if (k.tr < 1) ctx.drawImage(spr[k.de], x, y, cel, cel);   // fundido: primero el color anterior…
    if (k.tr < 1) ctx.globalAlpha *= k.tr;
    ctx.drawImage(spr[k.c], x, y, cel, cel);                  // …y encima el nuevo
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const p of pops) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / (p.dur || 0.7));
    ctx.font = "800 " + Math.floor(Math.max(cel * (p.grande ? 1.05 : 0.8), 14)) + "px system-ui, sans-serif";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,.7)"; ctx.fillStyle = p.mal ? "#ff9a9a" : p.fuego || p.grande ? "#ffb347" : "#fff4c2";
    const y = p.y - p.t * cel * (p.grande ? 0.8 : 3);
    ctx.strokeText(p.txt, p.x, y); ctx.fillText(p.txt, p.x, y);
  }
  ctx.restore();
}

// ----- BORRAR TODO EL HISTORIAL (temporal, para pruebas: ver MOSTRAR_BORRAR_HISTORIAL) -----
// Borra en este dispositivo el progreso, el Modo libre elegido y los puntos pendientes de este juego y, con sesión, deja vacío el progreso de la cuenta
// (si no, la sincronización lo volvería a traer). Devuelve true (también en la cuenta), false (no se pudo en la cuenta) o null (sin sesión).
async function borrarHistorial() {
  reiniciando = true;
  const vacio = { m: {}, hechos: 0, t: Date.now() };
  prog = { m: {}, hechos: 0, t: 0 };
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

// ----- ⚙️ Ajustes (13.8): borrar historial (solo pruebas), copia de seguridad y Cerrar -----
let ajustesAbierto = false;
function abrirAjustes() {
  if (ajustesAbierto) return;
  ajustesAbierto = true;
  const foco = document.activeElement;
  const el = (tag, clase, texto) => { const x = document.createElement(tag); if (clase) x.className = clase; if (texto != null) x.textContent = texto; return x; };
  const fondo = el("div", "pausa-fondo");
  fondo.setAttribute("role", "dialog"); fondo.setAttribute("aria-modal", "true"); fondo.setAttribute("aria-label", "Ajustes");
  const panel = el("div", "pausa-panel aj-panel");
  const msg = el("p", "aj-nota"); msg.setAttribute("role", "status"); msg.hidden = true;
  const lista = el("div", "pausa-opciones");
  const decir = (x) => { msg.textContent = x; msg.hidden = !x; };
  notaInstalar = decir;
  let ocupado = false;
  const tecla = (e) => { if (e.key === "Escape" && !ocupado) { e.preventDefault(); e.stopPropagation(); cerrar(); } };
  function cerrar() {
    fondo.remove(); removeEventListener("keydown", tecla, true); notaInstalar = () => {}; ajustesAbierto = false;
    try { if (foco && foco.focus) foco.focus({ preventScroll: true }); } catch (e) {}
  }
  addEventListener("keydown", tecla, true);
  fondo.addEventListener("click", (e) => { if (e.target === fondo && !ocupado) cerrar(); });
  const boton = (icono, texto, clase, fn) => {
    const b = el("button", "b3d txt " + clase); b.type = "button";
    if (icono) b.append(el("span", "b-ico", icono));
    b.append(el("span", "", texto));
    b.addEventListener("click", fn);
    lista.appendChild(b);
    return b;
  };
  if (!yaEnApp) boton("📲", "Instalar solo este juego", "b-azulmarino", instalarJuego);   // ya dentro de una app instalada no tiene sentido ofrecerlo
  if (MOSTRAR_BORRAR_HISTORIAL) {
    const TXT = "Borrar todo el historial y reiniciar";
    const borrar = boton("🗑️", TXT, "b-rojo", async () => {
      if (ocupado) return;
      if (!borrar.dataset.seguro) {                // primer toque: pide confirmar (sin confirm())
        borrar.dataset.seguro = "1"; borrar.lastChild.textContent = "¿Seguro? Toca otra vez para borrar TODO";
        decir("Se borran los récords y el avance del mapa (en este dispositivo y en tu cuenta). Es solo para pruebas.");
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
  boton("💾", "Copia de seguridad", "b-oro", () => { cerrar(); import("../compartido/almacen.js").then((m) => m.abrirPanelCopias()).catch(() => aviso("No se pudo abrir la copia de seguridad.")); });
  boton("", "Cerrar", "b-cielo", () => cerrar());
  panel.append(el("h2", "", "⚙️ Ajustes"), msg, lista);
  fondo.appendChild(panel);
  document.body.appendChild(fondo);
  try { lista.querySelector("button").focus({ preventScroll: true }); } catch (e) {}
}

mostrar("pantalla-inicio");   // única vez que se ve: al abrir el juego
requestAnimationFrame(cuadro);
