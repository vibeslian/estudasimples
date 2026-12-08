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
// Pedidos de prueba para la ventana de avaliação (3 pagados y 1 todavía sin pagar)
const TOK = (c) => c.repeat(42) + "1";
const PEDIDOS = { PEDTESTA: ["a", "pago"], PEDTESTB: ["b", "pago"], PEDTESTC: ["c", "pronto"], PEDTESTD: ["d", "pago"] };
const futuro = Math.floor(Date.now() / 1000) + 10 * 86400;
const semilla = path.join(persist, "semilla.sql");
fs.writeFileSync(semilla, Object.entries(PEDIDOS).map(([id, [c, st]]) =>
  `INSERT INTO pedidos (id, token, tamanho, arquivo_tipo, arquivo_bytes, status, valor_centavos, criado_em, apagar_em, consentimento_em, consentimento_versao) VALUES ('${id}', '${TOK(c)}', 'ate30', 'docx', 1000, '${st}', 6000, ${futuro - 864000}, ${futuro}, ${futuro - 864000}, 'teste');`).join("\n"));
execFileSync(WR, ["wrangler", "d1", "execute", "estudasimples-pedidos", "--local", "--persist-to", persist, `--file=${semilla}`], { cwd: RAIZ, shell: process.platform === "win32", stdio: "ignore" });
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

  console.log("== 6) Avaliação desde el pedido pagado ==");
  const avaliar = (c, over = {}) => fetch(`${BASE}/api/pedido/avaliar`, { method: "POST", headers: H, body: JSON.stringify({ codigo: TOK(c), nota: 5, ...over }) });
  const estado = async (c) => (await (await fetch(`${BASE}/api/pedido/estado`, { method: "POST", headers: H, body: JSON.stringify({ codigo: TOK(c) }) })).json()).pedido;
  for (const [over, msg] of [[{ nota: 0 }, "nota 0"], [{ nota: "4" }, "nota en texto"], [{ texto: "Ótimo, veja www.exemplo.com" }, "comentario con link"], [{ nome: "A" }, "nombre de 1 letra"], [{ campo_extra: "x" }, "campo-trampa"]]) {
    r = await avaliar("b", over); ok(r.status === 400, `pedido: rechaza ${msg}`, String(r.status));
  }
  r = await avaliar("c"); ok(r.status === 403, "pedido sin pagar: no puede avaliar (403)", String(r.status));
  r = await fetch(`${BASE}/api/pedido/avaliar`, { method: "POST", headers: H, body: JSON.stringify({ codigo: "x".repeat(43), nota: 5 }) }); ok(r.status === 404, "código inventado: 404");
  r = await fetch(`${BASE}/api/pedido/avaliar`, { method: "POST", headers: { ...H, Origin: "https://otro-sitio.com" }, body: JSON.stringify({ codigo: TOK("a"), nota: 5 }) }); ok(r.status === 403, "desde otro sitio: 403");
  ok((await estado("a")).avaliado === false, "estado: el pedido pagado aún no avaliado dice avaliado=false");
  r = await avaliar("a", { texto: "Ficou perfeito e chegou antes do prazo.", nome: "Bruna" });
  let jp = await r.json();
  ok(r.ok && jp.avaliacao.verificado === true && jp.avaliacao.produto === "servico" && !("pedido_id" in jp.avaliacao), "pedido pagado: se publica como «verificado», sin mostrar el código del pedido", JSON.stringify(jp));
  r = await avaliar("a", { nota: 1 }); ok(r.status === 409, "el mismo pedido no avalia dos veces (409)", String(r.status));
  ok((await estado("a")).avaliado === true, "estado: después de avaliar dice avaliado=true");
  r = await avaliar("d", { nota: 3 }); jp = await r.json();
  ok(r.ok && jp.avaliacao.nome === "" && jp.avaliacao.texto === "" && jp.avaliacao.nota === 3, "solo estrellas (sin nombre ni comentario): se acepta");
  const ls = await listar("servico");
  ok(ls.length === 2 && ls.every((a) => a.verificado === true && !("pedido_id" in a)), "lista pública del servicio: 2 verificadas, sin el código del pedido", JSON.stringify(ls).slice(0, 300));
  r = await fetch(`${BASE}/api/admin/avaliacoes/${jp.avaliacao.id}/apagar`, { method: "POST", headers: HA }); ok(r.ok, "panel: apagar la avaliação de solo estrellas (para probar la ventana con ese pedido)");
  const admP = await (await fetch(`${BASE}/api/admin/avaliacoes`)).json();
  ok(admP.avaliacoes.some((a) => a.pedido_id === "PEDTESTA"), "panel: ve de qué pedido vino la avaliação verificada");

  console.log("== 7) La ventana en la página del pedido ==");
  const abrePedido = async (c, ancho, alto, movil) => {
    const pg = await b.newPage();
    await pg.setViewport({ width: ancho, height: alto, isMobile: movil, hasTouch: movil });
    const errores = []; pg.on("pageerror", (e) => errores.push(e.message)); pg.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await pg.setRequestInterception(true);
    pg.on("request", (q) => (/\/api\/pedido\/baixar\//.test(q.url()) ? q.respond({ status: 200, contentType: "application/octet-stream", body: "arquivo de teste" }) : q.continue()));
    await pg.goto(`${BASE}/pedido/#${TOK(c)}`, { waitUntil: "networkidle0" });
    await pg.waitForFunction(() => [...document.querySelectorAll("#pedidoApp button")].some((x) => /Baixar em Word/.test(x.textContent)), { timeout: 10000 });
    return { pg, errores };
  };
  const baixarWord = (pg) => pg.evaluate(() => [...document.querySelectorAll("#pedidoApp button")].find((x) => /Baixar em Word/.test(x.textContent)).click());
  const espera = (ms) => new Promise((x) => setTimeout(x, ms));
  {
    // Pedido d (sin avaliar), celular: aparece, se cierra con Esc y no vuelve
    let { pg, errores } = await abrePedido("d", 390, 844, true);
    await espera(1200);
    ok(!(await pg.$(".avj-fundo")), "390px: antes de descargar, no hay ventana");
    await baixarWord(pg);
    await pg.waitForSelector(".avj-fundo", { timeout: 5000 });
    const info = await pg.evaluate(() => { const c = document.querySelector(".avj-caixa").getBoundingClientRect(); return { dialog: document.querySelector(".avj-caixa").getAttribute("role"), foco: document.activeElement.className, top: c.top, bottom: c.bottom, alto: innerHeight, ov: document.documentElement.scrollWidth - innerWidth, titulo: document.getElementById("avjTitulo").textContent }; });
    ok(info.dialog === "dialog" && /avj-estrela/.test(info.foco) && info.titulo === "O que achou da formatação?", "390px: tras la descarga aparece la ventana, con el foco en la 1.ª estrella", JSON.stringify(info));
    ok(info.top >= 0 && info.bottom <= info.alto && info.ov <= 0, "390px: la ventana entra en la pantalla, sin scroll horizontal", JSON.stringify(info));
    await espera(400);
    await pg.screenshot({ path: path.join(os.tmpdir(), "avj-1-estrelas-390.png") });
    await pg.keyboard.press("Escape");
    ok(!(await pg.$(".avj-fundo")), "390px: Esc la cierra");
    ok(await pg.evaluate(() => !!localStorage.getItem("es-aval-pedido-PEDTESTD")), "390px: recuerda que la cerró");
    await pg.reload({ waitUntil: "networkidle0" });
    await pg.waitForFunction(() => [...document.querySelectorAll("#pedidoApp button")].some((x) => /Baixar em Word/.test(x.textContent)), { timeout: 10000 });
    await baixarWord(pg); await espera(2200);
    ok(!(await pg.$(".avj-fundo")), "390px: cerrada una vez, no vuelve a aparecer");
    // «Agora não» y tocar fuera también cierran
    await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: "networkidle0" });
    await pg.waitForFunction(() => [...document.querySelectorAll("#pedidoApp button")].some((x) => /Baixar em Word/.test(x.textContent)), { timeout: 10000 });
    await baixarWord(pg); await pg.waitForSelector(".avj-fundo", { timeout: 5000 });
    await pg.evaluate(() => [...document.querySelectorAll(".avj-caixa button")].find((x) => x.textContent === "Agora não").click());
    ok(!(await pg.$(".avj-fundo")), "390px: «Agora não» la cierra");
    await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: "networkidle0" });
    await pg.waitForFunction(() => [...document.querySelectorAll("#pedidoApp button")].some((x) => /Baixar em Word/.test(x.textContent)), { timeout: 10000 });
    await baixarWord(pg); await pg.waitForSelector(".avj-fundo", { timeout: 5000 });
    await pg.mouse.click(10, 10);
    ok(!(await pg.$(".avj-fundo")), "390px: tocar fuera la cierra");
    // Ahora sí: 4 estrellas, sin escribir nada, y enviar
    await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: "networkidle0" });
    await pg.waitForFunction(() => [...document.querySelectorAll("#pedidoApp button")].some((x) => /Baixar em Word/.test(x.textContent)), { timeout: 10000 });
    await baixarWord(pg); await pg.waitForSelector(".avj-fundo", { timeout: 5000 });
    ok(await pg.$eval(".avj-form", (f) => f.hidden), "390px: al principio solo estrellas (el comentario está escondido)");
    await pg.click(".avj-estrela:nth-child(4)");
    const paso2 = await pg.evaluate(() => { const c = document.querySelector(".avj-caixa"); const r = c.getBoundingClientRect(); return { form: !document.querySelector(".avj-form").hidden, rot: document.querySelector(".avj-rotulo").textContent, cheias: document.querySelectorAll(".avj-estrela.cheia").length, bottom: r.bottom, alto: innerHeight, cabe: c.scrollHeight <= c.clientHeight + 1 }; });
    ok(paso2.form && paso2.rot === "Muito bom" && paso2.cheias === 4, "390px: al tocar la 4.ª estrella aparece el comentario opcional", JSON.stringify(paso2));
    ok(paso2.bottom <= paso2.alto, "390px: el paso 2 entra en la pantalla (si no cabe, se desplaza dentro de la ventana)", JSON.stringify(paso2));
    await espera(300);
    await pg.screenshot({ path: path.join(os.tmpdir(), "avj-2-comentario-390.png") });
    await pg.click(".avj-enviar");
    await pg.waitForFunction(() => document.getElementById("avjTitulo") && document.getElementById("avjTitulo").textContent === "Obrigado!", { timeout: 10000 });
    ok(true, "390px: enviar solo las estrellas funciona y muestra «Obrigado!»");
    await pg.screenshot({ path: path.join(os.tmpdir(), "avj-3-obrigado-390.png") });
    const ls2 = await listar("servico");
    ok(ls2.some((a) => a.nota === 4 && a.verificado && a.nome === "" && a.texto === ""), "la avaliação de solo estrellas quedó publicada como verificada");
    ok(errores.length === 0, "390px: pedido sin errores en la consola", errores.join(" | "));
    await pg.close();
  }
  {
    // Pedido a (ya avaliado), computador: no aparece
    const { pg, errores } = await abrePedido("a", 1280, 800, false);
    await baixarWord(pg); await espera(2200);
    ok(!(await pg.$(".avj-fundo")), "1280px: si el pedido ya fue avaliado, la ventana no aparece");
    ok(errores.length === 0, "1280px: sin errores", errores.join(" | "));
    await pg.close();
  }
  {
    // Pedido b (sin avaliar), computador: con comentario y nombre
    const { pg, errores } = await abrePedido("b", 1280, 800, false);
    await baixarWord(pg); await pg.waitForSelector(".avj-fundo", { timeout: 5000 });
    await pg.click(".avj-estrela:nth-child(5)");
    await pg.type("#avjTexto", "Gostei muito, ficou tudo nas normas.");
    await pg.type("#avjNome", "Paulo R.");
    await espera(300);
    await pg.screenshot({ path: path.join(os.tmpdir(), "avj-2-comentario-1280.png") });
    await pg.click(".avj-enviar");
    await pg.waitForFunction(() => document.getElementById("avjTitulo").textContent === "Obrigado!", { timeout: 10000 });
    ok(true, "1280px: con comentario y nombre también se envía");
    ok(errores.length === 0, "1280px: sin errores", errores.join(" | "));
    await pg.close();
  }
  {
    // Página del servicio: las verificadas aparecen con el sello
    const pg = await b.newPage();
    await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    const errores = []; pg.on("pageerror", (e) => errores.push(e.message));
    await pg.goto(`${BASE}/formatacao-abnt-tcc/`, { waitUntil: "networkidle0" });
    const s = await pg.evaluate(() => { const c = [...document.querySelectorAll('[data-avaliacoes="servico"] .opiniao--site')]; return { n: c.length, verif: c.filter((x) => /Cliente verificado/.test(x.textContent)).length, soEstrelas: c.filter((x) => !x.querySelector("blockquote")).length, citacao: document.querySelector('[data-avaliacoes-topo="servico"] [data-citacao]').textContent, selo: !document.querySelector('[data-avaliacoes-selo="servico"]').hidden }; });
    ok(s.n === 3 && s.verif === 3, "página del servicio: las 3 avaliações del pedido salen con «Cliente verificado»", JSON.stringify(s));
    ok(s.soEstrelas === 1 && /Gostei muito/.test(s.citacao) && s.selo, "solo estrellas: sin cita vacía; el resumen cita la más nueva con comentario", JSON.stringify(s));
    await pg.evaluate(() => document.querySelectorAll(".revelar").forEach((e) => e.classList.add("visivel")));
    await espera(800);
    await (await pg.$('[data-avaliacoes="servico"] [data-lista]')).screenshot({ path: path.join(os.tmpdir(), "avj-servico-verificadas-390.png") });
    ok(errores.length === 0, "página del servicio sin errores", errores.join(" | "));
    await pg.close();
  }
  // Reembolso: la avaliação de ese pedido sale del sitio (queda oculta en el panel)
  r = await fetch(`${BASE}/api/admin/pedidos/PEDTESTA/reembolsado`, { method: "POST", headers: HA });
  ok(r.ok, "panel: marcar el pedido 1 como reembolsado");
  const ls3 = await listar("servico");
  ok(ls3.length === 2 && !ls3.some((a) => /perfeito/.test(a.texto)), "reembolsado: su avaliação ya no aparece en el sitio", JSON.stringify(ls3).slice(0, 300));
  const adm3 = await (await fetch(`${BASE}/api/admin/avaliacoes`)).json();
  ok(adm3.avaliacoes.some((a) => a.pedido_id === "PEDTESTA" && a.status === "oculta"), "reembolsado: en el panel queda como oculta (no se borra)");
} catch (e) {
  fallos++; console.log("FALLA (error inesperado)", e && e.stack ? e.stack : e);
} finally {
  if (b) await b.close();
  parar(); ntfy.close();
}
console.log(fallos ? `\n${fallos} FALLA(S) de ${total}` : `\nTodo OK: ${total} comprobaciones`);
process.exit(fallos ? 1 : 0);
