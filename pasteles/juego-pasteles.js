// Ruta: pasteles/juego-pasteles.js
// Pasteles en la banda: toca las piezas que pasan por la banda en el MISMO ORDEN del pedido (de abajo hacia arriba).
// Pieza equivocada = pierdes un corazón; si se acaba el tiempo del pedido, también. 30 niveles.
// Para cambiar formas o colores edita FORMAS, COLORES y la función trazo().
import { encolarPuntos } from "../compartido/cola-puntos.js";

const CLAVE = "pasteles_progreso_v1", JUEGO = "pasteles", NIV = 30, W = 640, H = 480, BANDA_Y = 250, R = 28;
const FORMAS = ["Círculo", "Cuadro", "Corazón", "Estrella", "Flor", "Triángulo", "Hexágono", "Rombo"];
// [nombre, color principal, color oscuro]
const COLORES = [
  ["Rosa", "#ff7eb6", "#c2457f"], ["Azul", "#4aa8ff", "#1f6bbf"], ["Amarillo", "#ffd93b", "#c79a00"], ["Verde", "#5fd35f", "#2c8f2c"],
  ["Morado", "#b075ff", "#6f3dbd"], ["Naranja", "#ff9a3c", "#c25f00"], ["Rojo", "#ff5252", "#b01f1f"], ["Turquesa", "#3fd9c8", "#16897d"],
];

const cv = document.getElementById("lienzo"), ctx = cv.getContext("2d"), velo = document.getElementById("velo");
const $ = (id) => document.getElementById(id);

// ----- Progreso (local primero; se sincroniza con la cuenta si hay sesión) -----
// Objeto plano de números: { nivel, record, e1, e2... (estrellas) } → se une con unirMaximos
let prog = cargar(), nube = null;
function cargar() {
  try { const o = JSON.parse(localStorage.getItem(CLAVE)); return o && typeof o === "object" ? { nivel: 1, ...o } : { nivel: 1 }; }
  catch (e) { return { nivel: 1 }; }
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(prog)); } catch (e) {}
  if (nube) nube.guardado();
}
import("../compartido/progreso.js").then((m) => {
  nube = m.conectar(JUEGO, {
    clave: CLAVE, fusionar: m.unirMaximos,
    alCambiar: (u) => { prog = { nivel: 1, ...u }; if (fase === "menu") menu(); },
  });
}).catch(() => {});

// ----- Sonido sencillo -----
let ac = null;
function sonido(f, d = 0.12, tipo = "sine") {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d);
  } catch (e) {}
}

// ----- Estado -----
let fase = "menu", nivel = 1, vidas = 3, pts = 0, volcados = 0, hechos = 0, meta = 5;
let orden = [], pila = [], tiempo = 0, tmax = 1, piezas = [], gap = 100, sinNec = 0, off = 0, sacudida = 0, parts = [], textos = [], reloj = 0;

const params = (l) => ({
  formas: Math.min(8, 2 + Math.floor((l - 1) / 3)),
  colores: Math.min(8, 2 + Math.floor((l - 1) / 3)),
  capas: Math.min(5, 2 + Math.floor((l - 1) / 7)),
  meta: Math.min(12, 4 + Math.floor(l / 3)),
  vel: Math.min(150, 60 + l * 3),
});
const alAzar = (n) => Math.floor(Math.random() * n);

function nuevoPedido() {
  const p = params(nivel);
  orden = Array.from({ length: p.capas }, () => ({ f: alAzar(p.formas), c: alAzar(p.colores) }));
  pila = [];
  tmax = tiempo = 8 + p.capas * 6 - Math.min(nivel * 0.15, 4);
  hud();
}

function iniciar(l) {
  nivel = l; vidas = 3; pts = 0; volcados = 0; hechos = 0; meta = params(l).meta;
  piezas = []; parts = []; textos = []; sinNec = 0; gap = 60;
  nuevoPedido();
  velo.hidden = true; fase = "jugando"; hud();
}

function volcar() { // manda los puntos nuevos a la cola (se envían al perfil cuando hay sesión e internet)
  const n = pts - volcados;
  if (n > 0) { encolarPuntos(JUEGO, n); volcados = pts; }
}

function hud() {
  $("chNivel").textContent = "Nivel " + nivel;
  $("chPts").textContent = pts + " pts";
  $("chPed").textContent = fase === "jugando" ? "Pedido " + Math.min(hechos + 1, meta) + "/" + meta : "";
  $("chVidas").textContent = fase === "jugando" ? "❤".repeat(Math.max(vidas, 0)) + "🖤".repeat(Math.max(3 - vidas, 0)) : "";
}

function fallar(txt) {
  vidas--; sacudida = 0.3; sonido(150, 0.25, "sawtooth");
  textos.push({ x: W / 2, y: 175, t: txt, vida: 1.1, c: "#ff6b6b" });
  hud();
  if (vidas <= 0) terminar(false);
}

function terminar(gano) {
  fase = "fin"; volcar();
  if (pts > (prog.record || 0)) prog.record = pts;
  let estrellas = 0;
  if (gano) {
    estrellas = vidas >= 3 ? 3 : vidas === 2 ? 2 : 1;
    prog["e" + nivel] = Math.max(prog["e" + nivel] || 0, estrellas);
    prog.nivel = Math.max(prog.nivel || 1, Math.min(nivel + 1, NIV));
    sonido(660, 0.15); setTimeout(() => sonido(880, 0.25), 150);
  }
  guardar(); hud();
  const sig = gano && nivel < NIV;
  velo.hidden = false;
  velo.innerHTML = `<h2>${gano ? "¡Nivel " + nivel + " completo!" : "¡Se acabaron los corazones!"}</h2>
    <p>${gano ? "★".repeat(estrellas) + "☆".repeat(3 - estrellas) + " · " : ""}${pts} puntos · récord ${prog.record || 0}</p>
    <div class="fila">${sig ? '<button class="b3d txt b-verde" data-acc="sig">Siguiente</button>' : ""}
    <button class="b3d txt b-azul" data-acc="rep">${gano ? "Repetir" : "Reintentar"}</button>
    <button class="b3d txt b-gris" data-acc="menu">Niveles</button></div>`;
}

function menu() {
  fase = "menu"; piezas = []; hud();
  let b = "";
  for (let i = 1; i <= NIV; i++) {
    const ok = i <= (prog.nivel || 1), e = prog["e" + i] || 0;
    b += `<button class="b3d txt ${ok ? "b-rosa" : "b-gris"}" data-lv="${i}" ${ok ? "" : "disabled"}>${i}<small>${"★".repeat(e)}</small></button>`;
  }
  velo.hidden = false;
  velo.innerHTML = `<h2>🎂 Pasteles en la banda</h2>
    <p>Toca las piezas de la banda en el orden del pedido (de abajo hacia arriba). Si tocas una equivocada o se acaba el tiempo, pierdes un corazón.</p>
    <div class="nivs">${b}</div>`;
}

velo.addEventListener("click", (e) => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.lv) iniciar(Number(t.dataset.lv));
  else if (t.dataset.acc === "sig") iniciar(nivel + 1);
  else if (t.dataset.acc === "rep") iniciar(nivel);
  else if (t.dataset.acc === "menu") menu();
});

// Guarda los puntos si se sale a medias
const alSalir = () => { if (fase === "jugando") volcar(); };
addEventListener("pagehide", alSalir);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") alSalir(); });

// ----- Entrada -----
cv.addEventListener("pointerdown", (e) => {
  if (fase !== "jugando") return;
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  const x = ((e.clientX - r.left) * W) / r.width, y = ((e.clientY - r.top) * H) / r.height;
  let mejor = -1, md = R * 1.4;
  piezas.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < md) { md = d; mejor = i; } });
  if (mejor < 0) return;
  const p = piezas.splice(mejor, 1)[0], need = orden[pila.length];
  if (p.f === need.f && p.c === need.c) {
    pila.push(p); pts += 5; sonido(520 + pila.length * 90, 0.12);
    chispas(p.x, p.y, COLORES[p.c][1]);
    if (pila.length === orden.length) { // pedido completo
      const bono = orden.length * 5 + Math.floor(tiempo);
      pts += bono; hechos++; sonido(880, 0.2, "triangle");
      textos.push({ x: W / 2, y: 330, t: "¡Pedido listo! +" + bono, vida: 1.3, c: "#ffe27a" });
      if (hechos >= meta) { hud(); terminar(true); return; }
      nuevoPedido();
    }
    hud();
  } else {
    chispas(p.x, p.y, "#888"); fallar("¡Pieza equivocada!");
  }
});
function chispas(x, y, c) {
  for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, v = 60 + Math.random() * 120; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0.6, c }); }
}

// ----- Actualización -----
function actualizar(dt) {
  reloj += dt; sacudida = Math.max(0, sacudida - dt);
  parts.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vida -= dt; });
  parts = parts.filter((p) => p.vida > 0);
  textos.forEach((t) => { t.y -= 22 * dt; t.vida -= dt; });
  textos = textos.filter((t) => t.vida > 0);
  if (fase !== "jugando") { off = (off + 40 * dt) % 40; return; }
  const v = params(nivel).vel;
  off = (off + v * dt) % 40;
  piezas.forEach((p) => (p.x += v * dt));
  piezas = piezas.filter((p) => p.x < W + 40);
  // Aparece una pieza nueva cuando hay espacio. A menudo es justo la que hace falta, para que el pedido siempre se pueda armar.
  if (!piezas.length || Math.min(...piezas.map((p) => p.x)) > gap) {
    const pr = params(nivel), need = orden[pila.length];
    const quiere = sinNec >= 4 || Math.random() < 0.28;
    let n;
    if (quiere && need) { n = { f: need.f, c: need.c }; sinNec = 0; }
    else { n = { f: alAzar(pr.formas), c: alAzar(pr.colores) }; sinNec = need && n.f === need.f && n.c === need.c ? 0 : sinNec + 1; }
    piezas.push({ ...n, x: -40, y: BANDA_Y });
    gap = 85 + Math.random() * 50;
  }
  tiempo -= dt;
  if (tiempo <= 0) { fallar("¡Se acabó el tiempo!"); if (fase === "jugando") nuevoPedido(); }
}

// ----- Dibujo -----
function trazo(f, x, y, r) {
  ctx.beginPath();
  switch (f) {
    case 0: ctx.arc(x, y, r, 0, 6.2832); break;
    case 1: { const s = r * 0.92, k = 7; ctx.moveTo(x - s + k, y - s); ctx.arcTo(x + s, y - s, x + s, y + s, k); ctx.arcTo(x + s, y + s, x - s, y + s, k); ctx.arcTo(x - s, y + s, x - s, y - s, k); ctx.arcTo(x - s, y - s, x + s, y - s, k); break; }
    case 2: ctx.moveTo(x, y + r * 0.95); ctx.bezierCurveTo(x + r * 1.4, y + r * 0.15, x + r * 0.95, y - r * 0.95, x, y - r * 0.3); ctx.bezierCurveTo(x - r * 0.95, y - r * 0.95, x - r * 1.4, y + r * 0.15, x, y + r * 0.95); break;
    case 3: for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.5 : r * 1.12; ctx[i ? "lineTo" : "moveTo"](x + Math.cos(a) * d, y + Math.sin(a) * d); } break;
    case 4: for (let i = 0; i <= 48; i++) { const a = (i * Math.PI * 2) / 48, d = r * (0.86 + 0.16 * Math.cos(8 * a)); ctx[i ? "lineTo" : "moveTo"](x + Math.cos(a) * d, y + Math.sin(a) * d); } break;
    case 5: ctx.moveTo(x, y - r * 1.05); ctx.lineTo(x + r * 1.05, y + r * 0.8); ctx.lineTo(x - r * 1.05, y + r * 0.8); break;
    case 6: for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; ctx[i ? "lineTo" : "moveTo"](x + Math.cos(a) * r, y + Math.sin(a) * r); } break;
    case 7: ctx.moveTo(x, y - r * 1.15); ctx.lineTo(x + r * 0.85, y); ctx.lineTo(x, y + r * 1.15); ctx.lineTo(x - r * 0.85, y); break;
  }
  ctx.closePath();
}
function pieza(f, c, x, y, r) { // vista de arriba, con glaseado
  const col = COLORES[c];
  ctx.lineJoin = "round"; ctx.lineWidth = 3;
  trazo(f, x, y + 3, r); ctx.fillStyle = col[2]; ctx.fill();
  trazo(f, x, y, r); ctx.fillStyle = col[1]; ctx.fill(); ctx.strokeStyle = col[2]; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.17, 0, 6.2832); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.75)"; for (const [a, b] of [[0.25, 0.1], [-0.1, 0.35], [0.1, -0.2]]) { ctx.beginPath(); ctx.arc(x + r * a, y + r * b, r * 0.07, 0, 6.2832); ctx.fill(); }
}
function capa(f, c, x, y, r) { // piso del pastel (aplastado y con grosor)
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.5);
  ctx.fillStyle = COLORES[c][2];
  for (let k = 16; k >= 1; k -= 3) { trazo(f, 0, k, r); ctx.fill(); }
  pieza(f, c, 0, 0, r);
  ctx.restore();
}
function rect(x, y, w, h, rad, fill) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, rad) : ctx.rect(x, y, w, h); ctx.fillStyle = fill; ctx.fill(); }

function dibujar() {
  ctx.save();
  if (sacudida > 0) ctx.translate(Math.sin(reloj * 80) * 5, 0);
  // fondo
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#fff1f6"); g.addColorStop(1, "#ffd6e6");
  ctx.fillStyle = g; ctx.fillRect(-10, 0, W + 20, H);
  ctx.fillStyle = "rgba(255,255,255,.55)"; for (let i = 0; i < 8; i++) ctx.fillRect(i * 90 - 10, 0, 45, H);
  // banda
  rect(0, BANDA_Y - 44, W, 88, 0, "#4a3a52");
  ctx.fillStyle = "#6b5875"; for (let x = -40 + off; x < W; x += 40) ctx.fillRect(x, BANDA_Y + 36, 20, 6);
  ctx.fillStyle = "#2f2436"; ctx.fillRect(0, BANDA_Y - 48, W, 6); ctx.fillRect(0, BANDA_Y + 42, W, 6);
  piezas.forEach((p) => pieza(p.f, p.c, p.x, p.y, R));

  if (fase === "jugando") {
    // pedido
    rect(70, 56, W - 140, 90, 18, "rgba(255,255,255,.92)");
    ctx.strokeStyle = "#ff9ec6"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#7a3a5a"; ctx.font = "bold 14px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Pedido (de abajo hacia arriba)", W / 2, 76);
    const n = orden.length, sep = 56, x0 = W / 2 - ((n - 1) * sep) / 2;
    orden.forEach((o, i) => {
      const x = x0 + i * sep, hecho = i < pila.length;
      ctx.globalAlpha = hecho ? 0.3 : 1;
      pieza(o.f, o.c, x, 105, 18);
      ctx.globalAlpha = 1;
      if (hecho) { ctx.fillStyle = "#2c8f2c"; ctx.font = "bold 22px system-ui"; ctx.fillText("✓", x, 113); }
      else if (i === pila.length) { ctx.strokeStyle = "#ff4f93"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, 105, 25 + Math.sin(reloj * 8) * 2, 0, 6.2832); ctx.stroke(); }
    });
    // tiempo
    const f = Math.max(0, tiempo / tmax);
    rect(90, 130, W - 180, 8, 4, "#e6d3dc");
    rect(90, 130, (W - 180) * f, 8, 4, f > 0.3 ? "#5fd35f" : "#ff5252");
    // plato y pastel
    ctx.fillStyle = "#d9dde3"; ctx.beginPath(); ctx.ellipse(W / 2, 440, 100, 20, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(W / 2, 436, 96, 17, 0, 0, 6.2832); ctx.fill();
    pila.forEach((p, i) => capa(p.f, p.c, W / 2, 428 - i * 20, 44 - i * 3));
    ctx.fillStyle = "#7a3a5a"; ctx.font = "bold 13px system-ui"; ctx.textAlign = "center";
    const need = orden[pila.length];
    if (need) ctx.fillText("Busca: " + FORMAS[need.f] + " " + COLORES[need.c][0].toLowerCase(), W / 2, 470);
  }
  // partículas y textos
  parts.forEach((p) => { ctx.globalAlpha = Math.max(0, p.vida * 1.6); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 6.2832); ctx.fill(); });
  ctx.globalAlpha = 1;
  textos.forEach((t) => { ctx.globalAlpha = Math.min(1, t.vida * 2); ctx.fillStyle = t.c; ctx.strokeStyle = "#3a1d3a"; ctx.lineWidth = 4; ctx.font = "bold 22px system-ui"; ctx.textAlign = "center"; ctx.strokeText(t.t, t.x, t.y); ctx.fillText(t.t, t.x, t.y); });
  ctx.globalAlpha = 1;
  ctx.restore();
}

let ultimo = performance.now();
function bucle(t) {
  const dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t;
  actualizar(dt); dibujar();
  requestAnimationFrame(bucle);
}
menu();
requestAnimationFrame(bucle);
