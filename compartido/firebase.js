// Ruta: compartido/firebase.js
// Inicia Firebase una sola vez para todos los juegos.
// Estos valores no son secretos: la seguridad real está en firestore-unificado.rules y en los dominios autorizados.
// Activa en Firebase: Authentication → Google, y Firestore Database.
// Nota: la página no usa npm ni empaquetador, por eso se importa desde gstatic con URL completa
// (un «import ... from "firebase/app"» solo funciona con un empaquetador y aquí no cargaría).
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";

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
