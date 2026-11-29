// Ruta: 2agario/verificar-2agario.mjs   (SOLO CONSOLA: no se sube al sitio ni va en la lista de archivos sin internet)
// Carga juego-2agario.js SIN navegador (un «document» de mentira) y lo juega con un jugador automático para:
//   node 2agario/verificar-2agario.mjs                 → revisa los 3 900 niveles (reparto, metas, techos) y juega una muestra de niveles
//   node 2agario/verificar-2agario.mjs calibrar [vidas] [dif…]   → mide cuánta masa alcanza el jugador automático (TECHO_MASA de niveles-2agario.js)
//   node 2agario/verificar-2agario.mjs acoso [vidas] [segundos]  → cuánto sobrevive el jugador automático con cada nivel de acoso (TECHO_TIEMPO), por defecto 8 vidas y 300 s
//   node 2agario/verificar-2agario.mjs buscar [vidas] [segundos] → cuántas veces encuentra y se come al bot buscado en cada dificultad, por defecto 8 vidas y 300 s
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
  A.piloto(A.__piloto = () => {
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
// Variante para «buscar»: igual que el jugador automático, pero en cuanto es 30 % más grande que el bot buscado va directo hacia él (lo que haría una persona)
function activarCazador() {
  activarPiloto();
  const normal = A.__piloto;
  A.piloto(() => {
    const mias = A.celdas(), b = A.buscado();
    if (mias.length && b && b.celda && !b.celda.muerto) {
      const g = mias.reduce((q, c) => (c.m > q.m ? c : q), mias[0]);
      if (g.m > b.celda.m * 1.3) { const dx = b.celda.x - g.x, dy = b.celda.y - g.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; }
    }
    return normal();
  });
}
// Una vida del jugador automático: devuelve { pico, seg, murio, tiempos } (tiempos[k] = segundos al llegar a la masa PUNTOS[k]; null si no llegó)
const DT = 0.05;
export function vida(cfg, maxSeg, puntos, cazador) {
  A.jugar(cfg, "libre"); cazador ? activarCazador() : activarPiloto();
  const tiempos = puntos.map(() => null);
  let seg = 0;
  while (A.estado() === "jugando" && seg < maxSeg) {
    A.paso(DT); seg += DT;
    const m = A.maxMasa();
    for (let k = 0; k < puntos.length; k++) if (tiempos[k] === null && m >= puntos[k]) tiempos[k] = seg;
  }
  return { pico: A.maxMasa(), seg, murio: A.estado() !== "jugando", tiempos, hallado: A.hallado() };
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

if (comando === "acoso" || comando === "buscar") {
  const vidas = Number(process.argv[3]) || 8, maxSeg = Number(process.argv[4]) || 300;
  const lista = comando === "acoso" ? A.LISTAS.tiempo : A.LISTAS.buscar, tipo = comando === "acoso" ? "tiempo" : "buscar";
  console.log(comando === "acoso" ? "Acoso: el jugador automático sobrevive hasta que lo comen (tope " + maxSeg + " s)" : "Buscar: el jugador automático intenta comerse al bot buscado (tope " + maxSeg + " s)", "· vidas por nivel:", vidas);
  lista.forEach((d, i) => {
    const segs = [], halladas = [];
    for (let v = 0; v < vidas; v++) {
      const r = vida({ ...d, tipo }, maxSeg, [], tipo === "buscar");   // en «buscar» juega el cazador (va directo al buscado cuando es más grande)
      segs.push(r.seg); if (r.hallado) halladas.push(r.seg);
    }
    if (tipo === "tiempo") console.log("  ", i, d.emoji, d.nombre, "(" + d.bots + " bots): mediana", Math.round(cuantil(segs, 0.5)), "s · llegan a 60 s:", segs.filter((x) => x >= 60).length + "/" + vidas, "· a 120 s:", segs.filter((x) => x >= 120).length + "/" + vidas, "· a 240 s:", segs.filter((x) => x >= 240).length + "/" + vidas, "· TECHO_TIEMPO =", N.TECHO_TIEMPO[i]);
    else console.log("  ", i, d.emoji, d.nombre, "(" + d.bots + " bots, buscado de " + d.masaObj + "): lo encontró", halladas.length + "/" + vidas, halladas.length ? "· mediana " + Math.round(cuantil(halladas, 0.5)) + " s" : "");
  });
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
    NV.forEach((x, i) => {
      const ok = x && ["masa", "tiempo", "buscar"].includes(x.tipo) && [0, 1, 2].includes(x.dif) && (x.tipo === "buscar" ? x.meta === 0 : x.meta > 0) && x.tema >= 0 && x.tema < N.TEMAS.length && Number.isFinite(x.obj);
      if (!ok) { if (malos++ < 5) falla("Nivel " + (i + 1) + " mal formado: " + JSON.stringify(x)); }
    });
    if (!malos) bien("Todos los niveles tienen tipo (masa/tiempo/buscar), dif (0-2), meta (0 solo en «buscar»), tema y obj");
    // Reparto de tipos por país: 20 · 16+4 · 14+4+2 · 12+5+3, y el primer nivel de cada país es de masa
    const porTipo = (e) => { const c = { masa: 0, tiempo: 0, buscar: 0 }; for (let i = e * 20; i < e * 20 + 20; i++) c[NV[i].tipo]++; return c; };
    const esperado = (e) => (e === 0 ? [20, 0, 0] : e === 1 ? [16, 4, 0] : e === 2 ? [14, 4, 2] : [12, 5, 3]);
    let malTipos = 0, malPrimero = 0;
    for (let e = 0; e < 195; e++) { const c = porTipo(e), x = esperado(e); if (c.masa !== x[0] || c.tiempo !== x[1] || c.buscar !== x[2]) malTipos++; if (NV[e * 20].tipo !== "masa") malPrimero++; }
    malTipos ? falla(malTipos + " países con un reparto de tipos distinto al del estándar") : bien("Reparto de tipos por país correcto");
    malPrimero ? falla(malPrimero + " países no empiezan con un nivel de masa") : bien("El primer nivel de cada país es de masa");
    NV.slice(0, 20).every((x) => x.dif === 0) ? bien("México: 20 niveles Fáciles") : falla("México debería ser todo Fácil");
    // Metas dentro de su techo
    const sobre = NV.filter((x) => (x.tipo === "masa" && x.meta > N.TECHO_MASA[x.dif]) || (x.tipo === "tiempo" && x.meta > N.TECHO_TIEMPO[x.dif])).length;
    sobre ? falla(sobre + " niveles pasan del techo de su dificultad") : bien("Ninguna meta pasa del techo de su dificultad");
    // Estrellas: de 1 a 6 y mejor desempeño = igual o más estrellas
    const estOk = NV.slice(0, 400).every((x) => { const e = (a) => N.escalonDe(x, a); return [e({ seg: 1e6, masa: 0 }), e({ seg: 1, masa: 1e6 })].every((v) => v >= 1 && v <= 6) && e({ seg: 1, masa: 1e6 }) >= e({ seg: 1e6, masa: 0 }); });
    estOk ? bien("escalonDe da de 1 a 6 estrellas y mejora con el desempeño") : falla("escalonDe da estrellas fuera de 1-6 o no mejora");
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

  // 3b) Tipos «tiempo» (3 acosos) y «buscar» (3 dificultades) con el jugador automático
  for (const [tipo, lista] of [["tiempo", A.LISTAS.tiempo], ["buscar", A.LISTAS.buscar]]) lista.forEach((d, i) => {
    let ok = true, seg = 0;
    try {
      for (let v = 0; v < vidasPorDif; v++) {
        const r = vida({ ...d, tipo }, topeSeg, []); seg += r.seg;
        if (raros(r.pico)) ok = false;
        for (const c of A.cuerpos()) if (raros(c.x) || raros(c.y) || raros(c.m) || c.m <= 0) ok = false;
        if (A.bots().length !== d.bots) ok = false;
      }
    } catch (e) { ok = false; console.log("   error:", e.message); }
    ok ? bien("Tipo " + tipo + " · " + d.emoji + " " + d.nombre + " (" + d.bots + " bots): " + vidasPorDif + " vidas, " + Math.round(seg) + " s simulados") : falla("Tipo " + tipo + " · " + d.nombre + " dio números raros o un número de bots distinto");
  });

  // 3c) Personalidad de los bots: el reparto de rasgos sale como dicen las constantes PROB_* (muestra de ~1 800 bots)
  {
    const cuenta = { acosador: 0, elusivo: 0, impulsivo: 0, comilon: 0, ninguno: 0 };
    for (let w = 0; w < 40; w++) { A.jugar({ ...A.dificultades[2], orbes: 5, portales: false }, "libre"); for (const b of A.bots()) cuenta[b.rasgo || "ninguno"]++; }
    const tot = Object.values(cuenta).reduce((a, b) => a + b, 0), pct = (k) => cuenta[k] / tot;
    const esp = A.PROB;
    const mal = Object.keys(esp).filter((k) => Math.abs(pct(k) - esp[k]) > 0.04);
    mal.length ? falla("Rasgos fuera de lo esperado: " + mal.map((k) => k + " " + Math.round(100 * pct(k)) + " % (esperado " + Math.round(100 * esp[k]) + " %)").join(", ")) : bien("Rasgos: " + Object.keys(cuenta).map((k) => k + " " + Math.round(100 * pct(k)) + " %").join(" · "));
  }

  // 3d) Cada rasgo, por separado, mueve al bot como debe (se fuerza el rasgo en todos los bots y se juegan 30 s)
  for (const rasgo of ["acosador", "elusivo", "impulsivo", "comilon"]) {
    let ok = true, divisiones = 0;
    try {
      A.jugar({ ...A.dificultades[2], orbes: 5, portales: false }, "libre"); activarPiloto();
      for (const b of A.bots()) b.rasgo = rasgo;
      for (let i = 0; i < 20 * 60 && A.estado() === "jugando"; i++) {
        A.paso(DT);
        for (const b of A.bots()) if (b.rasgo !== rasgo && b.celda) b.rasgo = rasgo;   // los que reaparecen vuelven a sortear: se les fuerza otra vez
        for (const b of A.bots()) if (b.dividido) divisiones++;
      }
      for (const c of A.cuerpos()) if (raros(c.x) || raros(c.y) || raros(c.m)) ok = false;
      if (rasgo === "acosador") { const con = A.bots().filter((b) => b.acoso).length; if (con === 0) { ok = false; console.log("   ningún acosador eligió a quién seguir"); } }
      if (rasgo === "impulsivo" && divisiones === 0) { ok = false; console.log("   ningún impulsivo se dividió en 60 s"); }
    } catch (e) { ok = false; console.log("   error:", e.message); }
    ok ? bien("Rasgo «" + rasgo + "» funciona (60 s con todos los bots así)") : falla("Rasgo «" + rasgo + "» no se comporta como debe");
  }

  // 3e) El bot buscado: existe, tiene nombre propio, mantiene su masa y huye de quien es más grande que la mitad de la suya
  {
    let ok = true;
    const d = A.LISTAS.buscar[1];
    A.jugar({ ...d, tipo: "buscar", obj: 7, orbes: 5, portales: false }, "libre"); activarPiloto();
    const b = A.buscado();
    if (!b || !b.buscado || !b.celda) { falla("No hay bot buscado en una partida de buscar"); ok = false; }
    else {
      if (b.nombre !== A.NOMBRES_BUSCADOS[7 % A.NOMBRES_BUSCADOS.length]) { ok = false; falla("El buscado no tiene el nombre que elige «obj»"); }
      if (Math.abs(b.celda.m - d.masaObj) > 0.5) { ok = false; falla("El buscado no nace con su masa (" + b.celda.m + " ≠ " + d.masaObj + ")"); }
      for (let i = 0; i < 20 * 30 && A.estado() === "jugando"; i++) A.paso(DT);
      if (b.celda && Math.abs(b.celda.m - d.masaObj) > d.masaObj * 0.5) { ok = false; falla("El buscado cambió mucho de masa: " + Math.round(b.celda.m)); }
      if (b.rasgo) { ok = false; falla("El buscado no debe tener rasgos"); }
    }
    if (ok) bien("Bot buscado: «" + (b && b.nombre) + "», masa " + d.masaObj + " fija, sin rasgos");
  }

  // 3f) Se gana un nivel de cada tipo con la ruta REAL (terminarNivel guarda el nivel y abre el mapa): el jugador automático lo intenta varias veces.
  //     Masa y tiempo se exigen (al menos una victoria en 6 intentos); buscar solo se informa (el automático no sabe perseguir bien a un bot que huye).
  for (const tipo of ["masa", "tiempo", "buscar"]) {
    const L = N.NIVELES.find((x) => x.tipo === tipo && x.dif === 0 && x.n < 400) || N.NIVELES.find((x) => x.tipo === tipo);
    let gano = 0, intentos = tipo === "buscar" ? 3 : 6;
    for (let k = 0; k < intentos && !gano; k++) {
      const antes = A.hechos();
      A.jugar({ ...A.cfgDeNivel(L), meta: L.meta, nivel: L.n - 1 }, "nivel"); activarPiloto();
      for (let i = 0; i < 20 * 330 && A.estado() === "jugando"; i++) A.paso(DT);
      if (A.estado() === "inicio" || A.hechos() > antes) gano++;            // al ganar, terminarNivel abre el mapa y el juego queda en «inicio»
    }
    const etq = "Nivel " + L.n + " de " + tipo + " (" + (tipo === "masa" ? "meta " + L.meta : tipo === "tiempo" ? L.meta + " s" : "buscar") + ", dif " + L.dif + ")";
    if (gano) bien(etq + ": se gana (terminarNivel se ejecutó)");
    else if (tipo === "buscar") console.log("• " + etq + ": el jugador automático no lo ganó en " + intentos + " intentos (esperado: no sabe perseguir; mira «buscar» abajo)");
    else falla(etq + ": el jugador automático no lo ganó en " + intentos + " intentos");
  }

  // 4) Opciones de nivel: sin portales y con otro número de bolas azules
  { A.jugar({ ...A.dificultades[2], orbes: 5, portales: false }, "libre"); activarPiloto(); for (let i = 0; i < 20 * 60 * 3 && A.estado() === "jugando"; i++) A.paso(DT);
    A.orbes().length === 5 && A.portales().length === 0 ? bien("cfg.orbes y cfg.portales funcionan (5 bolas, 0 portales)") : falla("cfg.orbes / cfg.portales no se respetan"); }

  console.log(fallas ? "\nFALLAN " + fallas + " revisiones" : "\nTodo cumple");
  process.exit(fallas ? 1 : 0);
}
