// Ruta: paperio/etapas-paperio.js
// Etapas de Paperio para el mapa de niveles estándar (compartido/mapa-niveles.js).
//
// ORDEN: el estándar de compartido/etapas-mapa.js, sin «primeros»: empieza por el sureste de México (abajo a la derecha del mapa:
// Quintana Roo, Yucatán, Campeche…) y sigue de SUR a NORTE y de derecha a izquierda hasta Baja California (arriba a la izquierda).
// Los niveles se numeran de corrido, 100 por estado: el nivel 1 de Quintana Roo es el 1 y el 1 de Campeche es el 201.
// Colima = estado 13 (niveles 1201-1300), Michoacán = 15 (1401-1500), Baja California Sur = 26 (2501-2600).
// NO cambiar este orden después de publicar: movería de lugar los niveles que los jugadores ya pasaron.
import { crearEtapas } from "../compartido/etapas-mapa.js";

export const ETAPAS = crearEtapas({ porEtapa: 100 });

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
