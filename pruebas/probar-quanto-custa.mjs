// Guía «Quanto custa formatar um TCC em 2026» (/guias/quanto-custa-formatar-tcc/): la calculadora del topo.
// Revisa: precios leídos de site.config.json (normal y de lanzamiento), faixa del mercado (R$ 1 a R$ 5 por página),
// orçamento por encima de 60 páginas, el botón, valores raros en el campo, sin errores de consola y sin desborde en 320/390/1280.
// Uso: BASE_URL=http://localhost:3123 node probar-quanto-custa.mjs  (LIVE: BASE_URL=https://estudasimples.com.br)
import fs from "node:fs";
import path from "node:path";
import { lanza, BASE } from "./lib-archivos.mjs";

const RAIZ = path.resolve("..");
const sv = JSON.parse(fs.readFileSync(path.join(RAIZ, "site.config.json"), "utf8")).servico;
const lancOn = sv.lancamento?.ativo === true && sv.lancamento.usadas < sv.lancamento.vagas;
const vig = lancOn ? sv.lancamento.precos : sv.precos;
const URL = BASE + "/guias/quanto-custa-formatar-tcc/";
const falhas = [];
const marca = (c, m) => { console.log(c ? "OK   " : "FALLA", m); if (!c) falhas.push(m); };
const brl = (n) => "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
const norm = (t) => t.replace(/\s+/g, " ").trim();

const b = await lanza();
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 900 });
const erros = [];
p.on("pageerror", (e) => erros.push(e.message));
p.on("console", (m) => { if (m.type() === "error") erros.push(m.text()); });
await p.goto(URL, { waitUntil: "networkidle0" });

const le = () => p.evaluate(() => {
  const t = (id) => document.getElementById(id).textContent;
  return { faixa: t("faixa"), total: t("total"), riscado: document.getElementById("riscado").hidden ? "" : t("riscado"), porPagina: t("porPagina"), leitura: t("leitura"), botao: t("botaoPedir"), href: document.getElementById("botaoPedir").getAttribute("href"), marca: document.getElementById("marca").hidden ? null : document.getElementById("marca").style.left, range: document.getElementById("pagsRange").value, num: document.getElementById("pagsNum").value };
});
const digita = async (v) => {
  await p.focus("#pagsNum");
  await p.keyboard.down("Control"); await p.keyboard.press("KeyA"); await p.keyboard.up("Control");
  await p.keyboard.press("Backspace");
  if (v !== "") await p.type("#pagsNum", v);
};

console.log("== Estado inicial (30 páginas) ==");
let r = await le();
marca(norm(r.faixa) === norm(`${brl(30)} a ${brl(150)}`), `faixa del mercado con 30 páginas: ${r.faixa}`);
marca(norm(r.total).endsWith(norm(brl(vig.ate30))), `precio de hoy hasta 30 páginas: ${r.total}`);
marca(lancOn ? norm(r.riscado).endsWith(norm(brl(sv.precos.ate30))) : r.riscado === "", `precio normal tachado solo con el lanzamiento encendido (${r.riscado || "sin tachado"})`);
marca(r.href === "/pedir-formatacao/?pacote=formatacao" && norm(r.botao).includes(norm(brl(vig.ate30))), `botón «${norm(r.botao)}» → ${r.href}`);

console.log("\n== 45 páginas (segunda faixa) ==");
await digita("45");
r = await le();
marca(norm(r.faixa) === norm(`${brl(45)} a ${brl(225)}`), `faixa con 45 páginas: ${r.faixa}`);
marca(norm(r.total).endsWith(norm(brl(vig.de31a60))), `precio de 31 a 60 páginas: ${r.total}`);
marca(r.range === "45", "la barra sigue al campo (45)");
marca(norm(r.porPagina).includes(norm(brl(Math.round((vig.de31a60 / 45) * 100) / 100))), `precio por página: ${r.porPagina}`);
marca(r.marca !== null && parseFloat(r.marca) > 0 && parseFloat(r.marca) < 100, `marca dentro de la barra (${r.marca})`);

console.log("\n== 10 páginas (trabajo corto) ==");
await digita("10");
r = await le();
marca(/curtos/.test(r.leitura), `explica que en trabajos cortos el precio por página es más alto: ${r.leitura}`);

console.log("\n== 80 páginas (orçamento) ==");
await digita("80");
r = await le();
marca(r.total === "orçamento" && r.riscado === "" && r.marca === null, "más de 60 páginas: «orçamento», sin tachado y sin marca en la barra");
marca(r.href === "/pedir-formatacao/" && /orçamento/.test(r.botao), `botón de orçamento → ${r.href}`);
marca(/combinado/.test(r.leitura), "explica que el precio se combina antes");

console.log("\n== 150 páginas en el campo (la barra se queda en 100) ==");
await digita("150");
r = await le();
marca(r.range === "100" && norm(r.faixa) === norm(`${brl(150)} a ${brl(750)}`), `faixa con 150 páginas: ${r.faixa}; barra en ${r.range}`);

console.log("\n== Valores raros en el campo ==");
await digita("");
r = await le();
marca(r.total === "orçamento", "campo vacío mientras se escribe: mantiene el último resultado");
await p.focus("#pagsRange");
r = await le();
marca(r.num === "150", `al salir del campo vacío vuelve al último número válido (${r.num})`);
await digita("0");
await p.focus("#pagsRange");
r = await le();
marca(Number(r.num) >= 1, `0 no se acepta (${r.num})`);

console.log("\n== La barra con el teclado ==");
await p.evaluate(() => { const r = document.getElementById("pagsRange"); r.value = "30"; r.dispatchEvent(new Event("input", { bubbles: true })); });
await p.focus("#pagsRange");
await p.keyboard.press("ArrowRight");
r = await le();
marca(r.num === "31" && norm(r.total).endsWith(norm(brl(vig.de31a60))), `flecha derecha: 31 páginas → ${r.total}`);

marca(erros.length === 0, `sin errores de consola${erros.length ? ": " + erros[0] : ""}`);

console.log("\n== Sin desborde horizontal ==");
for (const w of [320, 390, 1280]) {
  const q = await b.newPage();
  await q.setViewport({ width: w, height: 800, isMobile: w < 800 });
  await q.goto(URL, { waitUntil: "networkidle0" });
  const ov = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  marca(ov <= 0, `${w}px sin scroll horizontal (${ov})`);
  await q.close();
}

await b.close();
console.log(falhas.length ? `\n${falhas.length} FALLA(S)` : "\nTodo OK");
process.exit(falhas.length ? 1 : 0);
