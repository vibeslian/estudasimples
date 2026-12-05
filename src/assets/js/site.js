// JS mínimo do site: (1) aparecer suavemente ao rolar, (2) pausar as manchas quando saem da tela.
// Nada disso roda dentro do formulário ou da prévia da capa.
(function () {
  var reduzir = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var itens = document.querySelectorAll(".revelar");

  // Menu: no computador "Ferramentas" abre um painel; no celular o botão abre a lista. Sem JavaScript os links continuam normais.
  try {
    var botao = document.getElementById("menuBotao");
    var menu = document.getElementById("menuPrincipal");
    var grupo = document.querySelector(".nav-grupo");
    var gatilho = document.querySelector(".nav-ferramentas");
    var movel = window.matchMedia("(max-width: 899px)");
    var fechaPainel = function (devolveFoco) {
      if (!grupo) return;
      grupo.classList.remove("aberto");
      if (gatilho) { gatilho.setAttribute("aria-expanded", "false"); if (devolveFoco) gatilho.focus(); }
    };
    var fechaMenu = function (devolveFoco) {
      if (!menu) return;
      menu.classList.remove("aberto");
      if (botao) { botao.setAttribute("aria-expanded", "false"); botao.setAttribute("aria-label", "Abrir o menu"); if (devolveFoco) botao.focus(); }
    };
    if (gatilho && grupo) {
      gatilho.setAttribute("role", "button");
      gatilho.setAttribute("aria-controls", "menuFerramentas");
      gatilho.setAttribute("aria-expanded", "false"); // no computador é um botão que abre o painel (sem JavaScript continua sendo o link para as ferramentas)
      var alterna = function (e) {
        if (movel.matches) return; // no celular as ferramentas já aparecem na lista do menu
        e.preventDefault();
        var abrir = !grupo.classList.contains("aberto");
        grupo.classList.toggle("aberto", abrir);
        gatilho.setAttribute("aria-expanded", String(abrir));
      };
      gatilho.addEventListener("click", alterna);
      gatilho.addEventListener("keydown", function (e) { if (e.key === " ") alterna(e); });
    }
    // página atual marcada no menu (aria-current)
    var atual = location.pathname.replace(/index\.html$/, "");
    document.querySelectorAll(".nav > a:not(.btn), .mega a").forEach(function (a) {
      var h = a.getAttribute("href") || "";
      if (h.split("?")[0].split("#")[0] === atual && h.indexOf("#") === -1) a.setAttribute("aria-current", "page");
    });
    // 6) um link do menu que leva para a mesma página (ex.: /#escolha) fecha o menu do celular
    if (menu) menu.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a") : null;
      if (a && menu.classList.contains("aberto")) fechaMenu(false);
    });
    if (botao && menu) {
      botao.addEventListener("click", function () {
        var abrir = !menu.classList.contains("aberto");
        menu.classList.toggle("aberto", abrir);
        botao.setAttribute("aria-expanded", String(abrir));
        botao.setAttribute("aria-label", abrir ? "Fechar o menu" : "Abrir o menu");
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (grupo && grupo.classList.contains("aberto")) { fechaPainel(true); return; }
      if (menu && menu.classList.contains("aberto")) fechaMenu(true);
    });
    document.addEventListener("click", function (e) {
      if (grupo && grupo.classList.contains("aberto") && !grupo.contains(e.target)) fechaPainel(false);
      if (menu && menu.classList.contains("aberto") && !menu.contains(e.target) && botao && !botao.contains(e.target)) fechaMenu(false);
    });
    document.addEventListener("focusin", function (e) {
      if (grupo && grupo.classList.contains("aberto") && !grupo.contains(e.target)) fechaPainel(false); // o foco saiu do painel
    });
    var aoMudarTela = function () { fechaPainel(false); fechaMenu(false); };
    if (movel.addEventListener) movel.addEventListener("change", aoMudarTela);
  } catch (e) { /* os links do menu continuam funcionando sem isto */ }

  // «Pular para o conteúdo»: depois do clique o foco passa para o conteúdo (senão o foco do teclado fica «perdido» no topo)
  try {
    var pular = document.querySelector("a.skip");
    if (pular) pular.addEventListener("click", function () {
      var alvo = document.getElementById((pular.getAttribute("href") || "").slice(1));
      if (alvo) { alvo.setAttribute("tabindex", "-1"); alvo.focus(); }
    });
  } catch (e) { /* o link continua funcionando sem isto */ }

  // Tabelas largas no celular: se passam da tela, uma linha avisa que dá para deslizar (sem isso a coluna da direita fica escondida sem pista).
  try {
    var dicaRolar = function () {
      document.querySelectorAll(".rolavel, .kit-tabela-caixa, .ref-rolavel").forEach(function (c) {
        var dica = c.nextElementSibling && c.nextElementSibling.classList.contains("dica-rolar") ? c.nextElementSibling : null;
        var larga = c.scrollWidth > c.clientWidth + 2;
        if (larga && !dica) {
          dica = document.createElement("p");
          dica.className = "dica-rolar";
          dica.textContent = "Deslize a tabela para o lado para ver tudo →";
          c.parentNode.insertBefore(dica, c.nextSibling);
        } else if (!larga && dica) dica.remove();
      });
    };
    dicaRolar();
    window.addEventListener("resize", dicaRolar);
  } catch (e) { /* a tabela continua rolando sem a dica */ }

  // Botão «Imprimir» de um bloco (data-imprimir="id"): marca o corpo da página para o CSS de impressão mostrar só aquele bloco.
  try {
    document.querySelectorAll("[data-imprimir]").forEach(function (b) {
      b.hidden = false;
      b.addEventListener("click", function () {
        document.body.classList.add("imprimindo-" + b.getAttribute("data-imprimir"));
        window.print();
      });
    });
    window.addEventListener("afterprint", function () {
      Array.prototype.slice.call(document.body.classList).forEach(function (c) { if (c.indexOf("imprimindo-") === 0) document.body.classList.remove(c); });
    });
  } catch (e) { /* sem JavaScript o botão não faz nada; o navegador ainda imprime a página */ }

  window.__siteJs = true; // avisa ao head-common.html que este arquivo carregou (ele revela as seções se não carregar)

  // Capa de exemplo da portada: "se escreve sozinha" uma vez (só no computador, onde ela aparece; com movimento reduzido já vem pronta).
  // Cada letra ganha um <span> só enquanto escreve: só a opacidade muda (CLS 0). Ao terminar, o texto original volta (mantém o kerning).
  // Dentro de try/catch: se algo falhar aqui, o resto da página (as seções que aparecem ao rolar) continua funcionando.
  try {
    var capa = document.querySelector(".mini-capa");
    if (capa && !reduzir && capa.offsetParent !== null) {
      var hero = capa.parentNode, letras = [], grupos = [], nos = [];
      var caminho = document.createTreeWalker(capa, NodeFilter.SHOW_TEXT);
      while (caminho.nextNode()) if (caminho.currentNode.nodeValue.trim()) nos.push(caminho.currentNode);
      nos.forEach(function (no) {
        var frag = document.createDocumentFragment(), grupo = { no: no, spans: [] };
        Array.from(no.nodeValue).forEach(function (c) { var s = document.createElement("span"); s.className = "ch"; s.textContent = c; frag.appendChild(s); letras.push(s); grupo.spans.push(s); });
        no.parentNode.replaceChild(frag, no);
        grupos.push(grupo);
      });
      capa.classList.add("digitando");
      hero.classList.add("espera");
      var inicio = null, pos = 0, MS = 22, ATRASO = 1500;
      var restaura = function () {
        grupos.forEach(function (g) { var p = g.spans[0].parentNode; p.insertBefore(g.no, g.spans[0]); g.spans.forEach(function (s) { p.removeChild(s); }); });
        capa.classList.remove("digitando");
        hero.classList.remove("espera");
      };
      var escreve = function (t) {
        if (inicio === null) inicio = t;
        var n = Math.floor((t - inicio - ATRASO) / MS);
        while (pos <= n && pos < letras.length) letras[pos++].classList.add("on");
        if (pos < letras.length) requestAnimationFrame(escreve); else setTimeout(restaura, 250);
      };
      requestAnimationFrame(escreve);
    }
  } catch (e) { /* sem a animação, a capa fica pronta como no HTML */ }

  if (reduzir || !("IntersectionObserver" in window)) {
    itens.forEach(function (el) { el.classList.add("visivel"); });
    return;
  }

  var io = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("visivel"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  itens.forEach(function (el) { io.observe(el); });

  var manchas = document.querySelectorAll(".manchas");
  if (manchas.length) {
    var io2 = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { e.target.classList.toggle("pausado", !e.isIntersecting); });
    });
    manchas.forEach(function (m) { io2.observe(m); });
  }
})();

// Contador anônimo do Estuda Simples: conta a visita da página, os cliques nos botões de compra, as visitas
// (origem em categoria, aparelho, se viu uma segunda página) e o tempo na página em faixas.
// Sem cookies e sem dados pessoais (só o caminho da página e o tipo de evento). Só funciona no site publicado.
(function () {
  if (location.hostname !== "estudasimples.com.br" || !navigator.sendBeacon) return;
  function envia(evento) {
    try { navigator.sendBeacon("/api/m", JSON.stringify({ p: location.pathname, e: evento })); } catch (e) { /* o contador nunca atrapalha a página */ }
  }
  function tipo(href) {
    if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) return "whatsapp";
    if (/^https?:\/\/pay\.hotmart\.com\//.test(href)) return "hotmart";
    if (/^https?:\/\/go\.hotmart\.com\//.test(href)) return "curso";
    if (/^https?:\/\/(www\.)?(amazon\.com\.br|amzn\.to)\//.test(href)) return "amazon";
    var caminho = href.replace(/^https?:\/\/estudasimples\.com\.br/, "");
    if (/^\/assets\/downloads\/amostra-kit[-]tcc\./.test(caminho)) return "amostra"; // descarga da amostra grátis (Word ou PDF)
    if (/^\/kit[-]tcc\/?($|[#?])/.test(caminho)) return "kit"; // página do produto (escrito assim para não nomeá-lo com o produto desligado)
    if (/^\/formatacao-abnt-tcc\/?($|[#?])/.test(caminho)) return "servico";
    if (/^\/pedir-formatacao\/?($|[#?])/.test(caminho)) return "pedir";
    return null;
  }
  envia("vista");
  // Visita: a primeira página aberta nesta aba. Uma marca na memória da aba (sessionStorage) diz se a visita já começou;
  // ela some ao fechar a aba e nunca é enviada. Na entrada manda só a categoria de origem e o tipo de aparelho.
  // "es-paginas" guarda "número|última página" (ex.: "2|/guias/normas-abnt/"); -1 = a aba não deixa guardar.
  function lerMemoria() {
    try {
      var m = /^(\d+)\|(.*)$/.exec(sessionStorage.getItem("es-paginas") || "");
      return m ? { n: Number(m[1]), ultima: m[2] } : { n: 0, ultima: "" };
    } catch (e) { return { n: -1, ultima: "" }; }
  }
  function gravaMemoria(n) {
    var v = n + "|" + location.pathname;
    try { sessionStorage.setItem("es-paginas", v); return sessionStorage.getItem("es-paginas") === v; } catch (e) { return false; }
  }
  function origem() {
    var IA = /(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|gemini\.google\.com|bard\.google\.com|copilot\.microsoft\.com|claude\.ai|deepseek\.com|meta\.ai|you\.com|poe\.com|grok\.com|mistral\.ai)$/;
    var utm = "";
    try { utm = (new URLSearchParams(location.search).get("utm_source") || "").toLowerCase(); } catch (e) { /* sem utm */ }
    var REDE = /(^|\.)(facebook\.com|fb\.com|messenger\.com|instagram\.com|t\.co|x\.com|twitter\.com|linkedin\.com|lnkd\.in|pinterest\.[a-z.]+|pin\.it|reddit\.com|youtube\.com|youtu\.be|tiktok\.com|kwai\.com|whatsapp\.com|wa\.me|threads\.net|telegram\.org|t\.me|discord\.com|bsky\.app)$/;
    if (IA.test(utm)) return "fonte-ia"; // o ChatGPT e outras IAs acrescentam ?utm_source=chatgpt.com aos links
    if (/^(instagram|facebook|fb|whatsapp|tiktok|youtube|linkedin|pinterest|kwai|threads|twitter|x|telegram|discord|reddit)$/.test(utm) || REDE.test(utm)) return "fonte-rede";
    var host = "";
    try { host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ""; } catch (e) { /* referência inválida */ }
    if (!host) return "fonte-direto";
    if (host === location.hostname) return null; // veio de outra página do próprio site (aba reaberta): não é uma visita nova
    if (IA.test(host)) return "fonte-ia";
    if (/(^|\.)google\.[a-z.]+$/.test(host) || host === "com.google.android.googlequicksearchbox") return "fonte-google";
    if (/(^|\.)(bing\.com|duckduckgo\.com|yahoo\.com|ecosia\.org|yandex\.[a-z]+|search\.brave\.com|startpage\.com)$/.test(host)) return "fonte-buscador";
    if (REDE.test(host)) return "fonte-rede";
    return "fonte-outro";
  }
  var celular = /Mobi|Android|iPhone|iPod/i.test(navigator.userAgent);
  var mem = lerMemoria();
  if (mem.n === 0) {
    var fonte = origem();
    if (fonte && gravaMemoria(1)) { // só conta a visita se a aba conseguiu guardar a marca (senão cada página viraria uma visita)
      envia("entrada");
      envia(fonte);
      envia(celular ? "celular" : "computador");
    }
  } else if (mem.n > 0 && mem.ultima !== location.pathname) { // recarregar a mesma página não conta como página nova
    gravaMemoria(mem.n + 1);
    if (mem.n === 1) envia("continuou"); // a visita passou para uma segunda página (o resto saiu na primeira)
  }
  // Tempo nesta página: só o tempo com a aba à vista, enviado uma vez, em faixas (nunca o valor exato), quando a pessoa sai.
  // No computador espera a saída de verdade (pagehide); no celular a saída nem sempre avisa, então também conta ao trocar de aba ou de app.
  var visivel = 0, desde = document.visibilityState === "visible" ? Date.now() : 0, tempoEnviado = false;
  function faixa(s) {
    if (s < 10) return "tempo-0-10s";
    if (s < 30) return "tempo-10-30s";
    if (s < 60) return "tempo-30-60s";
    if (s < 180) return "tempo-1-3min";
    if (s < 600) return "tempo-3-10min";
    return "tempo-10min-mais";
  }
  function saiu() {
    if (desde) { visivel += Date.now() - desde; desde = 0; }
    if (tempoEnviado) return;
    tempoEnviado = true;
    envia(faixa(visivel / 1000));
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") {
      if (celular) saiu();
      else if (desde) { visivel += Date.now() - desde; desde = 0; }
    } else if (!desde) desde = Date.now();
  });
  window.addEventListener("pagehide", saiu);
  document.addEventListener("click", function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
    if (!a) return;
    var t = tipo(a.getAttribute("href") || "");
    if (t) envia(t);
  }, true);
})();
