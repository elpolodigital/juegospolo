// Ruta: 3paperio/etapas-3paperio.js
// Etapas de Paperio para el mapa de niveles estándar (compartido/mapa-niveles.js).
//
// MAPA ESTÁNDAR SOLO DE PAÍSES (ESTANDARES-juegos.md, sección 13 y A-bis): 195 países (México primero) × 20 niveles = 3 900 niveles, numerados de corrido
// en el orden de PAISES_MUNDO (compartido/etapas-mapa.js). Los niveles 1 a 20 son de México, 21 a 40 de Guatemala, etc.
// NO cambiar ese orden después de publicar: movería de lugar los niveles que los jugadores ya pasaron.
//
// TEMPORAL (mientras se crean los niveles de cada país): los 300 niveles que ya estaban hechos por estado (Colima, Baja California Sur y Campeche, 100 cada
// uno) se reutilizan en orden como los niveles 1 a 300 del mapa. Siguen guardando su avance por estado (paperio_etapas). Del 301 en adelante: «por crear».
import { crearEtapas } from "../compartido/etapas-mapa.js";

export const ETAPAS = crearEtapas({ porEtapa: 20, soloPaises: true });

// Los tres archivos de niveles ya hechos, en el orden en que ocupan los niveles 1 a 300 del mapa
export const LEGADO = [
  { id: "col", nombre: "Colima" },
  { id: "bcs", nombre: "Baja California Sur" },
  { id: "camp", nombre: "Campeche" },
];
export const POR_LEGADO = 100; // niveles de cada archivo de LEGADO

export const NOMBRES_CATEGORIA = { 1: "Muy fácil", 2: "Fácil", 3: "Media", 4: "Difícil", 5: "Muy difícil" };

// Los archivos de cada estado son pesados: NO se descargan al abrir el juego, solo cuando se necesitan (import() dinámico).
// Para agregar un estado: añade aquí su import() y, cuando ya tenga niveles con «forma», su id en JUGABLES.
const CARGAR = {
  col: () => import("./colima.js").then((m) => ({ niveles: m.NIVELES_COLIMA, bonos: m.BONOS })),
  bcs: () => import("./bajacaliforniasur.js").then((m) => ({ niveles: m.NIVELES_BCS, bonos: m.BONOS })),
  camp: () => import("./campeche.js").then((m) => ({ niveles: m.NIVELES_CAMPECHE, bonos: m.BONOS })),
  mich: () => import("./michoacan.js").then((m) => ({ niveles: m.NIVELES_MICHOACAN, bonos: m.BONOS })), // aún sin formas: solo se ve la dificultad prevista
};
export const JUGABLES = ["col", "bcs", "camp"]; // estados con los 100 niveles terminados

export const hayArchivo = (id) => !!CARGAR[id];
const DATOS = {}, EN_CURSO = {};
export const datosEtapa = (id) => DATOS[id] || null; // null = todavía no se ha cargado

// Si falla (sin conexión) no se guarda nada y se puede reintentar
export function cargarEtapa(id) {
  if (DATOS[id]) return Promise.resolve(DATOS[id]);
  if (!CARGAR[id]) return Promise.reject(new Error("sin niveles"));
  return (EN_CURSO[id] ||= CARGAR[id]().then((d) => (DATOS[id] = d)).finally(() => { delete EN_CURSO[id]; }));
}
