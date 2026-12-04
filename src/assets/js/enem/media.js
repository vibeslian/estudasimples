// Calculadora de média: as notas ficam só no navegador (nada é enviado nem guardado).
// Dois modos: «Já tenho as notas» (média do ano + passou / recuperação / reprovou) e «Falta uma nota» (quanto tirar na última etapa).
import { lerNota, calculaUltimaNota, calculaMedia, corta2 } from "./calculos.js";

const $ = (id) => document.getElementById(id);
const NOMES = { 4: "bimestre", 3: "trimestre", 2: "semestre" };
const VEREDICTOS = { passou: "Passou", recuperacao: "Recuperação", reprovou: "Reprovou" };
const fmt = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmtNota = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 }); // 7,25 aparece como 7,25 (a conta usa 7,25)
const fmt3 = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 3 });
const corta3 = (x) => Math.floor(Math.round(x * 1e6) / 1e3) / 1e3; // a conta mostra até 3 casas, cortando (nunca arredonda para cima)
const virgula = (x) => String(Math.round(x * 100) / 100).replace(".", ",");
const ponto = (x) => (x < 2 ? "ponto" : "pontos"); // 0,6 ponto, 1,5 ponto, 2 pontos
let modo = "media";
let interagiu = false; // o leitor de tela só ouve o resultado depois que a pessoa mexe em algo
let timerVivo;
const guardadas = []; // notas digitadas, por posição: sobrevivem à troca de modo e de divisão do ano

const etapas = () => Number($("etapas").value);

function elemento(tag, props = {}, texto) {
  const el = document.createElement(tag);
  Object.assign(el, props);
  if (texto !== undefined) el.textContent = texto;
  return el;
}

// (re)monta as linhas de notas e de pesos conforme o modo e o número de etapas, guardando o que já foi digitado
function montaLinhas() {
  const n = etapas();
  const nome = NOMES[n];
  document.querySelectorAll("#notas input").forEach((inp, i) => { guardadas[i] = inp.value; });
  const antigosPesos = [...document.querySelectorAll("#pesos input")].map((i) => i.value);
  const notas = $("notas");
  notas.replaceChildren();
  const quantas = modo === "media" ? n : n - 1;
  for (let i = 1; i <= quantas; i++) {
    const linha = elemento("div", { className: "linha-nota" });
    linha.append(elemento("label", { htmlFor: "nota" + i }, `${i}º ${nome}`));
    linha.append(elemento("input", { id: "nota" + i, type: "text", inputMode: "decimal", placeholder: "0 a 10", value: guardadas[i - 1] || "" }));
    notas.append(linha);
  }
  if (modo === "falta") {
    const ultima = elemento("div", { className: "linha-nota" });
    ultima.append(elemento("span", { className: "rotulo" }, `${n}º ${nome}`));
    ultima.firstChild.style.cssText = "margin:0;flex:1 1 auto;color:var(--texto-suave)";
    ultima.append(elemento("span", { className: "a-calcular" }, "a calcular"));
    notas.append(ultima);
  }
  $("notasRotulo").textContent = modo === "media" ? "Suas notas" : "Notas que você já tem";
  $("campoMinima").hidden = modo !== "media";
  $("maisTitulo").textContent = modo === "media" ? "Mais opções: pesos, nota máxima e média mínima" : "Mais opções: pesos e nota máxima";

  const pesos = $("pesos");
  pesos.replaceChildren();
  for (let i = 1; i <= n; i++) {
    const linha = elemento("div", { className: "linha-nota" });
    linha.append(elemento("label", { htmlFor: "peso" + i }, `Peso do ${i}º ${nome}`));
    linha.append(elemento("input", { id: "peso" + i, type: "text", inputMode: "decimal", className: "peso", value: antigosPesos[i - 1] || "1" }));
    pesos.append(linha);
  }
}

function anuncia(texto) {
  clearTimeout(timerVivo);
  if (!interagiu) return;
  timerVivo = setTimeout(() => { $("vivo").textContent = texto; }, 700);
}

// marca o campo com problema (borda e fundo de aviso + aria-invalid) e tira a marca dos outros
function marca(ids) {
  document.querySelectorAll(".enem input").forEach((i) => i.removeAttribute("aria-invalid"));
  ids.forEach((id) => { if ($(id)) $(id).setAttribute("aria-invalid", "true"); });
}

// marca vertical na barra (média da escola e, se houver, a média mínima) com o rótulo embaixo
function poeMarca(marcaId, rotuloId, pct, texto) {
  const visivel = pct !== null;
  $(marcaId).hidden = !visivel;
  $(rotuloId).hidden = !visivel;
  if (!visivel) return;
  $(marcaId).style.left = pct + "%";
  $(rotuloId).style.left = Math.min(84, Math.max(16, pct)) + "%"; // longe do 0 e do 10 nas pontas
  $(rotuloId).textContent = texto;
}

function mostra({ estado, pergunta, numero = "–", conta = "", barra = 0, vivo, passos = false, veredicto = null, explica = "", marcas = null }) {
  $("resultado").dataset.estado = estado;
  $("pergunta").textContent = pergunta;
  $("numNota").textContent = numero;
  $("veredicto").hidden = !veredicto;
  $("veredictoTexto").textContent = veredicto ? VEREDICTOS[veredicto] : "";
  $("explica").textContent = explica;
  $("explica").hidden = !explica;
  $("conta").textContent = conta;
  const movel = [explica, conta].filter(Boolean).join(" ");
  $("contaMovel").textContent = movel;
  $("contaMovel").hidden = !movel;
  $("passos").hidden = !passos;
  $("barra").style.width = barra + "%";
  poeMarca("marcaMedia", "rotMedia", marcas ? marcas.media : null, marcas ? marcas.rotMedia : "");
  poeMarca("marcaMin", "rotMin", marcas && marcas.minima !== null ? marcas.minima : null, marcas ? marcas.rotMin : "");
  $("escala").classList.toggle("com-min", !!(marcas && marcas.minima !== null));
  anuncia(vivo || [pergunta, numero !== "–" ? numero : "", veredicto ? VEREDICTOS[veredicto] + "." : "", explica, conta].filter(Boolean).join(" "));
}

const erro = (pergunta) => mostra({ estado: "erro", pergunta });
const neutro = (pergunta) => mostra({ estado: "neutro", pergunta });

// lê e confere o que é comum aos dois modos; devolve null se já mostrou um aviso
function lerComum(nome) {
  const maximaTexto = $("maxima").value.trim();
  const maxima = maximaTexto === "" ? 10 : lerNota(maximaTexto);
  if (maxima === null || maxima <= 0) {
    marca(["maxima"]);
    erro("A nota máxima precisa ser um número maior que zero (por exemplo, 10).");
    return null;
  }
  $("escalaMax").textContent = virgula(maxima);
  const mediaTexto = $("media").value.trim();
  const media = lerNota(mediaTexto);
  const notasTexto = [...document.querySelectorAll("#notas input")].map((i) => i.value.trim());
  const notas = notasTexto.map(lerNota);
  const pesos = [...document.querySelectorAll("#pesos input")].map((i) => lerNota(i.value));
  marca([]);
  if (mediaTexto !== "" && media === null) {
    marca(["media"]);
    erro("Não entendi a média da escola: use um número como 6 ou 6,5.");
    return null;
  }
  // primeiro o que foi digitado errado (mesmo que ainda falte outra nota), depois o que falta
  const invalida = notas.findIndex((x, i) => notasTexto[i] !== "" && (x === null || x > maxima));
  if (invalida !== -1) {
    marca(["nota" + (invalida + 1)]);
    erro(`A nota do ${invalida + 1}º ${nome} não está certa: use um número de 0 a ${virgula(maxima)}, como 7,5.`);
    return null;
  }
  return { maxima, media, mediaTexto, notas, notasTexto, pesos };
}

function pesosRuins(pesos) {
  const ruim = pesos.findIndex((p) => p === null || p <= 0);
  if (ruim === -1) return false;
  marca(["peso" + (ruim + 1)]);
  erro("Os pesos precisam ser números maiores que zero (use 1 se todas as etapas valem igual).");
  return true;
}

function mediaForaDoLimite(media, maxima) {
  if (media > 0 && media <= maxima) return false;
  marca(["media"]);
  erro(`A média precisa ser maior que 0 e no máximo ${virgula(maxima)}.`);
  return true;
}

// ---------- modo «Já tenho as notas» ----------
function calculaJaTenho(n, nome) {
  const c = lerComum(nome);
  if (!c) return;
  const { maxima, media, notas, notasTexto, pesos } = c;
  if (notasTexto.every((t) => t === "")) return neutro("Preencha as suas notas e a média da sua escola.");
  const faltando = notasTexto.findIndex((t) => t === "");
  if (faltando !== -1) return neutro(`Falta a nota do ${faltando + 1}º ${nome}.`);
  if (pesosRuins(pesos)) return;
  if (media !== null && mediaForaDoLimite(media, maxima)) return;
  const minimaTexto = $("minima").value.trim();
  const minima = lerNota(minimaTexto);
  if (minimaTexto !== "" && minima === null) {
    marca(["minima"]);
    return erro("Não entendi a média mínima: use um número como 3 ou 3,5.");
  }
  if (minima !== null && media !== null && minima >= media) {
    marca(["minima"]);
    return erro("A média mínima para ter recuperação precisa ser menor que a média para passar.");
  }

  const r = calculaMedia(notas, pesos, media, maxima, media === null ? null : minima);
  if (r.estado !== "ok") return erro(r.motivo);
  const comPesos = pesos.some((p) => p !== 1);
  const exata = fmt3.format(corta3(r.media));
  const conta = comPesos
    ? `Média ponderada: (${notas.map((x, i) => `${fmtNota.format(x)} × ${virgula(pesos[i])}`).join(" + ")}) ÷ ${virgula(r.somaPesos)} = ${exata}.`
    : `A conta: (${notas.map((x) => fmtNota.format(x)).join(" + ")}) ÷ ${n} = ${exata}.`;
  const numero = fmtNota.format(corta2(r.media));
  const barra = Math.min(100, (r.media / maxima) * 100);
  if (media === null) {
    return mostra({ estado: "neutro", pergunta: "Sua média no ano", numero, conta, barra, explica: "Coloque a média da sua escola para ver se você passou." });
  }
  const mediaTxt = fmtNota.format(media);
  const marcas = {
    media: (media / maxima) * 100, rotMedia: `média ${mediaTxt}`,
    minima: minima !== null ? (minima / maxima) * 100 : null, rotMin: minima !== null ? `mínima ${fmtNota.format(minima)}` : "",
  };
  let explica;
  if (r.veredicto === "passou") {
    explica = `Pela nota, você passou: atingiu a média ${mediaTxt} da sua escola${r.folga > 0 ? `, com ${fmtNota.format(r.folga)} ${ponto(r.folga)} de folga` : ""}. Para ser aprovado, também é preciso ter pelo menos 75% de frequência nas aulas.`;
  } else if (r.veredicto === "recuperacao") {
    explica = `Faltaram ${fmtNota.format(r.falta)} ${ponto(r.falta)} para a média ${mediaTxt} da sua escola.` +
      (r.falta <= 0.1 ? " Faltou bem pouco: se a sua escola arredonda a média, confira no regimento como ela faz a conta." : " Veja no regimento como a recuperação funciona na sua escola.");
  } else {
    explica = `Sua média ficou abaixo de ${fmtNota.format(minima)}, a média mínima que você informou para ter recuperação. Antes de dar como certo, confirme na secretaria da escola.`;
  }
  mostra({ estado: r.veredicto, pergunta: "Sua média no ano", numero, conta, barra, veredicto: r.veredicto, explica, marcas, passos: r.veredicto !== "passou" });
}

// ---------- modo «Falta uma nota» ----------
function calculaFalta(n, nome) {
  const c = lerComum(nome);
  if (!c) return;
  const { maxima, media, notas, notasTexto, pesos } = c;
  if (media === null || notasTexto.every((t) => t === "")) return neutro("Preencha a média da escola e as notas que você já tem.");
  const faltando = notasTexto.findIndex((t) => t === "");
  if (faltando !== -1) return neutro(`Falta a nota do ${faltando + 1}º ${nome}.`);
  if (pesosRuins(pesos)) return;
  if (mediaForaDoLimite(media, maxima)) return;

  const r = calculaUltimaNota(notas, pesos, media, maxima);
  if (r.estado === "invalido") return erro(r.motivo);
  const comPesos = pesos.some((p) => p !== 1);
  const mediaTxt = fmt.format(media);
  const detalhe = comPesos ? "Média ponderada, com os pesos que você colocou." : "Média aritmética simples.";
  if (r.estado === "ja-passou") {
    return mostra({ estado: "ok", pergunta: `Com média ${mediaTxt}, você já garantiu essa média: mesmo tirando 0 no ${n}º ${nome}, ela não cai abaixo disso (confira também as outras regras da sua escola).`, numero: "0,0", conta: detalhe });
  }
  if (r.estado === "impossivel") {
    return mostra({ estado: "aviso", pergunta: `Para fechar com média ${mediaTxt}, o ${n}º ${nome} teria que valer`, numero: fmt.format(r.precisa), conta: `A nota máxima é ${virgula(maxima)}, então só com a última etapa não dá. Isso não quer dizer que o ano está perdido: muitas escolas têm outras formas de recuperar. ${detalhe}`, barra: 100, passos: true });
  }
  const numeros = notas.map((x) => fmtNota.format(x));
  const conta = comPesos
    ? `Média ponderada: soma dos pesos = ${virgula(r.somaPesos)}.`
    : `A conta: (${numeros.join(" + ")} + ${fmt.format(r.precisa)}) ÷ ${n} = ${fmt.format((r.jaTem + r.precisa) / n)}. ${detalhe}`;
  mostra({ estado: "ok", pergunta: `Para fechar o ano com média ${mediaTxt}, você precisa tirar no ${n}º ${nome}:`, numero: fmt.format(r.precisa), conta, barra: Math.min(100, (r.precisa / maxima) * 100) });
}

function calcula() {
  const n = etapas();
  if (modo === "media") calculaJaTenho(n, NOMES[n]);
  else calculaFalta(n, NOMES[n]);
}

function trocaModo(novo) {
  if (novo === modo) return;
  modo = novo;
  $("modoMedia").setAttribute("aria-pressed", String(modo === "media"));
  $("modoFalta").setAttribute("aria-pressed", String(modo === "falta"));
  interagiu = true;
  montaLinhas();
  calcula();
}

$("form").addEventListener("submit", (e) => e.preventDefault());
$("form").addEventListener("input", () => { interagiu = true; calcula(); });
$("etapas").addEventListener("change", () => { interagiu = true; montaLinhas(); calcula(); });
$("modoMedia").addEventListener("click", () => trocaModo("media"));
$("modoFalta").addEventListener("click", () => trocaModo("falta"));
montaLinhas();
calcula();
