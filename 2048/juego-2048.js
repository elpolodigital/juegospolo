// PROYECTO: 2048 (portal Juegos) · Ruta: 2048/juego-2048.js
// El clásico 2048: desliza para juntar números iguales. Tableros de 3×3 a 15×15, deshacer, un solo récord (mejor puntaje) por tamaño y la partida se guarda sola.
// SIN FINAL: no hay pantalla de victoria; se juega hasta quedarse sin movimientos. El Modo libre NO da puntos al perfil (solo el récord de cada tablero).
// Inicio con mapa SIN pantalla de inicio (ESTANDARES-juegos.md, sección 13; referencia: Buscaminas): al abrir se ve el MAPA del país donde va el jugador,
// con ♾️ Modo libre (elegir tablero) e ℹ️ Info arriba; ⚙️ Ajustes en la esquina de arriba a la izquierda, en el lugar del ☰ mientras el ☰ está oculto.
// Los NIVELES todavía no están creados: niveles-2048.js solo sortea el TAMAÑO del tablero de cada uno de los 3 900 (195 países × 20).
// Ajustes rápidos aquí arriba:
import { crearMenuPausa } from "../compartido/menu-pausa.js";
import { crearEtapas } from "../compartido/etapas-mapa.js";
import { montarMapa } from "../compartido/mapa-niveles.js";     // mapa de niveles estándar (con agua que sube)
import { crearCelebracion } from "../compartido/celebracion-estrellas.js";   // estrellas que vuelan, el país hace «pop» y las monedas viajan al chip
import { modoPruebas } from "../compartido/configs.js";                       // sin Firebase: decide si se ven las herramientas de prueba
import { configMapa, POR_ETAPA, TOTAL_NIVELES, monedasDe, monedasGanadas } from "./niveles-2048.js";

const TAMANOS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];   // tableros del Modo libre (los niveles usan de 3×3 a 15×15, ver niveles-2048.js)
const TAM_VISIBLES = 8;       // el Modo libre muestra hasta este tamaño; el resto sale con «➕ Mostrar más tableros»
const META = 2048;            // al crear este número sale un aviso pequeño y la ficha se pinta dorada; el juego NO se detiene
const META_POR_TAM = { 3: 128 };   // 3×3: el 2048 es imposible (con juego casi perfecto se llega a 256, rara vez a 512; ver bot-2048.mjs): la «ficha dorada» es el 128
const PROB_4 = 0.1;           // probabilidad de que salga un 4 en vez de un 2
const MAX_DESHACER = 30;
const MS_DESLIZA = 150;       // lo que tarda una ficha en deslizarse a su lugar (también lo usa el CSS, por --desliza)
const ID_JUEGO = "2048";

const $ = (id) => document.getElementById(id);
const tablero = $("tablero");
document.documentElement.style.setProperty("--desliza", MS_DESLIZA + "ms");

let N = 4, celda = 80, hueco = 10, meta = META;
const metaDe = (n) => META_POR_TAM[n] || META;
let fichas = [], puntos = 0, mejor = 0, historial = [];
let ganoMostrado = false, terminado = false, idFicha = 0;

// Mejores puntajes por tamaño en una sola clave { "4": n, "5": n, "6": n } para sincronizarlos con la cuenta de Google.
// (Antes eran claves sueltas «2048-mejor-N»: se pasan solas a la nueva.)
const CLAVE_MEJORES = "2048-mejores";
let mejores = {}, nube = null;
try { mejores = JSON.parse(localStorage.getItem(CLAVE_MEJORES)) || {}; } catch (e) { mejores = {}; }
for (const n of TAMANOS) { try { const v = parseInt(localStorage.getItem("2048-mejor-" + n)) || 0; if (v > (mejores[n] || 0)) mejores[n] = v; } catch (e) {} }
function guardarMejores() {
  try { localStorage.setItem(CLAVE_MEJORES, JSON.stringify(mejores)); } catch (e) {}
  if (nube) nube.guardado();
}
guardarMejores();

try { const t = parseInt(localStorage.getItem("2048-tam")); if (TAMANOS.includes(t)) N = t; } catch (e) {}

// ----- Colores: de cian a rosa según el número; el 2048 es dorado -----
function colorDe(v) {
  const k = Math.log2(v), k0 = Math.log2(meta);
  if (v === meta) return ["#ffcc33", "#3a2a00"];
  if (v > meta) return ["hsl(" + Math.max(20, 48 - (k - k0) * 6) + ",95%," + Math.min(80, 60 + (k - k0) * 3) + "%)", "#2a1d00"];
  return ["hsl(" + (196 + (k - 1) * 12) + ",68%," + (k < 3 ? 46 : 44) + "%)", "#fff"];
}

// ----- Tamaño del tablero (se ajusta a la pantalla) -----
const zona = $("juego");
function ajustar() {
  if (zona.hidden) return;   // al mostrar la partida el ResizeObserver lo vuelve a llamar
  // Espacio REAL de la zona de juego (ya descontado el relleno del CSS, que deja libres la barra del nivel, los cuadros y los botones)
  const cs = getComputedStyle(zona);
  const ancho = zona.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const alto = zona.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const lado = Math.max(120, Math.floor(Math.min(ancho, alto, 520)));
  // Huecos entre fichas: más finos cuanto más grande el tablero (en un 15×15 con huecos de 7 px las fichas quedarían de 16 px)
  hueco = Math.max(N > 8 ? 2 : 6, Math.round(lado * (N <= 4 ? 0.03 : N <= 8 ? 0.02 : 0.008)));
  celda = (lado - hueco * (N + 1)) / N;
  tablero.style.width = tablero.style.height = lado + "px";
  tablero.querySelectorAll(".celda").forEach((c) => {
    const i = +c.dataset.i, r = Math.floor(i / N), k = i % N;
    c.style.width = c.style.height = celda + "px";
    c.style.transform = "translate(" + x(k) + "px," + x(r) + "px)";
  });
  for (const t of fichas) { dimensionar(t); pintar(t); }
}
const x = (n) => hueco + n * (celda + hueco);
function dimensionar(t) {
  t.el.style.width = t.el.style.height = celda + "px";
  t.el.style.transform = "translate(" + x(t.c) + "px," + x(t.r) + "px)";
}

// ----- Fichas -----
function pintar(t) {
  const [fondo, texto] = colorDe(t.v);
  t.el.style.background = fondo; t.el.style.color = texto;
  const d = String(t.v).length;
  t.el.style.fontSize = Math.round(celda * (d <= 2 ? 0.46 : d === 3 ? 0.38 : d === 4 ? 0.3 : 0.24)) + "px";
  t.el.firstChild.textContent = t.v;
}
function crearFicha(r, c, v, animar) {
  const el = document.createElement("div");
  el.className = "ficha" + (animar ? " nueva" : "");
  el.appendChild(document.createElement("span"));
  tablero.appendChild(el);
  const t = { id: ++idFicha, v, r, c, el };
  fichas.push(t); dimensionar(t); pintar(t);
  return t;
}
function limpiar() { for (const t of fichas) t.el.remove(); fichas = []; }

function construirTablero() {
  tablero.innerHTML = "";
  for (let i = 0; i < N * N; i++) { const c = document.createElement("div"); c.className = "celda"; c.dataset.i = i; tablero.appendChild(c); }
  fichas = [];
  ajustar();
}

function nuevaFicha() {
  const libres = [];
  const ocupado = new Set(fichas.map((t) => t.r * N + t.c));
  for (let i = 0; i < N * N; i++) if (!ocupado.has(i)) libres.push(i);
  if (!libres.length) return;
  const i = libres[Math.floor(Math.random() * libres.length)];
  crearFicha(Math.floor(i / N), i % N, Math.random() < PROB_4 ? 4 : 2, true);
}

// ----- Movimiento: 0 arriba, 1 derecha, 2 abajo, 3 izquierda -----
function mover(dir) {
  if (pantalla !== "juego" || ajustesAbierto || pausa.abierto() || terminado || !$("velo").hidden) return false;
  const rejilla = Array.from({ length: N }, () => Array(N).fill(null));
  for (const t of fichas) rejilla[t.r][t.c] = t;
  const antes = instantanea();
  let cambio = false, ganado = 0;
  const absorbidas = [], sumadas = [];
  for (let i = 0; i < N; i++) {
    // posiciones de la línea, empezando por el borde hacia el que se mueven
    const linea = [];
    for (let k = 0; k < N; k++) linea.push(dir === 3 ? [i, k] : dir === 1 ? [i, N - 1 - k] : dir === 0 ? [k, i] : [N - 1 - k, i]);
    const colocadas = [];
    for (const [r, c] of linea) {
      const t = rejilla[r][c];
      if (!t) continue;
      const ult = colocadas[colocadas.length - 1];
      let dest;
      if (ult && ult.v === t.v && !ult.fusion) {
        ult.v *= 2; ult.fusion = true; ganado += ult.v;
        dest = linea[colocadas.length - 1];
        absorbidas.push(t); sumadas.push(ult);
        cambio = true;
      } else {
        colocadas.push(t);
        dest = linea[colocadas.length - 1];
      }
      if (dest[0] !== t.r || dest[1] !== t.c) cambio = true;
      t.r = dest[0]; t.c = dest[1];
    }
  }
  if (!cambio) { for (const t of fichas) delete t.fusion; return false; }

  historial.push(antes);
  if (historial.length > MAX_DESHACER) historial.shift();
  puntos += ganado;
  fichas = fichas.filter((t) => !absorbidas.includes(t));
  for (const t of absorbidas) { t.el.style.transform = "translate(" + x(t.c) + "px," + x(t.r) + "px)"; t.el.style.zIndex = 0; }
  for (const t of fichas) { dimensionar(t); t.el.style.zIndex = 1; }
  setTimeout(() => {
    for (const t of absorbidas) t.el.remove();
    for (const t of sumadas) { pintar(t); t.el.classList.remove("suma"); void t.el.offsetWidth; t.el.classList.add("suma"); }
  }, MS_DESLIZA);
  for (const t of fichas) delete t.fusion;
  nuevaFicha();
  marcador(); guardar();
  revisar();
  return true;
}

function sinMovimientos() {
  if (fichas.length < N * N) return false;
  const g = Array.from({ length: N }, () => Array(N).fill(0));
  for (const t of fichas) g[t.r][t.c] = t.v;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (c + 1 < N && g[r][c] === g[r][c + 1]) return false;
    if (r + 1 < N && g[r][c] === g[r + 1][c]) return false;
  }
  return true;
}

function revisar() {
  if (!ganoMostrado && fichas.some((t) => t.v >= meta)) {   // aviso, no ventana: el juego sigue (y no se repite en esta partida)
    ganoMostrado = true; guardar();
    avisar("🏆 ¡Llegaste a " + meta + "! Sigue: el juego solo termina si te quedas sin movimientos.");
  }
  if (sinMovimientos()) {   // es un «if» aparte: si la ficha meta llena el tablero, también se detecta el fin
    terminado = true; guardar();
    velo("Sin movimientos", "Puntos: " + puntos + " · Número más alto: " + Math.max(...fichas.map((t) => t.v)), [["Nueva partida", nueva, true], ["Deshacer", deshacer]]);
  }
}

// ----- Marcador, guardado y deshacer -----
function marcador() {
  if (puntos > mejor) { mejor = puntos; mejores[N] = mejor; guardarMejores(); }
  $("pts").textContent = puntos; $("mejor").textContent = mejor;
  $("mayor").textContent = fichas.length ? Math.max(...fichas.map((t) => t.v)) : 0;
  $("deshacer").disabled = historial.length === 0;
}
const instantanea = () => ({ f: fichas.map((t) => ({ v: t.v, r: t.r, c: t.c })), p: puntos });
function guardar() {
  try { localStorage.setItem("2048-partida-" + N, JSON.stringify({ ...instantanea(), g: ganoMostrado, h: historial.slice(-10) })); } catch (e) {}
}
function restaurar(s) {
  limpiar();
  for (const o of s.f) crearFicha(o.r, o.c, o.v, false);
  puntos = s.p;
}
function deshacer() {
  if (!historial.length) return;
  restaurar(historial.pop());
  terminado = false; cerrarVelo(); marcador(); guardar();
}

// ----- Ventana de avisos -----
function velo(titulo, texto, botones) {
  $("veloTitulo").textContent = titulo; $("veloTexto").textContent = texto;
  const cont = $("veloBotones"); cont.innerHTML = "";
  for (const [t, fn, principal] of botones) {
    const b = document.createElement("button");
    b.className = "b3d txt " + (principal ? "b-verde" : "b-gris"); b.textContent = t; b.addEventListener("click", fn);
    cont.appendChild(b);
  }
  $("velo").hidden = false;
}
function cerrarVelo() { $("velo").hidden = true; }

// ----- Partidas -----
function nueva() {
  cerrarVelo(); limpiar();
  puntos = 0; historial = []; ganoMostrado = false; terminado = false;
  nuevaFicha(); nuevaFicha();
  marcador(); guardar();
}
function cargarTamano() {
  meta = metaDe(N);
  pintarNombre("♾️ Modo libre " + N + "×" + N);
  cerrarVelo(); construirTablero();
  mejor = mejores[N] || 0;
  let s = null;
  try { s = JSON.parse(localStorage.getItem("2048-partida-" + N)); } catch (e) {}
  if (s && Array.isArray(s.f) && s.f.length && s.f.every((o) => o.r < N && o.c < N)) {
    restaurar(s); historial = Array.isArray(s.h) ? s.h : []; ganoMostrado = !!s.g;
    terminado = sinMovimientos();
    marcador();
    if (terminado) revisar();
  } else nueva();
}
// ----- Pantallas (ESTANDARES-juegos.md, sección 13): el MAPA es lo primero que se ve → ♾️ Modo libre (elegir tablero) → partida -----
let pantalla = "mapa";            // "mapa" (al abrir) | "libre" | "juego"
let mapaEnPrincipal = true;       // ¿el mapa está en su vista principal (la del país)? Ahí el ☰ no se ve: el mapa ES el menú principal
let ajustesAbierto = false;
let tamLibre = N, verMas = false;
const btnMenu = $("btn-menu");

function pintarNombre(texto) { $("nombre-nivel").textContent = texto; $("barra-juego").setAttribute("aria-label", texto); }
function irA(p, n, alcanzado) {   // n y alcanzado: al volver de un nivel pasado, mapa.abrir(n, true) abre el país y se VE SUBIR EL AGUA
  cerrarVelo();
  pantalla = p;
  const jugando = p === "juego";
  $("pantalla-libre").hidden = p !== "libre";
  zona.hidden = $("controles").hidden = $("barra-nivel").hidden = $("cuadros").hidden = !jugando;
  if (p === "juego" || p === "libre" || p === "prueba") cel.quitar();   // empezar otra cosa corta la celebración (NO al abrir el mapa: lo abre la propia celebración)
  if (p === "mapa") mapa.abrir(n, alcanzado); else if (mapa.abierto()) mapa.cerrar();
  if (p === "prueba") pintarPrueba(n);
  if (p === "libre") { tamLibre = N; if (N > TAM_VISIBLES) verMas = true; pintarLibre(); }
  pintarBotonMenu();
  pintarMonedas();
  if (jugando) ajustar();
}
// ☰ (sección 13.3): oculto en la vista principal del mapa; «Atrás» en las vistas internas del mapa; «Pausa» en una partida; «Volver al menú principal» en las opciones del Modo libre.
// ⚙️ Ajustes ocupa el lugar del ☰ cuando el ☰ está oculto (así nunca se ven los dos a la vez).
function pintarBotonMenu() {
  const enMapa = mapa.abierto();
  const sinMenu = enMapa && mapaEnPrincipal;
  btnMenu.hidden = sinMenu;
  $("btn-ajustes").hidden = !sinMenu;
  const texto = enMapa ? "Atrás" : pantalla === "juego" ? "Pausa" : "Volver al menú principal";
  btnMenu.title = texto; btnMenu.setAttribute("aria-label", texto);
}
function jugarLibre(n) {
  N = n; tamLibre = n;
  try { localStorage.setItem("2048-tam", String(n)); } catch (e) {}
  irA("juego"); cargarTamano();
}

// ----- Modo libre (sección 13.7): elegir el tablero -----
function pintarLibre() {
  const tf = $("tam-fila");
  tf.replaceChildren();
  for (const n of TAMANOS) {
    if (n > TAM_VISIBLES && !verMas) break;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "b3d txt " + (n === tamLibre ? "b-oro on" : "b-cielo");
    b.textContent = n + "×" + n;
    b.setAttribute("aria-pressed", String(n === tamLibre));
    b.addEventListener("click", () => { tamLibre = n; pintarLibre(); });
    tf.appendChild(b);
  }
  const mas = document.createElement("button");
  mas.type = "button"; mas.className = "b3d txt b-azul";
  mas.textContent = verMas ? "➖ Menos tableros" : "➕ Mostrar más tableros";
  mas.addEventListener("click", () => { verMas = !verMas; if (!verMas && tamLibre > TAM_VISIBLES) tamLibre = TAM_VISIBLES; pintarLibre(); });
  tf.appendChild(mas);
  $("nota-libre").textContent = "Sin final: juega hasta quedarte sin movimientos (la ficha dorada es la " + metaDe(tamLibre) + "). Tu partida de cada tamaño se guarda sola y aquí solo cuenta tu récord.";
  const r = mejores[tamLibre];
  $("libre-record").textContent = r ? `🏆 Récord ${tamLibre}×${tamLibre}: ${r} puntos` : `🏆 Aún sin jugar el ${tamLibre}×${tamLibre}`;
}
$("btn-libre-jugar").addEventListener("click", () => jugarLibre(tamLibre));

// ----- Ventana «Cómo se juega» (usa los estilos de la ventana de pausa) -----
function mostrarInfo() {
  const f = document.createElement("div");
  f.className = "pausa-fondo";
  f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true"); f.setAttribute("aria-label", "Cómo se juega");
  const p = document.createElement("div");
  p.className = "pausa-panel";
  const t = document.createElement("h2"); t.textContent = "ℹ️ Cómo se juega";
  p.appendChild(t);
  for (const x of [
    "Desliza el dedo (o usa las flechas / WASD) para mover todas las fichas hacia un lado.",
    "Cuando dos fichas con el mismo número chocan, se juntan en una con la suma.",
    "No hay final: sigue juntando fichas hasta que te quedes sin movimientos. La ficha dorada es la 2048 (en el 3×3, la 128), pero puedes llegar mucho más lejos.",
    "↶ Deshacer vuelve atrás hasta " + MAX_DESHACER + " movimientos. 🔄 empieza una partida nueva.",
    "En ♾️ Modo libre eliges el tamaño y solo cuenta tu mejor puntaje de cada tablero (no da puntos ni monedas). Los niveles del mapa todavía no están creados; al pasar uno ganarás de 15 a 45 monedas y verás subir el agua del país.",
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
addEventListener("keydown", (e) => { if (e.key === "Escape" && pantalla === "libre" && !ajustesAbierto) { e.preventDefault(); irA("mapa"); } });

// ----- ⚙️ Ajustes (sección 13.8): desde el ⚙️ de la esquina (vista principal del mapa) o desde ☰ → Ajustes dentro de una partida -----
// Abierto desde la pausa, al cerrar Ajustes vuelve la ventana de pausa (alCerrar). Lleva el cambio de madera clara/oscura (el botón flotante 🌙/☀️ está oculto
// con data-madera-boton="oculto"). Con el modo de pruebas lleva además «Saltar al nivel 19» y «Reiniciar progreso de prueba». Todavía no lleva «Instalar solo este juego» ni «Copia de seguridad».
function abrirAjustes({ alCerrar } = {}) {
  if (ajustesAbierto) return;
  ajustesAbierto = true;
  const foco = document.activeElement;
  const el = (tag, clase, texto) => { const x = document.createElement(tag); if (clase) x.className = clase; if (texto != null) x.textContent = texto; return x; };
  const fondo = el("div", "pausa-fondo");
  fondo.setAttribute("role", "dialog"); fondo.setAttribute("aria-modal", "true"); fondo.setAttribute("aria-label", "Ajustes");
  const panel = el("div", "pausa-panel aj-panel");
  const lista = el("div", "pausa-opciones");
  const tecla = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cerrar(); } };
  function cerrar() {
    fondo.remove(); removeEventListener("keydown", tecla, true); ajustesAbierto = false;
    try { if (foco && foco.focus) foco.focus({ preventScroll: true }); } catch (e) {}
    if (alCerrar) alCerrar();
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
  const oscura = () => document.documentElement.classList.contains("oscura");
  const rotular = (b) => { b.firstChild.textContent = oscura() ? "☀️" : "🌙"; b.lastChild.textContent = oscura() ? "Madera clara" : "Madera oscura"; };
  const bMadera = boton("", "", "b-oro", () => import("../compartido/fondo-madera.js").then((m) => { m.alternarMadera(); rotular(bMadera); }).catch(() => {}));
  bMadera.insertBefore(el("span", "b-ico"), bMadera.firstChild);
  rotular(bMadera);
  if (modoPruebas(usuario)) {   // solo administrador o «modo_pruebas»: herramientas para ver el mapa sin niveles construidos
    boton("⏩", "Saltar al nivel 19 de este país", "b-morado", () => {
      const h = hechoMax(), meta19 = Math.floor(h / POR_ETAPA) * POR_ETAPA + POR_ETAPA - 1;
      if (h < meta19) guardarHecho(meta19);
      location.reload();   // vuelve a abrir el mapa con ese avance (después pasa el nivel 20 para ver el país completarse)
    });
    const bReiniciar = boton("🧹", "Reiniciar progreso de prueba", "b-rojo", () => {
      if (!bReiniciar.dataset.seguro) { bReiniciar.dataset.seguro = "1"; bReiniciar.lastChild.textContent = "¿Seguro? Toca otra vez"; return; }
      try { for (const k of [CLAVE_PRUEBA, "2048-agua", "2048-mundo-visto"]) localStorage.removeItem(k); } catch (e) {}
      location.reload();
    });
  }
  boton("", "Cerrar", "b-cielo", () => cerrar());
  panel.append(el("h2", "", "⚙️ Ajustes"), lista);
  fondo.appendChild(panel);
  document.body.appendChild(fondo);
  try { lista.querySelector("button").focus({ preventScroll: true }); } catch (e) {}
}
$("btn-ajustes").addEventListener("click", () => abrirAjustes());   // ⚙️ de la esquina (solo se ve en la vista principal del mapa)

// ----- Pausa de la partida (sección 13.7): ☰ «Pausa» y el botón verde del nombre. 2048 no tiene reloj, así que no hay nada que congelar -----
const pausa = crearMenuPausa({
  titulo: "Pausa",
  textoContinuar: "Seguir jugando",
  textoSalir: "Salir a elegir tablero",
  ayudaSalir: "Tu partida queda guardada en este dispositivo.",
  puedeAbrir: () => pantalla === "juego" && $("velo").hidden && !ajustesAbierto,
  extras: () => [{ icono: "⚙️", texto: "Ajustes", clase: "b-cielo", alElegir: () => abrirAjustes({ alCerrar: () => pausa.abrir() }) }],   // el ☰ está a la vista: Ajustes va aquí dentro
  alSalir: () => irA("libre"),
});
$("barra-juego").addEventListener("click", () => pausa.abrir());
// ☰: dentro de una vista interna del mapa = «Atrás» · en una partida = Pausa · en las opciones del Modo libre = mapa
btnMenu.addEventListener("click", () => {
  if (mapa.abierto() && !mapa.esPrincipal()) mapa.principal();
  else if (pantalla === "juego") pausa.abrir();
  else irA("mapa");
});

$("nueva").addEventListener("click", () => (puntos > 0 && !terminado ? velo("¿Nueva partida?", "Se pierde la partida actual.", [["Sí, empezar", nueva, true], ["Seguir", cerrarVelo]]) : nueva()));
$("deshacer").addEventListener("click", deshacer);

// ----- Niveles (en construcción): el mapa estándar de solo países, 195 × 20 = 3 900 niveles -----
// niveles-2048.js ya sortea el TAMAÑO de cada uno (no hay metas ni fichas iniciales todavía). Para añadir los niveles: sube NIVELES_CREADOS, guarda el
// progreso real en progresoNiveles() (un solo número «hecho», sección A-bis) y arma el tablero del nivel n en jugarNivel(n).
const ETAPAS = crearEtapas({ porEtapa: POR_ETAPA, soloPaises: true });   // ETAPAS.total = 3 900
const NIVELES_CREADOS = 0;
let usuario = null;   // la sesión (la actualiza el final del archivo): con ella modoPruebas() sabe si eres administrador

// ----- Progreso del mapa: PROVISIONAL, solo de pruebas -----
// Mientras no haya niveles, lo único que mueve el mapa es «Simular que lo pasé» (solo con el modo de pruebas: administrador, o en la consola
// localStorage.setItem("modo_pruebas","1")). Ese avance es SOLO de este dispositivo: no se sincroniza con la cuenta y no da puntos al perfil.
// Cuando existan los niveles de verdad: guardar «mapa-hecho» en un objeto sincronizado (como Buscaminas, unirMaximos) y borrar CLAVE_PRUEBA.
const CLAVE_PRUEBA = "2048-prueba";
const fmtNum = (x) => Number(x).toLocaleString("es-MX");
function hechoMax() {   // nivel más alto terminado (0 = ninguno)
  try { const o = JSON.parse(localStorage.getItem(CLAVE_PRUEBA)); return Math.max(0, Math.min(TOTAL_NIVELES, Math.floor(Number(o && o.hecho)) || 0)); } catch (e) { return 0; }
}
function guardarHecho(h) { try { localStorage.setItem(CLAVE_PRUEBA, JSON.stringify({ hecho: h })); } catch (e) {} }
const progresoNiveles = () => ({ hecho: hechoMax(), max: Math.min(TOTAL_NIVELES, hechoMax() + 1) });   // max = el nivel que toca jugar
const saldo = () => monedasGanadas(hechoMax());   // todavía no se gastan monedas en nada

// Chip dorado de monedas (arriba a la derecha). valor = número a mostrar (lo usa la celebración mientras las monedas viajan al chip); sin valor = el saldo real
function pintarMonedas(valor) {
  const ico = document.createElement("span");
  ico.className = "moneda";                       // moneda dibujada con CSS (compartido/inmersivo.css)
  $("monedas").replaceChildren(ico, document.createTextNode(fmtNum(valor == null ? saldo() : valor)));
}

let avisoT = 0;
function avisar(texto) {
  const a = $("aviso"); a.textContent = texto; a.hidden = false;
  clearTimeout(avisoT); avisoT = setTimeout(() => { a.hidden = true; }, 3000);
}
function jugarNivel(n) {
  if (n > NIVELES_CREADOS) {
    if (modoPruebas(usuario)) irA("prueba", n);   // pantalla de pruebas: simular que se pasó el nivel para ver la celebración y subir el agua
    else avisar("🚧 Los niveles todavía no están creados");
    return;
  }
}
// Pantalla de PRUEBAS: en lugar del tablero del nivel, una ventana con «Simular que lo pasé» (lo mismo que pasaría al ganar de verdad)
function pintarPrueba(n) {
  const t = configMapa(n).tam, yaPasado = n <= hechoMax();
  velo("🧪 Nivel " + n + " · " + t + "×" + t,
    "Modo de pruebas: este nivel todavía no está construido. " + (yaPasado ? "Ya estaba pasado (no da monedas otra vez)." : "Simula pasarlo para ver la celebración y cómo sube el agua (+" + monedasDe(t) + " monedas)."),
    [["✅ Simular que lo pasé", () => simularPaso(n), true], ["Volver al mapa", () => irA("mapa")]]);
}
// Pasar un nivel (por ahora, simulado). Misma secuencia que tendrá el nivel real: se guarda, y la celebración lleva al mapa con el agua subiendo.
function simularPaso(n) {
  cerrarVelo();
  if (n <= hechoMax()) { irA("mapa", n, false); avisar("Ese nivel ya estaba pasado: no da monedas otra vez."); return; }
  guardarHecho(n);   // el saldo ya cuenta este nivel; la celebración enseña el de antes y lo sube moneda por moneda
  cel.celebrar({
    estrellas: 1,   // 2048 todavía no tiene estrellas por rendimiento: pasar el nivel = 1
    monedas: monedasDe(configMapa(n).tam),
    lineas: n % POR_ETAPA === 0 ? ["🎉 ¡País completado!"] : [],
    abrirMapa: () => irA("mapa", n, true),   // abre el país del nivel: se ve SUBIR el agua con su jarra y su chorro
  });
}
const claseTam = (t) => (t <= 3 ? "b-verde" : t <= 6 ? "b-azul" : t <= 9 ? "b-morado" : t <= 12 ? "b-oro" : "b-rojo");   // color del botón según el tamaño del tablero
const mapa = montarMapa({
  prefijo: "2048",   // claves del mapa: «2048-agua» y «2048-mundo-visto»
  etapas: ETAPAS,
  unPais: true,                                    // se abre el país donde va el jugador; 🗺️ Mapa = el mundo con los países abiertos
  columnas: 4,                                     // los 20 niveles de un país: 4 columnas × 5 filas
  etiquetaContinuar: () => (hechoMax() === 0 ? "▶ Jugar" : "▶ Continuar"),
  progreso: progresoNiveles,
  jugarNivel,
  infoNivel: (n) => { const t = configMapa(n).tam; return { sub: t + "×" + t, clase: claseTam(t), aria: `tablero de ${t} por ${t}, todavía no está creado` }; },
  leyenda: "🚧 Todavía no se pueden jugar: ya está sorteado el tamaño de cada tablero",
  botonesExtra: [{ icono: "♾️", texto: "Modo libre", clase: "b-morado", fn: () => irA("libre") }],
  alInfo: mostrarInfo,
  alCambiarVista: (esPrincipal) => { mapaEnPrincipal = esPrincipal; pintarBotonMenu(); },   // el ☰ se rotula según la vista
});

// Celebración al pasar un nivel (ESTANDARES-juegos.md, 13.5): todo lo hace compartido/celebracion-estrellas.js; aquí solo se conecta.
const cel = crearCelebracion({ mapa, chipMonedas: () => $("monedas"), pintarMonedas: (v) => pintarMonedas(v), totalMonedas: saldo });

// ----- Controles: flechas/WASD y deslizar -----
const TECLAS = { arrowup: 0, w: 0, arrowright: 1, d: 1, arrowdown: 2, s: 2, arrowleft: 3, a: 3 };
addEventListener("keydown", (e) => {
  const d = TECLAS[e.key.toLowerCase()];
  if (d === undefined || pantalla !== "juego") return;
  e.preventDefault(); mover(d);
});
let p0 = null;
addEventListener("pointerdown", (e) => { p0 = { x: e.clientX, y: e.clientY }; });
addEventListener("pointerup", (e) => {
  if (!p0) return;
  const dx = e.clientX - p0.x, dy = e.clientY - p0.y; p0 = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  mover(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
});
addEventListener("pointercancel", () => (p0 = null));

// Arranque: lo primero que se ve es el MAPA (el país donde va el jugador; México si es nuevo), con «▶ Jugar» en el centro
irA("mapa");
new ResizeObserver(ajustar).observe(zona);   // cubre girar el celular, pantalla completa y cambios de ventana

// ----- Sesión (opcional: si Firebase no carga, el juego igual funciona) -----
import("../compartido/jugador.js").then(({ alCambiarSesion }) =>
  alCambiarSesion((u) => { usuario = u; $("sesion").textContent = u ? (u.displayName || "Jugador") : "Sin sesión"; })
).catch(() => {});

// Sincroniza los mejores puntajes con la cuenta (se queda el mayor de cada tamaño). La partida en curso queda en este dispositivo.
import("../compartido/progreso.js").then((m) => {
  nube = m.conectar(ID_JUEGO, {
    clave: CLAVE_MEJORES,
    fusionar: m.unirMaximos,
    alCambiar: (v) => { mejores = v || {}; mejor = Math.max(mejor, mejores[N] || 0); $("mejor").textContent = mejor; },
  });
}).catch(() => {});
