// Prueba de las avaliações enviadas por el sitio (8/12/2026): Worker de verdad en local (wrangler dev, D1 simulada) + Chrome oculto.
// Uso (desde la carpeta pruebas/, con el sitio ya construido en dist/): node probar-avaliacoes.mjs
// OJO: es una simulación local; no prueba la base real de Cloudflare ni el aviso real al celular.
import { spawn, execFileSync } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import puppeteer from "puppeteer-core";

const RAIZ = path.resolve("..");
const PUERTO = 8789, PUERTO_NTFY = 8788;
const BASE = `http://localhost:${PUERTO}`;
const WR = process.platform === "win32" ? "npx.cmd" : "npx";
const persist = fs.mkdtempSync(path.join(os.tmpdir(), "avaliacoes-test-"));
let fallos = 0, total = 0;
const ok = (c, msg, extra = "") => { total++; if (!c) { fallos++; console.log("FALLA", msg, extra); } else console.log("OK   ", msg); };

const avisos = [];
const ntfy = http.createServer((req, res) => { let c = ""; req.on("data", (d) => (c += d)); req.on("end", () => { avisos.push({ titulo: req.headers.title, cuerpo: c }); res.writeHead(200); res.end("{}"); }); });
await new Promise((r) => ntfy.listen(PUERTO_NTFY, r));

execFileSync(WR, ["wrangler", "d1", "execute", "estudasimples-pedidos", "--local", "--persist-to", persist, "--file=pedidos/schema.sql"], { cwd: RAIZ, shell: process.platform === "win32", stdio: "ignore" });
const vars = { PUBLIC_BASE: BASE, DEV_ADMIN_BYPASS: "sim-local", NTFY_TOPIC: "topico-prueba", NTFY_BASE: `http://127.0.0.1:${PUERTO_NTFY}` };
const args = ["wrangler", "dev", "--local", "--port", String(PUERTO), "--persist-to", persist, "--ip", "127.0.0.1"];
for (const [k, v] of Object.entries(vars)) args.push("--var", `${k}:${v}`);
const srv = spawn(WR, args, { cwd: RAIZ, shell: process.platform === "win32", stdio: ["ignore", "pipe", "pipe"] });
let log = ""; srv.stdout.on("data", (c) => (log += c)); srv.stderr.on("data", (c) => (log += c));
const parar = () => { try { execFileSync("taskkill", ["/pid", String(srv.p ?? srv.pid), "/T", "/F"], { stdio: "ignore" }); } catch { try { srv.kill(); } catch { /* ya cerró */ } } };

let b;
try {
  for (let i = 0; i < 120; i++) { try { if ((await fetch(`${BASE}/api/saude`)).ok) break; } catch { /* aún no */ } await new Promise((r) => setTimeout(r, 1000)); if (i === 119) throw new Error("el Worker no arrancó:\n" + log.slice(-1500)); }

  const H = { Origin: BASE, "Content-Type": "application/json" };
  const base = { produto: "kit", nota: 5, nome: "Camila S.", perfil: "Administração, EAD", texto: "O modelo me poupou muito tempo com o sumário e as margens.", autorizo: true };
  const enviar = (over = {}, ip = "1.1.1.1", h = H) => fetch(`${BASE}/api/avaliacoes`, { method: "POST", headers: { ...h, "CF-Connecting-IP": ip }, body: JSON.stringify({ ...base, ...over }) });
  const listar = async (p = "kit") => (await (await fetch(`${BASE}/api/avaliacoes?produto=${p}`)).json()).avaliacoes;

  console.log("== 1) Validaciones ==");
  for (const [over, msg] of [
    [{ nota: 0 }, "nota 0"], [{ nota: 6 }, "nota 6"], [{ nota: "5" }, "nota en texto"], [{ nome: "A" }, "nombre de 1 letra"],
    [{ texto: "curto" }, "texto corto"], [{ texto: "Muito bom, veja www.exemplo.com agora mesmo" }, "texto con link"], [{ texto: "Ótimo produto, compre em https://x.y/z hoje" }, "texto con https"],
    [{ autorizo: false }, "sin autorización"], [{ campo_extra: "http://spam" }, "campo-trampa lleno"], [{ texto: "Ótimo, veja exemplo\u200b.com\u200b agora mesmo" }, "link escondido con caracteres invisibles"], [{ produto: "outro" }, "producto inválido"],
  ]) { const r = await enviar(over, "2.2.2.2"); ok(r.status === 400, `rechaza: ${msg}`, String(r.status)); }
  let r = await enviar({}, "3.3.3.3", { ...H, Origin: "https://otro-sitio.com" }); ok(r.status === 403, "rechaza envíos desde otro sitio (Origin)");
  { const l0 = await listar(); ok(l0.length === 0, "nada rechazado quedó publicado", JSON.stringify(l0).slice(0, 300)); }

  console.log("== 2) Publicar ==");
  r = await enviar({ texto: "Texto com <script>alert(1)</script> e\nduas linhas, para testar." }, "4.4.4.4");
  const j = await r.json();
  ok(r.ok && j.ok && j.avaliacao && /^[A-HJ-NP-Z2-9]{8}$/.test(j.avaliacao.id), "una avaliação válida se publica y devuelve su código");
  ok(/^\d{4}-\d{2}-\d{2}$/.test(j.avaliacao.data) && !("ip_hash" in j.avaliacao), "devuelve la fecha y nunca el código del IP");
  let lista = await listar();
  ok(lista.length === 1 && lista[0].nome === "Camila S." && lista[0].nota === 5, "aparece en la lista pública del kit", JSON.stringify(lista).slice(0, 300));
  ok((await listar("servico")).length === 0, "no aparece en la lista del servicio");
  for (let i = 0; i < 20 && !avisos.length; i++) await new Promise((x) => setTimeout(x, 100));
  ok(avisos.length === 1 && !/Camila/.test(avisos[0].cuerpo) && /#[A-Z2-9]{8}/.test(avisos[0].cuerpo), "Lian recibe el aviso (sin el nombre de la persona)", JSON.stringify(avisos).slice(0, 400));

  console.log("== 3) Límites ==");
  r = await enviar({}, "5.5.5.5"); r = await enviar({}, "5.5.5.5"); r = await enviar({}, "5.5.5.5");
  ok(r.ok, "3 avaliações de la misma conexión en el día: pasan");
  r = await enviar({}, "5.5.5.5"); ok(r.status === 429, "la 4.ª de la misma conexión en el día: 429");

  console.log("== 4) Panel ==");
  const HA = { Origin: BASE, "X-Painel": "1" };
  const adm = await (await fetch(`${BASE}/api/admin/avaliacoes`)).json();
  ok(adm.ok && adm.avaliacoes.length === 4 && adm.avaliacoes.every((a) => a.status === "publicada"), "el panel lista todas", JSON.stringify(adm).slice(0, 400));
  const id = j.avaliacao.id;
  r = await fetch(`${BASE}/api/admin/avaliacoes/${id}/ocultar`, { method: "POST" }); ok(r.status === 403, "ocultar sin la cabecera del panel: 403 (contra CSRF)");
  r = await fetch(`${BASE}/api/admin/avaliacoes/${id}/ocultar`, { method: "POST", headers: HA }); ok(r.ok, "ocultar desde el panel");
  ok(!(await listar()).some((a) => a.id === id), "oculta: sale de la lista pública");
  r = await fetch(`${BASE}/api/admin/avaliacoes/${id}/mostrar`, { method: "POST", headers: HA }); ok(r.ok && (await listar()).some((a) => a.id === id), "mostrar: vuelve");
  r = await fetch(`${BASE}/api/admin/avaliacoes/${id}/apagar`, { method: "POST", headers: HA }); ok(r.ok && !(await listar()).some((a) => a.id === id), "apagar: desaparece");
  r = await fetch(`${BASE}/api/admin/avaliacoes/${id}/apagar`, { method: "POST", headers: HA }); ok(r.status === 404, "apagar de nuevo: 404");
  r = await fetch(`${BASE}/api/admin/avaliacoes/xx'--/ocultar`, { method: "POST", headers: HA }); ok(r.status === 404, "código raro: 404");

  console.log("== 5) En la página (Chrome oculto) ==");
  b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new" });
  for (const [ancho, alto, movil] of [[390, 844, true], [1280, 900, false]]) {
    const pg = await b.newPage();
    await pg.setViewport({ width: ancho, height: alto, isMobile: movil, hasTouch: movil });
    const errores = []; pg.on("pageerror", (e) => errores.push(e.message)); pg.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await pg.goto(`${BASE}/kit-tcc/`, { waitUntil: "networkidle0" });
    const topoVis = await pg.$eval('[data-avaliacoes-topo="kit"]', (e) => !e.hidden);
    ok(topoVis, `${ancho}px: con avaliações publicadas, el resumen aparece al principio`);
    const selo = await pg.$eval('[data-avaliacoes-selo="kit"]', (e) => ({ vis: !e.hidden, top: e.getBoundingClientRect().bottom, alto: innerHeight, txt: e.textContent }));
    ok(selo.vis && selo.top <= selo.alto, `${ancho}px: el selo de estrellas se ve en la primera pantalla, debajo del título`, JSON.stringify(selo));
    ok(/avaliações/.test(selo.txt) && /\d,\d/.test(selo.txt), `${ancho}px: el selo muestra la media y el total`, selo.txt);
    ok(await pg.$eval('[data-avaliacoes-topo="kit"] [data-total]', (e, n) => e.textContent === n + " avaliações", ancho === 390 ? 3 : 4), `${ancho}px: el resumen dice el total correcto (${ancho === 390 ? 3 : 4})`);
    ok(await pg.$eval("#avaliar-kit", (e) => !e.hidden), `${ancho}px: el formulario está a la vista`);
    if (ancho === 390) {
      await pg.click('label[for="av-kit-n4"]');
      await pg.type('#avaliar-kit input[name="nome"]', "Rafael T.");
      await pg.type('#avaliar-kit textarea[name="texto"]', "Gostei do sumário automático, mas queria mais exemplos de citação.");
      await pg.click('#avaliar-kit input[name="autorizo"]');
      await pg.click('#avaliar-kit button[type="submit"]');
      await pg.waitForFunction(() => /publicada/.test(document.querySelector("#avaliar-kit .av-status").textContent), { timeout: 10000 });
      const primeiro = await pg.$eval('[data-avaliacoes="kit"] [data-lista] .opiniao', (e) => e.textContent);
      ok(/Rafael T\./.test(primeiro) && /Enviada pelo site/.test(primeiro), "390px: la avaliação nueva aparece al instante, primera de la lista");
      ok(await pg.$eval('[data-avaliacoes-topo="kit"] [data-total]', (e) => /4 avaliações/.test(e.textContent)), "390px: el resumen sube a «4 avaliações» sin recargar");
      ok(await pg.$eval('[data-avaliacoes-topo="kit"] [data-media]', (e) => e.textContent === "4,8"), "390px: la media se recalcula (5,5,5,4 = 4,8)");
      await pg.screenshot({ path: path.join(os.tmpdir(), "avaliacao-enviada-390.png") });
      const pg2 = await b.newPage();
      await pg2.goto(`${BASE}/kit-tcc/`, { waitUntil: "networkidle0" });
      ok(await pg2.$eval('[data-avaliacoes-topo="kit"] [data-autor]', (e) => e.textContent === "Rafael T."), "al recargar, la más reciente está en el resumen del principio");
      await pg2.close();
    }
    ok((await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${ancho}px: sin scroll horizontal`);
    ok(errores.length === 0, `${ancho}px: sin errores en la consola`, errores.join(" | "));
    await pg.close();
  }
  const pgS = await b.newPage();
  await pgS.goto(`${BASE}/formatacao-abnt-tcc/`, { waitUntil: "networkidle0" });
  ok(await pgS.$eval('[data-avaliacoes-topo="servico"]', (e) => e.hidden) && await pgS.$eval("#avaliar-servico", (e) => !e.hidden), "servicio sin avaliações: resumen escondido, formulario visible");
  ok(await pgS.$eval('[data-avaliacoes-selo="servico"]', (e) => e.hidden), "servicio sin avaliações: el selo del título sigue escondido");
  await pgS.close();
  // Panel: la avaliação aparece y «Ocultar do site» funciona desde la pantalla.
  const pgP = await b.newPage();
  await pgP.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  const errP = []; pgP.on("pageerror", (e) => errP.push(e.message));
  await pgP.goto(`${BASE}/painel/`, { waitUntil: "networkidle0" });
  await pgP.waitForSelector("#pnAvaliacoes .pn-av", { timeout: 10000 });
  const nAv = await pgP.$$eval("#pnAvaliacoes .pn-av", (l) => l.length);
  ok(nAv >= 4, "panel: muestra las avaliações enviadas por el sitio", String(nAv));
  const btn = await pgP.$$("#pnAvaliacoes .pn-av button");
  await btn[0].click();
  await pgP.waitForFunction(() => /OCULTA/.test(document.querySelector("#pnAvaliacoes .pn-av").textContent), { timeout: 10000 });
  ok(await pgP.$eval("#pnAvaliacoes .pn-av", (e) => e.classList.contains("pn-av--oculta")), "panel: «Ocultar do site» la marca como oculta");
  await pgP.screenshot({ path: path.join(os.tmpdir(), "painel-avaliacoes-390.png"), fullPage: true });
  ok(errP.length === 0, "panel: sin errores", errP.join(" | "));
  await pgP.close();
} catch (e) {
  fallos++; console.log("FALLA (error inesperado)", e && e.stack ? e.stack : e);
} finally {
  if (b) await b.close();
  parar(); ntfy.close();
}
console.log(fallos ? `\n${fallos} FALLA(S) de ${total}` : `\nTodo OK: ${total} comprobaciones`);
process.exit(fallos ? 1 : 0);
