// Capturas de la caja del servicio en las guías de TCC (junta del 30/11/2026), en celular y computador.
// Uso: con el sitio servido en BASE_URL (por ejemplo PORT=3123 node serve.mjs), node capturas-convite-guias.mjs [carpeta]
import puppeteer from "puppeteer-core";
import fs from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3123";
const SALIDA = process.argv[2] || "capturas-convite";
fs.mkdirSync(SALIDA, { recursive: true });
const GUIAS = ["slides-abnt", "normas-abnt", "resumo-abnt"];
const TAMANOS = [{ nombre: "celular", width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, { nombre: "computador", width: 1280, height: 900 }];

const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new" });
let fallas = 0;
try {
  for (const t of TAMANOS) {
    for (const g of GUIAS) {
      const p = await b.newPage();
      await p.setViewport(t);
      await p.goto(`${BASE}/guias/${g}/`, { waitUntil: "networkidle0" });
      const caja = await p.$(".convite-guia");
      if (!caja) { console.log(`FALLA ${t.nombre} ${g}: no hay caja`); fallas++; await p.close(); continue; }
      const info = await p.evaluate(() => {
        const c = document.querySelector(".convite-guia");
        return { scroll: document.documentElement.scrollWidth > innerWidth, botones: [...c.querySelectorAll("a")].map((a) => Math.round(a.getBoundingClientRect().height)), alto: Math.round(c.getBoundingClientRect().height) };
      });
      if (info.scroll) { console.log(`FALLA ${t.nombre} ${g}: scroll horizontal`); fallas++; }
      if (info.botones.some((h) => h < 44)) { console.log(`FALLA ${t.nombre} ${g}: botón de menos de 44px`); fallas++; }
      await caja.screenshot({ path: `${SALIDA}/${g}-${t.nombre}.png` });
      console.log(`OK    ${t.nombre} ${g}: caja de ${info.alto}px, botones ${info.botones.join("/")}px, sin scroll horizontal`);
      await p.close();
    }
  }
} finally {
  await b.close();
}
console.log(fallas ? `${fallas} FALLA(S)` : "Todo OK");
process.exit(fallas ? 1 : 0);
