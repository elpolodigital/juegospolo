// Ruta: damas/juego-damas.js
// Damas — por ahora SOLO el menú principal estándar (Modo libre · Niveles · Mapa · Salir), la pantalla de dificultades
// y el mapa estándar de 22 600 niveles (100 por estado de México y por país), todavía sin niveles ni partida.
// Estándares: ESTANDARES-juegos.md secciones 1, 2, 4 y 7.
import { crearEtapas } from "../compartido/etapas-mapa.js";
import { montarMapa } from "../compartido/mapa-niveles.js";

const ID = "damas";
const CLAVE_PROGRESO = "damas_progreso_v1";   // { max: nivel más alto abierto, hecho: nivel más alto terminado }
const CLAVE_AJUSTES = "damas_ajustes_v1";     // { tablero: 8 | 10 }
const ETAPAS = crearEtapas({ porEtapa: 100 }); // 226 etapas × 100 = 22 600 niveles. No cambiar el orden después de publicar.

const $ = (id) => document.getElementById(id);
const pantallas = { menu: $("pantalla-menu"), libre: $("pantalla-libre") };
const btnMenu = $("btn-menu");

// ----- Progreso y ajustes (local primero; la sincronización con la cuenta se agrega cuando haya niveles) -----
function leerProgreso() {
  try {
    const p = JSON.parse(localStorage.getItem(CLAVE_PROGRESO)) || {};
    return { max: Math.max(1, Math.floor(Number(p.max)) || 1), hecho: Math.max(0, Math.floor(Number(p.hecho)) || 0) };
  } catch (e) { return { max: 1, hecho: 0 }; }
}
function leerAjustes() {
  try {
    const a = JSON.parse(localStorage.getItem(CLAVE_AJUSTES)) || {};
    return { tablero: a.tablero === 10 ? 10 : 8 };
  } catch (e) { return { tablero: 8 }; }
}
const ajustes = leerAjustes();
const guardarAjustes = () => { try { localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(ajustes)); } catch (e) {} };

// ----- Aviso breve -----
let tAviso = 0;
function aviso(texto) {
  const a = $("aviso");
  a.textContent = texto;
  a.hidden = false;
  clearTimeout(tAviso);
  tAviso = setTimeout(() => { a.hidden = true; }, 2600);
}
const SIN_NIVELES = "🚧 Los niveles todavía no están creados";
const SIN_PARTIDA = "🚧 La partida todavía no está creada";

// ----- Mapa estándar (sin niveles aún: al tocar cualquiera se avisa) -----
const mapa = montarMapa({
  prefijo: ID,
  etapas: ETAPAS,
  progreso: leerProgreso,
  jugarNivel: () => aviso(SIN_NIVELES),
});

// ----- Pantallas -----
// «☰»: oculto en el menú principal; en Modo libre, Niveles y Mapa dice «Menú principal» y vuelve aquí.
function mostrar(nombre) {
  for (const k in pantallas) pantallas[k].hidden = k !== nombre;
  btnMenu.hidden = nombre === "menu";
  if (nombre !== "menu" && nombre !== "libre") return; // el mapa maneja su propio foco
  const primero = pantallas[nombre].querySelector("button, a");
  try { primero && primero.focus({ preventScroll: true }); } catch (e) {}
}
function alMenu() {
  if (mapa.abierto()) mapa.cerrar();
  mostrar("menu");
}
function abrirMapa(nivel) {
  mostrar("mapa");          // oculta las pantallas propias y muestra ☰ «Menú principal»
  mapa.abrir(nivel);
}

$("btn-libre").addEventListener("click", () => mostrar("libre"));
$("btn-niveles").addEventListener("click", () => abrirMapa(leerProgreso().max)); // el mapa abierto en el nivel actual
$("btn-mapa").addEventListener("click", () => abrirMapa());                       // vista principal del mapa
btnMenu.addEventListener("click", alMenu);

// Esc: de Modo libre o de la vista principal del mapa vuelve al menú (en las listas de niveles el mapa lo maneja solo).
// Va en fase de captura para leer el estado ANTES de que el mapa lo cambie.
addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || e.repeat) return;
  if (!pantallas.libre.hidden || (mapa.abierto() && mapa.esPrincipal())) { e.preventDefault(); alMenu(); }
}, true);

// ----- Modo libre -----
const botonesTablero = [...document.querySelectorAll("[data-tablero]")];
function pintarTablero() {
  for (const b of botonesTablero) {
    const on = Number(b.dataset.tablero) === ajustes.tablero;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  }
}
for (const b of botonesTablero) b.addEventListener("click", () => { ajustes.tablero = Number(b.dataset.tablero); guardarAjustes(); pintarTablero(); });
pintarTablero();

// Dificultades: "muyfacil" | "facil" | "normal" | "dificil" | "experto"
// Aquí se conectará la partida. Modo libre NO da monedas ni puntos (estándar).
function iniciarLibre(dificultad, tablero) {
  console.info("Damas · partida libre pendiente de crear:", { dificultad, tablero });
  aviso(SIN_PARTIDA);
}
for (const b of document.querySelectorAll("[data-dif]")) b.addEventListener("click", () => iniciarLibre(b.dataset.dif, ajustes.tablero));

mostrar("menu");
