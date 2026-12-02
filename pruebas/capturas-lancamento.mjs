// Capturas del precio de lanzamiento (página del servicio, formulario de pedido, portada y caja de las guías), en celular y computador.
// Uso (desde pruebas/, con el sitio servido): BASE_URL=http://localhost:3123 node capturas-lancamento.mjs <carpeta de salida>
import puppeteer from "puppeteer-core";
import fs from "node:fs";
const BASE = process.env.BASE_URL || "http://localhost:3000";
const OUT = process.argv[2] || "resultados/lancamento";
fs.mkdirSync(OUT, { recursive: true });
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new" });
const VISTAS = [["celular", { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ["computador", { width: 1280, height: 900 }]];
const TROZOS = [
  ["servico-hero", "/formatacao-abnt-tcc/", ".hero"],
  ["servico-precos", "/formatacao-abnt-tcc/", "#prazo-e-precos"],
  ["pedir", "/pedir-formatacao/", "#formPedido"],
  ["portada", "/", "#servico-formatacao"],
  ["guia", "/guias/como-fazer-tcc/", ".convite-guia"],
];
for (const [vista, vp] of VISTAS) {
  for (const [nombre, url, sel] of TROZOS) {
    const p = await b.newPage();
    await p.setViewport(vp);
    await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await p.goto(BASE + url, { waitUntil: "networkidle0" });
    await p.addStyleTag({ content: ".revelar{opacity:1!important;transform:none!important}.barra-whatsapp,.barra-kit{display:none!important}" });
    const el = await p.$(sel);
    if (!el) { console.log("FALTA", vista, nombre, sel); await p.close(); continue; }
    await el.scrollIntoView();
    await new Promise((r) => setTimeout(r, 300));
    await el.screenshot({ path: `${OUT}/${nombre}-${vista}.png` });
    const desborde = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    console.log("ok", vista, nombre, desborde > 0 ? `DESBORDE ${desborde}px` : "");
    await p.close();
  }
}
await b.close();
