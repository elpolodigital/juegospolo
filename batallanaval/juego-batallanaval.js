// Ruta: batallanaval/juego-batallanaval.js
// Batalla naval: mapa y ♾️ Modo libre jugable (colocar la flota y batalla contra el rival). Los niveles del mapa todavía no existen. Sigue el estándar «inicio con mapa»
// (ESTANDARES-juegos.md, sección 13; referencia: Puzle deslizante):
//   · SIN pantalla de inicio (13.2, 27 nov 2026): al abrir el juego se ve directo el mapa de México (o del país donde va el jugador) con «▶ Jugar» / «▶ Continuar» en el centro.
//     Arriba del mapa: 🌍 Mapa · 🗂️ Niveles · ♾️ Modo libre · ℹ️ Info; ⚙️ Ajustes va en la esquina de arriba a la izquierda, en el lugar del ☰ mientras este está oculto.
//   · El MAPA es el menú principal: mapa solo de países (unPais), 195 países × 20 niveles = 3 900 niveles, México primero.
//   · ♾️ Modo libre: 5 dificultades del rival (😁 😬 😐 😡 😈) y tableros de 15×15, 20×20, 30×30 y 50×50. Sin límite de tiradas ni de tiempo.
//     Entre más grande el tablero, más barcos hay que colocar. No da monedas ni puntos al perfil; sí guarda el récord de cada combinación (tablero + dificultad).
//   · La partida vive en batalla-batallanaval.js (usa logica-, ia- y tablero-batallanaval.js); aquí solo se abre, se pausa y se guarda el récord.
// No usa Firebase para jugar: funciona sin internet (jugador.js y progreso.js se cargan con import() y try/catch).
// Cuando haya partidas con puntos se agrega cola-puntos.js (encolarNivel: 1 punto de portal por nivel, solo la primera vez).
import { crearEtapas } from "../compartido/etapas-mapa.js";
import { montarMapa } from "../compartido/mapa-niveles.js";
import { crearMenuPausa } from "../compartido/menu-pausa.js";
import { crearBatalla } from "./batalla-batallanaval.js";
import { leerProgreso, guardarProgreso, registrarLibre, monedas, fusionar, sanear, CLAVE_PROGRESO, TOTAL_NIVELES, POR_ETAPA, NIVELES_CREADOS } from "./logica-batallanaval.js";

const ID = "batallanaval";
const CLAVE_LIBRE = "batallanaval_libre_v1";      // { dif, tam }: última elección del Modo libre (termina en _v1: entra en la copia de almacen.js)
const MOSTRAR_BORRAR_HISTORIAL = false;           // botón TEMPORAL DE PRUEBAS en ⚙️ Ajustes (ESTANDARES 13.8): en false para publicar. Ponlo en true solo mientras pruebas y vuelve a dejarlo en false

// ----- Datos del Modo libre -----
// Las 5 dificultades estándar (7.2): mismos emojis y nombres en todos los juegos. El número (id) no cambia: la elección guardada sigue valiendo.
export const DIFICULTADES = [
  { id: 1, emoji: "😁", nombre: "Muy fácil",  rival: "El rival dispara al azar." },
  { id: 2, emoji: "😬", nombre: "Fácil",      rival: "Dispara al azar, pero al acertar busca alrededor hasta hundir el barco." },
  { id: 3, emoji: "😐", nombre: "Normal",     rival: "Dispara en patrón de tablero de ajedrez y remata los barcos que toca." },
  { id: 4, emoji: "😡", nombre: "Difícil",    rival: "Calcula dónde caben más barcos y dispara a las casillas más probables." },
  { id: 5, emoji: "😈", nombre: "Demoníaco",  rival: "Como Difícil, pero descarta casillas imposibles según los barcos que aún flotan." },
];
// Flota por tamaño: { largo del barco: cuántos }. Más tablero = más barcos (≈ 12 % de las casillas en 15 y 20, ≈ 10 % en 30 y 50).
export const TAMANOS = [
  { n: 15, flota: { 5: 1, 4: 2, 3: 3, 2: 3 } },
  { n: 20, flota: { 6: 1, 5: 2, 4: 3, 3: 4, 2: 4 } },
  { n: 30, flota: { 7: 1, 6: 2, 5: 3, 4: 5, 3: 6, 2: 7 } },
  { n: 50, flota: { 10: 2, 9: 2, 8: 3, 7: 4, 6: 5, 5: 6, 4: 8, 3: 9, 2: 10 } },
];
const resumenFlota = (flota) => {
  let barcos = 0, casillas = 0;
  for (const l in flota) { barcos += flota[l]; casillas += l * flota[l]; }
  return { barcos, casillas };
};

// ----- Utilidades -----
const $ = (id) => document.getElementById(id);
const h = (tag, clase, texto) => { const n = document.createElement(tag); if (clase) n.className = clase; if (texto != null) n.textContent = texto; return n; };
const leerJSON = (clave, defecto) => { try { return JSON.parse(localStorage.getItem(clave)) || defecto; } catch (e) { return defecto; } };
const guardarJSON = (clave, v) => { try { localStorage.setItem(clave, JSON.stringify(v)); } catch (e) {} };

let toastT = 0;
function aviso(texto) {                            // aviso corto flotante (el juego no usa alert ni confirm)
  let t = $("bn-toast");
  if (!t) { t = h("div", "bn-toast"); t.id = "bn-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.textContent = texto; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200);
}

// ----- Estado -----
const ETAPAS = crearEtapas({ porEtapa: POR_ETAPA, soloPaises: true });   // 195 países (México primero) × 20 niveles = 3 900
if (ETAPAS.total !== TOTAL_NIVELES) console.warn("batallanaval: el mapa tiene " + ETAPAS.total + " niveles y la lógica espera " + TOTAL_NIVELES);
const btnMenu = $("btn-menu");
const hechoMax = () => leerProgreso().hecho;                              // nivel más alto pasado (0 = ninguno); los niveles se abren en orden
const progreso = () => { const hecho = hechoMax(); return { hecho, max: Math.min(TOTAL_NIVELES, hecho + 1) }; };
const pintarMonedas = () => { $("monedas-n").textContent = monedas(leerProgreso()).toLocaleString("es-MX"); };
pintarMonedas();
addEventListener("storage", (e) => { if (e.key === CLAVE_PROGRESO) { pintarMonedas(); if (mapa) mapa.refrescar(); } });   // otra pestaña lo cambió

let libre = (() => { const g = leerJSON(CLAVE_LIBRE, {}); return { dif: DIFICULTADES.some((d) => d.id === g.dif) ? g.dif : 1, tam: TAMANOS.some((t) => t.n === g.tam) ? g.tam : 15 }; })();

// ----- Sesión y nube (opcionales: si Firebase no carga, el juego igual funciona) -----
let reiniciando = false;                           // true mientras se borra el historial: la sincronización no vuelve a traer lo borrado
export let nube = null;
import("../compartido/jugador.js").then(({ alCambiarSesion }) =>
  alCambiarSesion((u) => { $("sesion").textContent = u ? (u.displayName || "Jugador") : "Sin sesión"; })
).catch(() => {});
import("../compartido/progreso.js").then((m) => {
  nube = m.conectar(ID, {
    clave: CLAVE_PROGRESO,
    fusionar: (a, b) => (reiniciando ? null : fusionar(a, b)),             // el máximo de cada dato: nunca duplica ni inventa monedas
    alCambiar: () => { pintarMonedas(); if (mapa) mapa.refrescar(); },
  });
  nube.guardado();                                  // sube lo que ya hubiera en el dispositivo
}).catch(() => {});

// ----- Pantallas: Modo libre · partida · mapa (el mapa se dibuja encima de todo y no es una sección; es lo primero que se ve) -----
let mapa = null;                                   // se crea más abajo (así las funciones de aquí pueden mirarlo sin errores)
let mapaEnPrincipal = true;                        // ¿el mapa está en su vista principal (la del país)? Ahí el ☰ no se ve: el mapa ES el menú principal
const PANTALLAS = ["pantalla-libre", "pantalla-juego"];
const enJuego = () => !$("pantalla-juego").hidden;
const HUD = document.querySelector(".hud-der");
function ubicarMonedas(enBarra) {                  // 13.6: dentro de una partida el chip de monedas pasa a la izquierda del botón verde de la barra de arriba
  const chip = $("monedas");
  if (enBarra) $("barra-nivel").prepend(chip); else HUD.appendChild(chip);
}
function pintarBotonMenu() {                       // tabla de 13.3: en la vista principal del mapa el ☰ se oculta y ⚙️ ocupa su lugar; «Atrás» en las vistas internas; «Pausa» en la partida; «Volver al menú principal» en Modo libre
  const enMapa = !!mapa && mapa.abierto();
  const sinMenu = enMapa && mapaEnPrincipal;
  btnMenu.hidden = sinMenu;
  $("btn-ajustes").hidden = !sinMenu;                // ⚙️ y ☰ nunca se ven a la vez
  const texto = enJuego() ? "Pausa" : enMapa ? "Atrás" : "Volver al menú principal";
  btnMenu.title = texto; btnMenu.setAttribute("aria-label", texto);
}
function mostrar(nombre) {                         // «pantalla-libre» o «pantalla-juego»
  for (const p of PANTALLAS) $(p).hidden = p !== nombre;
  salirDePartida(nombre === "pantalla-juego");
  if (mapa) mapa.cerrar();
  if (nombre === "pantalla-libre") dibujarLibre();
  pintarBotonMenu();
}
function salirDePartida(dentro) {                  // barra de arriba y cuadros solo dentro de la partida; al salir se descarta la partida
  $("barra-nivel").hidden = $("cuadros-datos").hidden = !dentro;
  ubicarMonedas(dentro);
  if (!dentro) batalla.destruir();
}
// n = nivel cuyo país se abre (por defecto, el que toca). Aquí «el menú principal» siempre es el mapa (13.1)
function abrirMapa(n) {
  for (const p of PANTALLAS) $(p).hidden = true;
  salirDePartida(false);
  mapa.abrir(n || Math.min(TOTAL_NIVELES, hechoMax() + 1));
  pintarBotonMenu();
}
function jugarNivel(n) {
  if (!(n >= 1 && n <= TOTAL_NIVELES) || n > hechoMax() + 1) return;       // se abren en orden
  if (n > NIVELES_CREADOS) { aviso("🚧 Los niveles de Batalla naval todavía no están creados."); return; }
  aviso("⚓ Falta programar la colocación de barcos y la batalla.");
}

// ----- Pantalla «Modo libre» (7.2 y 13.7) -----
function dibujarLibre() {
  const dif = DIFICULTADES.find((d) => d.id === libre.dif);
  const df = $("dif-fila"), tf = $("tam-fila");
  df.replaceChildren(); tf.replaceChildren();
  for (const d of DIFICULTADES) {                  // Dificultad: 5 botones solo con emoji (el elegido b-oro on, el resto b-cielo)
    const b = h("button", "b3d txt " + (d.id === libre.dif ? "b-oro on" : "b-cielo"));
    b.type = "button";
    b.appendChild(h("span", "b-ico", d.emoji));
    b.title = d.nombre; b.setAttribute("aria-label", d.nombre); b.setAttribute("aria-pressed", String(d.id === libre.dif));
    b.addEventListener("click", () => { libre.dif = d.id; guardarJSON(CLAVE_LIBRE, libre); dibujarLibre(); });
    df.appendChild(b);
  }
  $("dif-nombre").textContent = dif.emoji + " " + dif.nombre + " · " + dif.rival;
  for (const t of TAMANOS) {                       // Tablero
    const b = h("button", "b3d txt " + (t.n === libre.tam ? "b-oro on" : "b-cielo"), t.n + "×" + t.n);
    b.type = "button";
    b.setAttribute("aria-pressed", String(t.n === libre.tam));
    b.addEventListener("click", () => { libre.tam = t.n; guardarJSON(CLAVE_LIBRE, libre); dibujarLibre(); });
    tf.appendChild(b);
  }
  const t = TAMANOS.find((x) => x.n === libre.tam), r = resumenFlota(t.flota);
  const caja = $("bn-flota");
  caja.replaceChildren(h("p", null, "Tu flota: " + r.barcos + " barcos (" + r.casillas + " casillas de " + t.n * t.n + "). El rival tiene la misma."));
  for (const largo of Object.keys(t.flota).map(Number).sort((a, b) => b - a)) {
    const f = h("div", "bn-barco"), c = h("span", "bn-casillas");
    c.setAttribute("aria-hidden", "true");
    for (let i = 0; i < largo; i++) c.appendChild(document.createElement("i"));
    f.append(c, h("span", null, "Barco de " + largo), h("b", null, "×" + t.flota[largo]));
    caja.appendChild(f);
  }
  $("nota-libre").textContent = "Sin límite de tiradas ni de tiempo: la batalla termina cuando hundes toda la flota rival… o ella la tuya. Ganar aquí no da monedas ni puntos al perfil, pero guarda tu récord.";
  const rec = leerProgreso().l[libre.tam + "-" + libre.dif];   // récord de ESTA combinación (tablero + dificultad): menos tiradas; si empatan, menos tiempo
  $("libre-record").textContent = rec ? "🏆 Récord: " + rec.t + " tiradas · " + tiempoTexto(rec.ms) + " · " + rec.g + (rec.g === 1 ? " victoria" : " victorias") : "🏆 Aún sin victorias en esta combinación";
}
const tiempoTexto = (ms) => { const sg = Math.round(ms / 1000); return Math.floor(sg / 60) + ":" + String(sg % 60).padStart(2, "0"); };

// ----- Partida del Modo libre -----
const batalla = crearBatalla({
  zona: $("bn-zona"), mensaje: $("bn-mensaje"), controles: $("bn-controles"),
  cuadros: { tiradas: $("dato-tiradas"), precision: $("dato-precision"), rivales: $("dato-rivales") },
  alFin: (r) => {                                  // victoria: guarda el récord de la combinación y lo sube a la cuenta
    if (!r.gane) return null;
    const p = leerProgreso(), info = registrarLibre(p, r.n, r.dif, { tiradas: r.tiradas, ms: r.ms });
    guardarProgreso(p);
    if (nube) nube.guardado();
    return info;
  },
  alOtro: () => jugarLibre(),                      // «Otro tablero»: otra partida con la misma elección
  alCambiar: () => mostrar("pantalla-libre"),      // «⚙️ Cambiar tablero»: de vuelta a elegir dificultad y tamaño
});
function jugarLibre() {
  const t = TAMANOS.find((x) => x.n === libre.tam), d = DIFICULTADES.find((x) => x.id === libre.dif);
  mostrar("pantalla-juego");                       // primero la pantalla (el tablero necesita saber cuánto mide su zona) y luego la partida
  $("nombre-partida").textContent = "♾️ Modo libre " + d.emoji;
  batalla.empezar({ n: t.n, flota: t.flota, dif: d.id });
}
const pausa = crearMenuPausa({                     // 7.4 / 13.7: Seguir jugando · Salir a elegir tablero (el ☰ dice «Pausa» dentro de la partida)
  titulo: "Pausa", textoContinuar: "Seguir jugando", textoSalir: "Salir a elegir tablero", ayudaSalir: "La partida actual se pierde.",
  puedeAbrir: () => enJuego(),
  extras: () => [{ icono: "⚙️", texto: "Ajustes", clase: "b-cielo", alElegir: () => abrirAjustes({ alCerrar: () => pausa.abrir() }) }],   // la pausa no se suelta: al cerrar Ajustes vuelve (batalla.pausar() ignora la segunda llamada)
  alAbrir: () => batalla.pausar(),
  alContinuar: () => batalla.reanudar(),
  alSalir: () => mostrar("pantalla-libre"),
});
$("btn-libre-jugar").addEventListener("click", jugarLibre);
$("barra-nombre").addEventListener("click", () => pausa.abrir());

// ----- Ventanas (estilo de la pausa: .pausa-fondo + .pausa-panel; sin confirm()). Esc las cierra en captura, así no chocan con el mapa ni con el Modo libre -----
function ventana(titulo, claseExtra) {
  const fondo = h("div", "pausa-fondo");
  fondo.setAttribute("role", "dialog"); fondo.setAttribute("aria-modal", "true"); fondo.setAttribute("aria-label", titulo);
  const panel = h("div", "pausa-panel" + (claseExtra ? " " + claseExtra : ""));
  panel.appendChild(h("h2", null, titulo));
  fondo.appendChild(panel);
  const foco = document.activeElement;
  let alCerrar = () => {};
  const tecla = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cerrar(); } };
  function cerrar() {
    fondo.remove(); removeEventListener("keydown", tecla, true);
    try { if (foco && foco.focus) foco.focus({ preventScroll: true }); } catch (e) {}
    alCerrar();
  }
  addEventListener("keydown", tecla, true);
  fondo.addEventListener("click", (e) => { if (e.target === fondo) cerrar(); });
  document.body.appendChild(fondo);
  return { panel, cerrar, alCerrar: (f) => { alCerrar = f; } };
}
function boton(icono, texto, clase, fn) {
  const b = h("button", "b3d txt " + clase);
  b.type = "button";
  if (icono) b.appendChild(h("span", "b-ico", icono));
  b.appendChild(h("span", null, texto));
  b.addEventListener("click", fn);
  return b;
}

// ----- Info -----
let infoAbierta = false;
function abrirInfo() {
  if (infoAbierta) return;
  infoAbierta = true;
  const v = ventana("ℹ️ Batalla naval");
  v.alCerrar(() => { infoAbierta = false; });
  for (const t of [
    "Coloca tu flota (los barcos no pueden tocarse) y dispara por turnos a las casillas del rival para encontrar y hundir sus barcos. Gana quien hunda primero toda la flota contraria.",
    "No hay límite de tiradas ni de tiempo.",
    "♾️ Modo libre: elige la dificultad del rival (5) y el tamaño del tablero (15×15, 20×20, 30×30 o 50×50). Entre más grande, más barcos.",
    "🗺️ El mapa tendrá 3 900 niveles: 20 por país, empezando en México. Todavía no están creados.",
  ]) v.panel.appendChild(h("p", "bn-info-texto", t));
  const l = h("div", "pausa-opciones");
  const ok = boton("✔", "Entendido", "b-verde", v.cerrar);
  l.appendChild(ok); v.panel.appendChild(l);
  try { ok.focus({ preventScroll: true }); } catch (e) {}
}

// ----- ⚙️ Ajustes (13.8): se abre con el ⚙️ de la esquina (vista principal del mapa) y desde la pausa del Modo libre -----
// Borra en este dispositivo el progreso (estrellas, monedas, boosts), la última elección del Modo libre y lo que el mapa recuerda (agua, «mundo visto») y,
// con sesión, deja vacío el progreso de la cuenta (si no, la sincronización lo volvería a traer). Devuelve true / false (no se pudo en la cuenta) / null (sin sesión).
async function borrarHistorial() {
  reiniciando = true;
  try { for (const k of [CLAVE_PROGRESO, CLAVE_LIBRE, ID + "-agua", ID + "-mundo-visto"]) localStorage.removeItem(k); } catch (e) {}
  try {
    const { auth, db } = await import("../compartido/firebase.js");
    if (!auth || !auth.currentUser || !db) return null;
    const { doc, setDoc, serverTimestamp } = await import("https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js");
    const ref = doc(db, "progreso", auth.currentUser.uid, "juegos", ID);
    await Promise.race([setDoc(ref, { datos: JSON.stringify(sanear(null)), actualizado: serverTimestamp() }), new Promise((_, no) => setTimeout(() => no(new Error("lento")), 8000))]);
    return true;
  } catch (e) { console.warn("borrar historial (nube):", e.code || e.message); return false; }
}
let ajustesAbierto = false;
function abrirAjustes({ alCerrar } = {}) {         // alCerrar: se llama al cerrar (así la pausa vuelve a abrirse)
  if (ajustesAbierto) return;
  ajustesAbierto = true;
  const v = ventana("⚙️ Ajustes", "aj-panel");
  v.alCerrar(() => { ajustesAbierto = false; if (alCerrar) alCerrar(); });
  const nota = h("p", "aj-nota"); nota.setAttribute("role", "status"); nota.hidden = true;
  const lista = h("div", "pausa-opciones");
  const decir = (t) => { nota.textContent = t; nota.hidden = !t; };
  let ocupado = false;
  if (MOSTRAR_BORRAR_HISTORIAL) {
    const TXT = "Borrar todo el historial y reiniciar";
    const borrar = boton("🗑️", TXT, "b-rojo", async () => {
      if (ocupado) return;
      if (!borrar.dataset.seguro) {                 // primer toque: pide confirmar (sin confirm())
        borrar.dataset.seguro = "1"; borrar.lastChild.textContent = "¿Seguro? Toca otra vez para borrar TODO";
        decir("Se borran las estrellas, monedas y boosts (en este dispositivo y en tu cuenta). Es solo para pruebas.");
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
    lista.appendChild(borrar);
  }
  lista.appendChild(boton("💾", "Copia de seguridad", "b-oro", () => {   // descarga / carga un .json con el progreso (compartido/almacen.js)
    import("../compartido/almacen.js").then((m) => m.abrirPanelCopias()).catch(() => decir("No se pudo abrir la copia de seguridad."));
  }));
  lista.appendChild(boton("", "Cerrar", "b-cielo", v.cerrar));
  v.panel.append(nota, lista);
  try { lista.querySelector("button").focus({ preventScroll: true }); } catch (e) {}
}

// ----- Mapa estándar (13.4): solo países, la botella del país donde va el jugador; 🗺️ Mapa = el mundo con los países abiertos -----
mapa = montarMapa({
  prefijo: ID,
  etapas: ETAPAS,
  unPais: true,                                    // se abre el país donde va el jugador; 🗺️ Mapa = el mundo y, al tocar un país, sus 20 niveles
  columnas: 4,                                     // los 20 niveles de un país: 4 columnas × 5 filas
  etiquetaContinuar: () => (hechoMax() === 0 ? "▶ Jugar" : "▶ Continuar"),
  botonesExtra: [{ icono: "♾️", texto: "Modo libre", clase: "b-morado", fn: () => mostrar("pantalla-libre") }],   // el Modo libre también se abre desde el mapa
  alInfo: abrirInfo,
  alCambiarVista: (esPrincipal) => { mapaEnPrincipal = esPrincipal; pintarBotonMenu(); },
  progreso,
  jugarNivel,
  infoNivel: (n) => {                              // 🚧 mientras el nivel no exista; después, sus estrellas ★★☆
    if (n > NIVELES_CREADOS) return { sub: "🚧", aria: "todavía no está creado" };
    const e = leerProgreso().e[n] || 0;
    return { sub: e ? "★".repeat(e) + "☆".repeat(3 - e) : "", clase: e === 3 ? "b-oro" : "b-azul", aria: e ? e + " de 3 estrellas" : "sin estrellas", sinMarca: true };
  },
  resumenEstrellas: (desde, hasta) => {            // línea de estrellas del país: ganadas / posibles
    const e = leerProgreso().e;
    let g = 0;
    for (let n = desde; n <= hasta; n++) g += e[n] || 0;
    return "<span>★ " + g + " / " + (hasta - desde + 1) * 3 + " <small>estrellas</small></span>";
  },
});

// ----- Botones y teclado -----
// El jugar / continuar, el 🌍 Mapa, 🗂️ Niveles, ♾️ Modo libre e ℹ️ Info los pone el propio mapa; aquí solo el ⚙️ de la esquina
$("btn-ajustes").addEventListener("click", () => abrirAjustes());
// ☰: en la partida abre la pausa; en las vistas internas del mapa (Mapa, Niveles) vuelve «Atrás» a la vista del país; desde el Modo libre abre el mapa
btnMenu.addEventListener("click", () => { if (enJuego()) pausa.abrir(); else if (mapa.abierto() && !mapa.esPrincipal()) mapa.principal(); else abrirMapa(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("pantalla-libre").hidden) abrirMapa(); });

abrirMapa();   // lo primero que se ve: el mapa del país donde va el jugador (México si es nuevo), con «▶ Jugar» o «▶ Continuar»
