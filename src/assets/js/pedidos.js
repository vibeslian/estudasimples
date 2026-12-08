/* Pedido de formatação: formulário (/pedir-formatacao/) e página do pedido (/pedido/#código).
   Todo o texto que vem do servidor entra com textContent (nunca innerHTML). */
(function () {
  "use strict";
  var MAX = 25 * 1024 * 1024;

  function el(tag, attrs, filhos) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texto") e.textContent = attrs[k];
      else if (k === "onclick") e.addEventListener("click", attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    (filhos || []).forEach(function (f) { e.appendChild(typeof f === "string" ? document.createTextNode(f) : f); });
    return e;
  }
  function postar(rota, corpo) {
    return fetch(rota, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  }
  function reais(centavos) { return "R$ " + (centavos / 100).toFixed(2).replace(".", ","); }
  function dataBr(seg) { return new Date(seg * 1000).toLocaleDateString("pt-BR"); }
  function tamanho(b) { return b > 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(b / 1024)) + " KB"; }

  // ---------- Formulário ----------
  var form = document.getElementById("formPedido");
  if (form) {
    var erro = document.getElementById("pdErro");
    var enviar = document.getElementById("pdEnviar");
    var campoArq = document.getElementById("pdArquivo");
    var nomeArq = document.getElementById("pdArquivoNome");
    if (campoArq && nomeArq) campoArq.addEventListener("change", function () {
      var f = campoArq.files[0];
      nomeArq.textContent = f ? f.name + " · " + tamanho(f.size) : "Nenhum arquivo escolhido";
    });
    var campoManual = document.getElementById("pdManual");
    var nomeManual = document.getElementById("pdManualNome");
    if (campoManual && nomeManual) campoManual.addEventListener("change", function () {
      var f = campoManual.files[0];
      nomeManual.textContent = f ? f.name + " · " + tamanho(f.size) : "Nenhum manual anexado";
    });
    var atualizaPrecos = function () {
      var marcado = form.querySelector('input[name="pacote"]:checked');
      var pacote = marcado ? marcado.value : "formatacao";
      Array.prototype.forEach.call(form.querySelectorAll("b[data-banca]"), function (b) { b.textContent = b.getAttribute("data-" + pacote); });
      var aviso = document.getElementById("pdPrecosAviso");
      if (aviso) aviso.textContent = pacote === "banca" ? "(preços do Pronto para a banca)" : "(preços da Formatação ABNT)";
      var lanc = document.getElementById("pdLanc"); // aviso do preço de lançamento: só vale para a Formatação ABNT
      if (lanc) lanc.hidden = pacote === "banca";
    };
    // De qual página do site a pessoa chegou aqui: ?origem= / #origem= (vem da página do serviço ou de uma ferramenta) ou, sem isso,
    // a página anterior do próprio site. Nunca guarda endereços de outros sites. O servidor confere de novo o formato.
    var ORIGEM_RE = /^[a-z0-9\/][a-z0-9\/-]{0,79}$/;
    var origem = (new URLSearchParams(location.search).get("origem") || new URLSearchParams(location.hash.replace(/^#/, "")).get("origem") || "").toLowerCase();
    if (!ORIGEM_RE.test(origem)) {
      origem = "";
      try { var ant = new URL(document.referrer); if (ant.origin === location.origin && ant.pathname !== location.pathname) origem = ant.pathname.toLowerCase(); } catch (e) { /* sem página anterior */ }
      if (!ORIGEM_RE.test(origem)) origem = "";
    }
    var pedido = /[?&]pacote=(banca|formatacao)\b/.exec(location.search);
    if (pedido) { var op = form.querySelector('input[name="pacote"][value="' + pedido[1] + '"]'); if (op) op.checked = true; }
    Array.prototype.forEach.call(form.querySelectorAll('input[name="pacote"]'), function (r) { r.addEventListener("change", atualizaPrecos); });
    atualizaPrecos();
    var mostrarErro = function (t, campo) {
      erro.textContent = t; erro.hidden = !t;
      if (t) { if (campo) { campo.focus(); campo.setAttribute("aria-invalid", "true"); } erro.scrollIntoView({ block: "center" }); }
    };
    form.addEventListener("input", function (ev) { if (ev.target.removeAttribute) ev.target.removeAttribute("aria-invalid"); });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      mostrarErro("");
      var whats = document.getElementById("pdWhats");
      var arq = campoArq.files[0];
      var digitos = whats.value.replace(/\D/g, "");
      if (digitos.length !== 10 && digitos.length !== 11) return mostrarErro("Confira o WhatsApp: use o DDD e o número, por exemplo (63) 91234-5678.", whats);
      if (!arq) return mostrarErro("Anexe o arquivo do trabalho.", campoArq);
      if (arq.size > MAX) return mostrarErro("O arquivo é grande demais. O limite é de 25 MB.", campoArq);
      if (!/\.(docx|pdf)$/i.test(arq.name)) return mostrarErro("O arquivo precisa ser Word (.docx) ou PDF.", campoArq);
      var man = campoManual && campoManual.files[0];
      if (man && man.size > 10 * 1024 * 1024) return mostrarErro("O manual é grande demais. O limite é de 10 MB.", campoManual);
      if (man && !/\.(docx|pdf)$/i.test(man.name)) return mostrarErro("O manual precisa ser Word (.docx) ou PDF.", campoManual);
      if (!document.getElementById("pdConsent").checked) return mostrarErro("É preciso concordar com os Termos de Uso e a Política de Privacidade.", document.getElementById("pdConsent"));
      var dados = new FormData(form);
      dados.set("consentimento", "sim");
      if (origem) dados.set("origem", origem);
      enviar.disabled = true; enviar.textContent = "Enviando…";
      fetch("/api/pedidos", { method: "POST", body: dados })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (x) {
          if (!x.ok || !x.j.codigo) { mostrarErro((x.j && x.j.erro) || "Não foi possível enviar agora. Tente de novo em instantes."); enviar.disabled = false; enviar.textContent = "Enviar pedido"; return; }
          var link = location.origin + "/pedido/#" + x.j.codigo;
          form.hidden = true;
          var feito = document.getElementById("pdFeito");
          document.getElementById("pdLink").value = link;
          document.getElementById("pdAbrir").href = link;
          feito.hidden = false; feito.focus(); feito.scrollIntoView({ block: "start" });
        })
        .catch(function () { mostrarErro("Sem conexão. Confira a internet e tente de novo."); enviar.disabled = false; enviar.textContent = "Enviar pedido"; });
    });
    var copiar = document.getElementById("pdCopiar");
    var aviso = document.getElementById("pdCopiado");
    if (copiar) copiar.addEventListener("click", function () {
      var campo = document.getElementById("pdLink"); campo.select();
      var feito = function () { copiar.textContent = "Copiado"; if (aviso) aviso.textContent = "Link copiado."; };
      (navigator.clipboard ? navigator.clipboard.writeText(campo.value) : Promise.reject()).then(feito, function () { document.execCommand("copy"); feito(); });
    });
  }

  // ---------- Página do pedido ----------
  var app = document.getElementById("pedidoApp");
  if (!app) return;
  var m = /^#([A-Za-z0-9_-]{43})/.exec(location.hash);
  var codigo = m && m[1];
  var voltouDoPagamento = /(collection_status|status)=approved|payment_id=/.test(location.hash);
  var urlPrevia = null, urlsImg = [], previaCarregada = false;
  var tentativas = 0, temporizador = null, emCurso = false;

  // ---------- Janela de avaliação (8/12/2026): abre 1,5 s depois do primeiro download do pedido pago ----------
  // Só a nota é obrigatória. Fecha com X, «Agora não», clique fora ou Esc; fechada ou enviada, não volta a abrir neste aparelho.
  var CHAVE_AVAL = "es-aval-pedido-";
  var ROTULOS = ["", "Ruim", "Poderia ser melhor", "Bom", "Muito bom", "Excelente"];
  var SVGNS = "http://www.w3.org/2000/svg";
  var pedidoAtual = null, janelaAgendada = false, botaoOrigem = null;

  function lembra(id, v) { try { if (!localStorage.getItem(CHAVE_AVAL + id)) localStorage.setItem(CHAVE_AVAL + id, v); } catch (e) { /* modo privado: só não lembra */ } }
  function jaDecidiu(id) { try { return !!localStorage.getItem(CHAVE_AVAL + id); } catch (e) { return false; } }
  function icone(d, tam, classe) {
    var s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("width", tam); s.setAttribute("height", tam); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
    if (classe) s.setAttribute("class", classe);
    var p = document.createElementNS(SVGNS, "path"); p.setAttribute("d", d); s.appendChild(p);
    return s;
  }
  var D_ESTRELA = "M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z";
  var D_CHECK = "M5 12l5 5L20 7";
  var D_X = "M6 6l12 12M18 6L6 18";

  function agendaJanela(botao) {
    if (janelaAgendada) return;
    janelaAgendada = true; botaoOrigem = botao; // ao fechar, o foco volta ao botão de download que a pessoa tocou
    setTimeout(abreJanela, 1500);
  }

  function abreJanela() {
    var p = pedidoAtual;
    if (!p || p.status !== "pago" || p.avaliado || jaDecidiu(p.id) || document.querySelector(".avj-fundo")) return;
    var focoAntes = botaoOrigem || document.activeElement, nota = 0;
    var fundo = el("div", { class: "avj-fundo" });
    var caixa = el("div", { class: "avj-caixa", role: "dialog", "aria-modal": "true", "aria-labelledby": "avjTitulo", "aria-describedby": "avjSub" });
    var fechar = el("button", { class: "avj-x", type: "button", "aria-label": "Fechar" }, [icone(D_X, "20")]);
    var selo = el("p", { class: "avj-selo" }, [icone(D_CHECK, "16"), "Download iniciado"]);
    var sub = el("p", { id: "avjSub", class: "avj-sub", texto: "Toque nas estrelas. Leva 3 segundos." });
    var grupo = el("div", { class: "avj-estrelas", role: "group", "aria-label": "Sua nota, de 1 a 5 estrelas" });
    var botoes = [1, 2, 3, 4, 5].map(function (n) {
      var b = el("button", { type: "button", class: "avj-estrela", "aria-label": n + " de 5: " + ROTULOS[n], "aria-pressed": "false" }, [icone(D_ESTRELA, "44")]);
      b.addEventListener("click", function () { escolhe(n); });
      grupo.appendChild(b);
      return b;
    });
    var extremos = el("div", { class: "avj-extremos", "aria-hidden": "true" }, [el("span", { texto: "Ruim" }), el("span", { texto: "Excelente" })]);
    var rotulo = el("p", { class: "avj-rotulo", "aria-live": "polite" });
    var texto = el("textarea", { id: "avjTexto", name: "texto", rows: "3", maxlength: "600", placeholder: "O que você mais gostou? Algo poderia ser melhor?" });
    var nome = el("input", { id: "avjNome", name: "nome", type: "text", maxlength: "40", autocomplete: "given-name", placeholder: "Ex.: Camila S." });
    var armadilha = el("input", { name: "campo_extra", class: "avj-armadilha", tabindex: "-1", autocomplete: "off", "aria-hidden": "true", "data-lpignore": "true", "data-1p-ignore": "" });
    var erroP = el("p", { class: "pd-erro", role: "alert", hidden: "" });
    var enviar = el("button", { type: "submit", class: "btn btn-acento btn-grande avj-enviar", texto: "Enviar avaliação" });
    var form = el("form", { class: "avj-form", hidden: "", novalidate: "" }, [
      el("label", { for: "avjTexto" }, ["Quer contar mais? ", el("span", { texto: "(opcional)" })]), texto,
      el("label", { for: "avjNome" }, ["Seu nome ", el("span", { texto: "(opcional)" })]), nome, armadilha,
      el("p", { class: "avj-aviso" }, ["Sua nota aparece na página do serviço com o selo «Cliente verificado». O nome e o comentário só aparecem se você escrever. ", el("a", { href: "/politica-de-privacidade/#opinioes", target: "_blank", rel: "noopener", texto: "Privacidade" })]),
      erroP, enviar]);
    var agoraNao = el("button", { type: "button", class: "avj-agora-nao", texto: "Agora não" });
    caixa.append(fechar, selo, el("h2", { id: "avjTitulo", texto: "O que achou da formatação?" }), sub, grupo, extremos, rotulo, form, agoraNao);
    fundo.appendChild(caixa);
    document.body.appendChild(fundo);
    document.body.classList.add("avj-aberta");
    botoes[0].focus();

    function escolhe(n) {
      nota = n;
      botoes.forEach(function (b, i) { b.classList.toggle("cheia", i < n); b.setAttribute("aria-pressed", i === n - 1 ? "true" : "false"); });
      extremos.hidden = true; selo.hidden = true;
      rotulo.textContent = ROTULOS[n];
      sub.textContent = "Pode enviar só a nota, se quiser.";
      form.hidden = false;
    }
    function fecha() {
      lembra(p.id, "fechou");
      document.removeEventListener("keydown", tecla, true);
      fundo.remove();
      document.body.classList.remove("avj-aberta");
      if (focoAntes && focoAntes.focus && document.contains(focoAntes)) focoAntes.focus();
    }
    function tecla(ev) {
      if (ev.key === "Escape") { ev.preventDefault(); fecha(); return; }
      if (ev.key !== "Tab") return;
      var focaveis = Array.prototype.filter.call(caixa.querySelectorAll("button, textarea, input:not(.avj-armadilha), a[href]"), function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!focaveis.length) return;
      var primeiro = focaveis[0], ultimo = focaveis[focaveis.length - 1];
      if (ev.shiftKey && document.activeElement === primeiro) { ev.preventDefault(); ultimo.focus(); }
      else if (!ev.shiftKey && document.activeElement === ultimo) { ev.preventDefault(); primeiro.focus(); }
    }
    function obrigado() {
      var ok = el("button", { type: "button", class: "btn btn-grande avj-ok", texto: "Fechar" });
      ok.addEventListener("click", fecha);
      caixa.replaceChildren(fechar, el("div", { class: "avj-check" }, [icone(D_CHECK, "34")]), el("h2", { id: "avjTitulo", texto: "Obrigado!" }),
        el("p", { id: "avjSub", class: "avj-sub", texto: "Sua avaliação já aparece na página do serviço. Ela ajuda outros estudantes a decidir." }), ok);
      ok.focus();
    }
    document.addEventListener("keydown", tecla, true);
    fechar.addEventListener("click", fecha);
    agoraNao.addEventListener("click", fecha);
    fundo.addEventListener("click", function (ev) { if (ev.target === fundo) fecha(); });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!nota) return;
      enviar.disabled = true; enviar.textContent = "Enviando…"; erroP.hidden = true;
      postar("/api/pedido/avaliar", { codigo: codigo, nota: nota, texto: texto.value, nome: nome.value, campo_extra: armadilha.value })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
        .then(function (x) {
          if (x.ok || x.status === 409) { lembra(p.id, "enviou"); p.avaliado = true; obrigado(); return; }
          throw new Error((x.j && x.j.erro) || "Não foi possível enviar agora. Tente de novo.");
        })
        .catch(function (e) {
          erroP.textContent = e instanceof TypeError ? "Sem conexão. Tente de novo." : e.message;
          erroP.hidden = false; enviar.disabled = false; enviar.textContent = "Enviar avaliação";
        });
    });
  }

  function mostra(filhos) { app.replaceChildren.apply(app, filhos); }
  function cartao(filhos) { return el("div", { class: "pd-cartao" }, filhos); }
  function selo(t) { return el("span", { class: "etiqueta", texto: t }); }

  function baixar(tipo, botao, aviso) {
    botao.disabled = true; aviso.hidden = true;
    postar("/api/pedido/baixar/" + tipo, { codigo: codigo })
      .then(function (r) { if (!r.ok) throw r; return r.blob(); })
      .then(function (b) {
        var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "trabalho-formatado." + tipo;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        agendaJanela(botao);
      })
      .catch(function () { aviso.textContent = "Não foi possível baixar agora. Tente de novo ou chame no WhatsApp (63) 99216-7482."; aviso.hidden = false; })
      .then(function () { botao.disabled = false; });
  }

  function galeria() {
    return el("div", { class: "pd-galeria" }, urlsImg.map(function (u, i) {
      return el("a", { href: u, target: "_blank", rel: "noopener", "aria-label": "Abrir a página " + (i + 1) + " da prévia em tamanho grande" }, [el("img", { src: u, alt: "Prévia, página " + (i + 1), loading: "lazy" })]);
    }));
  }

  function desenha(p) {
    var ola = p.nome ? "Olá, " + p.nome + "! " : "";
    if (p.status === "recebido" || p.status === "em_andamento") {
      return mostra([cartao([selo(p.status === "recebido" ? "Pedido recebido" : "Em andamento"), el("h2", { texto: ola + "Estou cuidando do seu trabalho" }),
        el("p", { texto: "Assim que ficar pronto, você recebe uma mensagem no WhatsApp com este mesmo link para ver a prévia e pagar. Você só paga depois de ver a prévia." }),
        el("p", { class: "pd-nota", texto: "Pedido " + p.id + ". Guarde este link." })])]);
    }
    if (p.status === "pronto") {
      var partes = [selo("Seu trabalho está pronto"), el("h2", { texto: ola + "Veja a prévia e pague para baixar" })];
      if (urlsImg.length) partes.push(el("p", { texto: "Veja como ficou a formatação (toque numa imagem para ampliar):" }), galeria());
      if (urlPrevia) partes.push(el("p", {}, [el("a", { class: "btn", href: urlPrevia, target: "_blank", rel: "noopener", texto: "Abrir a prévia em PDF (abre em nova aba)" })]));
      if (!urlsImg.length && !urlPrevia) partes.push(el("p", { class: "pd-nota", texto: "A prévia não carregou. Recarregue a página ou chame no WhatsApp (63) 99216-7482." }));
      var pagar = el("button", { class: "btn btn-acento btn-grande", type: "button", texto: "Pagar com Pix ou cartão" });
      var aviso = el("p", { class: "pd-erro", role: "alert", hidden: "" });
      pagar.addEventListener("click", function () {
        pagar.disabled = true; pagar.textContent = "Abrindo o pagamento…";
        postar("/api/pedido/pagar", { codigo: codigo }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
          .then(function (x) {
            if (x.ok && x.j.url && /^https:\/\//.test(x.j.url)) { location.href = x.j.url; return; }
            if (x.ok && x.j.ja_pago) { carrega(false); return; }
            aviso.textContent = (x.j && x.j.erro) || "Não consegui abrir o pagamento agora."; aviso.hidden = false; pagar.disabled = false; pagar.textContent = "Pagar com Pix ou cartão";
          }).catch(function () { aviso.textContent = "Sem conexão. Tente de novo."; aviso.hidden = false; pagar.disabled = false; pagar.textContent = "Pagar com Pix ou cartão"; });
      });
      partes.push(el("p", { class: "pd-valor" }, [el("span", { texto: "Valor do serviço" }), el("b", { texto: reais(p.valor_centavos) })]), el("p", {}, [pagar]), aviso);
      if (p.pagamento_iniciado) partes.push(el("p", { class: "pd-nota", role: "status", texto: "Se você já pagou, aguarde um instante: esta página confirma o pagamento sozinha e libera o download." }));
      partes.push(el("p", { class: "pd-nota", texto: "O pagamento é feito no site do Mercado Pago, por Pix ou cartão. Quando for aprovado, o download libera aqui, na hora. Você pode desistir em até 7 dias: é só avisar pelo WhatsApp (63) 99216-7482, e eu devolvo o valor." }));
      return mostra([cartao(partes)]);
    }
    if (p.status === "pago") {
      pedidoAtual = p;
      var w = el("button", { class: "btn btn-acento btn-grande", type: "button", texto: "Baixar em Word (.docx)" });
      var d = el("button", { class: "btn btn-grande", type: "button", texto: "Baixar em PDF" });
      var avisoDl = el("p", { class: "pd-erro", role: "alert", hidden: "" });
      w.addEventListener("click", function () { baixar("docx", w, avisoDl); }); d.addEventListener("click", function () { baixar("pdf", d, avisoDl); });
      return mostra([cartao([selo("Pagamento confirmado"), el("h2", { texto: "Seu trabalho está liberado" }), el("p", {}, [w]), el("p", {}, [d]), avisoDl,
        el("p", { class: "pd-nota", texto: "Os arquivos ficam neste link até " + dataBr(p.apagar_em) + ". Guarde o link: se você voltar a ele, o download continua liberado. Depois dessa data eu apago tudo, como combinado. Se precisar de um ajuste, é só chamar no WhatsApp (63) 99216-7482." })])]);
    }
    if (p.status === "reembolsado") return mostra([cartao([selo("Reembolsado"), el("h2", { texto: "O pagamento deste pedido foi reembolsado" }), el("p", { texto: "O download não está mais disponível. Em caso de dúvida, chame no WhatsApp." })])]);
    mostra([cartao([el("h2", { texto: "Pedido não encontrado" })])]);
  }

  function carregaPrevia(p) {
    if (previaCarregada) return Promise.resolve();
    var tarefas = [];
    if (p.tem_previa) tarefas.push(postar("/api/pedido/previa", { codigo: codigo }).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (b) urlPrevia = URL.createObjectURL(b); }));
    (p.previa_imgs || []).forEach(function (n) {
      tarefas.push(postar("/api/pedido/previa-imagem", { codigo: codigo, n: n }).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (b) urlsImg[n - 1] = URL.createObjectURL(b); }));
    });
    return Promise.all(tarefas).then(function () { urlsImg = urlsImg.filter(Boolean); previaCarregada = !!(urlPrevia || urlsImg.length || (!p.tem_previa && !(p.previa_imgs || []).length)); }).catch(function () { /* mostra o que carregou */ });
  }

  function carrega(verificar) {
    clearTimeout(temporizador);
    if (emCurso) return;
    emCurso = true;
    if (!codigo) return mostra([cartao([el("h2", { texto: "Link incompleto" }), el("p", { texto: "Abra o link completo que chegou no seu WhatsApp, ou chame no WhatsApp do site." })])]);
    postar("/api/pedido/estado", { codigo: codigo, verificar: !!verificar }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (x) {
        if (x.status === 429) return mostra([cartao([el("h2", { texto: "Aguarde um instante" }), el("p", { texto: "Muitas consultas em pouco tempo. Esta página tenta de novo sozinha." })])]) || (temporizador = setTimeout(function () { carrega(true); }, 30000));
        if (!x.ok) return mostra([cartao([el("h2", { texto: "Pedido não encontrado" }), el("p", { texto: "O link pode estar incompleto, ou o pedido já foi apagado (os arquivos são apagados 15 dias depois da entrega)." })])]);
        var p = x.j.pedido;
        var depois = p.status === "pronto" ? carregaPrevia(p) : Promise.resolve();
        return depois.then(function () {
          desenha(p);
          // Pagamento em andamento (ou acabou de voltar do Mercado Pago): confere sozinho a cada 6 segundos, até uns 15 minutos
          if (p.status === "pronto" && (voltouDoPagamento || p.pagamento_iniciado) && tentativas++ < 80) temporizador = setTimeout(function () { carrega(true); }, tentativas < 20 ? 6000 : 30000); // 2 minutos de 6 em 6 s e depois de 30 em 30 s
        });
      })
      .catch(function () { mostra([cartao([el("h2", { texto: "Sem conexão" }), el("p", { texto: "Confira a internet e abra o link de novo." })])]); })
      .then(function () { emCurso = false; });
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && tentativas < 80) carrega(true); });
  carrega(voltouDoPagamento);
})();
