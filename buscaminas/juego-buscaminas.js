// Ruta: buscaminas/juego-buscaminas.js
// Buscaminas con el «inicio con mapa» (ESTANDARES-juegos.md, sección 13; referencia: Puzle deslizante).
// Al abrir se ve UNA SOLA VEZ la pantalla de inicio (♾️ Modo libre · ▶ Jugar · 🗺️ Mapa · ⚙️ Ajustes); de ahí en adelante el «menú principal» es el MAPA
// del país donde va el jugador (compartido/mapa-niveles.js, modo soloPaises + unPais): 195 países × 20 niveles = 3 900, con México primero y China al final.
import { encolarNivel } from "../compartido/cola-puntos.js";
import { crearMenuPausa } from "../compartido/menu-pausa.js";
import { crearEtapas } from "../compartido/etapas-mapa.js";
import { montarMapa } from "../compartido/mapa-niveles.js";
import { configMapa, configLibre, TAMANOS, DENSIDADES, POR_ETAPA } from "./niveles-buscaminas.js";

// ===== AJUSTES =====
const ID = "buscaminas";
const ETAPAS = crearEtapas({ porEtapa: POR_ETAPA, soloPaises: true });   // 195 países (México primero) × 20 niveles = 3 900
const TOTAL = ETAPAS.total;

// Dificultades del MODO LIBRE (estándar 13.7: 5 botones solo con emoji). La densidad de minas está en niveles-buscaminas.js (DENSIDADES).
// «facil», «medio» y «dificil» conservan su densidad de antes, así los récords ya guardados siguen valiendo.
const DIFS = {
  muyfacil:  { nombre: "Muy fácil", emoji: "😁" },
  facil:     { nombre: "Fácil",     emoji: "😬" },
  medio:     { nombre: "Normal",    emoji: "😐" },
  dificil:   { nombre: "Difícil",   emoji: "😡" },
  demoniaco: { nombre: "Demoníaco", emoji: "😈" },
};
const ORDEN_DIF = Object.keys(DIFS);
const DIF_NIVEL = { f: "Fácil", n: "Normal", d: "Difícil" };   // dificultad de un nivel del mapa (niveles-buscaminas.js)

const TAM_MAX = 56;        // tamaño máximo de casilla (px)
const TAM_MIN = 14;        // tamaño mínimo de casilla (px)
const PAUSA_LARGA = 400;   // ms para poner bandera con pulsación larga
// Zoom (botón 🔍 y teclas + / −): en tableros grandes se puede acercar. Cada paso muestra en pantalla unas 10×10, 8×8 o 6×6 casillas
// (el número es cuántas casillas caben a lo largo del lado corto de la zona de juego); el resto del tablero se ve arrastrando.
// El 0 es el tablero entero. Un paso que no agrandaría las casillas (tableros chicos) simplemente no aparece.
const ZOOMS = [0, 10, 8, 6];
const TAM_ZOOM_MAX = 72;   // tamaño máximo de casilla con zoom (px)
// ===================

const $ = (id) => document.getElementById(id);
const tab = $("tablero"), visor = $("visor"), btnZoom = $("zoom"), zoomInfo = $("zoom-info"), msg = $("msg"), zona = $("juego"), cara = $("cara-ico");
const controles = $("controles"), btnMenu = $("btn-menu");
const btnSig = $("siguiente"), sigIco = $("sig-ico");
const acotar = (v, a, b) => Math.max(a, Math.min(b, v));

// localStorage puede fallar (modo privado, cookies bloqueadas): nunca debe romper el juego
const leerLS = (k) => { try { return localStorage.getItem(ID + ":" + k); } catch (e) { return null; } };
const escribirLS = (k, v) => { try { localStorage.setItem(ID + ":" + k, v); } catch (e) {} };

// <datos>
// ----- Datos guardados (todo en UN objeto plano «buscaminas:mejores», así se sincroniza con la cuenta como un solo documento) -----
//   v            versión de los datos (VERSION_DATOS). Lo guardado SIN «v: 2» viene de cuando el mapa tenía 22 600 niveles (el juego aún no se había lanzado):
//                de eso solo se conservan los récords del Modo libre; el avance del mapa y los récords por nivel se descartan.
//   "mapa-hecho" nivel más alto TERMINADO del mapa (un solo número: los niveles se abren en orden, así que todos los anteriores están pasados)
//   "n123"       mejor tiempo (s) del nivel 123 del mapa
//   "3-medio"    mejor tiempo (s) del Modo libre (tablero 3, dificultad Normal)
const VERSION_DATOS = 2;
const esClaveLibre = (k) => { const m = /^(\d+)-([a-z]+)$/.exec(k); return !!m && +m[1] >= 1 && +m[1] <= TAMANOS.length && !!DIFS[m[2]]; };
function limpiar(o) {
  const r = { v: VERSION_DATOS };
  if (!o || typeof o !== "object") return r;
  const nuevo = o.v === VERSION_DATOS;
  for (const k in o) {
    const x = Math.floor(Number(o[k]));
    if (!(x > 0)) continue;
    if (esClaveLibre(k)) r[k] = x;                                                   // récords del Modo libre: siempre se conservan
    else if (nuevo && k === "mapa-hecho") r[k] = Math.min(TOTAL, x);
    else if (nuevo && /^n\d+$/.test(k) && Number(k.slice(1)) <= TOTAL) r[k] = x;
  }
  return r;
}
// Une dos progresos (cualquiera puede ser null). Récords: gana el MENOR tiempo. Avance del mapa: gana el MAYOR.
function unir(a, b) {
  a = limpiar(a); b = limpiar(b);
  const r = { ...b };
  for (const k in a) {
    if (k === "v") continue;
    const x = Number(a[k]), y = Number(r[k]);
    r[k] = k === "mapa-hecho" ? Math.max(x || 0, y || 0) : x > 0 && y > 0 ? Math.min(x, y) : x > 0 ? x : y;
  }
  return Object.keys(r).length > 1 ? r : null;   // solo la marca «v»: no hay nada que unir
}
// </datos>

let crudoCache = null, datosCache = limpiar(null);
function datos() {
  const crudo = leerLS("mejores");
  if (crudo !== crudoCache) { crudoCache = crudo; let o = null; try { o = JSON.parse(crudo); } catch (e) {} datosCache = limpiar(o); }
  return datosCache;
}
function guardarDatos(d) {
  escribirLS("mejores", JSON.stringify(d));
  if (nube) nube.guardado();
}
// Una sola vez por dispositivo: lo guardado antes del reinicio se limpia en cuanto se abre el juego
try {
  const crudo = leerLS("mejores");
  if (crudo !== null) { let o = null; try { o = JSON.parse(crudo); } catch (e) {} if (!o || o.v !== VERSION_DATOS) escribirLS("mejores", JSON.stringify(limpiar(o))); }
} catch (e) {}

const clave = (n, d) => n + "-" + d;
const hechoMax = () => acotar(Math.floor(Number(datos()["mapa-hecho"])) || 0, 0, TOTAL);   // nivel más alto terminado (0 = ninguno)
// El mapa pide { hecho, max }: max = el nivel que toca jugar (el siguiente al último terminado)
function progresoMapa() { const hecho = hechoMax(); return { hecho, max: Math.min(TOTAL, hecho + 1) }; }

// Elección del Modo libre. Versiones anteriores guardaban en «nivel» la dificultad ("facil"…) o el tamaño.
const viejo = leerLS("nivel");
let dif = leerLS("dif");
if (!DIFS[dif]) dif = DIFS[viejo] ? viejo : "facil";
let tam = Math.floor(Number(leerLS("tam") ?? viejo));
if (!(tam >= 1 && tam <= TAMANOS.length)) tam = 1;
const guardarEleccion = () => { escribirLS("tam", tam); escribirLS("dif", dif); };

let pantalla = "inicio";   // "inicio" (solo al abrir) | "libre" | "mapa" | "juego"
let modo = "mapa";         // lo que se está jugando: "mapa" (niveles) o "libre" (Modo libre)
let nivelMapa = 1;         // nivel del mapa en juego
let mapaEnPrincipal = true; // ¿el mapa está en su vista principal (la del país)? Ahí el ☰ no se ve: el mapa ES el menú principal
let N, celdas, botones, estado = "fuera", abiertas, banderas, t0, reloj, pausadoEn = 0, modoBandera = false, nube = null, mapa = null;

// ===== Pantallas =====
// «inicio» significa siempre «abrir el mapa»: el ☰, «Salir al mapa» y los botones de fin de nivel llevan al mapa, nunca a la pantalla de inicio.
function irA(p, n, alcanzado) {
  pantalla = p;
  clearInterval(reloj); pausadoEn = 0;
  tab.style.visibility = "";
  const jugando = p === "juego";
  $("pantalla-inicio").hidden = p !== "inicio";
  $("pantalla-libre").hidden = p !== "libre";
  zona.hidden = controles.hidden = $("barra-nivel").hidden = $("cuadros").hidden = !jugando;
  $("btn-mapa-juego").hidden = modo === "libre";       // el 🗺️ solo en los niveles (el Modo libre no tiene mapa)
  if (p === "mapa") mapa.abrir(n, alcanzado);
  else if (mapa && mapa.abierto()) mapa.cerrar();
  if (!jugando) estado = "fuera";
  pintarBotonMenu();
  if (p === "libre") pintarLibre();
}
// ☰ (sección 13.3): oculto en la pantalla de inicio y en la vista principal del mapa; «Atrás» en las vistas internas del mapa;
// «Pausa» en una partida del Modo libre y «Volver al menú principal» en las demás pantallas
function pintarBotonMenu() {
  const enMapa = !!mapa && mapa.abierto();
  btnMenu.hidden = pantalla === "inicio" || (enMapa && mapaEnPrincipal);
  const texto = enMapa ? "Atrás" : pantalla === "juego" && modo === "libre" ? "Pausa" : "Volver al menú principal";
  btnMenu.title = texto; btnMenu.setAttribute("aria-label", texto);
}
function jugarMapa(n) {
  nivelMapa = acotar(Math.floor(Number(n)) || 1, 1, progresoMapa().max);
  modo = "mapa";
  irA("juego");
  nueva();
}
function jugarLibre(n) {
  tam = n; guardarEleccion();
  modo = "libre";
  irA("juego");
  nueva();
}

// ----- Modo libre (sección 13.7): dificultad (5 emojis) y tamaño del tablero -----
function pintarLibre() {
  const df = $("dif-fila"), tf = $("tam-fila"), d = datos();
  df.replaceChildren(); tf.replaceChildren();
  for (const k of ORDEN_DIF) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "b3d txt " + (k === dif ? "b-oro on" : "b-cielo");
    const i = document.createElement("span"); i.className = "b-ico"; i.textContent = DIFS[k].emoji;
    b.appendChild(i);
    b.title = DIFS[k].nombre; b.setAttribute("aria-label", DIFS[k].nombre); b.setAttribute("aria-pressed", String(k === dif));
    b.addEventListener("click", () => { dif = k; guardarEleccion(); pintarLibre(); });
    df.appendChild(b);
  }
  $("dif-nombre").textContent = DIFS[dif].emoji + " " + DIFS[dif].nombre + " · " + Math.round(DENSIDADES[dif] * 100) + " % de las casillas son minas";
  TAMANOS.forEach((t, idx) => {
    const n = idx + 1, c = configLibre(n, dif), r = d[clave(n, dif)];
    const b = document.createElement("button");
    b.type = "button";
    b.className = "b3d txt " + (n === tam ? "b-oro on" : "b-cielo");
    b.textContent = t.cols + "×" + t.filas;
    b.title = `${t.cols}×${t.filas} · ${c.minas} minas`;
    b.setAttribute("aria-label", `Tablero ${t.cols} por ${t.filas}, ${c.minas} minas` + (r ? `, mejor tiempo ${r} segundos` : ""));
    b.setAttribute("aria-pressed", String(n === tam));
    b.addEventListener("click", () => { tam = n; guardarEleccion(); pintarLibre(); });
    tf.appendChild(b);
  });
  const t = TAMANOS[tam - 1], c = configLibre(tam, dif), r = d[clave(tam, dif)];
  $("nota-libre").textContent = "Ganar aquí no da puntos al perfil: solo guarda tu mejor tiempo.";
  $("libre-record").textContent = r ? `🏆 Récord ${t.cols}×${t.filas} ${DIFS[dif].emoji}: ${r} s · ${c.minas} minas` : `🏆 Aún sin resolver en esta combinación · ${c.minas} minas`;
}

// ----- Mapa de niveles estándar (compartido/mapa-niveles.js) -----
function infoNivel(n) {
  const c = configMapa(n), t = datos()["n" + n];
  const clase = c.dif === "f" ? "b-verde" : c.dif === "n" ? "b-azul" : "b-rojo";   // verde fácil · azul normal · rojo difícil
  return { sub: `${c.cols}×${c.filas}`, clase, aria: `${DIF_NIVEL[c.dif]}, ${c.cols} por ${c.filas}, ${c.minas} minas` + (t ? `, mejor tiempo ${t} segundos` : "") };
}

// Ventana «Cómo se juega» (usa los estilos de la ventana de pausa)
function mostrarInfo() {
  const f = document.createElement("div");
  f.className = "pausa-fondo";
  f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true"); f.setAttribute("aria-label", "Cómo se juega");
  const p = document.createElement("div");
  p.className = "pausa-panel";
  const t = document.createElement("h2"); t.textContent = "ℹ️ Cómo se juega";
  p.appendChild(t);
  for (const x of [
    "Toca una casilla para abrirla. Cada número dice cuántas minas hay en las 8 casillas de alrededor.",
    "Mantén pulsado (o clic derecho) para poner una bandera 🚩 donde creas que hay una mina. También sirve el botón 🚩.",
    "Si tocas un número que ya tiene todas sus banderas, se abren las casillas que le faltan.",
    "Ganas al abrir todas las casillas sin mina. Los niveles se abren en orden: cada país tiene 20 y, al terminarlo, el agua llena su silueta y se abre el siguiente país.",
    "Los puntos se dan la primera vez que pasas cada nivel. El Modo libre no da puntos.",
  ]) {
    const q = document.createElement("p");
    q.textContent = x;
    q.style.cssText = "margin:8px 0;font-size:.9rem;line-height:1.35;text-align:left";
    p.appendChild(q);
  }
  const lista = document.createElement("div"); lista.className = "pausa-opciones"; lista.style.marginTop = "12px";
  const ok = document.createElement("button"); ok.type = "button"; ok.className = "b3d txt b-verde";
  const oi = document.createElement("span"); oi.className = "b-ico"; oi.textContent = "👍";
  const ot = document.createElement("span"); ot.textContent = "Entendido";
  ok.append(oi, ot);
  lista.appendChild(ok); p.appendChild(lista); f.appendChild(p);
  document.body.appendChild(f);
  const esc = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); cerrar(); } };
  function cerrar() { removeEventListener("keydown", esc, true); f.remove(); }
  addEventListener("keydown", esc, true); // en captura: así Esc solo cierra la ventana y no también el mapa
  f.addEventListener("click", (e) => { if (e.target === f) cerrar(); });
  ok.addEventListener("click", cerrar);
  ok.focus();
}

// Esc en la pantalla del Modo libre = volver al mapa (en el mapa lo maneja el propio mapa; en una partida, el menú de pausa)
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && pantalla === "libre") { e.preventDefault(); irA("mapa"); }
});

mapa = montarMapa({
  prefijo: ID,
  etapas: ETAPAS,
  unPais: true,                                    // se abre el país donde va el jugador; 🗺️ Mapa = el mundo con los países abiertos y, al tocar uno, sus 20 niveles
  columnas: 4,                                     // los 20 niveles de un país: 4 columnas × 5 filas
  etiquetaContinuar: () => (hechoMax() === 0 ? "▶ Jugar" : "▶ Continuar"),   // el botón del centro del país dice «Jugar» mientras no se haya pasado ningún nivel
  progreso: progresoMapa,
  jugarNivel: jugarMapa,
  infoNivel,
  botonesExtra: [{ icono: "♾️", texto: "Modo libre", clase: "b-morado", fn: () => irA("libre") }],
  alInfo: mostrarInfo,
  alCambiarVista: (esPrincipal) => { mapaEnPrincipal = esPrincipal; pintarBotonMenu(); },   // el ☰ se rotula según la vista
});

// ===== Tablero =====
function vecinos(i) {
  const f = Math.floor(i / N.cols), c = i % N.cols, r = [];
  for (let df = -1; df <= 1; df++) for (let dc = -1; dc <= 1; dc++) {
    if (!df && !dc) continue;
    const ff = f + df, cc = c + dc;
    if (ff >= 0 && ff < N.filas && cc >= 0 && cc < N.cols) r.push(ff * N.cols + cc);
  }
  return r;
}

function mensajeInicial() {
  const m = datos()[N.clave];
  msg.innerHTML = m
    ? `${N.titulo} · mejor tiempo: <b>${m} s</b>`
    : `${N.titulo}: toca una casilla para empezar. Mantén pulsado para poner bandera.`;
  $("mejor").textContent = m ? m + " s" : "–";
}

// Botón verde de arriba: el nombre del nivel («Nivel 3 · México»; en Modo libre «♾️ Modo libre 😐»)
function pintarNombre(texto) { $("nombre-nivel").textContent = texto; $("barra-juego").setAttribute("aria-label", texto); }

function nueva() {
  if (modo === "mapa") {
    const c = configMapa(nivelMapa), e = ETAPAS.etapaDe(nivelMapa);
    N = { ...c, clave: "n" + nivelMapa, nivel: nivelMapa, titulo: `${ETAPAS.nombreEtapa(nivelMapa)} · nivel ${e.k}` };
    pintarNombre(`Nivel ${e.k} · ${ETAPAS.nombreEtapa(nivelMapa)}`);
  } else {
    N = { ...configLibre(tam, dif), puntos: 0, clave: clave(tam, dif), nivel: tam, titulo: `Modo libre · ${TAMANOS[tam - 1].cols}×${TAMANOS[tam - 1].filas} · ${DIFS[dif].nombre}` };
    pintarNombre("♾️ Modo libre " + DIFS[dif].emoji);
  }
  clearInterval(reloj);
  pausadoEn = 0;
  tab.style.visibility = "";
  estado = "listo"; abiertas = 0; banderas = 0; t0 = 0;
  celdas = Array.from({ length: N.cols * N.filas }, () => ({ mina: false, abierta: false, bandera: false, n: 0 }));
  tab.innerHTML = "";
  botones = celdas.map((_, i) => {
    const b = document.createElement("button");
    b.className = "c"; b.dataset.i = i; b.setAttribute("role", "gridcell");
    b.setAttribute("aria-label", "Casilla cerrada");
    tab.appendChild(b);
    return b;
  });
  transpuesto = null; // fuerza a colocar las casillas de nuevo
  recentrar = true;   // tablero nuevo: la vista (si hay zoom) empieza en el centro
  ajustarTam();
  cara.textContent = "🙂";
  btnSig.hidden = true;
  $("tiempo").textContent = "0";
  actualizarMinas();
  mensajeInicial();
}

// En pantalla horizontal el tablero se dibuja GIRADO (columnas y filas intercambiadas) para que quepa mejor.
// La lógica no cambia: solo se reubican las casillas en la cuadrícula.
const horizontal = matchMedia("(min-aspect-ratio: 23/20)"); // mismo punto de corte que el CSS
let transpuesto = null;
function acomodar() {
  const tr = horizontal.matches;
  if (tr === transpuesto) return;
  transpuesto = tr;
  recentrar = true;
  tab.style.gridTemplateColumns = `repeat(${tr ? N.filas : N.cols}, var(--t))`;
  botones.forEach((b, i) => {
    const f = Math.floor(i / N.cols), c = i % N.cols;
    b.style.gridColumn = (tr ? f : c) + 1;
    b.style.gridRow = (tr ? c : f) + 1;
  });
}

// Zoom elegido (se recuerda entre partidas y entre visitas) y pasos que sirven para el tablero actual
let zoomPaso = acotar(Math.floor(Number(leerLS("zoom"))) || 0, 0, ZOOMS.length - 1);
let pasoActual = 0, pasosUtiles = [0], recentrar = true;

// El tamaño de casilla se calcula con el espacio REAL de la zona de juego (ya descontado el relleno del CSS, que deja libres la barra del nivel, los cuadros y los botones)
function ajustarTam() {
  if (!N || zona.hidden) return;
  acomodar();
  const vc = transpuesto ? N.filas : N.cols, vf = transpuesto ? N.cols : N.filas;
  const cs = getComputedStyle(zona);
  let ancho = zona.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  let alto = zona.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  // En vertical el mensaje va debajo del tablero; en horizontal va fijo en el margen izquierdo y no resta alto
  if (getComputedStyle(msg).position !== "fixed") alto -= msg.offsetHeight + (parseFloat(cs.rowGap) || 8);
  const extraC = 12 + (vc - 1) * 2, extraF = 12 + (vf - 1) * 2; // relleno y separaciones del tablero
  const tFit = Math.max(TAM_MIN, Math.floor(Math.min((ancho - extraC) / vc, (alto - extraF) / vf, TAM_MAX)));

  // Zoom: pasos que de verdad agrandan las casillas respecto al tablero entero
  const lado = Math.min(ancho, alto) - 12;
  const tPaso = (p) => Math.min(TAM_ZOOM_MAX, Math.floor(lado / ZOOMS[p]));
  pasosUtiles = ZOOMS.map((_, p) => p).filter((p) => p === 0 || tPaso(p) > tFit + 2);
  pasoActual = pasosUtiles.includes(zoomPaso) ? zoomPaso : 0; // en un tablero chico se ve entero, pero se recuerda la elección
  const t = pasoActual ? tPaso(pasoActual) : tFit;
  tab.style.setProperty("--t", t + "px");

  // El visor es del tamaño del tablero, o del espacio libre si el tablero (con zoom) no cabe: ahí se desplaza
  visor.style.width = Math.min(vc * t + extraC, ancho) + "px";
  visor.style.height = Math.min(vf * t + extraF, alto) + "px";
  if (recentrar) {
    visor.scrollLeft = (visor.scrollWidth - visor.clientWidth) / 2;
    visor.scrollTop = (visor.scrollHeight - visor.clientHeight) / 2;
    recentrar = false;
  }

  btnZoom.hidden = pasosUtiles.length < 2;
  zoomInfo.hidden = !pasoActual;
  if (pasoActual) zoomInfo.textContent = ZOOMS[pasoActual] + "×" + ZOOMS[pasoActual];
  const txt = pasoActual ? `Zoom: se ven unas ${ZOOMS[pasoActual]}×${ZOOMS[pasoActual]} casillas (toca para cambiar)` : "Zoom (ahora: tablero completo)";
  btnZoom.title = txt; btnZoom.setAttribute("aria-label", txt);
}

// dir: 1 = siguiente paso (el botón da la vuelta al llegar al final), +1/-1 con las teclas «+» y «−» (sin dar la vuelta)
function cambiarZoom(dir, vuelta) {
  if (!N || zona.hidden || pasosUtiles.length < 2) return;
  const i = pasosUtiles.indexOf(pasoActual);
  let j = i + dir;
  if (j >= pasosUtiles.length) j = vuelta ? 0 : i;
  if (j < 0) j = i;
  if (j === i) return;
  // Se conserva el punto del tablero que está en el centro de la vista
  const cx = (visor.scrollLeft + visor.clientWidth / 2) / Math.max(1, visor.scrollWidth);
  const cy = (visor.scrollTop + visor.clientHeight / 2) / Math.max(1, visor.scrollHeight);
  zoomPaso = pasosUtiles[j];
  escribirLS("zoom", zoomPaso);
  ajustarTam();
  visor.scrollLeft = cx * visor.scrollWidth - visor.clientWidth / 2;
  visor.scrollTop = cy * visor.scrollHeight - visor.clientHeight / 2;
}
btnZoom.addEventListener("click", () => cambiarZoom(1, true));
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "+" || e.key === "=") cambiarZoom(1, false);
  else if (e.key === "-" || e.key === "_") cambiarZoom(-1, false);
});
new ResizeObserver(ajustarTam).observe(zona); // cubre girar el celular, pantalla completa y cambios de ventana

function actualizarMinas() { $("minas").textContent = N.minas - banderas; }

function arrancarReloj() {
  clearInterval(reloj);
  reloj = setInterval(() => ($("tiempo").textContent = Math.floor((Date.now() - t0) / 1000)), 250);
}

function colocarMinas(seguro) {
  const prohibidas = new Set([seguro, ...vecinos(seguro)]);
  const libres = [];
  celdas.forEach((_, i) => { if (!prohibidas.has(i)) libres.push(i); });
  for (let k = libres.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [libres[k], libres[j]] = [libres[j], libres[k]]; }
  libres.slice(0, N.minas).forEach((i) => (celdas[i].mina = true));
  celdas.forEach((c, i) => { c.n = vecinos(i).filter((v) => celdas[v].mina).length; });
}

function pintar(i) {
  const c = celdas[i], b = botones[i];
  b.className = "c";
  b.textContent = "";
  b.removeAttribute("data-n");
  if (c.abierta) {
    b.classList.add("ab");
    b.dataset.n = c.n;
    b.textContent = c.mina ? "💣" : c.n || "";
    b.setAttribute("aria-label", c.n ? c.n + " minas cerca" : "Vacía");
  } else if (c.bandera) {
    b.textContent = "🚩";
    b.setAttribute("aria-label", "Bandera");
  } else b.setAttribute("aria-label", "Casilla cerrada");
}

function abrir(inicio) {
  const pila = [inicio];
  while (pila.length) {
    const i = pila.pop(), c = celdas[i];
    if (c.abierta || c.bandera) continue;
    c.abierta = true; abiertas++; pintar(i);
    if (c.n === 0 && !c.mina) vecinos(i).forEach((v) => { if (!celdas[v].abierta) pila.push(v); });
  }
}

function tocar(i) {
  if (estado === "perdio" || estado === "gano" || estado === "fuera") return;
  const c = celdas[i];
  if (modoBandera) return bandera(i);
  if (c.abierta) return acorde(i);
  if (c.bandera) return;
  if (estado === "listo") {
    colocarMinas(i);
    estado = "jugando"; t0 = Date.now();
    arrancarReloj();
    msg.textContent = `${N.titulo} · ${N.cols}×${N.filas} · ${N.minas} minas`;
  }
  if (c.mina) return perder(i);
  abrir(i);
  revisarVictoria();
}

// Tocar un número que ya tiene todas sus banderas abre las casillas que le faltan
function acorde(i) {
  const c = celdas[i];
  if (!c.n) return;
  const v = vecinos(i);
  if (v.filter((x) => celdas[x].bandera).length !== c.n) return;
  for (const x of v) {
    if (celdas[x].bandera || celdas[x].abierta) continue;
    if (celdas[x].mina) return perder(x);
    abrir(x);
  }
  revisarVictoria();
}

function bandera(i) {
  if (estado === "perdio" || estado === "gano" || estado === "fuera") return;
  const c = celdas[i];
  if (c.abierta) return;
  if (!c.bandera && banderas >= N.minas) return;
  c.bandera = !c.bandera;
  banderas += c.bandera ? 1 : -1;
  pintar(i); actualizarMinas();
  if (navigator.vibrate) navigator.vibrate(15);
}

function perder(causa) {
  estado = "perdio"; clearInterval(reloj);
  celdas.forEach((c, i) => {
    const b = botones[i];
    if (c.mina && !c.bandera) { b.className = "c mina"; b.textContent = "💣"; }
    else if (!c.mina && c.bandera) { b.className = "c mal"; b.textContent = "❌"; }
  });
  botones[causa].className = "c boom"; botones[causa].textContent = "💥";
  cara.textContent = "😵";
  msg.textContent = "¡Boom! Toca la carita para intentarlo de nuevo.";
}

function revisarVictoria() {
  if (abiertas !== celdas.length - N.minas) return;
  estado = "gano"; clearInterval(reloj);
  const seg = Math.max(1, Math.round((Date.now() - t0) / 1000));
  celdas.forEach((c, i) => { if (c.mina && !c.bandera) { c.bandera = true; pintar(i); } });
  banderas = N.minas; actualizarMinas();
  $("tiempo").textContent = seg;
  cara.textContent = "😎";

  const d = datos();
  let rec = "", pts = 0, extra = "";
  if (!d[N.clave] || seg < d[N.clave]) { d[N.clave] = seg; rec = " ¡Nuevo récord!"; }
  $("mejor").textContent = d[N.clave] + " s";
  // Mapa: la PRIMERA vez que se pasa un nivel se desbloquea el siguiente y se da el punto (repetirlo no da puntos)
  if (modo === "mapa" && N.nivel > (Number(d["mapa-hecho"]) || 0)) {
    d["mapa-hecho"] = N.nivel;
    pts = 1; // 1 punto del portal por nivel pasado por primera vez (ESTANDARES-juegos.md, sección 12)
    if (N.nivel % POR_ETAPA === 0) extra = " 🎉 ¡País completado!";
  }
  guardarDatos(d);
  msg.innerHTML = `¡Ganaste en <b>${seg} s</b>!${pts ? " +1 punto." : ""}${rec}${extra}`;

  // ➡️ siguiente nivel; al terminar un país el botón lleva al mapa para ver SUBIR el agua
  if (modo === "mapa") {
    const fin = N.nivel % POR_ETAPA === 0;
    sigIco.textContent = fin ? "🗺️" : "➡️";
    btnSig.title = fin ? "Ver el mapa" : "Siguiente nivel";
    btnSig.setAttribute("aria-label", btnSig.title);
    btnSig.hidden = N.nivel >= TOTAL;
  } else {
    sigIco.textContent = "➡️";
    btnSig.title = "Siguiente tablero";
    btnSig.setAttribute("aria-label", btnSig.title);
    btnSig.hidden = tam >= TAMANOS.length;
  }
  if (pts > 0) {
    encolarNivel(ID); // se anota en el dispositivo y se envía al perfil cuando haya internet y sesión
    import("../compartido/progreso.js").then((p) => p.vaciarPuntos()).catch(() => {});
  }
}

// ===== Entrada: toque = abrir, pulsación larga o clic derecho = bandera =====
let pulso = null, fueLarga = false;
const cancelar = () => clearTimeout(pulso);
tab.addEventListener("pointerdown", (e) => {
  fueLarga = false; // se reinicia SIEMPRE (si no, un clic derecho podía quedar bloqueado tras una pulsación larga con el mouse)
  const b = e.target.closest(".c");
  if (!b || e.button === 2) return;
  clearTimeout(pulso);
  pulso = setTimeout(() => { fueLarga = true; bandera(+b.dataset.i); }, PAUSA_LARGA);
});
tab.addEventListener("pointerleave", cancelar);
tab.addEventListener("pointercancel", cancelar);
tab.addEventListener("pointerup", (e) => {
  cancelar();
  const b = e.target.closest(".c");
  if (!b || fueLarga || e.button === 2) return;
  tocar(+b.dataset.i);
});
tab.addEventListener("contextmenu", (e) => {
  e.preventDefault(); // sin menú del navegador, ni con clic derecho ni con la pulsación larga del celular
  const b = e.target.closest(".c");
  // Clic derecho con mouse = bandera. La pulsación larga táctil ya la puso el temporizador (no se repite)
  if (b && !fueLarga && (e.pointerType === "mouse" || e.button === 2)) bandera(+b.dataset.i);
});
// Teclado: Enter/Espacio abre, "f" pone bandera
tab.addEventListener("keydown", (e) => {
  const b = e.target.closest(".c");
  if (!b) return;
  if (e.key === "f" || e.key === "F") { e.preventDefault(); bandera(+b.dataset.i); }
  else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tocar(+b.dataset.i); }
});

$("cara").addEventListener("click", nueva);
$("modo").addEventListener("click", () => {
  modoBandera = !modoBandera;
  $("modo").setAttribute("aria-pressed", modoBandera);
  $("modo").classList.toggle("on", modoBandera);
});
btnSig.addEventListener("click", () => {
  if (modo === "mapa") {
    if (N.nivel % POR_ETAPA === 0) irA("mapa", N.nivel, true); // abre la vista principal del país: se ve subir el agua
    else jugarMapa(N.nivel + 1);
  } else if (tam < TAMANOS.length) { tam++; guardarEleccion(); nueva(); }
});

// ===== Pantalla de inicio (sección 13.2): se ve una sola vez =====
// Jugar = el nivel que toca; mientras no se haya pasado ninguno, abre el mapa en el nivel 1 (con «▶ Jugar» en el centro de México)
$("btn-inicio-jugar").addEventListener("click", () => { if (hechoMax() === 0) irA("mapa", 1); else jugarMapa(progresoMapa().max); });
$("btn-inicio-libre").addEventListener("click", () => irA("libre"));
$("btn-inicio-mapa").addEventListener("click", () => irA("mapa"));
$("btn-inicio-ajustes").addEventListener("click", () => abrirAjustes());
$("btn-libre-jugar").addEventListener("click", () => jugarLibre(tam));

// ===== Menús de pausa (sección 13.6 y 13.7) =====
// Mientras está abierto, el reloj se congela y el tablero se oculta (para que no sirva de «descanso» para pensar).
function congelar() {
  if (estado !== "jugando") return;
  pausadoEn = Date.now();
  clearInterval(reloj);
  tab.style.visibility = "hidden";
}
function descongelar(reanudar) {
  tab.style.visibility = "";
  if (!pausadoEn) return;
  if (reanudar) { t0 += Date.now() - pausadoEn; arrancarReloj(); } // el tiempo en pausa no cuenta
  pausadoEn = 0;
}
const alAbrirPausa = () => { cancelar(); congelar(); };
const ayudaPerder = () => (estado === "jugando" ? "Se pierde lo avanzado en este tablero." : "");

// Niveles: botón verde del nombre, 🗺️ y ☰ preguntan «¿Salir?»
const pausaSalir = crearMenuPausa({
  titulo: "¿Salir?",
  textoContinuar: "Seguir jugando",
  textoSalir: "Salir al mapa",
  ayudaSalir: ayudaPerder,
  puedeAbrir: () => pantalla === "juego" && modo === "mapa",
  alAbrir: alAbrirPausa,
  alContinuar: () => descongelar(true),
  alSalir: () => { descongelar(false); irA("mapa", nivelMapa); },
});
// Modo libre: ☰ «Pausa» y el botón verde
const pausaLibre = crearMenuPausa({
  titulo: "Pausa",
  textoContinuar: "Seguir jugando",
  textoSalir: "Salir a elegir tablero",
  ayudaSalir: ayudaPerder,
  puedeAbrir: () => pantalla === "juego" && modo === "libre",
  alAbrir: alAbrirPausa,
  alContinuar: () => descongelar(true),
  alSalir: () => { descongelar(false); irA("libre"); },
});
$("barra-juego").addEventListener("click", () => (modo === "libre" ? pausaLibre : pausaSalir).abrir());
$("btn-mapa-juego").addEventListener("click", () => pausaSalir.abrir());   // 🗺️: pregunta «¿Salir?» y, si se confirma, abre el mapa
// ☰: dentro de una vista interna del mapa = «Atrás» · en una partida del Modo libre = Pausa · en un nivel = «¿Salir?» · en el Modo libre (opciones) = mapa
btnMenu.addEventListener("click", () => {
  if (mapa.abierto() && !mapa.esPrincipal()) mapa.principal();
  else if (pantalla === "juego" && modo === "libre") pausaLibre.abrir();
  else if (pantalla === "juego") pausaSalir.abrir();
  else irA("mapa");
});

// ===== Instalar SOLO este juego (sección 13.9: manifest-buscaminas.webmanifest + sw-buscaminas.js; no baja ningún otro juego del portal) =====
// ES_APP_SOLA = abierto desde SU PROPIO ícono instalado (start_url trae «?app=1»; se recuerda en sessionStorage por si se recarga). Ahí el portal no existe:
// se oculta 🎮 (llevaría fuera del alcance de la app) y «Sin sesión» pasa a ser un botón para iniciar sesión (sin portal no habría dónde hacerlo).
// Abierto dentro de la app del portal o en el navegador, todo sigue como siempre.
const ES_APP_SOLA = (() => {
  try { if (new URLSearchParams(location.search).has("app")) sessionStorage.setItem("buscaminas_app", "1"); } catch (e) {}
  let marca = false; try { marca = sessionStorage.getItem("buscaminas_app") === "1"; } catch (e) {}
  return marca && (matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true);
})();
if (ES_APP_SOLA) $("btn-portal").hidden = true;
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw-buscaminas.js", { scope: "./" }).catch(() => {});

const yaEnApp = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;
let eventoInstalar = (window.__pwa && window.__pwa.evento) || null;
let notaInstalar = () => {};                      // la fija la ventana de Ajustes mientras está abierta (muestra el mensaje ahí dentro)
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); eventoInstalar = e; });
addEventListener("appinstalled", () => { eventoInstalar = null; notaInstalar("✅ Listo: busca «Buscaminas» en tu pantalla de inicio."); });
async function instalarJuego() {
  if (eventoInstalar) { const e = eventoInstalar; eventoInstalar = null; e.prompt(); await e.userChoice.catch(() => {}); return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const otraApp = /FBAN|FBAV|Instagram|WhatsApp|MicroMessenger|TikTok|Snapchat|Line\/|; wv\)/i.test(navigator.userAgent);
  notaInstalar(ios ? "En iPhone/iPad: toca Compartir (el cuadro con la flecha) y luego «Agregar a pantalla de inicio»."
    : otraApp ? "Estás en el navegador interno de otra app (WhatsApp, Facebook, Instagram…) y ahí no se puede instalar. Toca ⋮ y elige «Abrir en Chrome»."
    : "Abre el menú de Chrome (⋮) y elige «Instalar aplicación» o «Agregar a la pantalla de inicio». Si no aparece, comprueba que no estés en modo incógnito y que Chrome esté actualizado.");
}

// ===== ⚙️ Ajustes (sección 13.8; solo desde la pantalla de inicio) =====
// Lleva «Instalar solo este juego» (si no estás ya dentro de la app instalada) y el cambio de madera clara/oscura (el botón flotante 🌙/☀️ está
// oculto con data-madera-boton="oculto"). No lleva «Borrar todo el historial» (MOSTRAR_BORRAR_HISTORIAL sería false): el juego se publica sin él.
let ajustesAbierto = false;
function abrirAjustes() {
  if (ajustesAbierto) return;
  ajustesAbierto = true;
  const foco = document.activeElement;
  const el = (tag, clase, texto) => { const x = document.createElement(tag); if (clase) x.className = clase; if (texto != null) x.textContent = texto; return x; };
  const fondo = el("div", "pausa-fondo");
  fondo.setAttribute("role", "dialog"); fondo.setAttribute("aria-modal", "true"); fondo.setAttribute("aria-label", "Ajustes");
  const panel = el("div", "pausa-panel aj-panel");
  const nota = el("p", "aj-nota"); nota.setAttribute("role", "status"); nota.hidden = true;
  const lista = el("div", "pausa-opciones");
  notaInstalar = (t) => { nota.textContent = t; nota.hidden = !t; };
  const tecla = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cerrar(); } };
  function cerrar() {
    fondo.remove(); removeEventListener("keydown", tecla, true); notaInstalar = () => {}; ajustesAbierto = false;
    try { if (foco && foco.focus) foco.focus({ preventScroll: true }); } catch (e) {}
  }
  addEventListener("keydown", tecla, true);
  fondo.addEventListener("click", (e) => { if (e.target === fondo) cerrar(); });
  const boton = (icono, texto, clase, fn) => {
    const b = el("button", "b3d txt " + clase); b.type = "button";
    if (icono) b.append(el("span", "b-ico", icono));
    b.append(el("span", "", texto));
    b.addEventListener("click", fn);
    lista.appendChild(b);
    return b;
  };
  if (!yaEnApp) boton("📲", "Instalar solo este juego", "b-azulmarino", instalarJuego);   // ya dentro de una app instalada no tiene sentido ofrecerlo
  const oscura = () => document.documentElement.classList.contains("oscura");
  const rotular = (b) => { b.firstChild.textContent = oscura() ? "☀️" : "🌙"; b.lastChild.textContent = oscura() ? "Madera clara" : "Madera oscura"; };
  const bMadera = boton("", "", "b-oro", () => import("../compartido/fondo-madera.js").then((m) => { m.alternarMadera(); rotular(bMadera); }).catch(() => {}));
  bMadera.insertBefore(el("span", "b-ico"), bMadera.firstChild);
  rotular(bMadera);
  boton("", "Cerrar", "b-cielo", () => cerrar());
  panel.append(el("h2", "", "⚙️ Ajustes"), nota, lista);
  fondo.appendChild(panel);
  document.body.appendChild(fondo);
  try { lista.querySelector("button").focus({ preventScroll: true }); } catch (e) {}
}

irA("inicio");   // única vez que se ve: al abrir el juego

// ----- Sesión y nube (opcionales: si Firebase no carga, el juego igual funciona) -----
let haySesion = false;
$("sesion").addEventListener("click", async () => {
  if (!ES_APP_SOLA || haySesion) return;
  try { await (await import("../compartido/jugador.js")).entrar(); }
  catch (e) { $("sesion").textContent = "No se pudo iniciar sesión"; }
});
import("../compartido/jugador.js").then(({ alCambiarSesion }) =>
  alCambiarSesion((u) => {
    haySesion = !!u;
    $("sesion").textContent = u ? (u.displayName || "Jugador") : ES_APP_SOLA ? "👤 Iniciar sesión" : "Sin sesión";
    $("sesion").classList.toggle("tocable", ES_APP_SOLA && !u);
  })
).catch(() => {});

// Sincroniza récords y avance del mapa con la cuenta de Google (reglas en «unir», arriba).
import("../compartido/progreso.js").then((p) => {
  nube = p.conectar(ID, {
    clave: ID + ":mejores",
    fusionar: unir,
    alCambiar: () => { // repinta lo que se ve, sin tocar la partida en curso
      if (pantalla === "libre") pintarLibre();
      else if (pantalla === "mapa") mapa.refrescar();
      else if (pantalla === "juego" && estado === "listo") mensajeInicial();
    },
  });
  nube.guardado(); // sube lo que ya hubiera en el dispositivo
}).catch(() => {});
