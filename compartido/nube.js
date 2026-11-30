// Ruta: compartido/nube.js
// ARCHIVO FUSIONADO (29 nov 2026). Contiene: firebase.js, jugador.js, progreso.js.
// Todo lo que usa Firebase: inicio del SDK, sesión con Google + puntos, y sincronización del progreso. Cárgalo con import() dinámico donde el juego deba funcionar aunque no haya red.
// Cada sección conserva su cabecera original con las instrucciones de uso.

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";
import { getFirestore, doc, getDoc, getDocs, collection, query, orderBy, limit, runTransaction, serverTimestamp, increment, setDoc } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";
import { esAdmin, leerCola, guardarCola } from "./local.js";
import { EN_DESARROLLO } from "../juegos.js";

// ==============================================================================================================
// ===== SECCIÓN: firebase.js  (antes era un archivo aparte) =====
// ==============================================================================================================
// Ruta: compartido/firebase.js
// Inicia Firebase una sola vez para todos los juegos.
// Estos valores no son secretos: la seguridad real está en firestore-unificado.rules y en los dominios autorizados.
// Activa en Firebase: Authentication → Google, y Firestore Database.
// Nota: la página no usa npm ni empaquetador, por eso se importa desde gstatic con URL completa
// (un «import ... from "firebase/app"» solo funciona con un empaquetador y aquí no cargaría).

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBVFtYZa91IsvATUWfaUuehnqOX-oHp3KU",
  authDomain: "portalpolo-864b8.firebaseapp.com",
  databaseURL: "https://portalpolo-864b8-default-rtdb.firebaseio.com",
  projectId: "portalpolo-864b8",
  storageBucket: "portalpolo-864b8.firebasestorage.app",
  messagingSenderId: "128951436308",
  appId: "1:128951436308:web:cfd7c554428dfb928f1301",
  measurementId: "G-NXK9GHNNKF",
};

// Mientras no pegues tu configuración, los juegos funcionan pero sin sesión ni puntos
export const configurado = !FIREBASE_CONFIG.apiKey.startsWith("PEGA");
export const app = configurado ? initializeApp(FIREBASE_CONFIG) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

// Analytics: se carga aparte y solo con internet. Si falla (sin conexión, bloqueador de anuncios, cookies
// desactivadas, navegador no compatible) no pasa nada: los juegos, la sesión y el progreso siguen igual.
export let analytics = null;
if (app && navigator.onLine !== false) {
  import("https://www.gstatic.com/firebasejs/12.14.0/firebase-analytics.js")
    .then(async (m) => { if (await m.isSupported()) analytics = m.getAnalytics(app); })
    .catch(() => {});
}

// ==============================================================================================================
// ===== SECCIÓN: jugador.js  (antes era un archivo aparte) =====
// ==============================================================================================================
// Ruta: compartido/jugador.js
// Sesión con Google y puntos. Lo usan el portal y todos los juegos:
//   import { alCambiarSesion, entrar, salir, sumarPuntos, leerPerfil, mejores } from "../compartido/nube.js";
 // lista de juegos en desarrollo (juegos.js no importa nada)

// fn(usuario) se llama al abrir la página y cada vez que entra o sale alguien (usuario = null si no hay sesión)
export function alCambiarSesion(fn) {
  if (!auth) { fn(null); return; }
  onAuthStateChanged(auth, fn);
}
export async function entrar() {
  if (!auth) throw new Error("Falta pegar la configuración de Firebase en compartido/nube.js");
  const proveedor = new GoogleAuthProvider();
  try {
    await signInWithPopup(auth, proveedor);
  } catch (e) {
    if (e.code === "auth/popup-blocked") await signInWithRedirect(auth, proveedor); // celulares que bloquean ventanas
    else if (e.code !== "auth/popup-closed-by-user") throw e;
  }
}
export const salir = () => (auth ? signOut(auth) : Promise.resolve());

// Máximo de puntos por envío. Debe coincidir con el 1000 de firestore-unificado.rules (puntajeOk)
const MAX_PUNTOS_POR_ENVIO = 1000;

// Suma puntos al perfil (total de todos los juegos) y guarda tu mejor marca de ese juego.
// Juegos de la zona «en desarrollo» (EN_DESARROLLO de juegos.js): NUNCA suman al total. Solo guardan la mejor marca del juego y,
// si quien juega es administrador, los puntos van a «totalPrueba» (campo aparte, para testear). Así lo de pruebas no se mezcla con lo terminado.
// Devuelve true cuando el envío quedó resuelto (aunque no sumara al total), para que la cola de puntos pendientes no se atore.
export async function sumarPuntos(juego, puntos) {
  const u = auth && auth.currentUser;
  puntos = Math.min(Math.floor(Number(puntos)), MAX_PUNTOS_POR_ENVIO); // entero y con tope (NaN queda descartado abajo)
  if (!u || !db || !(puntos > 0)) return false;
  const prueba = EN_DESARROLLO.includes(juego);
  const datos = { nombre: u.displayName || "Jugador", foto: u.photoURL || "", actualizado: serverTimestamp() };
  const perfil = doc(db, "perfiles", u.uid);
  const marca = doc(db, "juegos", juego, "jugadores", u.uid);
  await runTransaction(db, async (t) => {
    const previa = await t.get(marca);
    const mejor = Math.max(previa.exists() ? previa.data().mejor || 0 : 0, puntos);
    t.set(marca, { ...datos, mejor }, { merge: true });
    if (!prueba) t.set(perfil, { ...datos, total: increment(puntos) }, { merge: true });
    else if (esAdmin(u)) t.set(perfil, { ...datos, total: increment(0), totalPrueba: increment(puntos) }, { merge: true });
  });
  return true;
}
// Perfil del jugador con sesión: { nombre, foto, total } o null
export async function leerPerfil() {
  const u = auth && auth.currentUser;
  if (!u) return null;
  const s = await getDoc(doc(db, "perfiles", u.uid));
  return s.exists() ? s.data() : null;
}
// Mejores marcas de un juego: [{ nombre, foto, mejor }]
export async function mejores(juego, cuantos = 10) {
  if (!db) return [];
  const s = await getDocs(query(collection(db, "juegos", juego, "jugadores"), orderBy("mejor", "desc"), limit(cuantos)));
  return s.docs.map((d) => d.data());
}

// ==============================================================================================================
// ===== SECCIÓN: progreso.js  (antes era un archivo aparte) =====
// ==============================================================================================================
// Ruta: compartido/progreso.js
// Progreso "local primero": el juego guarda SIEMPRE en el dispositivo (localStorage) y este módulo lo sincroniza
// con la cuenta de Google cuando hay internet y sesión. Sin internet no pasa nada: se sincroniza más tarde.
//
// 1) Puntos pendientes:   encolarPuntos() (compartido/local.js) los anota; aquí se envían (vaciarPuntos).
//    Se vacía solo al iniciar sesión, al volver la conexión y al abrir cualquier página que cargue este módulo.
// 2) Progreso del juego:  conectar(juego, { clave, fusionar, alCambiar }) → { guardado() }
//      clave      la clave de localStorage donde el juego YA guarda su progreso (JSON)
//      fusionar   (local, remoto) => unido    une los dos progresos; cualquiera puede ser null
//      alCambiar  (unido) => {}               el juego recarga su estado cuando la nube trajo algo nuevo
//      guardado() se llama después de cada guardado local (sube a la nube a los 3 s, sin saturar)
//    Se guarda en Firestore en  progreso/{uid}/juegos/{juego}  { datos: "<el JSON como texto>", actualizado }.
//
// Siempre se importa con try/catch y import() dinámico, para que el juego funcione aunque el SDK de Firebase no
// esté disponible (primera vez sin internet):
//   import("../compartido/nube.js").then((m) => { nube = m.conectar(...); }).catch(() => {});

const ESPERA_MS = 15000;     // si la red está "viva pero lenta", no dejar la sincronización colgada
const SUBIDA_MS = 3000;      // tras guardar localmente, espera esto antes de subir (junta guardados seguidos)
const conRed = () => navigator.onLine !== false;
const limite = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("lento")), ESPERA_MS))]);
// Evita que dos pestañas hagan lo mismo a la vez (si el navegador no tiene Web Locks, se ejecuta sin candado)
const bloqueo = (nombre, fn) => (navigator.locks ? navigator.locks.request(nombre, fn) : fn());

// ----- Puntos pendientes -----
// Errores con los que el servidor RECHAZA el envío (no es falta de internet): reintentar igual no lo arregla.
// Ese evento pasa al final de la cola para que no bloquee a los demás y se descarta tras MAX_INTENTOS vaciados.
// (Sin internet o sin sesión el evento NO se toca: se queda esperando.)
const RECHAZOS = ["permission-denied", "invalid-argument", "out-of-range"];
const MAX_INTENTOS = 20;
let vaciando = null;
export function vaciarPuntos() {
  if (!vaciando) {
    vaciando = bloqueo("puntos-pendientes", async () => {
      if (!auth || !auth.currentUser || !conRed()) return leerCola().length;
      let saltados = 0; // rechazados seguidos: si ya se probaron todos, se termina
      for (;;) {
        const cola = leerCola();
        if (!cola.length) return 0;
        if (saltados >= cola.length) return cola.length;
        let ok = false, rechazado = false;
        try { ok = await sumarPuntos(cola[0].j, cola[0].p); }
        catch (e) { rechazado = RECHAZOS.includes(e.code); console.warn("puntos pendientes:", e.code || e.message); }
        const r = leerCola(), primero = r.shift();
        if (ok) { guardarCola(r); saltados = 0; continue; }
        if (!rechazado) return leerCola().length; // sin sesión o sin conexión: se queda en la cola
        primero.x = (primero.x || 0) + 1;
        if (primero.x < MAX_INTENTOS) r.push(primero);
        else console.warn("puntos pendientes: se descartó un envío rechazado", primero.j, primero.p);
        guardarCola(r); saltados++;
      }
    }).finally(() => { vaciando = null; });
  }
  return vaciando; // promesa: cuántos envíos siguen pendientes (0 = todo enviado)
}
alCambiarSesion((u) => { if (u) vaciarPuntos(); });
addEventListener("online", () => vaciarPuntos());

// ----- Progreso del juego -----
export function conectar(juego, { clave, fusionar, alCambiar }) {
  let t = 0;
  const leerLocal = () => { try { const s = localStorage.getItem(clave); return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  const escribirLocal = (v) => { try { localStorage.setItem(clave, JSON.stringify(v)); } catch (e) {} };

  // Baja lo de la nube, lo une con lo local y sube el resultado si cambió. Es seguro repetirla las veces que sea.
  function sincronizar() {
    const u = auth && auth.currentUser;
    if (!u || !db || !conRed()) return Promise.resolve(false);
    return bloqueo("sync-" + juego, async () => {
      try {
        const ref = doc(db, "progreso", u.uid, "juegos", juego);
        const s = await limite(getDoc(ref));
        const textoRemoto = s.exists() ? s.data().datos : null;
        const remoto = textoRemoto ? JSON.parse(textoRemoto) : null;
        const local = leerLocal(); // se lee DESPUÉS de esperar la red, para no pisar lo que se jugó mientras tanto
        const unido = fusionar(local, remoto);
        if (unido == null) return true;
        const texto = JSON.stringify(unido);
        if (texto !== JSON.stringify(local)) { escribirLocal(unido); if (alCambiar) alCambiar(unido); }
        if (texto !== textoRemoto) await limite(setDoc(ref, { datos: texto, actualizado: serverTimestamp() }));
        return true;
      } catch (e) {
        console.warn("progreso (" + juego + "):", e.code || e.message);
        return false;
      }
    });
  }

  alCambiarSesion((u) => { if (u) sincronizar(); });
  addEventListener("online", sincronizar);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") sincronizar(); });

  return {
    guardado() { clearTimeout(t); t = setTimeout(sincronizar, SUBIDA_MS); },
    sincronizar,
  };
}

// ----- Funciones para unir progresos (úsalas como «fusionar») -----
// Lista de niveles pasados (hechos[i] = true): un nivel pasado en cualquiera de los dos sitios cuenta como pasado.
export function unirHechos(a, b) {
  if (!Array.isArray(a) && !Array.isArray(b)) return null;
  a = Array.isArray(a) ? a : []; b = Array.isArray(b) ? b : [];
  const r = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) r[i] = a[i] || b[i] ? true : null;
  return r;
}
// Objeto de marcas { clave: número } (récords, estrellas): se queda con el mayor de cada clave.
export function unirMaximos(a, b) {
  if (!a && !b) return null;
  const r = { ...(b || {}) };
  for (const k in a || {}) r[k] = Math.max(Number(a[k]) || 0, Number(r[k]) || 0);
  return r;
}
// Partida guardada completa (isla, imperio, minas…): gana la más reciente. El objeto debe traer «t» = Date.now() al guardar.
export function unirRecientes(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return (Number(b.t) || 0) > (Number(a.t) || 0) ? b : a;
}
