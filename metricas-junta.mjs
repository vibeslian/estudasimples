// Números del contador propio para la junta semanal (solo lectura de la base D1, no cambia nada).
// Uso (desde la carpeta del proyecto): node metricas-junta.mjs        → últimos 7 días contra los 7 anteriores
//                                      node metricas-junta.mjs 28     → últimos 28 días contra los 28 anteriores
// Las visitas, el origen, el aparato, la segunda página y el tiempo se cuentan desde el 5/12/2026; las vistas, desde el 16/11/2026.
import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const DIAS = Math.min(Math.max(parseInt(process.argv[2] || "7", 10) || 7, 1), 90);
const NPX = process.platform === "win32" ? "npx.cmd" : "npx";

// Día en horario de Brasília (UTC-3), igual que el contador.
const dia = (ms) => new Date(ms - 3 * 3600 * 1000).toISOString().slice(0, 10);
const hoy = Date.now();
const fim = dia(hoy - 86400 * 1000); // hasta ayer: el día de hoy todavía está incompleto
const ini = dia(hoy - DIAS * 86400 * 1000);
const iniAnt = dia(hoy - 2 * DIAS * 86400 * 1000);
const fimAnt = dia(hoy - (DIAS + 1) * 86400 * 1000);

function consulta(sql) {
  if (/"/.test(sql)) throw new Error("La consulta no puede llevar comillas dobles.");
  const salida = execSync(`${NPX} wrangler d1 execute estudasimples-pedidos --remote --json --command "${sql}"`, {
    cwd: path.join(RAIZ, "pedidos"), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  });
  const json = JSON.parse(salida.slice(salida.indexOf("[")));
  return json[0].results;
}

const porEvento = (desde, hasta) => Object.fromEntries(
  consulta(`SELECT evento, SUM(n) AS n FROM metricas WHERE dia BETWEEN '${desde}' AND '${hasta}' GROUP BY evento`).map((r) => [r.evento, r.n]),
);
const top = (evento, desde, hasta, limite = 10) =>
  consulta(`SELECT pagina, SUM(n) AS n FROM metricas WHERE evento = '${evento}' AND dia BETWEEN '${desde}' AND '${hasta}' GROUP BY pagina ORDER BY n DESC LIMIT ${limite}`);

const FUENTES = [["fonte-google", "Google"], ["fonte-ia", "IAs (ChatGPT, Gemini, Perplexity, Copilot…)"], ["fonte-buscador", "Otros buscadores (Bing, DuckDuckGo…)"], ["fonte-rede", "Redes sociales"], ["fonte-outro", "Otros sitios"], ["fonte-direto", "Directo (sin página anterior)"]];
const TIEMPOS = [["tempo-0-10s", "menos de 10 s", 5], ["tempo-10-30s", "10 a 30 s", 20], ["tempo-30-60s", "30 a 60 s", 45], ["tempo-1-3min", "1 a 3 min", 120], ["tempo-3-10min", "3 a 10 min", 390], ["tempo-10min-mais", "más de 10 min", 900]];
const num = (x) => (x || 0).toLocaleString("es");
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)} %` : "sin datos");
const cambio = (a, b) => (b ? `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)} %` : "sin comparación");
const minseg = (s) => `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")} s`;

function resumen(e) {
  const vistas = e.vista || 0, visitas = e.entrada || 0;
  const tiempos = TIEMPOS.reduce((t, [k]) => t + (e[k] || 0), 0);
  const medio = tiempos ? TIEMPOS.reduce((s, [k, , m]) => s + (e[k] || 0) * m, 0) / tiempos : 0;
  return { vistas, visitas, tiempos, medio };
}

try {
  const act = porEvento(ini, fim), ant = porEvento(iniAnt, fimAnt);
  const a = resumen(act), b = resumen(ant);
  console.log(`\nCONTADOR PROPIO: del ${ini} al ${fim} (${DIAS} días), comparado con el ${iniAnt} al ${fimAnt}\n`);
  if (iniAnt < "2026-11-17") console.log("OJO: las páginas vistas se cuentan desde el 16/11/2026; la comparación con el periodo anterior todavía no es justa.");
  if (ini < "2026-12-06") console.log("OJO: las visitas, el origen, el aparato y el tiempo se cuentan desde el 5/12/2026 por la tarde; en este periodo están incompletos y «páginas por visita» sale inflado. Desde el 13/12 (7 días) o el 3/1 (28 días) ya es fiable.\n");
  console.log(`Páginas vistas:            ${num(a.vistas)}  (antes ${num(b.vistas)}, ${cambio(a.vistas, b.vistas)}) → ${num(Math.round(a.vistas / DIAS))} por día`);
  console.log(`Visitas:                   ${num(a.visitas)}  (antes ${num(b.visitas)}, ${cambio(a.visitas, b.visitas)})`);
  console.log(`Páginas por visita:        ${a.visitas ? (a.vistas / a.visitas).toFixed(2) : "sin datos"}`);
  console.log(`Visitas que vieron 2+ páginas: ${pct(act.continuou || 0, a.visitas)} (el resto se fue en la primera página)`);
  console.log(`Tiempo medio por página:   ${a.tiempos ? minseg(a.medio) : "sin datos"} (estimado con el centro de cada franja; «más de 10 min» cuenta como 15 min)`);
  console.log("\nTiempo en la página (franjas):");
  for (const [k, nombre] of TIEMPOS) console.log(`  ${nombre.padEnd(16)} ${num(act[k]).padStart(6)}  ${pct(act[k] || 0, a.tiempos)}`);
  console.log("\nDe dónde llegaron las visitas:");
  for (const [k, nombre] of FUENTES) console.log(`  ${nombre.padEnd(46)} ${num(act[k]).padStart(6)}  ${pct(act[k] || 0, a.visitas)}`);
  console.log("\nAparato:");
  console.log(`  Celular      ${num(act.celular).padStart(6)}  ${pct(act.celular || 0, a.visitas)}`);
  console.log(`  Computador   ${num(act.computador).padStart(6)}  ${pct(act.computador || 0, a.visitas)}`);
  console.log("\nCamino a la venta (clics):");
  for (const [k, nombre] of [["kit", "abrir la página del Kit TCC"], ["servico", "abrir la página del servicio"], ["pedir", "ir al formulario de pedido"], ["whatsapp", "WhatsApp"], ["curso", "cursos (Hotmart)"], ["amazon", "libros (Amazon)"]]) console.log(`  ${nombre.padEnd(30)} ${num(act[k]).padStart(6)}`);
  const lista = (titulo, filas) => { console.log(`\n${titulo}`); if (!filas.length) console.log("  (sin datos todavía)"); filas.forEach((r) => console.log(`  ${num(r.n).padStart(6)}  ${r.pagina}`)); };
  lista("Páginas más vistas:", top("vista", ini, fim));
  lista("Páginas por donde entra la gente:", top("entrada", ini, fim));
  lista("Páginas por donde entra la gente desde una IA:", top("fonte-ia", ini, fim, 5));
  // Pedidos y ventas del periodo (sin nombre ni WhatsApp: solo código, estado, paquete, tamaño, valor y de qué página vino)
  const desdeSeg = Math.floor(Date.parse(ini + "T03:00:00Z") / 1000);
  const hastaSeg = Math.floor(Date.parse(fim + "T03:00:00Z") / 1000) + 86400;
  const pedidos = consulta(`SELECT id, status, pacote, tamanho, valor_centavos, origem, criado_em FROM pedidos WHERE criado_em >= ${desdeSeg} AND criado_em < ${hastaSeg} ORDER BY criado_em`);
  const reais = (c) => "R$ " + (c / 100).toFixed(2).replace(".", ",");
  console.log(`\nPedidos del periodo: ${pedidos.length}  (pagados: ${pedidos.filter((x) => x.status === "pago").length})`);
  pedidos.forEach((x) => console.log(`  ${dia(x.criado_em * 1000)}  ${x.id}  ${x.status.padEnd(12)} ${x.pacote}/${x.tamanho}  ${x.valor_centavos ? reais(x.valor_centavos) : "sin valor"}  vino de: ${x.origem || "no se sabe"}`));
  const hot = consulta(`SELECT evento, COUNT(*) AS n, SUM(valor_centavos) AS c FROM vendas_hotmart WHERE criado_em >= ${desdeSeg} AND criado_em < ${hastaSeg} GROUP BY evento`);
  console.log(`Hotmart: ${hot.length ? hot.map((h) => `${h.evento} ${h.n}${h.c ? ` (${reais(h.c)})` : ""}`).join(" · ") : "sin ventas ni avisos"}`);
  console.log("\nRecordatorio: esto NO es lo mismo que los clics de Search Console (que solo cuenta a quien llega desde Google).\n");
} catch (e) {
  console.error("No se pudo leer la base. ¿Está iniciada la sesión de Cloudflare en wrangler? Detalle:", e.message.split("\n")[0]);
  process.exit(1);
}
