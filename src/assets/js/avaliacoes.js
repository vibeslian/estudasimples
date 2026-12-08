// Avaliações nas páginas de produto e do serviço (8/12/2026).
// 1) Busca as avaliações enviadas pelo site (/api/avaliacoes) e junta com as que já vêm na página.
// 2) Com pelo menos uma avaliação, mostra o resumo no topo da página (média, total e a mais recente).
// 3) Mostra o formulário: a avaliação enviada aparece na hora, na lista e no resumo.
// Tudo que vem do servidor entra como texto (textContent), nunca como HTML.
(function () {
  "use strict";
  var MESES = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
  var CAMINHO_ESTRELA = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z";
  var SVG = "http://www.w3.org/2000/svg";

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }
  function estrela(cheia) {
    var s = document.createElementNS(SVG, "svg");
    s.setAttribute("width", "16"); s.setAttribute("height", "16"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
    var p = document.createElementNS(SVG, "path");
    p.setAttribute("d", CAMINHO_ESTRELA); p.setAttribute("fill", cheia ? "currentColor" : "none");
    p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "1.6"); p.setAttribute("stroke-linejoin", "round");
    s.appendChild(p);
    return s;
  }
  function preencheEstrelas(alvo, nota) {
    alvo.replaceChildren();
    for (var k = 1; k <= 5; k++) alvo.appendChild(estrela(k <= Math.round(nota)));
    alvo.setAttribute("role", "img");
    alvo.setAttribute("aria-label", "Nota " + String(nota).replace(".", ",") + " de 5");
  }
  function dataCurta(iso) {
    var p = String(iso || "").split("-");
    return p.length === 3 ? Number(p[2]) + " " + MESES[Number(p[1]) - 1] + " " + p[0] : "";
  }
  function cartao(a) {
    var li = el("li", "opiniao opiniao--site");
    li.setAttribute("data-nota", String(a.nota));
    li.setAttribute("data-id", a.id);
    if (a.texto) { // a avaliação feita no pedido pode ter só a nota
      var bq = el("blockquote");
      a.texto.split(/\n+/).forEach(function (par) { bq.appendChild(el("p", null, par)); });
      li.appendChild(bq);
    }
    var est = el("span", "estrelas");
    preencheEstrelas(est, a.nota);
    li.appendChild(est);
    var autor = el("p", "opiniao-autor");
    autor.appendChild(el("strong", null, a.nome || "Cliente"));
    if (a.perfil) autor.appendChild(document.createTextNode(", " + a.perfil));
    li.appendChild(autor);
    if (a.verificado) {
      var meta = el("p", "opiniao-meta opiniao-verificada");
      var selo = document.createElementNS(SVG, "svg");
      selo.setAttribute("viewBox", "0 0 24 24"); selo.setAttribute("aria-hidden", "true");
      var circ = document.createElementNS(SVG, "path");
      circ.setAttribute("d", "M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zM7.8 12.3l2.8 2.8 5.6-5.8");
      circ.setAttribute("fill", "none"); circ.setAttribute("stroke", "currentColor"); circ.setAttribute("stroke-width", "2.2"); circ.setAttribute("stroke-linecap", "round"); circ.setAttribute("stroke-linejoin", "round");
      selo.appendChild(circ);
      meta.appendChild(selo);
      meta.appendChild(el("strong", null, "Cliente verificado"));
      meta.appendChild(document.createTextNode(" · pedido pago no site · " + dataCurta(a.data)));
      li.appendChild(meta);
    } else li.appendChild(el("p", "opiniao-meta", "Enviada pelo site · " + dataCurta(a.data)));
    return li;
  }

  function atualizaResumo(produto, bloco) {
    var topo = document.querySelector('[data-avaliacoes-topo="' + produto + '"]');
    var cartoes = bloco.querySelectorAll(".opiniao[data-nota]");
    var vazio = bloco.querySelector("[data-vazio]");
    if (vazio) vazio.hidden = bloco.querySelectorAll(".opiniao").length > 0;
    if (!cartoes.length) return;
    var soma = 0;
    cartoes.forEach(function (c) { soma += Number(c.getAttribute("data-nota")); });
    var media = Math.round((soma / cartoes.length) * 10) / 10;
    var mediaTxt = media.toFixed(1).replace(".", ",");
    var totalTxt = cartoes.length === 1 ? "1 avaliação" : cartoes.length + " avaliações";
    // Selo logo abaixo do título
    var selo = document.querySelector('[data-avaliacoes-selo="' + produto + '"]');
    if (selo) {
      preencheEstrelas(selo.querySelector("[data-estrelas]"), media);
      selo.querySelector("[data-media]").textContent = mediaTxt;
      selo.querySelector("[data-total]").textContent = totalTxt;
      selo.setAttribute("aria-label", "Nota " + mediaTxt + " de 5, " + totalTxt + ". Ver as avaliações");
      selo.hidden = false;
    }
    if (!topo) return;
    topo.querySelector("[data-media]").textContent = mediaTxt;
    preencheEstrelas(topo.querySelector("[data-estrelas]"), media);
    topo.querySelector("[data-total]").textContent = totalTxt;
    // Citação: a avaliação mais nova que tem comentário (as que têm só a nota entram na média, mas não na citação)
    var primeira = Array.prototype.find.call(bloco.querySelectorAll(".opiniao"), function (c) { var q = c.querySelector("blockquote"); return q && q.textContent.trim(); });
    var citacao = topo.querySelector(".av-topo-citacao");
    if (citacao) citacao.hidden = !primeira;
    if (primeira) {
      var texto = primeira.querySelector("blockquote").textContent.trim();
      topo.querySelector("[data-citacao]").textContent = "“" + (texto.length > 180 ? texto.slice(0, 177).replace(/\s+\S*$/, "") + "…" : texto) + "”";
      var nome = primeira.querySelector(".opiniao-autor strong");
      topo.querySelector("[data-autor]").textContent = nome ? nome.textContent : "";
    }
    topo.hidden = false;
  }

  function ligaFormulario(form, produto, bloco, lista) {
    var status = form.querySelector(".av-status");
    var botao = form.querySelector('button[type="submit"]');
    var texto = form.elements.texto;
    var conta = form.querySelector("[data-conta]");
    form.hidden = false;
    texto.addEventListener("input", function () { conta.textContent = String(texto.value.length); });
    function aviso(msg, tipo) { status.textContent = msg; status.className = "av-status" + (tipo ? " av-status--" + tipo : ""); }
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var nota = form.querySelector('input[name="nota"]:checked');
      if (!nota) { aviso("Escolha uma nota de 1 a 5 estrelas.", "erro"); form.querySelector('input[name="nota"]').focus(); return; }
      if (form.elements.nome.value.trim().length < 2) { aviso("Escreva o seu nome (pode ser só o primeiro nome e a inicial).", "erro"); form.elements.nome.focus(); return; }
      if (texto.value.trim().length < 15) { aviso("Conte um pouco mais: escreva pelo menos 15 letras.", "erro"); texto.focus(); return; }
      if (!form.elements.autorizo.checked) { aviso("Marque a autorização para publicar.", "erro"); form.elements.autorizo.focus(); return; }
      botao.disabled = true;
      aviso("Publicando…");
      fetch("/api/avaliacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          produto: produto, nota: Number(nota.value), nome: form.elements.nome.value, perfil: form.elements.perfil.value,
          texto: texto.value, autorizo: true, campo_extra: form.elements.campo_extra.value,
        }),
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.erro || "Não foi possível publicar agora. Tente de novo em instantes."); return j; });
      }).then(function (j) {
        var novo = cartao(j.avaliacao);
        lista.insertBefore(novo, lista.firstChild);
        atualizaResumo(produto, bloco);
        form.reset();
        conta.textContent = "0";
        aviso("Obrigado! A sua avaliação já está publicada.", "ok");
        novo.classList.add("opiniao--nova");
        novo.setAttribute("tabindex", "-1");
        novo.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }).catch(function (e) {
        aviso(e.message, "erro");
      }).then(function () { botao.disabled = false; });
    });
  }

  document.querySelectorAll("[data-avaliacoes]").forEach(function (bloco) {
    var produto = bloco.getAttribute("data-avaliacoes");
    var lista = bloco.querySelector("[data-lista]");
    var form = bloco.querySelector(".form-avaliacao");
    if (form) ligaFormulario(form, produto, bloco, lista);
    atualizaResumo(produto, bloco);
    fetch("/api/avaliacoes?produto=" + encodeURIComponent(produto)).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.ok || !Array.isArray(j.avaliacoes)) return;
      // As do site vêm antes (são as mais novas); as do arquivo continuam depois.
      var primeiro = lista.firstChild;
      j.avaliacoes.forEach(function (a) {
        if (!lista.querySelector('[data-id="' + a.id + '"]')) lista.insertBefore(cartao(a), primeiro);
      });
      atualizaResumo(produto, bloco);
    }).catch(function () { /* sem conexão com o servidor: a página continua com as avaliações que já tem */ });
  });
})();
