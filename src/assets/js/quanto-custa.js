// Calculadora do guia «Quanto custa formatar um TCC em 2026» (/guias/quanto-custa-formatar-tcc/).
// Tudo acontece no navegador: nada é enviado nem guardado.
// Os preços vêm do HTML (data-* do formulário), que o build preenche com site.config.json > servico:
//   data-normal30 / data-normal60 = preço normal; data-vigente30 / data-vigente60 = preço de hoje (o de lançamento, se ligado).
// Mercado (só formatação): de R$ 1 a R$ 5 por página (pesquisa de 1º/12/2026, docs/competencia/2026-12/informe-2-servicios.md).
const MERCADO_MIN_POR_PAGINA = 1;
const MERCADO_MAX_POR_PAGINA = 5;
const MEIO_DO_MERCADO = 3; // R$ 3 por página: o meio da faixa de R$ 1 a R$ 5
const LIMITE_FAIXA_1 = 30; // até 30 páginas: preço da primeira faixa
const LIMITE_FAIXA_2 = 60; // de 31 a 60 páginas: preço da segunda faixa; acima disso, orçamento
const MAX_PAGINAS = 999;

const $ = (id) => document.getElementById(id);
const form = $("calcular");
const brl = (n) => "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
const numero = (k) => Number(form.dataset[k]);

function precoDoMeu(paginas) {
  if (paginas <= LIMITE_FAIXA_1) return { vigente: numero("vigente30"), normal: numero("normal30") };
  if (paginas <= LIMITE_FAIXA_2) return { vigente: numero("vigente60"), normal: numero("normal60") };
  return null; // acima de 60 páginas o preço é combinado antes
}

function leituraDe(paginas, vigente) {
  if (vigente === null) return "Acima de 60 páginas o preço é combinado: você manda o arquivo e eu respondo com o valor antes de você pagar.";
  if (vigente > paginas * MERCADO_MAX_POR_PAGINA) return "Em trabalhos curtos o preço por página fica mais alto, porque o valor é fechado para até 30 páginas.";
  if (vigente < paginas * MEIO_DO_MERCADO) return "Abaixo do meio do mercado para esse tamanho, com prévia antes de pagar.";
  return "Perto do meio do mercado para esse tamanho, com prévia antes de pagar.";
}

let ultimo = 30; // último número de páginas mostrado: volta para ele se a pessoa deixa o campo vazio

function mostra(paginas) {
  ultimo = paginas;
  const min = paginas * MERCADO_MIN_POR_PAGINA;
  const max = paginas * MERCADO_MAX_POR_PAGINA;
  const meu = precoDoMeu(paginas);
  const vigente = meu ? meu.vigente : null;
  $("faixa").textContent = `${brl(min)} a ${brl(max)}`;
  $("pontaMin").textContent = brl(min);
  $("pontaMax").textContent = brl(max);

  const riscado = $("riscado");
  const comDesconto = !!meu && meu.vigente < meu.normal;
  riscado.hidden = !comDesconto;
  if (comDesconto) riscado.innerHTML = `<span class="sr-only">de </span>${brl(meu.normal)}`;
  $("total").innerHTML = meu ? `${comDesconto ? '<span class="sr-only">por </span>' : ""}${brl(vigente)}` : "orçamento";
  $("porPagina").textContent = meu ? `sai a ${brl(Math.round((vigente / paginas) * 100) / 100)} por página` : "combinado antes de você pagar";

  const marca = $("marca");
  marca.hidden = !meu;
  if (meu) marca.style.left = `${Math.max(2, Math.min(98, ((vigente - min) / (max - min)) * 100))}%`;

  const range = $("pagsRange");
  const pct = ((Number(range.value) - Number(range.min)) / (Number(range.max) - Number(range.min))) * 100;
  range.style.setProperty("--pct", `${pct}%`);
  range.setAttribute("aria-valuetext", `${paginas} páginas`);

  $("leitura").textContent = leituraDe(paginas, vigente);
  const botao = $("botaoPedir");
  if (meu) {
    botao.href = "/pedir-formatacao/?pacote=formatacao";
    botao.innerHTML = `<span>Pedir a formatação por <span id="botaoValor">${brl(vigente)}</span></span>`;
  } else {
    botao.href = "/pedir-formatacao/";
    botao.textContent = "Pedir um orçamento";
  }
}

function lePaginas(valor) {
  const n = Math.round(Number(String(valor).replace(",", ".")));
  if (!Number.isFinite(n) || n < 1) return null;
  return Math.min(n, MAX_PAGINAS);
}

if (form) {
  const range = $("pagsRange");
  const campo = $("pagsNum");
  form.addEventListener("submit", (e) => e.preventDefault());
  range.addEventListener("input", () => {
    const n = lePaginas(range.value);
    campo.value = String(n);
    mostra(n);
  });
  campo.addEventListener("input", () => {
    const n = lePaginas(campo.value);
    if (n === null) return; // campo vazio enquanto a pessoa digita: mantém o último resultado
    range.value = String(Math.max(Number(range.min), Math.min(Number(range.max), n)));
    mostra(n);
  });
  campo.addEventListener("change", () => {
    const n = lePaginas(campo.value) ?? ultimo;
    campo.value = String(n);
    mostra(n);
  });
  mostra(lePaginas(campo.value) ?? 30);
}
