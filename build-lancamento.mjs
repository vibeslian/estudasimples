// Preço de lançamento do serviço de formatação: os N primeiros pedidos pagos do pacote Formatação ABNT pagam menos.
// Tudo vem de site.config.json > servico.lancamento { ativo, vagas, usadas, precos: { ate30, de31a60 } }.
//  - Ligado: "ativo": true E ainda há vagas (usadas < vagas). Quando "usadas" chega a "vagas", o próximo build desliga tudo sozinho.
//  - A cada pedido pago com o preço de lançamento, some 1 em "usadas" e publique: o "Restam X de N vagas" tem de ser sempre verdade.
//  - Trechos entre <!--LANC:ON--> e <!--/LANC:ON--> só existem com o lançamento ligado; entre <!--LANC:OFF--> e <!--/LANC:OFF-->, só com ele desligado.
//  - {{PRECO_VIGENTE_*}} é o preço que vale HOJE para a Formatação ABNT (o de lançamento, se ligado; se não, o normal).
//  - {{PRECO_DESDE}} é o mesmo preço para as frases "a partir de …", já com a condição ("… no preço de lançamento (5 primeiros pedidos pagos)").
// Regras de honestidade que o build confere: o preço de lançamento é menor que o normal, e a porcentagem mostrada é arredondada para baixo.
// O build.mjs chama preparaLancamento().
const TAMANHOS = [["ate30", 30], ["de31a60", 60]]; // tamanho -> páginas usadas na conta do "preço por página" (o máximo da faixa)
const inteiroEntre = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

export function preparaLancamento(sv, brl) {
  const l = sv.lancamento || {};
  const onde = "site.config.json (servico.lancamento)";
  const ligado = l.ativo === true;
  if (ligado) {
    if (!inteiroEntre(l.vagas, 1, 50)) throw new Error(`${onde}: "vagas" deve ser um número inteiro de 1 a 50 (quantos pedidos têm o preço de lançamento)`);
    if (!inteiroEntre(l.usadas, 0, l.vagas)) throw new Error(`${onde}: "usadas" deve ser um número inteiro de 0 a ${l.vagas} (quantos pedidos já pagaram com o preço de lançamento)`);
    for (const [t] of TAMANHOS) {
      const p = l.precos && l.precos[t];
      if (!inteiroEntre(p, 1, sv.precos[t] - 1)) throw new Error(`${onde}: "precos.${t}" deve ser um número inteiro menor que o preço normal (${sv.precos[t]})`);
    }
  }
  const ativo = ligado && l.usadas < l.vagas;
  const precos = ativo ? l.precos : sv.precos; // desligado: os marcadores continuam existindo, com o preço normal
  const vagas = ativo ? l.vagas : 0;
  const restam = ativo ? l.vagas - l.usadas : 0;
  const pct = (t) => Math.floor((1 - precos[t] / sv.precos[t]) * 100); // para baixo: nunca promete mais desconto do que dá
  const porPagina = (t, paginas) => "R$ " + (precos[t] / paginas).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const restamFrase = restam === 1 ? `Resta 1 de ${vagas} vagas` : `Restam ${restam} de ${vagas} vagas`;
  // escassez honesta: enquanto ninguém pagou, não se mostra contador ("Restam 5 de 5" parece que ninguém comprou); ele aparece a partir do 1.º pedido pago
  const semPedidos = restam === vagas;
  const nota = `Só para os ${vagas} primeiros pedidos pagos` + (semPedidos ? "" : `. ${restamFrase}`);
  const pontos = Array.from({ length: vagas }, (_, i) => `<i${i < restam ? ' class="livre"' : ""}></i>`).join("");
  const marcas = (texto) => texto.replace(/<!--LANC:(ON|OFF)-->([\s\S]*?)<!--\/LANC:\1-->(\n?)/g, (_, modo, miolo, quebra) => ((modo === "ON") === ativo ? miolo + quebra : ""));
  return {
    ativo,
    marcas,
    valores: {
      "{{PRECO_VIGENTE_ATE30}}": brl(precos.ate30),
      "{{PRECO_VIGENTE_31A60}}": brl(precos.de31a60),
      "{{PRECO_VIGENTE_ATE30_NUM}}": String(precos.ate30),
      "{{PRECO_VIGENTE_31A60_NUM}}": String(precos.de31a60),
      "{{LANC_ATE30}}": brl(precos.ate30),
      "{{LANC_31A60}}": brl(precos.de31a60),
      "{{LANC_PCT_ATE30}}": String(pct("ate30")),
      "{{LANC_PCT_31A60}}": String(pct("de31a60")),
      "{{LANC_PCT_MAX}}": String(Math.max(pct("ate30"), pct("de31a60"))),
      "{{LANC_ECON_ATE30}}": brl(sv.precos.ate30 - precos.ate30),
      "{{LANC_ECON_31A60}}": brl(sv.precos.de31a60 - precos.de31a60),
      "{{LANC_PAG_ATE30}}": porPagina("ate30", 30),
      "{{LANC_PAG_31A60}}": porPagina("de31a60", 60),
      "{{LANC_VAGAS}}": String(vagas),
      "{{LANC_NOTA}}": nota,
      "{{LANC_VAGAS_TITULO}}": semPedidos ? `${vagas} vagas de lançamento` : restamFrase,
      // textos curtos "a partir de …" (menu, caixas das ferramentas e das guias): com o lançamento ligado, o preço vai sempre com a condição
      "{{PRECO_DESDE}}": ativo ? `${brl(precos.ate30)} no preço de lançamento (${vagas} primeiros pedidos pagos)` : brl(sv.precos.ate30),
      "{{LANC_PONTOS}}": `<span class="lanc-pontos" aria-hidden="true">${pontos}</span>`,
      // frase a mais na resposta "Quanto custa?" do FAQ (o FAQ gera também o dado estruturado, por isso não leva marcas LANC: só este marcador)
      "{{LANC_FAQ}}": ativo
        ? ` No preço de lançamento, os ${vagas} primeiros pedidos pagos do pacote Formatação ABNT saem por ${brl(precos.ate30)} (até 30 páginas) e ${brl(precos.de31a60)} (de 31 a 60 páginas).`
        : "",
    },
  };
}
