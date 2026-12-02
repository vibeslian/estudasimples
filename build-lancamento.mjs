// Preço de lançamento do serviço de formatação: por tempo limitado, o pacote Formatação ABNT custa menos.
// Tudo vem de site.config.json > servico.lancamento { ativo, vagas, usadas, precos: { ate30, de31a60 } }.
//  - O site mostra só o desconto ("Preço de lançamento", preço normal riscado, porcentagem). NÃO fala em número de pedidos nem em vagas:
//    o Lian achou (2/12/2026) que "5 primeiros pedidos" se lia como "5 chances para o mesmo cliente".
//  - "vagas" e "usadas" são uma META INTERNA: quantos pedidos pagos se quer com este preço e quantos já houve.
//    Quando "usadas" chega a "vagas", o próximo build desliga tudo sozinho. Para desligar antes, "ativo": false.
//  - Trechos entre <!--LANC:ON--> e <!--/LANC:ON--> só existem com o lançamento ligado; entre <!--LANC:OFF--> e <!--/LANC:OFF-->, só com ele desligado.
//  - {{PRECO_VIGENTE_*}} é o preço que vale HOJE para a Formatação ABNT (o de lançamento, se ligado; se não, o normal).
//  - {{PRECO_DESDE}} é o mesmo preço para as frases "a partir de …", já com a etiqueta ("R$ 60 (preço de lançamento)").
// Regras de honestidade que o build confere: o preço de lançamento é menor que o normal, e a porcentagem mostrada é arredondada para baixo.
// O build.mjs chama preparaLancamento().
const TAMANHOS = [["ate30", 30], ["de31a60", 60]]; // tamanho -> páginas usadas na conta do "preço por página" (o máximo da faixa)
const inteiroEntre = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

export function preparaLancamento(sv, brl) {
  const l = sv.lancamento || {};
  const onde = "site.config.json (servico.lancamento)";
  const ligado = l.ativo === true;
  if (ligado) {
    if (!inteiroEntre(l.vagas, 1, 50)) throw new Error(`${onde}: "vagas" deve ser um número inteiro de 1 a 50 (meta interna: quantos pedidos pagos com o preço de lançamento)`);
    if (!inteiroEntre(l.usadas, 0, l.vagas)) throw new Error(`${onde}: "usadas" deve ser um número inteiro de 0 a ${l.vagas} (quantos pedidos já pagaram com o preço de lançamento)`);
    for (const [t] of TAMANHOS) {
      const p = l.precos && l.precos[t];
      if (!inteiroEntre(p, 1, sv.precos[t] - 1)) throw new Error(`${onde}: "precos.${t}" deve ser um número inteiro menor que o preço normal (${sv.precos[t]})`);
    }
  }
  const ativo = ligado && l.usadas < l.vagas;
  const precos = ativo ? l.precos : sv.precos; // desligado: os marcadores continuam existindo, com o preço normal
  const pct = (t) => Math.floor((1 - precos[t] / sv.precos[t]) * 100); // para baixo: nunca promete mais desconto do que dá
  const porPagina = (t, paginas) => "R$ " + (precos[t] / paginas).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
      "{{LANC_ECON_ATE30}}": brl(sv.precos.ate30 - precos.ate30),
      "{{LANC_ECON_31A60}}": brl(sv.precos.de31a60 - precos.de31a60),
      "{{LANC_PAG_ATE30}}": porPagina("ate30", 30),
      "{{LANC_PAG_31A60}}": porPagina("de31a60", 60),
      // textos curtos "a partir de …" (menu, caixas das ferramentas e das guias): com o lançamento ligado, o preço vai sempre com a etiqueta
      "{{PRECO_DESDE}}": ativo ? `${brl(precos.ate30)} (preço de lançamento)` : brl(sv.precos.ate30),
      // frase a mais na resposta "Quanto custa?" do FAQ (o FAQ gera também o dado estruturado, por isso não leva marcas LANC: só este marcador)
      "{{LANC_FAQ}}": ativo
        ? ` No preço de lançamento, por tempo limitado, o pacote Formatação ABNT sai por ${brl(precos.ate30)} (até 30 páginas) e ${brl(precos.de31a60)} (de 31 a 60 páginas).`
        : "",
    },
  };
}
