// Ruta: 1slither/verificar-1slither.mjs  (herramienta de desarrollo: NO se sube al service worker)
// Comprueba la lista de niveles de Slither (hoy: un solo nivel). Uso:   node 1slither/verificar-1slither.mjs   (necesita el package.json {"type":"module"})
import { nivelDe, NIVELES, TOTAL, abrev } from "./niveles-1slither.js";

let fallos = 0;
const ok = (c, m) => { console.log((c ? "  ✔ " : "  ✘ ") + m); if (!c) fallos++; };
console.log("Niveles de Slither (" + TOTAL + ")");
ok(TOTAL === NIVELES.length && TOTAL >= 1, "TOTAL = " + TOTAL);
const niv = Array.from({ length: TOTAL }, (_, i) => nivelDe(i + 1));
ok(niv.every((l, i) => JSON.stringify(l) === JSON.stringify(nivelDe(i + 1))), "el nivel n sale igual cada vez");
ok(niv.every((l) => [0, 1, 2].includes(l.dif) && [0, 1, 2].includes(l.mapa)), "dif y mapa válidos (0 a 2)");
ok(niv.every((l) => Number.isInteger(l.meta) && l.meta >= 100), "metas enteras de al menos 100");
ok(niv.every((l) => !l.bots || (Number.isInteger(l.bots) && l.bots >= 1 && l.bots <= 100)), "cantidad de bots entre 1 y 100");
ok(nivelDe(0).n === 1 && nivelDe(TOTAL + 5).n === TOTAL, "números fuera de rango se acotan");
ok(niv[0].meta === 1000 && niv[0].bots === 32, "el nivel 1 es de 1000 puntos con 32 bots");
for (const l of niv) console.log("  nivel " + l.n + ": meta " + l.meta + " (" + abrev(l.meta) + ") · bots " + "FND"[l.dif] + " · mapa " + "PMG"[l.mapa] + " · " + (l.bots || "bots del mapa") + " bots");
console.log(fallos ? "\n✘ " + fallos + " fallo(s)" : "\nTodo cumple.");
process.exit(fallos ? 1 : 0);
