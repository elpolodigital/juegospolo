// Ruta: cortafrutas/juego-cortafrutas.js
// Corta Frutas (id de puntos: «cortafrutas»; el nombre es provisional). «Inicio con mapa» (ESTANDARES-juegos.md, sección 13; referencia: 5deslizante).
// Por ahora solo el MENÚ: pantalla de inicio (una sola vez) → mapa de países (el menú principal) · Modo libre · ⚙️ Ajustes.
// La partida (frutas, corte, bombas) todavía no existe: iniciarPartida() y jugarNivel() son los puntos donde se conectará.
// Mapa solo de países (A-bis): 195 países × 20 niveles = 3 900 niveles (México primero). Los niveles ya están hechos (niveles-cortafrutas.js); falta conectar la partida.
import { crearEtapas } from "../compartido/etapas-mapa.js";
import { montarMapa } from "../compartido/mapa-niveles.js";

const ID = "cortafrutas";
const MOSTRAR_BORRAR_HISTORIAL = true;   // BOTÓN TEMPORAL DE PRUEBAS en ⚙️ Ajustes. Debe quedar en false antes de publicar el juego (sección 13.8)
const HAY_NIVELES = true;                // los 3 900 niveles ya existen (niveles-cortafrutas.js: nivel(n)); si algún día faltan, ponlo en false y el mapa muestra 🚧
const ETAPAS = crearEtapas({ porEtapa: 20, soloPaises: true });   // 195 países (México primero) × 20 niveles = 3 900. No cambies esto ni el orden después de publicar
const TOTAL = ETAPAS.total;
let reiniciando = false;                 // true mientras se borra el historial: la nube no vuelve a traer lo borrado
const $ = (id) => document.getElementById(id);

// ----- Aviso flotante -----
let temporizador = 0;
function aviso(texto) {
  const a = $("aviso");
  a.textContent = texto;
  a.hidden = false;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => { a.hidden = true; }, 3500);
}

// ----- Modo libre: 5 dificultades estándar (7.2) × 2 modos -----
// Los modos son los del motor (motor-cortafrutas.js: «libre» = 60 s de reloj y al final sale la fruta final; «sin» = sin reloj hasta perder las 3 vidas).
// Los números de cada dificultad viven en AJUSTES de motor-cortafrutas.js (cinco entradas, en este mismo orden).
const DIFICULTADES = [
  { emoji: "😁", nombre: "Muy fácil", nota: "Frutas lentas y casi sin bombas: ideal para calentar." },
  { emoji: "😬", nombre: "Fácil",     nota: "Salen más frutas poco a poco; las bombas son raras." },
  { emoji: "😐", nombre: "Normal",    nota: "Ráfagas de frutas y alguna bomba de vez en cuando." },
  { emoji: "😡", nombre: "Difícil",   nota: "Muchas frutas a la vez, más rápidas y con más bombas." },
  { emoji: "😈", nombre: "Demoníaco", nota: "Lluvia de frutas veloces y bombas por todos lados." },
];
const MODOS = [
  { id: "libre", icono: "⏱️", nombre: "Con reloj",         nota: "60 segundos de frutas y, al final, la fruta final." },
  { id: "sin",   icono: "♾️", nombre: "Sin tiempo límite", nota: "Sin reloj: juegas hasta perder las 3 vidas." },
];
const CLAVE_LIBRE = "cortafrutas_libre_v1";   // última selección { d: dificultad, m: modo }; termina en _v1 para que entre en la copia de almacen.js
let libreDif = 2, libreModo = 0;
try {
  const g = JSON.parse(localStorage.getItem(CLAVE_LIBRE));
  if (g) { if (DIFICULTADES[g.d]) libreDif = g.d; if (MODOS[g.m]) libreModo = g.m; }
} catch (e) {}
const guardarLibre = () => { try { localStorage.setItem(CLAVE_LIBRE, JSON.stringify({ d: libreDif, m: libreModo })); } catch (e) {} };
const claveRecord = (m = libreModo, d = libreDif) => MODOS[m].id + "-" + d;   // el récord es por combinación (modo + dificultad)

// ----- Progreso (local primero; se sincroniza con la cuenta si hay internet y sesión) -----
// { v: 1, hechos: NÚMERO = nivel más alto pasado (0 = ninguno; los niveles se abren en orden, así que todos los de antes están pasados),
//   libre: { "<modo>-<dificultad>": mejor puntaje del Modo libre } }
// (El «hecho/max» de antes era del mapa viejo de 22 600 niveles: se ignora.)
const VERSION_PROG = 1;
const CLAVE = ID + "_progreso_v1";
const obj = (x) => (x && typeof x === "object" ? x : {});
function limpiar(p) {
  if (!p || typeof p !== "object") return null;
  const libre = {};
  for (const k in obj(p.libre)) { const v = Math.floor(Number(p.libre[k])); if (v > 0) libre[k] = v; }
  return { v: VERSION_PROG, hechos: Math.max(0, Math.min(TOTAL, Math.floor(Number(p.hechos)) || 0)), libre };
}
let prog = { v: VERSION_PROG, hechos: 0, libre: {} }, nube = null;
try { prog = limpiar(JSON.parse(localStorage.getItem(CLAVE))) || prog; } catch (e) {}
function guardarProg() {
  try { localStorage.setItem(CLAVE, JSON.stringify(prog)); } catch (e) {}
  if (nube) nube.guardado();
}
const hechoMax = () => prog.hechos;
// Lo llamará la partida al terminar una ronda del Modo libre (solo guarda el récord: no da monedas ni puntos de portal)
function guardarRecordLibre(puntos) {
  const k = claveRecord(), p = Math.floor(Number(puntos)) || 0;
  if (p > (prog.libre[k] || 0)) { prog.libre[k] = p; guardarProg(); }
}
// Lo llamará la partida al pasar un nivel por primera vez: prog.hechos = Math.max(prog.hechos, n); guardarProg(); y encolarNivel(ID) de compartido/cola-puntos.js (1 punto de portal)

// ----- Mapa de niveles (13.4): se ve solo el país donde vas, con su contorno que se llena de agua; México es el primero -----
let mapaEnPrincipal = true;   // ¿el mapa está en su vista principal (la del país)? Ahí el ☰ no se ve: el mapa ES el menú principal
const mapa = montarMapa({
  prefijo: ID,
  etapas: ETAPAS,
  unPais: true,                // se abre el país donde va el jugador; 🗺️ Mapa = el mundo con los países abiertos y, al tocar uno, sus 20 niveles
  columnas: 4,                 // los 20 niveles de un país: 4 columnas × 5 filas
  etiquetaContinuar: () => (hechoMax() === 0 ? "▶ Jugar" : "▶ Continuar"),
  botonesExtra: [{ icono: "♾️", texto: "Modo libre", clase: "b-morado", fn: () => mostrar("pantalla-libre") }],   // el Modo libre se abre desde el mapa
  alCambiarVista: (esPrincipal) => { mapaEnPrincipal = esPrincipal; pintarBotonMenu(); },
  progreso: () => { const h = hechoMax(); return { hecho: h, max: Math.min(TOTAL, h + 1) }; },
  jugarNivel: (n) => jugarNivel(n),
  infoNivel: () => (HAY_NIVELES ? { sub: "", aria: "" } : { sub: "🚧", aria: "todavía no está creado" }),
});
function abrirMapa(n) { mostrar("pantalla-niveles"); mapa.abrir(n || Math.min(TOTAL, hechoMax() + 1)); }

// ----- Pantallas: «pantalla-inicio» (una sola vez) · «pantalla-libre» · «pantalla-niveles» (= el mapa) -----
// ☰ (13.3): oculto en la pantalla de inicio y en la vista principal del mapa · «Atrás» en las vistas internas del mapa · «Volver al menú principal» en el Modo libre.
function pintarBotonMenu() {
  const enMapa = mapa.abierto();
  $("btn-menu").hidden = !$("pantalla-inicio").hidden || (enMapa && mapaEnPrincipal);
  const texto = enMapa ? "Atrás" : "Volver al menú principal";
  $("btn-menu").innerHTML = '<span class="b-ico">☰</span>';   // cuadrado, solo icono: el texto va en title y aria-label
  $("btn-menu").title = texto; $("btn-menu").setAttribute("aria-label", texto);
}
function mostrar(nombre) {
  if (nombre === "inicio") { abrirMapa(); return; }           // «inicio» siempre significa «abrir el mapa» (13.1)
  for (const p of ["pantalla-inicio", "pantalla-libre"]) $(p).hidden = p !== nombre;
  if (nombre !== "pantalla-niveles") mapa.cerrar();
  pintarBotonMenu();
  if (nombre === "pantalla-libre") pintarLibre();
}

// ----- Pantalla de Modo libre (7.2 / 13.7) -----
function pintarLibre() {
  const df = $("dif-fila"), mf = $("modo-fila");
  df.replaceChildren(); mf.replaceChildren();
  DIFICULTADES.forEach((d, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "b3d txt " + (i === libreDif ? "b-oro on" : "b-cielo");
    b.innerHTML = '<span class="b-ico">' + d.emoji + "</span>";   // solo emoji: el nombre va en title y aria-label
    b.title = d.nombre; b.setAttribute("aria-label", d.nombre); b.setAttribute("aria-pressed", String(i === libreDif));
    b.addEventListener("click", () => { libreDif = i; guardarLibre(); pintarLibre(); });
    df.appendChild(b);
  });
  $("dif-nombre").textContent = DIFICULTADES[libreDif].emoji + " " + DIFICULTADES[libreDif].nombre + " · " + DIFICULTADES[libreDif].nota;
  MODOS.forEach((m, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "b3d txt " + (i === libreModo ? "b-oro on" : "b-cielo");
    b.innerHTML = '<span class="b-ico">' + m.icono + "</span> " + m.nombre;
    b.setAttribute("aria-pressed", String(i === libreModo));
    b.addEventListener("click", () => { libreModo = i; guardarLibre(); pintarLibre(); });
    mf.appendChild(b);
  });
  $("libre-nota").textContent = MODOS[libreModo].nota + " Jugar aquí no da monedas ni puntos al perfil: solo guarda tu mejor marca.";
  const r = prog.libre[claveRecord()];
  $("libre-record").textContent = r ? "🏆 Récord " + MODOS[libreModo].icono + " " + DIFICULTADES[libreDif].emoji + ": " + r + " puntos" : "🏆 Aún sin jugar en esta combinación";
}

// ----- Puntos de enlace con la partida (por hacer) -----
function iniciarPartida(m, d) {
  aviso("Aquí empezará «" + MODOS[m].nombre + "» en " + DIFICULTADES[d].nombre + ". La partida aún no está hecha.");
}
function jugarNivel(n) {
  aviso(HAY_NIVELES ? "El nivel " + n + " ya existe, pero la partida aún no está hecha." : "🚧 Los niveles todavía no están creados");
}

// ----- Botones y teclado -----
// Jugar: el nivel que toca; mientras no se haya pasado ninguno, abre el mapa en el nivel 1 (con ▶ Jugar en el centro de México)
$("btn-inicio-jugar").addEventListener("click", () => { if (hechoMax() === 0) abrirMapa(1); else jugarNivel(Math.min(TOTAL, hechoMax() + 1)); });
$("btn-inicio-libre").addEventListener("click", () => mostrar("pantalla-libre"));
$("btn-inicio-mapa").addEventListener("click", () => abrirMapa());
$("btn-libre-jugar").addEventListener("click", () => iniciarPartida(libreModo, libreDif));
// ☰: dentro de una vista del mapa (Mapa, Niveles) vuelve «Atrás» a su vista principal; en el Modo libre vuelve al menú principal (el mapa).
// (Cuando exista la partida: en un nivel preguntará «¿Salir?» y en el Modo libre abrirá su pausa; ver 13.6 y 13.7.)
$("btn-menu").addEventListener("click", () => {
  if (mapa.abierto() && !mapa.esPrincipal()) mapa.principal();
  else mostrar("inicio");
});
// Esc: en el Modo libre vuelve al mapa; dentro del mapa lo maneja el propio mapa (sube un paso) y en su vista principal no hace nada
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("pantalla-libre").hidden && !ajustesAbierto) mostrar("inicio"); });

// ----- BORRAR TODO EL HISTORIAL (temporal, para pruebas: ver MOSTRAR_BORRAR_HISTORIAL) -----
// Devuelve true (también se borró en la cuenta), false (no se pudo borrar en la cuenta) o null (no había sesión).
async function borrarHistorial() {
  reiniciando = true;
  prog = { v: VERSION_PROG, hechos: 0, libre: {} };
  try { for (const k of [CLAVE, CLAVE_LIBRE]) localStorage.removeItem(k); } catch (e) {}
  try {
    const { guardarCola, leerCola } = await import("../compartido/cola-puntos.js");
    guardarCola(leerCola().filter((e) => e.j !== ID));
  } catch (e) {}
  try {
    const { auth, db } = await import("../compartido/firebase.js");
    if (!auth || !auth.currentUser || !db) return null;
    const { doc, setDoc, serverTimestamp } = await import("https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js");
    const ref = doc(db, "progreso", auth.currentUser.uid, "juegos", ID);
    await Promise.race([setDoc(ref, { datos: JSON.stringify(prog), actualizado: serverTimestamp() }), new Promise((_, no) => setTimeout(() => no(new Error("lento")), 8000))]);
    return true;
  } catch (e) { console.warn("borrar historial (nube):", e.code || e.message); return false; }
}

// ----- ⚙️ Ajustes (13.8): madera clara/oscura · copia de seguridad · (pruebas) borrar historial · Cerrar -----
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
  const decir = (t) => { msg.textContent = t; msg.hidden = !t; };
  let ocupado = false;
  const tecla = (e) => { if (e.key === "Escape" && !ocupado) { e.preventDefault(); e.stopPropagation(); cerrar(); } };
  function cerrar() {
    fondo.remove(); removeEventListener("keydown", tecla, true); ajustesAbierto = false;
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

  // 🌙/☀️ Madera clara u oscura (el botón flotante está oculto: data-madera-boton="oculto")
  const oscura = () => document.documentElement.classList.contains("oscura");
  const madera = boton(oscura() ? "☀️" : "🌙", oscura() ? "Madera clara" : "Madera oscura", "b-oro", async () => {
    try {
      const m = await import("../compartido/fondo-madera.js");
      m.alternarMadera();
      madera.firstChild.textContent = oscura() ? "☀️" : "🌙";
      madera.lastChild.textContent = oscura() ? "Madera clara" : "Madera oscura";
    } catch (e) { decir("No se pudo cambiar la madera."); }
  });
  // 💾 Copia de seguridad (compartido/almacen.js): se cierra Ajustes y se abre su propia ventana
  boton("💾", "Copia de seguridad", "b-azul", () => {
    cerrar();
    import("../compartido/almacen.js").then((m) => m.abrirPanelCopias()).catch(() => aviso("No se pudo abrir la copia de seguridad."));
  });
  if (MOSTRAR_BORRAR_HISTORIAL) {
    const TXT = "Borrar todo el historial y reiniciar";
    const borrar = boton("🗑️", TXT, "b-rojo", async () => {
      if (ocupado) return;
      if (!borrar.dataset.seguro) {                // primer toque: pide confirmar (sin confirm())
        borrar.dataset.seguro = "1"; borrar.lastChild.textContent = "¿Seguro? Toca otra vez para borrar TODO";
        decir("Se borran los niveles y récords (en este dispositivo y en tu cuenta). Es solo para pruebas.");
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
  boton("", "Cerrar", "b-cielo", () => cerrar());   // siempre al final, sin icono
  panel.append(el("h2", "", "⚙️ Ajustes"), msg, lista);
  fondo.appendChild(panel);
  document.body.appendChild(fondo);
  try { lista.querySelector("button").focus({ preventScroll: true }); } catch (e) {}
}
$("btn-inicio-ajustes").addEventListener("click", abrirAjustes);

mostrar("pantalla-inicio");   // única vez que se ve: al abrir el juego

// ----- Sesión y nube (opcionales: si Firebase no carga, el juego igual funciona) -----
import("../compartido/jugador.js").then(({ alCambiarSesion }) =>
  alCambiarSesion((u) => { $("sesion").textContent = u ? (u.displayName || "Jugador") : "Sin sesión"; })
).catch(() => { $("sesion").textContent = "Sin sesión"; });

import("../compartido/progreso.js").then((m) => {
  nube = m.conectar(ID, {
    clave: CLAVE,
    // Niveles pasados: gana el nivel más alto. Récords del Modo libre: el mayor puntaje de cada combinación.
    fusionar: (a, b) => {
      if (reiniciando) return null;                 // se está borrando todo: no se une nada
      a = limpiar(a); b = limpiar(b);
      if (!a && !b) return null;
      return { v: VERSION_PROG, hechos: Math.max(a ? a.hechos : 0, b ? b.hechos : 0), libre: m.unirMaximos(a && a.libre, b && b.libre) || {} };
    },
    alCambiar: (v) => {
      prog = limpiar(v) || prog;
      mapa.refrescar();                             // si el mapa está abierto, se redibuja con el progreso de la cuenta
      if (!$("pantalla-libre").hidden) pintarLibre();
    },
  });
  nube.guardado();   // sube lo que ya hubiera en el dispositivo
}).catch(() => {});
