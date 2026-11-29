// Ruta: 2agario/verificar-2agario.mjs   (SOLO CONSOLA: no se sube al sitio ni va en la lista de archivos sin internet)
// Carga juego-2agario.js SIN navegador (un «document» de mentira) y lo juega con un jugador automático para:
//   node 2agario/verificar-2agario.mjs                 → revisa los 3 900 niveles (reparto, metas, techos) y juega una muestra de niveles
//   node 2agario/verificar-2agario.mjs calibrar [vidas] [dif…]   → mide cuánta masa alcanza el jugador automático (CALIBRACION de niveles-2agario.js)
// El jugador automático es un PISO: usa el cerebro de los bots (pensar), no se divide ni usa portales. Una persona juega mejor.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, "..");

// ---------- Carpeta temporal con el juego y módulos de mentira para lo que necesita un navegador ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agario-"));
fs.mkdirSync(path.join(tmp, "2agario")); fs.mkdirSync(path.join(tmp, "compartido"));
for (const f of ["juego-2agario.js", "niveles-2agario.js"]) fs.copyFileSync(path.join(aqui, f), path.join(tmp, "2agario", f));
fs.copyFileSync(path.join(raiz, "compartido", "etapas-mapa.js"), path.join(tmp, "compartido", "etapas-mapa.js"));
const falso = (nombre, codigo) => fs.writeFileSync(path.join(tmp, "compartido", nombre), codigo);
falso("cola-puntos.js", "export const encolarPuntos=()=>{}; export const leerCola=()=>[]; export const guardarCola=()=>{}; export const encolarNivel=()=>{};");
falso("menu-pausa.js", "export const crearMenuPausa=()=>({abrir(){},cerrar(){}});");
falso("celebracion-estrellas.js", "export const crearCelebracion=()=>({celebrar(o){ if(o&&o.abrirMapa) o.abrirMapa(); },quitar(){},quitarTexto(){},activa:()=>false});");
falso("mapa-niveles.js", "export const montarMapa=()=>({abrir(){},cerrar(){},abierto:()=>false,esPrincipal:()=>true,principal(){},refrescar(){},centroPais:()=>({x:0,y:0}),parpadear(){},retenerContinuar(){}});");

class Elem {
  constructor() { this.hidden = false; this.value = ""; this.textContent = ""; this.innerHTML = ""; this.dataset = {}; this.style = {}; this.firstChild = { remove() {} }; this.lastChild = { textContent: "" }; this.children = []; }
  get classList() { return { add() {}, remove() {}, toggle() {}, contains: () => false }; }
  addEventListener() {} removeEventListener() {} setAttribute() {} removeAttribute() {} focus() {} remove() {} append() {} prepend() {} appendChild(x) { return x; } insertBefore() {} replaceChildren() {}
  querySelector() { return new Elem(); } querySelectorAll() { return []; } setPointerCapture() {}
  getBoundingClientRect() { return { left: 0, top: 0, width: 1280, height: 720 }; }
  getContext() { return new Proxy({}, { get: (_, k) => (k === "createRadialGradient" || k === "createLinearGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true }); }
}
const elems = new Map();
const almacen = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
globalThis.window = globalThis;
Object.assign(globalThis, {
  document: { getElementById: (id) => { if (!elems.has(id)) elems.set(id, new Elem()); return elems.get(id); }, createElement: () => new Elem(), createTextNode: (t) => ({ textContent: t }), querySelector: () => new Elem(), addEventListener() {}, hidden: false, head: new Elem(), body: new Elem(), documentElement: new Elem() },
  localStorage: almacen(), sessionStorage: almacen(),
  matchMedia: () => ({ matches: false }),
  location: { pathname: "/2agario/index-2agario.html", search: "" },
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  requestAnimationFrame() {}, addEventListener() {},
});
try { Object.defineProperty(globalThis, "navigator", { value: { userAgent: "", platform: "", maxTouchPoints: 0 }, configurable: true }); } catch (e) {}

globalThis.__VERIFICAR_AGARIO = true;   // le pide al juego que exponga window.__agario (en el navegador solo sale con «#calibrar»)
await import(pathToFileURL(path.join(tmp, "2agario", "juego-2agario.js")).href);
const A = window.__agario;
const N = await import(pathToFileURL(path.join(tmp, "2agario", "niveles-2agario.js")).href);
process.on("exit", () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {} });
if (!A) { console.error("El juego no expuso window.__agario"); process.exit(1); }

// ---------- Jugador automático ----------
function activarPiloto() {
  const pb = A.nuevoBot(0); pb.divListo = Infinity;           // nunca se divide
  let dir = { x: 0, y: 0 }, prox = -1;
  A.piloto(() => {
    const mias = A.celdas();
    if (!mias.length) return { x: 0, y: 0 };
    const t = A.tiempo();
    if (t >= prox) {                                          // piensa cada 0.15–0.3 s, como un bot
      pb.celda = mias.reduce((g, c) => (c.m > g.m ? c : g), mias[0]);
      A.pensar(pb); dir = { x: pb.dx, y: pb.dy };
      prox = t + 0.15 + Math.random() * 0.15;
    }
    return dir;
  });
}
// Una vida del jugador automático: devuelve { pico, seg, murio, tiempos } (tiempos[k] = segundos al llegar a la masa PUNTOS[k]; null si no llegó)
const DT = 0.05;
export function vida(cfg, maxSeg, puntos) {
  A.jugar(cfg, "libre"); activarPiloto();
  const tiempos = puntos.map(() => null);
  let seg = 0;
  while (A.estado() === "jugando" && seg < maxSeg) {
    A.paso(DT); seg += DT;
    const m = A.maxMasa();
    for (let k = 0; k < puntos.length; k++) if (tiempos[k] === null && m >= puntos[k]) tiempos[k] = seg;
  }
  return { pico: A.maxMasa(), seg, murio: A.estado() !== "jugando", tiempos };
}

const cuantil = (a, q) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
const comando = process.argv[2] || "revisar";

if (comando === "calibrar") {
  const vidas = Number(process.argv[3]) || 40, maxSeg = 600;
  const PUNTOS = [50, 75, 100, 150, 200, 300, 400, 600, 800, 1200];
  const extra = process.argv.slice(4), kv = Object.fromEntries(extra.filter((x) => x.includes("=")).map((x) => x.split("=")));   // orbes=30 portales=0
  const nums = extra.filter((x) => !x.includes("=")).map(Number), listado = nums.length ? nums : [1, 2, 3];
  const orbes = kv.orbes != null ? Number(kv.orbes) : 14, portales = kv.portales !== "0";
  console.log("vidas por combinación:", vidas, "· tope", maxSeg, "s por vida");
  for (const d of listado) {
    const base = A.dificultades[d];
    {
      const picos = [], segs = []; const alcanzo = PUNTOS.map(() => []);
      for (let v = 0; v < vidas; v++) {
        const r = vida({ ...base, orbes, portales }, maxSeg, PUNTOS);
        picos.push(r.pico); segs.push(r.seg);
        r.tiempos.forEach((x, k) => { if (x !== null) alcanzo[k].push(x); });
      }
      console.log("dif", d, base.nombre, "bots", base.bots, "orbes", orbes, "portales", portales, "→ cuantiles de masa pico 5/25/50/75/90/95 %:", [0.05, 0.25, 0.5, 0.75, 0.9, 0.95].map((q) => Math.round(cuantil(picos, q))).join(" / "),
        "· vida media", Math.round(segs.reduce((a, b) => a + b, 0) / segs.length), "s");
      console.log("    llegó a", PUNTOS.map((p, k) => p + ": " + Math.round((100 * alcanzo[k].length) / vidas) + " % (mediana " + (alcanzo[k].length ? Math.round(cuantil(alcanzo[k], 0.5)) + " s" : "–") + ")").join(" · "));
    }
  }
}

// ---------- Revisión (comando por defecto) ----------
if (comando === "revisar") {
  let fallas = 0;
  const falla = (m) => { fallas++; console.log("✗", m); };
  const bien = (m) => console.log("✓", m);

  // 1) Mapa y progreso
  A.TOTAL === 3900 ? bien("Mapa: 195 países × 20 niveles = 3 900") : falla("TOTAL debería ser 3 900 y es " + A.TOTAL);
  A.ETAPAS.numPaises === 195 && A.ETAPAS.soloPaises ? bien("Solo países (México primero): " + A.ETAPAS.paises.slice(0, 3).join(" ") + " …") : falla("El mapa no es «solo países» con 195 países");

  // 2) Niveles (todavía pueden no existir: sección 10 de los estándares)
  const NV = N.NIVELES;
  if (!NV.length) console.log("• Niveles: aún no hay (esperado hasta definir mecánicas y metas, sección 10). Se omite la revisión de niveles.");
  else {
    NV.length === A.TOTAL ? bien("Hay " + NV.length + " niveles") : falla("Hay " + NV.length + " niveles y el mapa tiene " + A.TOTAL);
    let malos = 0;
    NV.forEach((x, i) => { if (!(x && [0, 1, 2].includes(x.dif) && x.bots > 0 && x.meta > 0)) { if (malos++ < 5) falla("Nivel " + (i + 1) + " mal formado: " + JSON.stringify(x)); } });
    if (!malos) bien("Todos los niveles tienen dif (0-2), bots y meta");
    const reparto = (a, b) => { const c = [0, 0, 0]; for (let i = a; i < b; i++) c[NV[i].dif]++; return c; };
    const ini = reparto(0, 100), fin = reparto(NV.length - 100, NV.length);
    console.log("• Dificultad primeros 100 (fácil/normal/difícil):", ini.join("/"), "· últimos 100:", fin.join("/"), "(estándar sección 8: 50/40/10 → 25/40/35)");
    if (ini[0] < fin[0]) falla("Los fáciles deberían bajar con el avance");
  }

  // 3) El juego: partidas cortas con el jugador automático en cada dificultad (que no se rompa nada)
  const vidasPorDif = Number(process.argv[3]) || 2, topeSeg = Number(process.argv[4]) || 90;
  const raros = (n) => !Number.isFinite(n);
  for (let d = 0; d < A.dificultades.length; d++) {
    const cfg = A.dificultades[d];
    let ok = true, pico = 0, seg = 0;
    try {
      for (let v = 0; v < vidasPorDif; v++) {
        const r = vida(cfg, topeSeg, []);
        pico = Math.max(pico, r.pico); seg += r.seg;
        if (raros(r.pico)) ok = false;
        for (const c of A.cuerpos()) if (raros(c.x) || raros(c.y) || raros(c.m) || c.m <= 0) ok = false;
        if (A.bots().length !== cfg.bots) ok = false;
      }
    } catch (e) { ok = false; console.log("   error:", e.message); }
    ok ? bien("Dificultad " + d + " " + cfg.nombre + " (" + cfg.bots + " bots): " + vidasPorDif + " vidas, " + Math.round(seg) + " s simulados, masa pico " + Math.round(pico)) : falla("Dificultad " + d + " " + cfg.nombre + " dio números raros o error");
  }

  // 4) Opciones de nivel: sin portales y con otro número de bolas azules
  { A.jugar({ ...A.dificultades[2], orbes: 5, portales: false }, "libre"); activarPiloto(); for (let i = 0; i < 20 * 60 * 3 && A.estado() === "jugando"; i++) A.paso(DT);
    A.orbes().length === 5 && A.portales().length === 0 ? bien("cfg.orbes y cfg.portales funcionan (5 bolas, 0 portales)") : falla("cfg.orbes / cfg.portales no se respetan"); }

  console.log(fallas ? "\nFALLAN " + fallas + " revisiones" : "\nTodo cumple");
  process.exit(fallas ? 1 : 0);
}
