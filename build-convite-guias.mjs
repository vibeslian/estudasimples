// Caixa do serviço de formatação no meio das guias de TCC (junta de 30/11/2026).
// As guias tinham ~200 vistas por semana e quase nenhum clique para o serviço: a caixa só existia nos geradores.
// Ela entra logo antes do espaço {{ESPACO:guia-meio-1}} (o meio de cada guia), só nas guias da lista abaixo.
// O título muda conforme o momento de quem lê; o resto (garantias, preços, prazo, botões) vem de src/partials/convite-servico-guia.html.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const TITULO_PADRAO = "Quer o TCC inteiro nas normas da ABNT?";
const TITULO_PARTE = "Já escreveu esta parte? Eu deixo o TCC inteiro nas normas da ABNT";
const TEXTO_PADRAO = "Eu formato o seu trabalho: margens, sumário, citações e referências. Eu não mudo uma palavra do seu texto.";

// guia -> { titulo, texto }. Guias fora da lista (ENEM, média, fichamento, resenha, trabalho escolar, relatório, artigo) não recebem a caixa.
const PARTE = { titulo: TITULO_PARTE, texto: TEXTO_PADRAO };
const PADRAO = { titulo: TITULO_PADRAO, texto: TEXTO_PADRAO };
// Cliente ideal (8/12/2026, docs/cliente-ideal-por-produto.md): nas guias de quem COMEÇA o TCC, a caixa oferece o Kit TCC
// (modelo para escrever dentro) e deixa o serviço como segunda opção (src/partials/convite-kit-guia.html).
// Se o kit estiver desligado, essas guias voltam a mostrar a caixa do serviço ("servico").
const TEXTO_KIT = "O Kit TCC é um modelo vazio em Word, já nas normas da ABNT. Você escreve dentro dele desde o começo e chega ao fim com margens, títulos, sumário e numeração prontos, sem formatar tudo de novo.";
const INICIO = { titulo: "Ainda está escrevendo o TCC? Escreva direto num modelo já nas normas", texto: TEXTO_KIT, kit: true, servico: PARTE };
export const CONVITE_GUIAS = {
  "slides-abnt": {
    titulo: "Vai defender o TCC? Deixe o trabalho escrito nas normas antes da banca",
    texto: "Eu formato o documento do TCC (não os slides): margens, sumário, citações e referências. Eu não mudo uma palavra do seu texto.",
  },
  "agradecimentos-tcc": PARTE,
  "dedicatoria-e-epigrafe-abnt": PARTE,
  "resumo-abnt": PARTE,
  "introducao-do-tcc": INICIO,
  "referencial-teorico-do-tcc": INICIO,
  "metodologia-do-tcc": INICIO,
  "consideracoes-finais-tcc": PARTE,
  "apendice-e-anexo-abnt": PARTE,
  "folha-de-aprovacao-abnt": PARTE,
  "normas-abnt": PADRAO,
  "normas-abnt-tcc": PADRAO,
  "normas-abnt-no-word": PADRAO,
  "como-fazer-tcc": { titulo: "Vai começar o TCC? Escreva desde o início num modelo já nas normas", texto: TEXTO_KIT, kit: true, servico: PADRAO },
  "citacao-abnt": PADRAO,
  "como-fazer-referencia-abnt": PADRAO,
  "referencia-de-site-abnt": PADRAO,
  "fonte-e-espacamento-abnt": PADRAO,
  "margens-abnt": PADRAO,
  "titulos-e-subtitulos-abnt": PADRAO,
  "numeracao-de-paginas-abnt": PADRAO,
  "sumario-automatico-word": PADRAO,
  "lista-de-ilustracoes-e-tabelas-abnt": PADRAO,
  "modelos-de-capa-abnt": PADRAO,
  "plagio-e-ia-no-tcc": PADRAO,
};

const MARCA = "{{ESPACO:guia-meio-1}}";

/** Devolve uma função que põe a caixa antes do meio da guia (ou devolve o texto como estava). */
export function preparaConviteGuias(src) {
  const modelo = readFileSync(join(src, "partials", "convite-servico-guia.html"), "utf8");
  const modeloKit = readFileSync(join(src, "partials", "convite-kit-guia.html"), "utf8");
  const preenche = (m, c) => m.split("{{CONVITE_TITULO}}").join(c.titulo).split("{{CONVITE_TEXTO}}").join(c.texto);
  const semKit = (caixa) => caixa.replace(/<!--KIT:ON-->[\s\S]*?<!--\/KIT:ON-->/g, "");
  return function conviteGuia(text, guia) {
    const c = guia && CONVITE_GUIAS[guia];
    if (!c) return text;
    if (text.split(MARCA).length !== 2) throw new Error(`src/guias/${guia}: a caixa do serviço precisa de exatamente um ${MARCA} na guia`);
    let caixa;
    if (c.kit) {
      // guias de quem começa: a caixa do Kit com o kit ligado; com o kit desligado, a caixa do serviço (sem o botão do kit)
      caixa = "<!--KIT:ON-->" + preenche(modeloKit, c).trim() + "<!--/KIT:ON--><!--KIT:OFF-->" + semKit(preenche(modelo, c.servico)).trim() + "<!--/KIT:OFF-->";
    } else {
      caixa = preenche(modelo, c);
      // o Kit só aparece nas guias de formato e de entrega (as que já têm o cartão do kit); nas outras, a caixa oferece só o serviço
      if (!text.includes("{{include:kit-card}}")) caixa = semKit(caixa);
    }
    return text.replace(MARCA, caixa + "\n\n      " + MARCA);
  };
}
