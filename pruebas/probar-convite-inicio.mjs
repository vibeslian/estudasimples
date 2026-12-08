// Caixa do Kit nas guias de quem começa o TCC (cliente ideal, 8/12/2026).
// Uso: node pruebas/probar-convite-inicio.mjs (desde a pasta do projeto ou de pruebas/)
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { preparaConviteGuias, CONVITE_GUIAS } from "../build-convite-guias.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(RAIZ, "src");
let falhas = 0;
const ok = (cond, msg) => { console.log(`${cond ? "OK   " : "FALLA"} ${msg}`); if (!cond) falhas++; };

// mesma regra de build-kit.mjs: <!--KIT:ON--> fica só com o kit ligado; <!--KIT:OFF--> só com ele desligado
const marcas = (texto, ativo) => texto.replace(/<!--KIT:(ON|OFF)-->([\s\S]*?)<!--\/KIT:\1-->(\n?)/g, (_, modo, miolo, quebra) => ((modo === "ON") === ativo ? miolo + quebra : ""));

const conviteGuia = preparaConviteGuias(SRC);
const guiaFalsa = "<p>texto</p>\n      {{ESPACO:guia-meio-1}}\n<p>fim</p>";
const INICIO = ["como-fazer-tcc", "introducao-do-tcc", "referencial-teorico-do-tcc", "metodologia-do-tcc"];

for (const g of INICIO) {
  ok(CONVITE_GUIAS[g] && CONVITE_GUIAS[g].kit === true, `${g}: está marcada como guia de quem começa`);
  const bruto = conviteGuia(guiaFalsa, g);
  const ligado = marcas(bruto, true);
  const desligado = marcas(bruto, false);
  ok(/convite-kit/.test(ligado) && /href="\/kit-tcc\/#origem=guia-\{\{GUIA_SLUG\}\}-inicio"/.test(ligado), `${g}: com o kit ligado, a caixa oferece o Kit (origem «-inicio»)`);
  ok(/href="\/formatacao-abnt-tcc\/#origem=guia-/.test(ligado), `${g}: com o kit ligado, o serviço fica como segunda opção`);
  ok(!/Ver preços e pedir a prévia/.test(ligado), `${g}: com o kit ligado, não aparecem duas caixas`);
  ok(!/kit-tcc/.test(desligado) && /Ver preços e pedir a prévia/.test(desligado), `${g}: com o kit desligado, volta a caixa do serviço, sem link para o kit`);
  ok(!/KIT:/.test(ligado) && !/KIT:/.test(desligado), `${g}: não sobram marcas KIT no HTML`);
}

for (const g of ["consideracoes-finais-tcc", "normas-abnt", "sumario-automatico-word"]) {
  ok(!CONVITE_GUIAS[g].kit, `${g}: guia do fim continua com a caixa do serviço`);
}

console.log(falhas ? `\n${falhas} FALLA(S)` : "\nTodo OK");
process.exit(falhas ? 1 : 0);
