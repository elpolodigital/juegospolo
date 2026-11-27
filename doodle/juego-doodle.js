// Ruta: doodle/juego-doodle.js (lógica del juego «doodle»: saltar de plataforma en plataforma, estilo Doodle Jump)
// INICIO CON MAPA (ESTANDARES-juegos.md, sección 13): pantalla de inicio (Modo libre · Jugar · Mapa · Ajustes) y el mapa de países como menú principal.
import { crearMenuPausa } from "../compartido/menu-pausa.js";
import { crearEtapas } from "../compartido/etapas-mapa.js";
import { montarMapa } from "../compartido/mapa-niveles.js";

const ID = "doodle"; // el mismo id de juegos.js (colección de puntos en Firestore)
const CLAVE = "doodle_progreso_v1";
const CLAVE_LIBRE = "doodle_libre_v1";            // última dificultad elegida en el Modo libre
const MOSTRAR_BORRAR_HISTORIAL = true;            // BOTÓN TEMPORAL DE PRUEBAS en ⚙️ Ajustes. Ponlo en false antes de publicar el juego (sección 13.8)
const MONEDAS_LIBRE = true;                       // el estándar (7.2) dice que el Modo libre no da monedas; aquí SÍ, porque las monedas de la partida son lo que paga las Mejoras. Documentarlo en el README
let reiniciando = false;                          // true mientras se borra el historial: la nube no vuelve a traer lo borrado
const $ = (id) => document.getElementById(id);
const cv = $("lienzo"), cx = cv.getContext("2d"), W = cv.width, H = cv.height;
const estado = $("estado");

// ---- Ajustes (aquí se afina el juego) ----
const G = 1500, SALTO = -720, VX = 260, TAM = 34, PW = 64, PH = 12; // el salto normal alcanza ~173 px
const SALTO_DOBLE = SALTO * 1.45;
const METRO = 10;                        // 10 px = 1 metro
const GORRO_V = 650;
const EW = 38, EH = 30;
const PUNTOS_MONEDA = 5, PUNTOS_ENEMIGO = 10;
const V_BALA = 650, ESPERA_DISPARO = 0.22;
const COLOR = { normal: "#3cb043", movil: "#2e86de", rompible: "#a8743f", unica: "#f4f6fa", trampolin: "#e67e22" };

// Mejoras del gorro
const NIVEL_MAX_GORRO = 10, PRECIO_GORRO = 50;
const metrosGorro = (n) => 100 + 50 * (n - 1);   // nivel 1 = 100 m … nivel 10 = 550 m
const costeMejora = (n) => 40 * n;               // de nivel n a n+1

// Dificultades del Modo libre (las 5 estándar, 7.2): off/esc = cuánto sube la dificultad con la altura, en = cantidad de enemigos
const DIFS = {
  muyfacil: { off: 0,   esc: 0.25, en: 0.25, emoji: "😁", nombre: "Muy fácil", nota: "Pocos enemigos y casi todas las plataformas firmes." },
  facil:    { off: 0,   esc: 0.5,  en: 0.5,  emoji: "😬", nombre: "Fácil",     nota: "Enemigos escasos; la dificultad sube despacio." },
  normal:   { off: 0.2, esc: 1,    en: 1,    emoji: "😐", nombre: "Normal",    nota: "Plataformas móviles, trampas y enemigos." },
  dificil:  { off: 0.5, esc: 1,    en: 1.4,  emoji: "😡", nombre: "Difícil",   nota: "Desde el inicio hay muchas trampas y más enemigos." },
  demoniaco:{ off: 0.8, esc: 1.5,  en: 1.8,  emoji: "😈", nombre: "Demoníaco", nota: "Casi todo se mueve o se rompe, y hay enemigos por todos lados." },
};

// Mapa de países (A-bis): 195 países × 20 niveles = 3 900 niveles. Los niveles todavía no están creados (el mapa muestra 🚧).
const E = crearEtapas({ porEtapa: 20, soloPaises: true });
const TOTAL = E.total;

// ---------- Progreso guardado (local primero, la nube lo sincroniza) ----------
// { monedas, gorros, nivelGorro, max, hecho (= nivel más alto pasado, un solo número), libre: { "<dificultad>": { m: metros, p: puntos } }, t }
function norm(o) {
  o = o || {};
  const n = (v, a, b, d) => Math.min(b, Math.max(a, Math.floor(Number(v)) || d));
  const libre = {};
  for (const k in DIFS) { const x = o.libre && o.libre[k]; if (x) libre[k] = { m: n(x.m, 0, 1e6, 0), p: n(x.p, 0, 1e9, 0) }; }
  return { monedas: n(o.monedas, 0, 1e9, 0), gorros: n(o.gorros, 0, 999, 0), nivelGorro: n(o.nivelGorro, 1, NIVEL_MAX_GORRO, 1),
    max: n(o.max, 1, TOTAL, 1), hecho: n(o.hecho, 0, TOTAL, 0), libre, t: Number(o.t) || 0 };
}
// Une lo local con lo de la nube: niveles y récords = el mayor de cada uno; la cartera (monedas, gorros, nivel del gorro) = la de la copia más reciente
function fusionar(a, b) {
  if (reiniciando) return null;
  if (!a || !b) return a || b || null;
  const x = norm(a), y = norm(b), r = norm(Number(y.t) > Number(x.t) ? y : x);
  r.max = Math.max(x.max, y.max); r.hecho = Math.max(x.hecho, y.hecho);
  for (const k in DIFS) { const u = x.libre[k], v = y.libre[k]; if (u || v) r.libre[k] = { m: Math.max(u ? u.m : 0, v ? v.m : 0), p: Math.max(u ? u.p : 0, v ? v.p : 0) }; }
  return r;
}
let S = (() => { try { return norm(JSON.parse(localStorage.getItem(CLAVE))); } catch (e) { return norm(null); } })();
let nube = null;
function guardar() {
  S.t = Date.now();
  try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch (e) {}
  if (nube) nube.guardado();
}
import("../compartido/progreso.js").then((m) => {
  nube = m.conectar(ID, { clave: CLAVE, fusionar, alCambiar: (u) => { S = norm(u); ui(); mapa.refrescar(); if (actual === "mejoras") pintarMejoras(); if (actual === "libre") pintarLibre(); } });
}).catch(() => {});

// ----- Instalar SOLO este juego (13.9: manifest-doodle.webmanifest + sw-doodle.js; no baja ningún otro juego del portal) -----
// ES_APP_SOLA = abierto desde SU PROPIO ícono instalado (start_url trae «?app=1»; se recuerda en sessionStorage por si se recarga). Ahí el portal no existe:
// se oculta 🎮 (llevaría fuera del alcance de la app) y «Sin sesión» pasa a ser «👤 Iniciar sesión» (sin portal no habría dónde entrar con Google).
const ES_APP_SOLA = (() => {
  try { if (new URLSearchParams(location.search).has("app")) sessionStorage.setItem("doodle_app", "1"); } catch (e) {}
  let marca = false; try { marca = sessionStorage.getItem("doodle_app") === "1"; } catch (e) {}
  return marca && (matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true);
})();
if (ES_APP_SOLA) $("btn-portal").hidden = true;
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw-doodle.js", { scope: "./" }).catch(() => {});
const yaEnApp = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;
let eventoInstalar = (window.__pwa && window.__pwa.evento) || null;
let notaInstalar = () => {};                      // la fija la ventana de Ajustes mientras está abierta (muestra el mensaje ahí dentro)
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); eventoInstalar = e; });
addEventListener("appinstalled", () => { eventoInstalar = null; notaInstalar("✅ Listo: busca «Saltarín» en tu pantalla de inicio."); });
async function instalarJuego() {
  if (eventoInstalar) { const e = eventoInstalar; eventoInstalar = null; e.prompt(); await e.userChoice.catch(() => {}); return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const otraApp = /FBAN|FBAV|Instagram|WhatsApp|MicroMessenger|TikTok|Snapchat|Line\/|; wv\)/i.test(navigator.userAgent);
  notaInstalar(ios ? "En iPhone/iPad: toca Compartir (el cuadro con la flecha) y luego «Agregar a pantalla de inicio»."
    : otraApp ? "Estás en el navegador interno de otra app (WhatsApp, Facebook, Instagram…) y ahí no se puede instalar. Toca ⋮ y elige «Abrir en Chrome»."
    : "Abre el menú de Chrome (⋮) y elige «Instalar aplicación» o «Agregar a la pantalla de inicio». Si no aparece, comprueba que no estés en modo incógnito y que Chrome esté actualizado.");
}

let haySesion = false;
import("../compartido/jugador.js").then((m) => {
  m.alCambiarSesion((u) => { haySesion = !!u; $("sesion").textContent = u ? (u.displayName || "Jugador") : ES_APP_SOLA ? "👤 Iniciar sesión" : "Sin sesión"; $("sesion").classList.toggle("tocable", !u); });
  $("sesion").addEventListener("click", () => { if (!haySesion) m.entrar().catch((e) => aviso(e.message)); });
}).catch(() => {});

// ---------- Estado de la partida ----------
let p, plats, enemigos, monedas, caidos, balas, cam, y0, maxAlt, techo, proxGorro, gorro, t, nMonedas, nEnemigos, cd, cfg = DIFS.normal, dif = "normal";
let dir = 0, vivo = false, pausado = false, ultimo = 0, actual = "inicio", modo = "libre";
try { const g = JSON.parse(localStorage.getItem(CLAVE_LIBRE)); if (g && DIFS[g.d]) dif = g.d; } catch (e) {}
const guardarLibre = () => { try { localStorage.setItem(CLAVE_LIBRE, JSON.stringify({ d: dif })); } catch (e) {} };

const rand = (a, b) => a + Math.random() * (b - a);
const metros = () => Math.floor(maxAlt / METRO);
const puntos = () => metros() + nMonedas * PUNTOS_MONEDA + nEnemigos * PUNTOS_ENEMIGO;

// ---------- Generación del nivel ----------
function crearPlat(tipo, y, x = rand(0, W - PW)) {
  return { tipo, x, y, w: PW, vx: tipo === "movil" ? (Math.random() < 0.5 ? -70 : 70) : 0, comp: 0 };
}
function elegirTipo(d, alt) {
  if (alt < 15) return "normal";
  const r = Math.random(), tramp = 0.07, movil = 0.10 + 0.15 * d, unica = 0.07 + 0.10 * d;
  if (r < tramp) return "trampolin";
  if (r < tramp + movil) return "movil";
  if (r < tramp + movil + unica) return "unica";
  return "normal";
}
// Cada fila tiene SIEMPRE una plataforma sólida alcanzable; las que se rompen son extras «trampa» entre filas.
function generarFila() {
  const d = Math.min(1, cfg.off + cfg.esc * (y0 - techo) / METRO / 1500);
  const hueco = rand(55, 90 + 55 * d);                 // máx. 145 px < 173 px de alcance
  const yPrev = techo;
  techo -= hueco;
  const alt = (y0 - techo) / METRO;
  const conGorro = alt >= proxGorro;
  const q = crearPlat(conGorro ? "normal" : elegirTipo(d, alt), techo);
  if (conGorro) { q.gorro = true; proxGorro = alt + rand(350, 700); }
  plats.push(q);
  if (alt > 30 && Math.random() < 0.2 + 0.25 * d) {
    let x = rand(0, W - PW);
    if (Math.abs(x - q.x) < PW + 10) x = (q.x + W / 2) % (W - PW);
    plats.push(crearPlat("rompible", yPrev - hueco * rand(0.3, 0.7), x));
  }
  if (!conGorro && Math.random() < 0.35) monedas.push({ x: q.x + PW / 2, y: techo - rand(30, 70), fase: rand(0, 6) });
  if (Math.random() < 0.06) {
    const x = rand(30, W - 30);
    for (let i = 0; i < 3; i++) monedas.push({ x, y: techo + hueco * 0.5 - i * 26, fase: i });
  }
  if (alt > 50 && Math.random() < (0.10 + 0.15 * d) * cfg.en) {
    const vuela = Math.random() < 0.4;
    enemigos.push({ tipo: vuela ? "murcielago" : "monstruo", x: rand(0, W - EW), y: techo + hueco * 0.5 - EH / 2, vx: vuela ? (Math.random() < 0.5 ? -80 : 80) : 0 });
  }
}
function preparar() {
  y0 = H - 100;
  p = { x: W / 2 - TAM / 2, y: y0, vy: SALTO };
  // Zona inicial: un suelo de lado a lado (no se puede caer ahí) que sale de pantalla al subir
  plats = [{ tipo: "suelo", x: 0, y: H - 60, w: W, vx: 0, comp: 0 }];
  enemigos = []; monedas = []; caidos = []; balas = [];
  cam = 0; maxAlt = 0; techo = H - 60; proxGorro = 60; gorro = null; t = 0; nMonedas = 0; nEnemigos = 0; cd = 0;
  while (techo > cam - 120) generarFila();
}
function empezar(d) {
  modo = "libre";
  dif = d || dif; cfg = DIFS[dif]; guardarLibre();
  preparar();
  dir = 0; soltarJoy(); vivo = true; pausado = false; ultimo = performance.now();
  $("fin").hidden = true;
  $("nombre-nivel").textContent = "♾️ Modo libre " + cfg.emoji;
  mostrar("juego");
  requestAnimationFrame(ciclo);
}

// ---------- Lógica ----------
function aterrizar(q) {
  if (q.tipo === "rompible") {
    q.roto = true;
    for (let m = 0; m < 2; m++) caidos.push({ tipo: "plat", x: q.x + m * PW / 2 + PW / 4, y: q.y + PH / 2, vx: m ? 50 : -50, vy: 0, rot: 0, w: m ? 3 : -3 });
  } else if (q.tipo === "trampolin") { p.vy = SALTO_DOBLE; q.comp = 0.25; }
  else if (q.tipo === "unica") { p.vy = SALTO; q.fade = 0.2; }
  else p.vy = SALTO;
}
function activarGorro(m) { gorro = { y0: p.y, m }; }
function soltarGorro() {
  caidos.push({ tipo: "gorro", x: p.x + TAM / 2, y: p.y, vx: rand(-60, 60), vy: -250, rot: 0, w: 6 });
  gorro = null;
  p.vy = -120;
}
function volar(dt) {
  const total = gorro.m * METRO, resta = total - (gorro.y0 - p.y);
  const v = resta < 120 ? GORRO_V * (0.35 + 0.65 * Math.max(0, resta) / 120) : GORRO_V;
  p.vy = -v;
  p.y -= v * dt;
  if (gorro.y0 - p.y >= total) { p.y = gorro.y0 - total; soltarGorro(); }
}
function matar(e) {
  e.muerto = true;
  nEnemigos++;
  caidos.push({ tipo: "enemigo", sub: e.tipo, x: e.x + EW / 2, y: e.y + EH / 2, vx: rand(-40, 40), vy: -200, rot: 0, w: 5 });
}
// Acciones del jugador
function disparar() {
  if (!vivo || pausado || cd > 0) return;
  balas.push({ x: p.x + TAM / 2, y: p.y });
  cd = ESPERA_DISPARO;
}
function usarGorro() {
  if (!vivo || pausado || gorro || S.gorros < 1) return;
  S.gorros--; guardar();
  activarGorro(metrosGorro(S.nivelGorro));
  ui();
}
function mover(dt) {
  t += dt;
  if (cd > 0) cd -= dt;
  const previo = p.y + TAM;
  if (gorro) volar(dt); else { p.vy += G * dt; p.y += p.vy * dt; }
  p.x += dir * VX * dt;
  if (p.x < -TAM) p.x = W; else if (p.x > W) p.x = -TAM;

  for (const q of plats) {
    if (q.vx) {
      q.x += q.vx * dt;
      if (q.x < 0) { q.x = 0; q.vx = Math.abs(q.vx); } else if (q.x > W - q.w) { q.x = W - q.w; q.vx = -Math.abs(q.vx); }
    }
    if (q.comp > 0) q.comp -= dt;
    if (q.fade !== undefined) { q.fade -= dt; continue; }
    const tope = q.tipo === "trampolin" ? q.y - 12 : q.y;
    if (!gorro && p.vy > 0 && previo <= tope && p.y + TAM >= tope && p.x + TAM - 6 > q.x && p.x + 6 < q.x + q.w) aterrizar(q);
    if (q.gorro && !gorro && Math.hypot(p.x + TAM / 2 - (q.x + PW / 2), p.y + TAM / 2 - (q.y - 18)) < 30) {
      q.gorro = false;
      activarGorro(metrosGorro(S.nivelGorro));
    }
  }
  plats = plats.filter((q) => !q.roto && !(q.fade !== undefined && q.fade <= 0) && q.y - cam < H + 40);

  // Disparos hacia arriba
  for (const b of balas) {
    b.y -= V_BALA * dt;
    for (const e of enemigos) {
      if (!e.muerto && Math.abs(b.x - (e.x + EW / 2)) < EW / 2 + 3 && Math.abs(b.y - (e.y + EH / 2)) < EH / 2 + 4) { matar(e); b.usada = true; break; }
    }
  }
  balas = balas.filter((b) => !b.usada && b.y - cam > -30);

  for (const e of enemigos) {
    if (e.muerto) continue;
    if (e.vx) {
      e.x += e.vx * dt;
      if (e.x < 0) { e.x = 0; e.vx = Math.abs(e.vx); } else if (e.x > W - EW) { e.x = W - EW; e.vx = -Math.abs(e.vx); }
    }
    if (p.x + 4 < e.x + EW && p.x + TAM - 4 > e.x && p.y + 4 < e.y + EH && p.y + TAM > e.y) {
      if (gorro) matar(e);
      else if (p.vy > 0 && previo <= e.y + EH * 0.5) { matar(e); p.vy = SALTO; }
      else { fin(); return; }
    }
  }
  enemigos = enemigos.filter((e) => !e.muerto && e.y - cam < H + 60);

  for (const c of monedas) if (Math.hypot(p.x + TAM / 2 - c.x, p.y + TAM / 2 - c.y) < 24) { c.tomada = true; nMonedas++; }
  monedas = monedas.filter((c) => !c.tomada && c.y - cam < H + 40);

  for (const c of caidos) { c.vy += G * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.w * dt; }
  caidos = caidos.filter((c) => c.y - cam < H + 80);

  maxAlt = Math.max(maxAlt, y0 - p.y);
  cam = Math.min(cam, p.y - H * 0.4);
  while (techo > cam - 120) generarFila();
  if (p.y - cam > H) fin();
}

// ---------- Dibujo ----------
function circ(x, y, r, color) { cx.fillStyle = color; cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); cx.fill(); }
function fondo() {
  const k = Math.min(1, metros() / 800);
  const m = (a, b) => Math.round(a + (b - a) * k);
  cx.fillStyle = `rgb(${m(233, 10)},${m(246, 14)},${m(255, 40)})`;
  cx.fillRect(0, 0, W, H);
  if (k > 0.3) {
    cx.fillStyle = `rgba(255,255,255,${(k - 0.3) / 0.7})`;
    for (let i = 0; i < 40; i++) cx.fillRect((i * 67) % W, ((i * 131) % H + -cam * 0.15) % H, 2, 2);
  }
  if (k < 0.6) {
    cx.globalAlpha = 0.8 * (1 - k / 0.6);
    for (let i = 0; i < 4; i++) {
      const x = (i * 140 + 30) % W, y = ((i * 190 + -cam * 0.3) % (H + 80)) - 40;
      circ(x, y, 18, "#fff"); circ(x + 20, y + 4, 14, "#fff"); circ(x - 20, y + 5, 12, "#fff");
    }
    cx.globalAlpha = 1;
  }
}
function dibGorro(giro = 1) {
  cx.fillStyle = "#e53935"; cx.beginPath(); cx.arc(0, 4, 15, Math.PI, 0); cx.closePath(); cx.fill();
  cx.fillStyle = "#fff"; cx.beginPath(); cx.roundRect(-15, 1, 30, 6, 3); cx.fill();
  cx.fillStyle = "#555"; cx.fillRect(-1, -17, 2, 7);
  cx.fillStyle = "#f2c200"; cx.beginPath(); cx.ellipse(0, -17, Math.max(2, 17 * Math.abs(Math.cos(t * 35 * giro))), 2.5, 0, 0, Math.PI * 2); cx.fill();
}
function dibEnemigo(tipo) {
  if (tipo === "monstruo") {
    cx.fillStyle = "#6c3483"; cx.beginPath(); cx.moveTo(-14, -12); cx.lineTo(-10, -22); cx.lineTo(-4, -13); cx.moveTo(14, -12); cx.lineTo(10, -22); cx.lineTo(4, -13); cx.fill();
    cx.fillStyle = "#8e44ad"; cx.beginPath(); cx.roundRect(-19, -15, 38, 30, [14, 14, 6, 6]); cx.fill();
    circ(-8, -5, 6, "#fff"); circ(8, -5, 6, "#fff"); circ(-7, -4, 3, "#111"); circ(9, -4, 3, "#111");
    cx.fillStyle = "#111"; cx.fillRect(-10, 5, 20, 6);
    cx.fillStyle = "#fff"; cx.fillRect(-8, 5, 4, 3); cx.fillRect(-2, 5, 4, 3); cx.fillRect(4, 5, 4, 3);
  } else {
    const ala = Math.sin(t * 14) * 9;
    cx.fillStyle = "#34495e";
    cx.beginPath(); cx.moveTo(-6, -6); cx.lineTo(-26, -10 + ala); cx.lineTo(-8, 8); cx.fill();
    cx.beginPath(); cx.moveTo(6, -6); cx.lineTo(26, -10 + ala); cx.lineTo(8, 8); cx.fill();
    cx.beginPath(); cx.ellipse(0, 0, 11, 13, 0, 0, Math.PI * 2); cx.fill();
    cx.beginPath(); cx.moveTo(-9, -9); cx.lineTo(-7, -18); cx.lineTo(-2, -11); cx.moveTo(9, -9); cx.lineTo(7, -18); cx.lineTo(2, -11); cx.fill();
    circ(-4, -2, 3, "#ff4d4d"); circ(4, -2, 3, "#ff4d4d");
  }
}
function dibPlat(q) {
  const y = q.y - cam;
  if (q.tipo === "suelo") { // suelo de la zona inicial
    cx.fillStyle = "#7a5230"; cx.fillRect(0, y, W, H);
    cx.fillStyle = "#3cb043"; cx.fillRect(0, y, W, 10);
    return;
  }
  cx.save();
  if (q.fade !== undefined) cx.globalAlpha = Math.max(0, q.fade / 0.2);
  cx.fillStyle = COLOR[q.tipo];
  cx.beginPath(); cx.roundRect(q.x, y, q.w, PH, 6); cx.fill();
  if (q.tipo === "unica") { cx.strokeStyle = "#9aa6b8"; cx.lineWidth = 2; cx.stroke(); }
  if (q.tipo === "rompible") {
    cx.strokeStyle = "#5b3a1a"; cx.lineWidth = 2; cx.beginPath();
    cx.moveTo(q.x + 20, y); cx.lineTo(q.x + 26, y + 6); cx.lineTo(q.x + 22, y + PH);
    cx.moveTo(q.x + 42, y); cx.lineTo(q.x + 38, y + 5); cx.lineTo(q.x + 44, y + PH);
    cx.stroke();
  }
  if (q.tipo === "trampolin") {
    const h = q.comp > 0 ? 4 : 10, mx = q.x + PW / 2;
    cx.strokeStyle = "#555"; cx.lineWidth = 3; cx.beginPath();
    cx.moveTo(mx - 9, y); cx.lineTo(mx + 9, y - h * 0.33); cx.lineTo(mx - 9, y - h * 0.66); cx.lineTo(mx + 9, y - h);
    cx.stroke();
    cx.fillStyle = "#e74c3c"; cx.beginPath(); cx.roundRect(mx - 14, y - h - 4, 28, 5, 2); cx.fill();
  }
  cx.restore();
  if (q.gorro) { cx.save(); cx.translate(q.x + PW / 2, y - 18 + Math.sin(t * 4) * 3); dibGorro(0.15); cx.restore(); }
}
function texto(s, x, y, alinear, tam = 22) {
  cx.font = `bold ${tam}px system-ui`; cx.textAlign = alinear;
  cx.lineWidth = 4; cx.strokeStyle = "rgba(0,0,0,.45)"; cx.strokeText(s, x, y);
  cx.fillStyle = "#fff"; cx.fillText(s, x, y);
}
function dibujar() {
  fondo();
  plats.forEach(dibPlat);
  monedas.forEach((c) => {
    cx.save(); cx.translate(c.x, c.y - cam);
    const rx = Math.max(2.5, 9 * Math.abs(Math.cos(t * 5 + c.fase)));
    cx.fillStyle = "#f5b301"; cx.beginPath(); cx.ellipse(0, 0, rx, 9, 0, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = "#b07d00"; cx.lineWidth = 2; cx.stroke();
    cx.restore();
  });
  enemigos.forEach((e) => { cx.save(); cx.translate(e.x + EW / 2, e.y - cam + EH / 2); dibEnemigo(e.tipo); cx.restore(); });
  caidos.forEach((c) => {
    cx.save(); cx.translate(c.x, c.y - cam); cx.rotate(c.rot);
    if (c.tipo === "plat") { cx.fillStyle = COLOR.rompible; cx.fillRect(-PW / 4, -PH / 2, PW / 2, PH); }
    else if (c.tipo === "gorro") dibGorro(0.15);
    else dibEnemigo(c.sub);
    cx.restore();
  });
  balas.forEach((b) => { circ(b.x, b.y - cam, 4, "#ff5252"); circ(b.x, b.y - cam, 2, "#fff"); });
  const sy = p.y - cam, ox = dir * 2;
  cx.fillStyle = "#f2c200";
  cx.beginPath(); cx.roundRect(p.x, sy, TAM, TAM, 10); cx.fill();
  cx.fillStyle = "#222";
  cx.fillRect(p.x + 8 + ox, sy + 9, 5, 7); cx.fillRect(p.x + 21 + ox, sy + 9, 5, 7);
  if (gorro) { cx.save(); cx.translate(p.x + TAM / 2, sy - 2); dibGorro(); cx.restore(); }
  texto(metros() + " m", 12, 30, "left");
  texto(String(nMonedas), W - 36, 30, "right");
  circ(W - 20, 22, 9, "#f5b301");
  if (gorro) {
    const avance = Math.min(1, (gorro.y0 - p.y) / (gorro.m * METRO));
    cx.fillStyle = "rgba(0,0,0,.35)"; cx.fillRect(12, 42, 120, 8);
    cx.fillStyle = "#e53935"; cx.fillRect(12, 42, 120 * avance, 8);
    texto("Gorro " + Math.round(avance * gorro.m) + "/" + gorro.m + " m", 12, 68, "left", 13);
  }
}
function ciclo(ahora) {
  if (!vivo || pausado) return;
  mover(Math.min((ahora - ultimo) / 1000, 0.033));
  ultimo = ahora;
  if (vivo) { dibujar(); requestAnimationFrame(ciclo); }
}
// ---------- Fin de la partida: ventana sobre el marco (sección 6), sin velo oscuro ----------
function fin() {
  vivo = false;
  dibujar();
  const n = puntos(), r = S.libre[dif] || { m: 0, p: 0 }, record = n > r.p;
  if (MONEDAS_LIBRE) S.monedas += nMonedas;
  S.libre[dif] = { m: Math.max(r.m, metros()), p: Math.max(r.p, n) };   // Modo libre: guarda el récord; NO da puntos al perfil (7.2)
  guardar();
  ui();
  estado.textContent = "Subiste " + metros() + " m, juntaste " + nMonedas + " monedas y derrotaste " + nEnemigos + " enemigos: " + n + " puntos." + (record ? " 🏆 ¡Nuevo récord!" : "");
  $("fin").hidden = false;
}

// ---------- Pantallas ----------
function mostrar(n) {
  actual = n;
  soltarJoy();
  if (n !== "mapa") mapa.cerrar();
  for (const x of ["inicio", "libre", "mejoras"]) $("p-" + x).hidden = x !== n;
  $("escena").hidden = n !== "juego";
  $("barra-nivel").hidden = n !== "juego";
  $("btn-mapa-juego").hidden = modo === "libre";   // el 🗺️ solo en los niveles
  ubicarMonedas();
  if (n === "libre") pintarLibre();
  if (n === "mejoras") pintarMejoras();
  ui();
}
// ☰ (13.3): oculto en el inicio y en la vista principal del mapa; «Atrás» en las vistas internas del mapa; «Pausa» en una partida del Modo libre; «Volver al menú principal» en el resto
function ui() {
  const enMapa = actual === "mapa", enJuego = actual === "juego";
  $("btn-menu").hidden = actual === "inicio" || (enMapa && mapa.esPrincipal());
  const txt = enMapa ? "Atrás" : enJuego && vivo && modo === "libre" ? "Pausa" : "Volver al menú principal";
  $("btn-menu").title = txt; $("btn-menu").setAttribute("aria-label", txt);
  $("acciones").hidden = !(enJuego && vivo);
  const g = $("btn-gorro"); g.textContent = "🧢 ×" + S.gorros; g.disabled = S.gorros < 1;
  pintarMonedas();
}
function pintarMonedas() {
  const ico = document.createElement("span");
  ico.className = "moneda";
  $("monedas").replaceChildren(ico, document.createTextNode(S.monedas.toLocaleString("es-MX")));
}
// El chip de monedas vive arriba a la derecha y, dentro de una partida, pasa a la izquierda del 🗺️ (barra de arriba al centro)
function ubicarMonedas() {
  const chip = $("monedas"), enBarra = !$("barra-nivel").hidden, destino = enBarra ? $("barra-nivel") : document.querySelector(".hud-der");
  if (chip.parentNode === destino) return;
  if (enBarra) destino.prepend(chip); else destino.appendChild(chip);
}
let tAviso = 0;
function aviso(s) {
  const a = $("aviso"); a.textContent = s; a.hidden = false;
  clearTimeout(tAviso); tAviso = setTimeout(() => { a.hidden = true; }, 2600);
}
const jugarNivel = () => aviso("🚧 Los niveles todavía no están creados");

// ---------- Mapa estándar (13.4): el mapa es el menú principal; se ve el país donde va el jugador ----------
const mapa = montarMapa({
  prefijo: ID, etapas: E, unPais: true, columnas: 4,
  etiquetaContinuar: () => (S.hecho === 0 ? "▶ Jugar" : "▶ Continuar"),
  botonesExtra: [
    { icono: "♾️", texto: "Modo libre", clase: "b-morado", fn: () => mostrar("libre") },
    { icono: "🧢", texto: "Mejoras", clase: "b-oro", fn: () => mostrar("mejoras") },
  ],
  alCambiarVista: () => ui(),
  progreso: () => ({ hecho: S.hecho, max: Math.min(TOTAL, S.hecho + 1) }),
  jugarNivel,
  infoNivel: () => ({ sub: "🚧", aria: "todavía no está creado" }),
});
function abrirMapa(n, alcanzado) { mostrar("mapa"); mapa.abrir(n || Math.min(TOTAL, S.hecho + 1), alcanzado); ui(); }

// ---------- Modo libre (13.7): 5 dificultades con solo emoji, nota, récord y Jugar ----------
function pintarLibre() {
  const fila = $("dif-fila");
  fila.replaceChildren();
  for (const k in DIFS) {
    const d = DIFS[k], b = document.createElement("button");
    b.type = "button";
    b.className = "b3d txt " + (k === dif ? "b-oro on" : "b-cielo");
    b.innerHTML = '<span class="b-ico">' + d.emoji + "</span>";
    b.title = d.nombre; b.setAttribute("aria-label", d.nombre); b.setAttribute("aria-pressed", String(k === dif));
    b.addEventListener("click", () => { dif = k; guardarLibre(); pintarLibre(); });
    fila.appendChild(b);
  }
  $("dif-nombre").textContent = DIFS[dif].emoji + " " + DIFS[dif].nombre + " · " + DIFS[dif].nota;
  const r = S.libre[dif];
  $("libre-record").textContent = r ? "🏆 Récord " + DIFS[dif].emoji + ": " + r.p + " puntos · " + r.m + " m" : "🏆 Aún sin récord en esta dificultad";
}

// ---------- Mejoras: subir el gorro (hasta nivel 10) y comprar gorritos para usarlos cuando quieras ----------
function pintarMejoras() {
  const n = S.nivelGorro, max = n >= NIVEL_MAX_GORRO, c = costeMejora(n);
  $("m-nivel").textContent = n + "/" + NIVEL_MAX_GORRO;
  $("m-vuelo").textContent = metrosGorro(n) + " m";
  $("m-gorros").textContent = S.gorros;
  $("t-mejorar").textContent = max ? "Gorro al nivel máximo" : "Mejorar a nivel " + (n + 1) + " (" + metrosGorro(n + 1) + " m) · " + c + " monedas";
  $("b-mejorar").disabled = max || S.monedas < c;
  $("t-comprar").textContent = "Comprar gorrito · " + PRECIO_GORRO + " monedas";
  $("b-comprar").disabled = S.monedas < PRECIO_GORRO;
}
$("b-mejorar").addEventListener("click", () => {
  const c = costeMejora(S.nivelGorro);
  if (S.nivelGorro >= NIVEL_MAX_GORRO || S.monedas < c) return;
  S.monedas -= c; S.nivelGorro++; guardar(); pintarMejoras(); ui();
});
$("b-comprar").addEventListener("click", () => {
  if (S.monedas < PRECIO_GORRO) return;
  S.monedas -= PRECIO_GORRO; S.gorros++; guardar(); pintarMejoras(); ui();
});

// ---------- Menú de pausa estándar (13.6 y 13.7): «¿Salir?» en los niveles y «Pausa» en el Modo libre ----------
const alAbrir = () => { pausado = true; soltarJoy(); };
const alContinuar = () => { pausado = false; ultimo = performance.now(); requestAnimationFrame(ciclo); };
const pausaNivel = crearMenuPausa({
  titulo: "¿Salir?", textoContinuar: "Seguir jugando", textoSalir: "Salir al mapa", ayudaSalir: "Pierdes lo avanzado en esta partida.",
  puedeAbrir: () => vivo && actual === "juego" && modo !== "libre",
  alAbrir, alContinuar, alSalir: () => { vivo = false; pausado = false; abrirMapa(); },
});
const pausaLibre = crearMenuPausa({
  titulo: "Pausa", textoContinuar: "Seguir jugando", textoSalir: "Salir a elegir dificultad", ayudaSalir: "La partida termina y pierdes los puntos y las monedas de esta partida.",
  puedeAbrir: () => vivo && actual === "juego" && modo === "libre",
  alAbrir, alContinuar, alSalir: () => { vivo = false; pausado = false; mostrar("libre"); },
});

// ---------- ⚙️ Ajustes (13.8): se abre solo desde la pantalla de inicio ----------
async function borrarHistorial() {
  reiniciando = true; S = norm(null);
  try { localStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE_LIBRE); } catch (e) {}
  try {
    const { auth, db } = await import("../compartido/firebase.js");
    if (!auth || !auth.currentUser || !db) return null;
    const { doc, setDoc, serverTimestamp } = await import("https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js");
    await Promise.race([setDoc(doc(db, "progreso", auth.currentUser.uid, "juegos", ID), { datos: JSON.stringify(S), actualizado: serverTimestamp() }), new Promise((_, no) => setTimeout(() => no(new Error("lento")), 8000))]);
    return true;
  } catch (e) { return false; }
}
let ajustesAbierto = false;
function abrirAjustes() {
  if (ajustesAbierto) return;
  ajustesAbierto = true;
  const foco = document.activeElement;
  const el = (tag, clase, texto) => { const x = document.createElement(tag); if (clase) x.className = clase; if (texto != null) x.textContent = texto; return x; };
  const fondo = el("div", "pausa-fondo"), panel = el("div", "pausa-panel aj-panel"), nota = el("p", "aj-nota"), lista = el("div", "pausa-opciones");
  fondo.setAttribute("role", "dialog"); fondo.setAttribute("aria-modal", "true"); fondo.setAttribute("aria-label", "Ajustes");
  nota.hidden = true;
  const decir = (s) => { nota.textContent = s; nota.hidden = !s; };
  notaInstalar = decir;
  let ocupado = false;
  const tecla = (e) => { if (e.key === "Escape" && !ocupado) { e.preventDefault(); e.stopPropagation(); cerrar(); } };
  function cerrar() { fondo.remove(); notaInstalar = () => {}; removeEventListener("keydown", tecla, true); ajustesAbierto = false; try { if (foco && foco.focus) foco.focus({ preventScroll: true }); } catch (e) {} }
  addEventListener("keydown", tecla, true);
  fondo.addEventListener("click", (e) => { if (e.target === fondo && !ocupado) cerrar(); });
  const boton = (icono, texto, clase, fn) => {
    const b = el("button", "b3d txt " + clase); b.type = "button";
    if (icono) b.append(el("span", "b-ico", icono));
    b.append(el("span", "", texto)); b.addEventListener("click", fn); lista.appendChild(b); return b;
  };
  if (!yaEnApp) boton("📲", "Instalar solo este juego", "b-azulmarino", instalarJuego);   // ya dentro de una app instalada no tiene sentido ofrecerlo
  boton("💾", "Copia de seguridad", "b-azul", () => import("../compartido/almacen.js").then((m) => m.abrirPanelCopias()).catch(() => decir("No se pudo abrir la copia de seguridad.")));
  if (MOSTRAR_BORRAR_HISTORIAL) {
    const TXT = "Borrar todo el historial y reiniciar";
    const borrar = boton("🗑️", TXT, "b-rojo", async () => {
      if (ocupado) return;
      if (!borrar.dataset.seguro) {                // primer toque: pide confirmar (sin confirm())
        borrar.dataset.seguro = "1"; borrar.lastChild.textContent = "¿Seguro? Toca otra vez para borrar TODO";
        decir("Se borran monedas, mejoras y récords (en este dispositivo y en tu cuenta). Es solo para pruebas.");
        setTimeout(() => { if (!ocupado) { delete borrar.dataset.seguro; borrar.lastChild.textContent = TXT; } }, 5000);
        return;
      }
      ocupado = true;
      for (const b of lista.querySelectorAll("button")) b.disabled = true;
      decir("Borrando…");
      const enNube = await borrarHistorial();
      decir(enNube === false ? "Se borró en este dispositivo, pero no en tu cuenta: al iniciar sesión se volverá a bajar." : "✅ Listo. Reiniciando el juego…");
      setTimeout(() => location.reload(), enNube === false ? 3500 : 900);
    });
  }
  boton("", "Cerrar", "b-cielo", cerrar);
  panel.append(el("h2", "", "⚙️ Ajustes"), nota, lista);
  fondo.appendChild(panel);
  document.body.appendChild(fondo);
  try { lista.querySelector("button").focus({ preventScroll: true }); } catch (e) {}
}

// ---------- Botones y controles ----------
$("b-libre").addEventListener("click", () => mostrar("libre"));
$("b-jugar").addEventListener("click", () => { if (S.hecho === 0) abrirMapa(1); else jugarNivel(); });   // sin niveles pasados abre el mapa en el nivel 1
$("b-mapa").addEventListener("click", () => abrirMapa());
$("b-ajustes").addEventListener("click", abrirAjustes);
$("btn-libre-jugar").addEventListener("click", () => empezar());
$("jugar").addEventListener("click", () => empezar());
$("cambiar").addEventListener("click", () => mostrar("libre"));
// ☰: dentro del mapa sube un paso; en una partida abre la pausa; en lo demás vuelve al mapa (el menú principal)
$("btn-menu").addEventListener("click", () => {
  if (actual === "mapa") { if (!mapa.esPrincipal()) mapa.principal(); }
  else if (actual === "juego" && vivo) (modo === "libre" ? pausaLibre : pausaNivel).abrir();
  else abrirMapa();
});
$("barra-juego").addEventListener("click", () => { if (vivo) (modo === "libre" ? pausaLibre : pausaNivel).abrir(); });
$("btn-mapa-juego").addEventListener("click", () => { if (vivo) pausaNivel.abrir(); else abrirMapa(); });
$("btn-disparo").addEventListener("click", disparar);
$("btn-gorro").addEventListener("click", usarGorro);

// Teclado: flechas/A-D mueven, espacio dispara, G usa un gorrito
const teclas = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
addEventListener("keydown", (e) => {
  if (e.key in teclas) dir = teclas[e.key];
  else if (e.key === " " && vivo && actual === "juego") { e.preventDefault(); disparar(); }
  else if ((e.key === "g" || e.key === "G") && !e.repeat) usarGorro();
});
addEventListener("keyup", (e) => { if (teclas[e.key] === dir) dir = 0; });
// Ratón: clic = disparar (el movimiento sigue con el teclado).
cv.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") disparar(); });

// ----- Pantalla táctil: JOYSTICK FLOTANTE -----
// Donde el jugador apoya el dedo (en cualquier parte de la pantalla) aparece una rueda; el botón interior sigue al dedo y el personaje se mueve
// hacia ese lado, más rápido cuanto más lejos. Cada dedo se sigue por su «pointerId»: soltar OTRO dedo (por ejemplo el que toca el botón de
// disparar) o hacer clic con el ratón ya no detiene el movimiento. Con un dedo en la rueda, tocar con otro dedo dispara.
const JOY_R = 44, JOY_MUERTA = 8;       // radio del recorrido del botón (px) y zona central sin movimiento
const estiloJoy = document.createElement("style");
estiloJoy.textContent =
  ".joy{position:fixed;z-index:8;width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:50%;pointer-events:none;touch-action:none;" +
  "background:radial-gradient(circle,rgba(255,255,255,.10) 0,rgba(0,0,0,.28) 100%);border:3px solid rgba(255,255,255,.6);box-shadow:0 0 0 2px rgba(0,0,0,.3),inset 0 0 14px rgba(0,0,0,.3)}" +
  ".joy[hidden]{display:none}" +
  ".joy i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:2px solid #fff;" +
  "background:radial-gradient(circle at 35% 30%,#fff,#9ec1ff 55%,#4a78d6);box-shadow:0 3px 6px rgba(0,0,0,.45)}";
document.head.appendChild(estiloJoy);
const joyEl = document.createElement("div");
joyEl.className = "joy"; joyEl.hidden = true;
const joyBola = document.createElement("i");
joyEl.appendChild(joyBola);
document.body.appendChild(joyEl);
let joyId = null, joyX = 0, joyY = 0;

function soltarJoy() {
  if (joyId !== null) dir = 0;
  joyId = null;
  joyEl.hidden = true;
}
function moverJoy(e) {
  let dx = e.clientX - joyX, dy = e.clientY - joyY;
  const d = Math.hypot(dx, dy);
  if (d > JOY_R) { dx *= JOY_R / d; dy *= JOY_R / d; }
  joyBola.style.transform = "translate(" + dx + "px," + dy + "px)";
  const ax = Math.abs(dx);
  dir = ax < JOY_MUERTA ? 0 : Math.sign(dx) * Math.min(1, (ax - JOY_MUERTA) / (JOY_R - JOY_MUERTA));
}
addEventListener("pointerdown", (e) => {
  if (e.pointerType === "mouse" || actual !== "juego" || !vivo || pausado) return;
  if (e.target.closest && e.target.closest("button, a, .pausa-fondo")) return;   // los botones y menús funcionan solos
  if (joyId !== null) { disparar(); return; }                                          // segundo dedo = disparar
  joyId = e.pointerId; joyX = e.clientX; joyY = e.clientY;
  joyEl.style.left = joyX + "px"; joyEl.style.top = joyY + "px";
  joyEl.hidden = false;
  moverJoy(e);
});
addEventListener("pointermove", (e) => { if (e.pointerId === joyId) moverJoy(e); });
const finJoy = (e) => { if (e.pointerId === joyId) soltarJoy(); };
addEventListener("pointerup", finJoy);
addEventListener("pointercancel", finJoy);

mostrar("inicio");   // única vez que se ve: al abrir el juego
