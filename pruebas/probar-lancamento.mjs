// Precio de lanzamiento del servicio (site.config.json > servico.lancamento; build-lancamento.mjs). No necesita Chrome ni servidor.
// Arma el sitio varias veces en carpetas temporales, cambiando solo la configuración, y comprueba que:
//  - con vacantes libres aparecen el aviso, el precio tachado, el precio nuevo, el porcentaje (redondeado hacia abajo) y «Restam X de N vagas»;
//  - cuando se acaban las vacantes (o se apaga) NO queda ningún rastro del lanzamiento y vuelve el precio normal en todo el sitio;
//  - el build se niega a armar un lanzamiento con datos imposibles (precio igual o mayor que el normal, vacantes mal contadas).
// Uso: node pruebas/probar-lancamento.mjs  (desde la raíz o desde pruebas/)
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const TMP = mkdtempSync(join(tmpdir(), "estudasimples-lanc-"));
const base = JSON.parse(readFileSync(join(RAIZ, "site.config.json"), "utf8"));
let fallos = 0, total = 0;
const ok = (cond, msg, extra = "") => { total++; console.log(cond ? "OK   " : "FALLA", msg + (cond || !extra ? "" : " -> " + extra)); if (!cond) fallos++; };
const norm = (t) => t.replace(/\u00a0/g, " ");
const sinEtiquetas = (t) => norm(t).replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

let n = 0;
function arma(lancamento) {
  const cfg = structuredClone(base);
  cfg.servico.lancamento = lancamento;
  const archivo = join(TMP, `config-${++n}.json`);
  const out = join(TMP, `dist-${n}`);
  writeFileSync(archivo, JSON.stringify(cfg));
  const r = spawnSync(process.execPath, ["build.mjs"], { cwd: RAIZ, env: { ...process.env, BUILD_OUT: out, SITE_CONFIG: archivo }, encoding: "utf8" });
  const lee = (rel) => readFileSync(join(out, rel), "utf8");
  return { status: r.status, error: (r.stderr || "").split("\n").find((l) => /Error:/.test(l)) || "", lee };
}
const PAGINAS = ["formatacao-abnt-tcc/index.html", "pedir-formatacao/index.html", "index.html", "termos-de-uso/index.html", "guias/como-fazer-tcc/index.html", "gerador-de-capa-abnt/index.html", "kit-tcc/index.html"];
const N = base.servico.precos; // precio normal
const L = { ate30: 60, de31a60: 100 };

console.log("== 1) Lanzamiento encendido (meta interna: 5 pedidos, 0 usados) ==");
{
  const s = arma({ ativo: true, vagas: 5, usadas: 0, precos: L });
  ok(s.status === 0, "el build termina sin error", s.error);
  const html = norm(s.lee("formatacao-abnt-tcc/index.html"));
  const texto = sinEtiquetas(html);
  ok(/Preço de lançamento/.test(texto) && /Formatação ABNT a partir de R\$ 60, por tempo limitado/.test(texto), "página del servicio: aviso «Formatação ABNT a partir de R$ 60, por tempo limitado»");
  ok(html.includes(`<s>R$ ${N.ate30}</s>`) && html.includes(`<s>R$ ${N.de31a60}</s>`), "el precio normal aparece tachado (R$ 80 y R$ 140)");
  ok(html.includes('<b class="preco-valor preco-valor--lanc">R$ 60</b>') && html.includes('<b class="preco-valor preco-valor--lanc">R$ 100</b>'), "el precio de lanzamiento aparece en grande (R$ 60 y R$ 100)");
  ok(/−25% você economiza R\$ 20/.test(texto) && /−28% você economiza R\$ 40/.test(texto), "porcentajes y ahorro: −25 % (R$ 20) y −28 % (R$ 40); 28,57 % se redondea hacia abajo");
  ok(/sai a R\$ 2,00 por página; num de 60 páginas, a R\$ 1,67/.test(texto), "precio por página: R$ 2,00 (30 páginas) y R$ 1,67 (60 páginas)");
  ok(/−25% até 30 páginas/.test(texto) && /−28% de 31 a 60 páginas/.test(texto) && /Você economiza R\$ 20\. Por tempo limitado\./.test(texto), "el aviso muestra los dos porcentajes y, arriba, «Você economiza R$ 20. Por tempo limitado.»");
  ok(!/primeiros pedidos|vagas|Restam? \d/i.test(PAGINAS.map((p) => sinEtiquetas(s.lee(p))).join("\n")), "ninguna página habla de «5 primeiros pedidos» ni de vacantes (pedido de Lian: solo el descuento)");
  const cabeza = html.slice(0, html.indexOf("</head>"));
  ok(/<title>Formatação de TCC ABNT a partir de R\$ 60: preço de lançamento<\/title>/.test(cabeza) && !/R\$ 80|R\$ 140/.test(cabeza.replace(/<script[\s\S]*?<\/script>/g, "").replace("(antes, R$ 80 e R$ 140)", "")), "título, descripción y título para compartir: el precio de lanzamiento, y el precio normal solo como «antes, R$ 80 e R$ 140»");
  ok(/Preço normal: o preço de lançamento vale só para a Formatação ABNT/.test(texto) && (html.match(/class="btn btn-acento btn-grande pacote-botao"/g) || []).length === 1, "el «Pronto para a banca» dice que va a precio normal y solo el botón del lanzamiento es naranja");
  ok(/é opcional e não muda o preço/.test(texto), "honestidad: la opinión es opcional y no cambia el precio");
  const ofertas = JSON.parse(html.match(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema\.org","@type":"Service"[\s\S]*?)<\/script>/)[1]).offers.map((o) => o.price).join();
  ok(ofertas === `60,100,${base.servico.precosBanca.ate30},${base.servico.precosBanca.de31a60}`, "datos estructurados: las ofertas de la Formatação ABNT llevan el precio que vale hoy", ofertas);
  ok(/No preço de lançamento, por tempo limitado, o pacote Formatação ABNT sai por R\$ 60/.test(texto), "el FAQ «Quanto custa?» explica el precio de lanzamiento");
  const pedir = norm(s.lee("pedir-formatacao/index.html"));
  ok(pedir.includes('data-formatacao="R$ 60"') && pedir.includes('data-formatacao="R$ 100"') && pedir.includes(`data-banca="R$ ${base.servico.precosBanca.ate30}"`) && /id="pdLanc"/.test(pedir), "formulario de pedido: R$ 60 y R$ 100 en la Formatação ABNT, el Pronto para a banca sin cambio, y el aviso de lanzamiento");
  ok(/Preço de lançamento\.<\/strong> Por tempo limitado, o pacote Formatação ABNT/.test(norm(s.lee("termos-de-uso/index.html"))), "los Termos de Uso explican el precio de lanzamiento");
  ok(/a partir de R\$ 60 \(preço de lançamento\)\./.test(sinEtiquetas(s.lee("gerador-de-capa-abnt/index.html"))) && /Preço de lançamento\s*R\$ 60 até 30 págs\., R\$ 100 até 60/.test(sinEtiquetas(s.lee("guias/como-fazer-tcc/index.html"))), "las cajas del servicio (generadores y guías) muestran el precio de lanzamiento SIEMPRE con su etiqueta «preço de lançamento»");
  ok(!/a partir de R\$ 60(?! \(preço de lançamento\)|, por tempo limitado|: preço de lançamento)/i.test(PAGINAS.map((p) => sinEtiquetas(s.lee(p))).join("\n")), "ninguna página dice «a partir de R$ 60» sin la etiqueta de lanzamiento");
  ok(/de <s>R\$ 80<\/s> por R\$ 60/.test(norm(s.lee("index.html"))), "portada: el precio tachado va con «de … por …» (se entiende con lector de pantalla)");
  ok(/formatacao: \{ ate30: 60, de31a60: 100 \}/.test(s.lee("assets/js/painel.js")), "el panel de Lian sugiere R$ 60 y R$ 100 al cobrar");
  ok(PAGINAS.every((p) => !/LANC:|\{\{/.test(s.lee(p))), "no queda ninguna marca LANC ni {{...}} sin reemplazar");
}

console.log("\n== 2) Meta interna a medias (3 de 5 pedidos pagados) ==");
{
  const s = arma({ ativo: true, vagas: 5, usadas: 3, precos: L });
  const html = norm(s.lee("formatacao-abnt-tcc/index.html"));
  ok(s.status === 0 && html.includes('<b class="preco-valor preco-valor--lanc">R$ 60</b>') && !/Restam? \d|vagas/i.test(sinEtiquetas(html)), "el lanzamiento sigue encendido y la página no muestra ningún contador", s.error);
}

console.log("\n== 3) Sin lanzamiento: vacantes agotadas, apagado o sin configurar ==");
for (const [nombre, lancamento] of [["vacantes agotadas (5 de 5)", { ativo: true, vagas: 5, usadas: 5, precos: L }], ["apagado", { ativo: false, vagas: 5, usadas: 0, precos: L }], ["sin bloque lancamento", undefined]]) {
  const s = arma(lancamento);
  const todo = PAGINAS.map((p) => norm(s.lee(p))).join("\n");
  ok(s.status === 0 && !/lançamento|lanc-|LANC|pdLanc|\{\{/i.test(todo), `${nombre}: no queda ningún rastro del lanzamiento en las páginas`, s.error || (todo.match(/.{40}(lançamento|lanc-|LANC|pdLanc).{40}/i) || [""])[0]);
  const html = norm(s.lee("formatacao-abnt-tcc/index.html"));
  ok(html.includes(`<b class="preco-valor">R$ ${N.ate30}</b>`) && html.includes(`"price":"${N.ate30}"`) && norm(s.lee("pedir-formatacao/index.html")).includes(`data-formatacao="R$ ${N.ate30}"`) && new RegExp(`formatacao: \\{ ate30: ${N.ate30}, de31a60: ${N.de31a60} \\}`).test(s.lee("assets/js/painel.js")), `${nombre}: vuelve el precio normal (página, datos estructurados, formulario y panel)`);
}

console.log("\n== 4) El build rechaza un lanzamiento imposible ==");
for (const [nombre, lancamento] of [
  ["precio de lanzamiento igual al normal", { ativo: true, vagas: 5, usadas: 0, precos: { ate30: N.ate30, de31a60: 100 } }],
  ["precio de lanzamiento mayor que el normal", { ativo: true, vagas: 5, usadas: 0, precos: { ate30: 60, de31a60: N.de31a60 + 10 } }],
  ["más vacantes usadas que vacantes", { ativo: true, vagas: 5, usadas: 6, precos: L }],
  ["vacantes en cero", { ativo: true, vagas: 0, usadas: 0, precos: L }],
  ["sin precios", { ativo: true, vagas: 5, usadas: 0 }],
]) {
  const s = arma(lancamento);
  ok(s.status !== 0 && /servico\.lancamento/.test(s.error), `${nombre}: el build se detiene con un mensaje claro`, s.error || "el build NO falló");
}

rmSync(TMP, { recursive: true, force: true });
console.log(fallos ? `\n${fallos} FALLOS de ${total} comprobaciones` : `\nTodo en orden: ${total} comprobaciones.`);
process.exit(fallos ? 1 : 0);
