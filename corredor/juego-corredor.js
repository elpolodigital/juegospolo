// Ruta: corredor/juego-corredor.js (lógica del juego «corredor»: correr por las vías esquivando trenes y barreras, estilo Subway Surfers)
import { encolarPuntos } from "../compartido/cola-puntos.js";
import { crearMenuPausa } from "../compartido/menu-pausa.js";

const ID = "corredor"; // el mismo id de juegos.js (colección de puntos en Firestore)
const $ = (id) => document.getElementById(id);
const cv = $("lienzo"), cx = cv.getContext("2d"), W = cv.width, H = cv.height;
const estado = $("estado"), jugar = $("jugar"), btnEntrar = $("entrar");

// ---- Ajustes (aquí se afina el juego) ----
const LANE = 95;                          // separación entre carriles (unidades del mundo)
const F = 300, ZMAX = 1500, ZMIN = -80;   // perspectiva: escala s = F / (F + z); z = distancia hacia el fondo
const YH = H * 0.30, YB = H - 80;         // horizonte y suelo bajo el jugador (en píxeles)
const V0 = 460, VMAX = 950, ACEL = 6;     // velocidad en unidades/s, y cuánto acelera por segundo
const METRO = 60;                         // 60 unidades = 1 metro
const G = 1800, SALTO_V = 560;            // el salto sube ~87 unidades
const ALTO = 70, ALTO_DESLIZ = 28;        // altura del cuerpo de pie y deslizando
const PUNTOS_MONEDA = 3;
const EDIFICIOS = [{ f: "#3a3358", s: "#2d2748", t: "#4a4270" }, { f: "#2f3d5e", s: "#25304c", t: "#3f5280" }, { f: "#4a3350", s: "#3a2840", t: "#5e4366" }];

let usuario = null, p, obs, mon, dist, v, proxZ, proxPoder, camX, tiempo, nMonedas, tropiezo, inmune, temblor;
let pts, abonadas, tabla, tablaEspera, proxJet, pw, nuevoRec, sucio, tGuard;
let vivo = false, pausado = false, ultimo = 0, nube = null, pantalla = "menu"; // pantalla: menu | dif | tienda | juego | fin

// ---------- Mejoras: todas van del nivel 1 al 10 ----------
// Duración (s) en el nivel n = base + paso·(n−1). Subir del nivel n al n+1 cuesta  coste · 1.45^(n−1)  monedas.
const NIVEL_MAX = 10;
const SUPER_V = 910;   // velocidad del Súper salto (~230 unidades de alto: pasas por encima de los trenes)
const JET_Y = 190;     // altura a la que vuela el jetpack
// ---------- Dificultades del Modo libre ----------
// v0: multiplica la velocidad · hueco: multiplica el espacio entre obstáculos (menos = más denso) · d0: dificultad con la que empiezas (0 a 1) · pts: multiplica los puntos
const DIFS = [
  { id: "mf", nombre: "Muy fácil", clase: "b-verde", v0: 0.85, hueco: 1.5, d0: 0, pts: 0.5 },
  { id: "f", nombre: "Fácil", clase: "b-azul", v0: 0.92, hueco: 1.2, d0: 0.15, pts: 0.75 },
  { id: "n", nombre: "Normal", clase: "b-morado", v0: 1, hueco: 1, d0: 0.4, pts: 1 },
  { id: "d", nombre: "Difícil", clase: "b-oro", v0: 1.08, hueco: 0.8, d0: 0.7, pts: 1.5 },
  { id: "e", nombre: "Experto", clase: "b-rojo", v0: 1.15, hueco: 0.65, d0: 1, pts: 2 },
];
let dif = DIFS[2];

const MEJ = {
  tabla: { nombre: "Patineta", icono: "🛹", coste: 150 },   // dura 120 s +6 s por nivel; recarga 75 s −7 s por nivel (mín. 15 s)
  iman:  { nombre: "Imán", icono: "🧲", base: 8, paso: 2, coste: 60, desc: "Atrae las monedas" },
  jet:   { nombre: "Jetpack", icono: "🚀", base: 5, paso: 1, coste: 100, desc: "Vuelas sobre todo y juntas monedas en el aire" },
  botas: { nombre: "Botas saltarinas", icono: "👟", base: 8, paso: 2, coste: 60, desc: "Rebotas solo mientras corres" },
  sup:   { nombre: "Súper salto", icono: "🦘", base: 8, paso: 2, coste: 80, desc: "Saltas altísimo, por encima de los trenes" },
  mmon:  { nombre: "Monedas x2", icono: "🪙", etq: "x2", base: 10, paso: 2, coste: 60, desc: "Cada moneda vale el doble" },
  mpun:  { nombre: "Puntos x3", icono: "✨", etq: "x3", base: 10, paso: 2, coste: 80, desc: "Todos los puntos valen el triple" },
};
const CLAVES = Object.keys(MEJ);
const COLOR = { tabla: "#18c7ff", iman: "#e53935", jet: "#ff9800", botas: "#9be000", sup: "#ff4fd8", mmon: "#f5b301", mpun: "#b388ff" };
const duracion = (k, n) => (k === "tabla" ? 120 + 6 * (n - 1) : MEJ[k].base + MEJ[k].paso * (n - 1));
const espera = (n) => Math.max(15, 75 - 7 * (n - 1));
const costo = (k, n) => Math.round((MEJ[k].coste * Math.pow(1.45, n - 1)) / 5) * 5;
const mmss = (s) => Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0");

// ---------- Progreso guardado (localStorage + nube) ----------
// ganadas = monedas ganadas en toda la vida. Las monedas que tienes = ganadas − lo que costaron tus niveles (así nunca se desajusta).
const CLAVE = "corredor_progreso_v1";
const entero = (x) => Math.max(0, Math.floor(Number(x)) || 0);
// Récords por dificultad { mf, f, n, d, e } (si venía un número suelto de la versión anterior, cuenta como «Normal»)
const mapa = (x) => { const r = {}; for (const q of DIFS) r[q.id] = entero(x && typeof x === "object" ? x[q.id] : q.id === "n" ? x : 0); return r; };
const maxMapa = (a, b) => { const r = {}; for (const q of DIFS) r[q.id] = Math.max(a[q.id], b[q.id]); return r; };
function limpio(d) {
  const n = {};
  for (const k of CLAVES) n[k] = Math.min(NIVEL_MAX, Math.max(1, entero(d && d.n && d.n[k])));
  return { v: 1, rec: mapa(d && d.rec), recP: mapa(d && d.recP), ganadas: entero(d && d.ganadas), n, t: entero(d && d.t) };
}
function leerDatos() { try { return limpio(JSON.parse(localStorage.getItem(CLAVE))); } catch (e) { return limpio(null); } }
let datos = leerDatos();
function guardarDatos() {
  datos.t = Date.now();
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) {}
  if (nube) nube.guardado();
}
const gastado = () => { let s = 0; for (const k of CLAVES) for (let l = 1; l < datos.n[k]; l++) s += costo(k, l); return s; };
const billetera = () => Math.max(0, datos.ganadas - gastado());
// Une dos progresos (este dispositivo y la nube): se queda con el mayor récord, el mayor nivel de cada mejora y las mayores monedas ganadas
function fusionar(a, b) {
  if (!a && !b) return null;
  a = limpio(a); b = limpio(b);
  const n = {};
  for (const k of CLAVES) n[k] = Math.max(a.n[k], b.n[k]);
  return limpio({ rec: maxMapa(a.rec, b.rec), recP: maxMapa(a.recP, b.recP), ganadas: Math.max(a.ganadas, b.ganadas), n, t: Math.max(a.t, b.t) });
}
// Se importa aparte para que el juego abra aunque Firebase no cargue (sin internet la primera vez)
import("../compartido/progreso.js").then((m) => {
  nube = m.conectar(ID, { clave: CLAVE, fusionar, alCambiar: (u) => { datos = limpio(u); pintarMenu(); } });
}).catch(() => {});
// Pasa a la cuenta las monedas de la partida en curso (solo las que faltan por pasar)
function abonar() { datos.ganadas += nMonedas - abonadas; abonadas = nMonedas; guardarDatos(); }
addEventListener("pagehide", () => { if (vivo) abonar(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && vivo) abonar(); });

// ---------- Menú de inicio y tienda de mejoras ----------
const tienda = $("tienda"), lista = $("lista-mejoras");
const info = (k, n) => (k === "tabla" ? "Doble toque · activa " + mmss(duracion(k, n)) + " · recarga " + espera(n) + " s" : MEJ[k].desc + " · " + duracion(k, n) + " s");
function pintarMenu() {
  for (const q of DIFS) { const e = $("rec-" + q.id); if (e) e.textContent = "🏆 " + datos.rec[q.id] + " m · " + datos.recP[q.id] + " puntos"; }
  $("bill").textContent = billetera().toLocaleString("es-MX");
  if (pantalla === "tienda") pintarTienda();
}
function mejorar(k) {
  const n = datos.n[k];
  if (n >= NIVEL_MAX || billetera() < costo(k, n)) return;
  datos.n[k] = n + 1;
  guardarDatos(); pintarMenu();
}
function pintarTienda() {
  lista.replaceChildren();
  for (const k of CLAVES) {
    const n = datos.n[k], tope = n >= NIVEL_MAX, c = costo(k, n);
    const fila = document.createElement("div"); fila.className = "mejora";
    const ico = document.createElement("span"); ico.className = "mej-ico"; ico.textContent = MEJ[k].icono;
    const txt = document.createElement("div");
    const t = document.createElement("b"); t.textContent = MEJ[k].nombre + " · nivel " + n + "/" + NIVEL_MAX;
    const d = document.createElement("small");
    d.textContent = info(k, n) + (tope ? "" : "  →  " + (k === "tabla" ? mmss(duracion(k, n + 1)) : duracion(k, n + 1) + " s"));
    txt.append(t, d);
    const b = document.createElement("button"); b.type = "button"; b.className = "b3d txt chico b-oro";
    b.textContent = tope ? "MÁX" : "Subir · " + c.toLocaleString("es-MX");
    b.disabled = tope || billetera() < c;
    b.addEventListener("click", () => mejorar(k));
    fila.append(ico, txt, b);
    lista.appendChild(fila);
  }
}

// ---------- Pantallas (menú principal estándar: Modo libre · Salir) y pausa ----------
function mostrar(p) {
  pantalla = p;
  $("menu").hidden = p !== "menu"; $("dif").hidden = p !== "dif"; $("tienda").hidden = p !== "tienda";
  $("escena").hidden = !(p === "juego" || p === "fin");
  $("velo").hidden = p !== "fin";
  $("btn-menu").hidden = p === "menu";                                   // en el menú principal no se muestra el ☰
  $("txt-menu").textContent = p === "juego" ? "Pausa" : "Menú principal"; // en partida abre la pausa; fuera de partida vuelve al menú
  $("cuenta").hidden = p === "juego";
  pintarMenu();
}
for (const q of DIFS) {
  const caja = document.createElement("div"); caja.className = "dif";
  const b = document.createElement("button"); b.type = "button"; b.className = "b3d txt grande " + q.clase; b.textContent = q.nombre;
  b.addEventListener("click", () => empezar(q));
  const r = document.createElement("small"); r.id = "rec-" + q.id;
  caja.append(b, r); $("lista-dif").appendChild(caja);
}
const pausa = crearMenuPausa({
  puedeAbrir: () => vivo && pantalla === "juego",
  alAbrir: () => { pausado = true; },
  alContinuar: () => { pausado = false; ultimo = performance.now(); },
  alSalir: () => fin(true), // guarda monedas y récord y vuelve al menú principal
  ayudaSalir: "Se guardan tus monedas y tu récord.",
});
document.addEventListener("visibilitychange", () => { if (document.hidden && vivo && pantalla === "juego") pausa.abrir(); });
$("btn-menu").addEventListener("click", () => { if (pantalla === "juego") pausa.abrir(); else mostrar("menu"); });
$("b-libre").addEventListener("click", () => mostrar("dif"));
$("btn-mejoras").addEventListener("click", () => mostrar("tienda"));
$("cerrar-tienda").addEventListener("click", () => mostrar("dif"));
$("cambiar-dif").addEventListener("click", () => mostrar("dif"));

// El botón «Entrar con Google» solo aparece si Firebase pudo cargar (sin internet la primera vez, el juego igual abre)
import("../compartido/jugador.js").then((m) => {
  m.alCambiarSesion((u) => { usuario = u; btnEntrar.hidden = !!u; });
  btnEntrar.addEventListener("click", () => m.entrar().catch((e) => { estado.textContent = e.message; }));
}).catch(() => {});

const rand = (a, b) => a + Math.random() * (b - a);
const metros = () => Math.floor(dist / METRO);
const puntos = () => Math.floor(pts);
const mult = () => (pw.mpun > 0 ? 3 : 1) * dif.pts; // x3 del poder × el multiplicador de la dificultad // pts se va sumando en mover() (metros + monedas, con el x3 si está activo)
const alto = () => (p.desliza > 0 ? ALTO_DESLIZ : ALTO);

// ---------- Generación de obstáculos ----------
// Cada patrón deja siempre un carril libre, y entre patrones hay espacio para cambiar de carril.
function patron() {
  // d (0 a 1): dificultad actual; sube con la distancia hasta los 1000 m y arranca más alta en los modos difíciles
  const zw = proxZ, d = Math.min(1, dif.d0 + (1 - dif.d0) * dist / (METRO * 1000));
  const libre = [-1, 0, 1][Math.floor(Math.random() * 3)];
  const otros = [-1, 0, 1].filter((c) => c !== libre);
  const elegir = (dos) => (dos ? otros : [otros[Math.random() < 0.5 ? 0 : 1]]);
  const monedas = (c, n, y = 35, z0 = zw) => { for (let i = 0; i < n; i++) mon.push({ tipo: "moneda", x: c * LANE, y, zw: z0 + i * 60, fase: i }); };
  const objeto = (tipo, c, z0, dd, hw, y0, y1) => obs.push({ tipo, x: c * LANE, zw: z0, d: dd, hw, y0, y1 });
  const r = Math.random();
  let largo = 60;
  if (proxZ >= proxPoder) { // un poder al azar (el imán sale el doble de seguido)
    const bolsa = ["iman", "iman", "jet", "botas", "sup", "mmon", "mpun"];
    mon.push({ tipo: bolsa[Math.floor(Math.random() * bolsa.length)], x: libre * LANE, y: 35, zw: zw + 120, fase: 0 });
    monedas(libre, 6); largo = 360;
    proxPoder = proxZ + rand(6000, 11000);
  } else if (r < 0.07) { // hilera corta de monedas (antes era el 20 % de los patrones: dejaba mucho vacío)
    const n = 4 + Math.floor(rand(0, 3));
    monedas([-1, 0, 1][Math.floor(Math.random() * 3)], n); largo = n * 60;
  } else if (r < 0.25) { // barreras: se saltan (con un arco de monedas encima)
    const bl = elegir(Math.random() < 0.5 + 0.4 * d);
    bl.forEach((c) => objeto("barrera", c, zw + 120, 30, 38, 0, 40));
    [40, 80, 100, 80, 40].forEach((yy, i) => mon.push({ tipo: "moneda", x: bl[0] * LANE, y: yy, zw: zw + i * 60, fase: i }));
    monedas(libre, 5); largo = 240;
  } else if (r < 0.40) { // barras altas: se pasan agachado
    const bl = elegir(Math.random() < 0.5 + 0.4 * d);
    bl.forEach((c) => objeto("alta", c, zw + 120, 30, 40, 48, 90));
    monedas(libre, 5, 20); largo = 240;
  } else if (r < 0.52) { // mixto: una barrera y una barra alta a la vez
    objeto("barrera", otros[0], zw + 100, 30, 38, 0, 40);
    objeto("alta", otros[1], zw + 100, 30, 40, 48, 90);
    monedas(libre, 4); largo = 200;
  } else if (r < 0.72) { // secuencia: 3 o 4 filas seguidas; el carril libre de cada fila queda a lo más a un carril del anterior
    const filas = 3 + (d > 0.6 ? 1 : 0), sep = 250;
    let lib = libre;
    for (let i = 0; i < filas; i++) {
      const z0 = zw + 120 + i * sep;
      const bloq = [-1, 0, 1].filter((c) => c !== lib);
      (Math.random() < 0.3 + 0.4 * d ? bloq : [bloq[Math.random() < 0.5 ? 0 : 1]])
        .forEach((c) => (Math.random() < 0.5 ? objeto("barrera", c, z0, 30, 38, 0, 40) : objeto("alta", c, z0, 30, 40, 48, 90)));
      mon.push({ tipo: "moneda", x: lib * LANE, y: 35, zw: z0, fase: i });
      lib = Math.max(-1, Math.min(1, lib + [-1, 0, 1][Math.floor(Math.random() * 3)]));
    }
    largo = 120 + (filas - 1) * sep + 120;
  } else { // trenes: no se pueden saltar, hay que cambiar de carril
    const dd = Math.floor(rand(300, 600));
    elegir(Math.random() < 0.25 + 0.5 * d).forEach((c) => objeto("tren", c, zw, dd, 42, 0, 130));
    monedas(libre, Math.floor(dd / 60)); largo = dd;
  }
  // Espacio vacío hasta el siguiente patrón: se mide en SEGUNDOS (por eso crece con la velocidad), baja con la dificultad y tiene un mínimo de 0,3 s
  proxZ = zw + largo + Math.max(0.3, (rand(0.5, 0.8) - 0.25 * d) * dif.hueco) * v;
}
function preparar() {
  p = { carril: 0, x: 0, y: 0, vy: 0, desliza: 0, rapido: 0 };
  obs = []; mon = []; dist = 0; v = V0 * dif.v0; proxZ = 900; proxPoder = 4000; camX = 0; tiempo = 0;
  nMonedas = 0; abonadas = 0; pts = 0; tropiezo = 0; inmune = 0; temblor = 0;
  tabla = 0; tablaEspera = 0; proxJet = 0; nuevoRec = false; sucio = false; tGuard = 0;
  pw = { iman: 0, jet: 0, botas: 0, sup: 0, mmon: 0, mpun: 0 }; // segundos que le quedan a cada poder
  while (proxZ - dist < ZMAX) patron();
}
function empezar(d) {
  if (d) dif = d; // dificultad elegida (sin argumento = la misma de antes)
  preparar();
  vivo = true; pausado = false; ultimo = performance.now();
  mostrar("juego");
  requestAnimationFrame(ciclo);
}

// ---------- Controles ----------
function cambiar(d) { if (vivo) p.carril = Math.max(-1, Math.min(1, p.carril + d)); }
function saltar() { if (vivo && p.y <= 0.01 && pw.jet <= 0) { p.vy = pw.sup > 0 ? SUPER_V : SALTO_V; p.desliza = 0; } }
// Doble toque (o tecla E): saca la patineta. Si ya está activa o se está recargando, no pasa nada
function ponerTabla() { if (vivo && tabla <= 0 && tablaEspera <= 0) tabla = duracion("tabla", datos.n.tabla); }
function activar(t) { pw[t] = duracion(t, datos.n[t]); if (t === "jet") p.desliza = 0; }
function agachar() { if (!vivo) return; if (p.y > 0.01) p.vy = -1000; p.desliza = 0.6; } // en el aire: caes rápido y te deslizas

// ---------- Lógica ----------
// Un tren te empuja hacia el carril más cercano que esté libre (sin nada en los próximos ~0,5 s). Si ninguno lo está, al que tenga el obstáculo más lejos
function empujar(o) {
  const libre = (c) => obs.every((q) => q.x !== c * LANE || q.zw - dist > 340 || q.zw + q.d - dist < -40);
  const hasta = (c) => obs.reduce((m, q) => (q.x === c * LANE && q.zw + q.d - dist > -40 ? Math.min(m, q.zw - dist) : m), 9999);
  const cand = [-1, 0, 1].filter((c) => c * LANE !== o.x).sort((a, b) => Math.abs(a * LANE - p.x) - Math.abs(b * LANE - p.x));
  const ok = cand.find(libre);
  p.carril = ok !== undefined ? ok : cand.reduce((m, c) => (hasta(c) > hasta(m) ? c : m), cand[0]);
  p.rapido = 0.3; // durante 0,3 s te mueves el doble de rápido
}
function chocar(o) {
  if (tabla > 0) { // la patineta se rompe y aguanta este golpe (aún conservas tu tropiezo)
    o.golpeado = true; tabla = 0; tablaEspera = espera(datos.n.tabla); inmune = 1.2; temblor = 0.3;
    if (o.tipo === "tren") empujar(o);
    return;
  }
  if (tropiezo > 0) { fin(); return; } // segundo golpe seguido: te atrapan
  tropiezo = 2.5; inmune = 1.0; temblor = 0.3;
  o.golpeado = true;
  v = Math.max(380 * dif.v0, v * 0.75);
  if (o.tipo === "tren") empujar(o);
}
function mover(dt) {
  tiempo += dt;
  v = Math.min(VMAX * dif.v0, v + ACEL * dt);
  dist += v * dt;
  const dx = p.carril * LANE - p.x, paso = (p.rapido > 0 ? 1800 : 900) * dt;
  p.rapido = Math.max(0, p.rapido - dt);
  p.x += Math.abs(dx) <= paso ? dx : Math.sign(dx) * paso;
  camX += (p.x * 0.4 - camX) * Math.min(1, 6 * dt);
  if (pw.jet > 0) { p.y += (JET_Y - p.y) * Math.min(1, 5 * dt); p.vy = 0; p.desliza = 0; } // jetpack: vuelas
  else {
    p.vy -= G * dt; p.y += p.vy * dt;
    if (p.y <= 0) { p.y = 0; p.vy = 0; if (pw.botas > 0 && p.desliza <= 0) p.vy = SALTO_V * 1.15; } // botas: rebotas solo
  }
  if (p.desliza > 0 && p.y === 0) p.desliza -= dt; // el deslizamiento empieza a contar al tocar el suelo
  tropiezo = Math.max(0, tropiezo - dt); inmune = Math.max(0, inmune - dt); temblor = Math.max(0, temblor - dt);
  const volaba = pw.jet > 0;
  for (const k in pw) pw[k] = Math.max(0, pw[k] - dt);
  if (volaba && pw.jet === 0) { inmune = Math.max(inmune, 2); mon = mon.filter((m) => !m.aire); } // al acabar el jetpack: 2 s para aterrizar sin riesgo
  if (tabla > 0) { tabla -= dt; if (tabla <= 0) { tabla = 0; tablaEspera = espera(datos.n.tabla); } }
  else if (tablaEspera > 0) tablaEspera = Math.max(0, tablaEspera - dt);
  pts += (v * dt / METRO) * mult();
  const mt = metros();
  if (mt > datos.rec[dif.id]) { datos.rec[dif.id] = mt; nuevoRec = true; sucio = true; } // récord de avance
  if (sucio && tiempo - tGuard > 4) { sucio = false; tGuard = tiempo; guardarDatos(); }
  if (pw.jet > 0) { // monedas en el aire mientras vuelas
    if (proxJet < dist + 300) proxJet = dist + 300;
    for (; proxJet < dist + 900; proxJet += 60) {
      const c = Math.max(-1, Math.min(1, Math.round(Math.sin(proxJet / 700) * 1.3)));
      mon.push({ tipo: "moneda", x: c * LANE, y: JET_Y, zw: proxJet, fase: proxJet / 60, aire: true });
    }
  }

  while (proxZ - dist < ZMAX) patron();

  for (const o of obs) {
    const z = o.zw - dist;
    if (o.golpeado || inmune > 0 || pw.jet > 0) continue;
    if (z < 20 && z + o.d > -20 && Math.abs(p.x - o.x) < o.hw + 16 && p.y < o.y1 && p.y + alto() > o.y0) { chocar(o); if (!vivo) return; }
  }
  for (const m of mon) {
    let z = m.zw - dist;
    if (pw.iman > 0 && m.tipo === "moneda" && z < 320 && z > -30) { // el imán las atrae
      const k = Math.min(1, 9 * dt);
      m.x += (p.x - m.x) * k; m.y += (p.y + 35 - m.y) * k; m.zw -= z * k * 0.5;
      z = m.zw - dist;
    }
    if (!m.tomada && Math.abs(z) < 30 && Math.abs(m.x - p.x) < 46 && m.y > p.y - 12 && m.y < p.y + alto() + 12) {
      m.tomada = true;
      if (m.tipo === "moneda") {
        const val = pw.mmon > 0 ? 2 : 1;
        nMonedas += val; pts += PUNTOS_MONEDA * val * mult();
      } else activar(m.tipo);
    }
  }
  obs = obs.filter((o) => o.zw + o.d - dist > -150);
  mon = mon.filter((m) => !m.tomada && m.zw - dist > -120);
}

// ---------- Dibujo ----------
const pr = (x, y, z) => { const s = F / (F + z); return [W / 2 + (x - camX) * s, YH + (YB - YH - y) * s, s]; };
const fade = (z) => Math.max(0, Math.min(1, (ZMAX - z) / 400));
function poli(pts, color) {
  cx.fillStyle = color; cx.beginPath();
  pts.forEach((q, i) => (i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1])));
  cx.closePath(); cx.fill();
}
// Caja en perspectiva: x = centro, hw = medio ancho, de y0 a y1 de alto, desde z hasta z+d de fondo
function caja(x, hw, y0, y1, z, d, c) {
  const z2 = z + d;
  if (z2 < ZMIN || z > ZMAX) return;
  const zf = Math.max(z, ZMIN);
  const lado = x - hw > camX ? x - hw : x + hw < camX ? x + hw : null;
  if (lado !== null) poli([pr(lado, y0, zf), pr(lado, y1, zf), pr(lado, y1, z2), pr(lado, y0, z2)], c.s);
  if (y1 < YB - YH - 5) poli([pr(x - hw, y1, zf), pr(x + hw, y1, zf), pr(x + hw, y1, z2), pr(x - hw, y1, z2)], c.t);
  if (z >= ZMIN) {
    const a = pr(x - hw, y1, z), b = pr(x + hw, y0, z);
    cx.fillStyle = c.f; cx.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
  }
}
function fondo() {
  const g = cx.createLinearGradient(0, 0, 0, YH);
  g.addColorStop(0, "#1b1f4b"); g.addColorStop(1, "#ff9a5a");
  cx.fillStyle = g; cx.fillRect(0, 0, W, YH + 1);
  for (let i = 0; i < 14; i++) { // siluetas lejanas
    const bw = 34 + (i * 37) % 26, bh = 30 + (i * 53) % 70;
    cx.fillStyle = i % 2 ? "#2a2250" : "#241c46";
    cx.fillRect(i * (W / 12) - 20 - camX * 0.1, YH - bh, bw, bh + 1);
  }
  cx.fillStyle = "#2b2f3a"; cx.fillRect(0, YH, W, H - YH);
  const base = Math.floor(dist / 100), off = dist - base * 100;
  for (let k = -2; k < ZMAX / 100 + 1; k++) { // vía: franjas que se mueven para dar velocidad
    const z0 = Math.max(k * 100 - off, ZMIN), z1 = k * 100 - off + 100, n = base + k;
    if (z1 <= ZMIN) continue;
    cx.globalAlpha = fade(z0);
    poli([pr(-150, 0, z0), pr(150, 0, z0), pr(150, 0, z1), pr(-150, 0, z1)], n % 2 ? "#3b3f4c" : "#353844");
    poli([pr(-153, 0, z0), pr(-147, 0, z0), pr(-147, 0, z1), pr(-153, 0, z1)], "#e5b84b");
    poli([pr(147, 0, z0), pr(153, 0, z0), pr(153, 0, z1), pr(147, 0, z1)], "#e5b84b");
    if (n % 2) for (const x of [-47.5, 47.5]) poli([pr(x - 1.5, 0, z0), pr(x + 1.5, 0, z0), pr(x + 1.5, 0, z1), pr(x - 1.5, 0, z1)], "#cfd3e0");
  }
  const b2 = Math.floor(dist / 200); // edificios y postes a los lados
  for (let k = Math.ceil(ZMAX / 200); k >= -1; k--) {
    const n = b2 + k, z = n * 200 - dist;
    for (const lado of [-1, 1]) {
      const h = Math.abs((n * 7 + (lado > 0 ? 3 : 0)) % 5);
      cx.globalAlpha = fade(z);
      caja(lado * 330, 80, 0, 110 + h * 38, z, 150, EDIFICIOS[h % 3]);
      caja(lado * 190, 4, 0, 130, z + 90, 8, { f: "#aab", s: "#889", t: "#ccd" });
    }
  }
  cx.globalAlpha = 1;
}
function dibObstaculo(o) {
  const z = o.zw - dist;
  if (z > ZMAX || z + o.d < ZMIN) return;
  cx.globalAlpha = fade(z);
  const hw = o.hw, vis = z >= ZMIN;
  const a = vis ? pr(o.x - hw, o.y1, z) : null, b = vis ? pr(o.x + hw, o.y0, z) : null;
  if (o.tipo === "tren") {
    caja(o.x, hw, 0, 130, z, o.d, { f: "#2f5d8a", s: "#244a70", t: "#4a86bd" });
    if (vis) {
      const w = b[0] - a[0], h = b[1] - a[1];
      cx.fillStyle = "#bfe3ff"; cx.fillRect(a[0] + w * 0.12, a[1] + h * 0.12, w * 0.76, h * 0.34);
      cx.fillStyle = "#ffe27a";
      cx.beginPath(); cx.arc(a[0] + w * 0.2, a[1] + h * 0.75, w * 0.07, 0, 7); cx.arc(a[0] + w * 0.8, a[1] + h * 0.75, w * 0.07, 0, 7); cx.fill();
    }
  } else if (o.tipo === "barrera") {
    caja(o.x, hw, 0, 40, z, o.d, { f: "#ff7a1a", s: "#c85a10", t: "#ffb066" });
    if (vis) { const h = b[1] - a[1]; cx.fillStyle = "#fff"; cx.fillRect(a[0], a[1] + h * 0.35, b[0] - a[0], h * 0.25); }
  } else { // alta: dos postes y una barra a media altura
    const poste = { f: "#8a8f9c", s: "#6f7480", t: "#aab0bd" };
    caja(o.x - hw + 4, 4, 0, 90, z, o.d, poste); caja(o.x + hw - 4, 4, 0, 90, z, o.d, poste);
    caja(o.x, hw, 48, 90, z, o.d, { f: "#f1c40f", s: "#b7950b", t: "#f7dc6f" });
    if (vis) {
      const w = b[0] - a[0], h = b[1] - a[1];
      cx.fillStyle = "#222";
      for (let i = 0; i < 4; i++) cx.fillRect(a[0] + w * (0.1 + i * 0.24), a[1], w * 0.1, h);
    }
  }
  cx.globalAlpha = 1;
}
function dibMoneda(m) {
  const z = m.zw - dist;
  if (z > ZMAX || z < ZMIN) return;
  const [sx, sy, s] = pr(m.x, m.y, z);
  cx.globalAlpha = fade(z);
  if (m.tipo === "iman") { // imán en U con las puntas blancas
    cx.strokeStyle = "#e53935"; cx.lineWidth = 7 * s; cx.lineCap = "butt";
    cx.beginPath(); cx.arc(sx, sy, 12 * s, Math.PI, 0); cx.moveTo(sx - 12 * s, sy); cx.lineTo(sx - 12 * s, sy + 9 * s); cx.moveTo(sx + 12 * s, sy); cx.lineTo(sx + 12 * s, sy + 9 * s); cx.stroke();
    cx.fillStyle = "#fff"; cx.fillRect(sx - 15.5 * s, sy + 9 * s, 7 * s, 5 * s); cx.fillRect(sx + 8.5 * s, sy + 9 * s, 7 * s, 5 * s);
  } else if (m.tipo !== "moneda") { // insignia de color con el icono del poder
    cx.fillStyle = COLOR[m.tipo]; cx.strokeStyle = "#fff"; cx.lineWidth = Math.max(1.5, 2.5 * s);
    cx.beginPath(); cx.arc(sx, sy, 16 * s, 0, Math.PI * 2); cx.fill(); cx.stroke();
    cx.font = Math.round(17 * s) + "px system-ui"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillStyle = "#fff";
    cx.fillText(MEJ[m.tipo].icono, sx, sy + s); cx.textBaseline = "alphabetic";
  } else {
    cx.fillStyle = "#f5b301"; cx.strokeStyle = "#b07d00"; cx.lineWidth = Math.max(1, 2 * s);
    cx.beginPath(); cx.ellipse(sx, sy, Math.max(2 * s, 10 * s * Math.abs(Math.cos(tiempo * 5 + m.fase))), 10 * s, 0, 0, Math.PI * 2); cx.fill(); cx.stroke();
  }
  cx.globalAlpha = 1;
}
function dibJugador() { // se ve de espaldas: gorra roja, mochila y chamarra naranja
  const sx = W / 2 + p.x - camX, desl = p.desliza > 0, aire = p.y > 2;
  cx.fillStyle = "rgba(0,0,0,.3)"; cx.beginPath(); cx.ellipse(sx, YB + 2, Math.max(8, 20 - p.y * 0.1), 6, 0, 0, Math.PI * 2); cx.fill();
  if (tabla > 0 && (tabla > 5 || Math.floor(tiempo * 8) % 2)) { // patineta (parpadea en sus últimos 5 s)
    cx.save(); cx.translate(sx, YB - p.y);
    cx.fillStyle = "rgba(24,199,255,.35)"; cx.beginPath(); cx.ellipse(0, 6, 30, 7, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = "#18c7ff"; cx.beginPath(); cx.roundRect(-24, -9, 48, 9, 5); cx.fill();
    cx.fillStyle = "#fff"; cx.fillRect(-16, -6, 32, 2);
    cx.restore();
  }
  cx.save();
  cx.translate(sx, YB - p.y - (tabla > 0 ? 10 : 0));
  if (inmune > 0 && Math.floor(tiempo * 20) % 2) cx.globalAlpha = 0.4;
  if (desl) cx.scale(0.95, 0.42); else cx.scale(0.85, 0.85);
  const paso = Math.sin(tiempo * 16) * (aire ? 3 : 9), izq = Math.max(0, paso), der = Math.max(0, -paso);
  cx.fillStyle = "#34495e"; cx.fillRect(-12, -28 - izq, 9, 28); cx.fillRect(3, -28 - der, 9, 28);
  cx.fillStyle = pw.sup > 0 ? COLOR.sup : pw.botas > 0 ? COLOR.botas : "#111"; cx.fillRect(-13, -6 - izq, 11, 6); cx.fillRect(2, -6 - der, 11, 6);
  cx.fillStyle = "#ff7043"; cx.beginPath(); cx.roundRect(-15, -62, 30, 36, 8); cx.fill();
  cx.fillRect(-22, -60 + paso * 0.6, 7, 24); cx.fillRect(15, -60 - paso * 0.6, 7, 24);
  cx.fillStyle = "#2980b9"; cx.beginPath(); cx.roundRect(-10, -58, 20, 24, 5); cx.fill();
  cx.fillStyle = "#3b2a1a"; cx.beginPath(); cx.arc(0, -72, 11, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = "#e53935"; cx.beginPath(); cx.arc(0, -74, 12, Math.PI, 0); cx.closePath(); cx.fill();
  cx.fillRect(-12, -75, 24, 4);
  if (pw.jet > 0 && (pw.jet > 1.5 || Math.floor(tiempo * 10) % 2)) { // jetpack: dos tanques y llamas
    cx.fillStyle = "#cfd8dc"; cx.fillRect(-19, -58, 9, 26); cx.fillRect(10, -58, 9, 26);
    const f = 10 + rand(0, 12);
    cx.fillStyle = "#ff9800"; cx.fillRect(-18, -32, 7, f); cx.fillRect(11, -32, 7, f);
    cx.fillStyle = "#ffeb3b"; cx.fillRect(-16, -32, 3, f * 0.6); cx.fillRect(13, -32, 3, f * 0.6);
  }
  cx.restore();
  if (pw.iman > 0) { // aura del imán
    cx.strokeStyle = "rgba(229,57,53,.55)"; cx.lineWidth = 3;
    cx.beginPath(); cx.arc(sx, YB - p.y - 35, 40 + Math.sin(tiempo * 10) * 4, 0, Math.PI * 2); cx.stroke();
  }
}
function texto(s, x, y, alinear, tam = 22) {
  cx.font = `bold ${tam}px system-ui`; cx.textAlign = alinear;
  cx.lineWidth = 4; cx.strokeStyle = "rgba(0,0,0,.5)"; cx.strokeText(s, x, y);
  cx.fillStyle = "#fff"; cx.fillText(s, x, y);
}
function dibujar() {
  cx.save();
  if (temblor > 0) cx.translate(rand(-4, 4), rand(-4, 4));
  fondo();
  const cosas = [...obs.map((o) => ({ z: o.zw - dist, f: () => dibObstaculo(o) })), ...mon.map((m) => ({ z: m.zw - dist, f: () => dibMoneda(m) }))];
  cosas.sort((a, b) => b.z - a.z).forEach((c) => c.f()); // de lejos a cerca
  dibJugador();
  cx.restore();
  if (tropiezo > 0) { // borde rojo mientras estás en peligro
    const g = cx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
    g.addColorStop(0, "rgba(255,0,0,0)"); g.addColorStop(1, `rgba(255,0,0,${0.25 + 0.15 * Math.sin(tiempo * 12)})`);
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  }
  texto(metros() + " m", 12, 30, "left");
  texto(String(nMonedas), W - 36, 30, "right");
  cx.fillStyle = "#f5b301"; cx.beginPath(); cx.arc(W - 20, 22, 9, 0, Math.PI * 2); cx.fill();
  texto("Récord " + datos.rec[dif.id] + " m", 12, 48, "left", 12);
  const est = tabla > 0 ? "🛹 " + mmss(tabla) : tablaEspera > 0 ? "🛹 recarga " + Math.ceil(tablaEspera) + " s" : "🛹 doble toque";
  texto(est, W - 12, 54, "right", 13);
  let yy = 58; // una barra por cada poder activo
  for (const k of CLAVES) {
    const t = k === "tabla" ? tabla : pw[k];
    if (!(t > 0)) continue;
    cx.font = "14px system-ui"; cx.textAlign = "left"; cx.fillStyle = "#fff"; cx.fillText(MEJ[k].icono, 12, yy + 10);
    cx.fillStyle = "rgba(0,0,0,.35)"; cx.fillRect(34, yy, 90, 8);
    cx.fillStyle = COLOR[k]; cx.fillRect(34, yy, 90 * Math.min(1, t / duracion(k, datos.n[k])), 8);
    if (MEJ[k].etq) texto(MEJ[k].etq, 130, yy + 9, "left", 12);
    yy += 16;
  }
}
function ciclo(ahora) {
  if (!vivo) return;
  if (pausado) { ultimo = ahora; requestAnimationFrame(ciclo); return; } // en pausa: todo congelado
  mover(Math.min((ahora - ultimo) / 1000, 0.033));
  ultimo = ahora;
  if (vivo) { dibujar(); requestAnimationFrame(ciclo); }
}
async function fin(salida) { // salida = true: saliste desde la pausa (se guarda igual, pero vuelves al menú principal)
  vivo = false; pausado = false;
  dibujar();
  const n = puntos();
  if (n > datos.recP[dif.id]) datos.recP[dif.id] = n;
  abonar(); // guarda récord y suma las monedas de esta partida a tu cuenta
  if (salida) mostrar("menu");
  else {
    mostrar("fin");
    estado.textContent = "¡Te atraparon! (" + dif.nombre + ") Corriste " + metros() + " m y juntaste " + nMonedas + " monedas: " + n + " puntos." + (nuevoRec ? " ¡Nuevo récord! 🏆" : "");
  }
  if (!n) return;
  encolarPuntos(ID, n); // se anotan en el dispositivo y se envían al perfil cuando haya internet y sesión
  let pendientes = 1;
  try { pendientes = await (await import("../compartido/progreso.js")).vaciarPuntos(); } catch (e) {}
  estado.textContent += pendientes === 0 ? " Guardados ✓" : " Puntos anotados: se enviarán a tu perfil cuando tengas internet y hayas entrado con Google.";
}

// Teclado: flechas o WASD. En el celular (o con el mouse): desliza el dedo en la dirección que quieras
const acciones = { ArrowLeft: () => cambiar(-1), a: () => cambiar(-1), A: () => cambiar(-1), ArrowRight: () => cambiar(1), d: () => cambiar(1), D: () => cambiar(1),
  ArrowUp: saltar, w: saltar, W: saltar, " ": saltar, ArrowDown: agachar, s: agachar, S: agachar };
addEventListener("keydown", (e) => { if (vivo && !pausado && e.key in acciones) { e.preventDefault(); if (!e.repeat) acciones[e.key](); } });
acciones.e = acciones.E = ponerTabla; // tecla E = patineta (en el celular: doble toque)
let ini = null, ultToque = 0;
cv.addEventListener("pointerdown", (e) => { ini = { x: e.clientX, y: e.clientY, mov: false }; });
cv.addEventListener("pointermove", (e) => {
  if (!ini || !vivo) return;
  const dx = e.clientX - ini.x, dy = e.clientY - ini.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
  if (Math.abs(dx) > Math.abs(dy)) cambiar(dx > 0 ? 1 : -1); else if (dy < 0) saltar(); else agachar();
  ini = { x: e.clientX, y: e.clientY, mov: true };
});
addEventListener("pointerup", () => {
  if (ini && !ini.mov && vivo) { // un toque sin deslizar; dos seguidos = doble toque
    const t = performance.now();
    if (t - ultToque < 320) { ponerTabla(); ultToque = 0; } else ultToque = t;
  }
  ini = null;
});
addEventListener("pointercancel", () => { ini = null; });
jugar.addEventListener("click", () => empezar());

// Pantalla inicial
preparar(); dibujar(); mostrar("menu");
