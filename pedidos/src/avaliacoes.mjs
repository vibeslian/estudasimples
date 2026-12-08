// Avaliações enviadas pelo próprio site (8/12/2026): a pessoa avalia na página do Kit TCC (ou do serviço) e a avaliação aparece na hora.
// Regras: nota de 1 a 5, nome curto, texto de 15 a 600 letras, sem links, com a autorização para publicar marcada.
// Contra abusos: campo-armadilha para robôs, limite por conexão (código do IP, nunca o IP) e limite diário geral.
// O Lian recebe um aviso no celular (sem o nome da pessoa) e pode ocultar ou apagar a avaliação no painel.
// Também há a avaliação da página do pedido pago (janela depois do download): só a nota é obrigatória,
// sai com o selo «Cliente verificado» e cada pedido avalia uma vez só (índice único em pedido_id).
import { ahora, json, erro, lerJson, limitar, ipHash, novoId, ID_RE, avisarLian, nomeLimpo, temChave } from "./util.mjs";

export const PRODUTOS_AVALIACAO = { kit: "Kit TCC", servico: "Formatação ABNT" };
const MAX_POR_CONEXAO_DIA = 3;
const MAX_GERAL_DIA = 30;
const MAX_LISTA = 200; // o resumo do topo conta as que vêm na lista; com mais de 200, a média passa a ser só das 200 mais novas
// Caracteres invisíveis (largura zero, controle de direção do texto): servem para esconder links ou embaralhar o texto.
const RE_INVISIVEIS = /[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g;
const RE_LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|br|io|me|ly|xyz|info)\b)/i;

// Texto livre: tira caracteres de controle (menos a quebra de linha), junta espaços e corta no limite.
export function textoLimpo(texto, max) {
  return String(texto || "")
    .replace(RE_INVISIVEIS, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

// Data no horário de Brasília (AAAA-MM-DD), igual ao contador.
const diaBrasilia = (seg) => new Date((seg - 3 * 3600) * 1000).toISOString().slice(0, 10);

// pedido_id nunca sai para o público: só vira o selo «verificado».
const publica = (a) => ({ id: a.id, produto: a.produto, nome: a.nome || "", perfil: a.perfil || "", nota: a.nota, texto: a.texto || "", verificado: !!a.pedido_id, data: diaBrasilia(a.criado_em) });

// Confere o que chegou do formulário. Devolve { erro } ou { dados }.
export function validaAvaliacao(c) {
  if (!c) return { erro: "Não foi possível ler a avaliação. Recarregue a página e tente de novo." };
  if (c.campo_extra) return { erro: "Não foi possível enviar." }; // campo escondido: só robôs preenchem
  const produto = String(c.produto || "");
  if (!temChave(PRODUTOS_AVALIACAO, produto)) return { erro: "Produto inválido." };
  const nota = c.nota; // tem que chegar como número (o formulário manda Number)
  if (typeof nota !== "number" || !Number.isInteger(nota) || nota < 1 || nota > 5) return { erro: "Escolha uma nota de 1 a 5 estrelas." };
  const nome = nomeLimpo(String(c.nome || "").replace(RE_INVISIVEIS, ""), 40);
  if (nome.length < 2) return { erro: "Escreva o seu nome (pode ser só o primeiro nome e a inicial)." };
  const perfil = nomeLimpo(String(c.perfil || "").replace(RE_INVISIVEIS, ""), 60);
  const texto = textoLimpo(c.texto, 600);
  if (texto.length < 15) return { erro: "Conte um pouco mais: escreva pelo menos 15 letras." };
  if (RE_LINK.test(texto) || RE_LINK.test(nome) || RE_LINK.test(perfil)) return { erro: "A avaliação não pode ter links ou endereços de sites." };
  if (c.autorizo !== true) return { erro: "Marque a autorização para publicar a sua avaliação." };
  return { dados: { produto, nota, nome, perfil, texto } };
}

// Avaliação da página do pedido pago: só a nota é obrigatória; comentário e nome são opcionais.
export function validaAvaliacaoPedido(c) {
  if (!c) return { erro: "Não foi possível ler a avaliação. Tente de novo." };
  if (c.campo_extra) return { erro: "Não foi possível enviar." };
  const nota = c.nota;
  if (typeof nota !== "number" || !Number.isInteger(nota) || nota < 1 || nota > 5) return { erro: "Escolha uma nota de 1 a 5 estrelas." };
  const nome = nomeLimpo(String(c.nome || "").replace(RE_INVISIVEIS, ""), 40);
  if (nome.length === 1) return { erro: "Escreva o nome com pelo menos 2 letras, ou deixe em branco." };
  const texto = textoLimpo(c.texto, 600);
  if (RE_LINK.test(texto) || RE_LINK.test(nome)) return { erro: "A avaliação não pode ter links ou endereços de sites." };
  return { dados: { nota, nome, texto } };
}

// Chamada por cliente.avaliar, que já conferiu o código secreto do pedido e que ele está pago.
export async function criaDoPedido(env, pedido, corpo) {
  const v = validaAvaliacaoPedido(corpo);
  if (v.erro) return erro(400, v.erro);
  const a = { id: novoId(), produto: "servico", perfil: "", ...v.dados, criado_em: ahora(), pedido_id: pedido.id };
  try {
    await env.DB.prepare(
      "INSERT INTO avaliacoes (id, produto, nome, perfil, nota, texto, status, criado_em, ip_hash, pedido_id) VALUES (?1, 'servico', ?2, NULL, ?3, ?4, 'publicada', ?5, NULL, ?6)",
    ).bind(a.id, a.nome, a.nota, a.texto, a.criado_em, a.pedido_id).run();
  } catch (e) {
    if (/UNIQUE/i.test(String(e && e.message))) return erro(409, "Este pedido já foi avaliado. Obrigado!");
    throw e;
  }
  avisarLian(env, "Nova avaliacao de cliente", `Formatacao ABNT · ${a.nota} de 5 · pedido ${pedido.id} · #${a.id}${a.texto ? " (com comentario)" : " (so a nota)"}. Ja esta publicada; para ocultar, abra o painel.`);
  return json({ ok: true, avaliacao: publica(a) });
}

// Pedido reembolsado: a avaliação dele sai do site (fica oculta no painel), porque o selo «Cliente verificado» deixa de valer.
export async function ocultaDoPedido(env, pedidoId) {
  try { await env.DB.prepare("UPDATE avaliacoes SET status='oculta' WHERE pedido_id=?1").bind(pedidoId).run(); } catch (e) { console.error("ocultar avaliação do pedido falhou", e && e.message); }
}

// Consulta que inclui pedido_id; se a coluna ainda não existir (migração não aplicada), repete sem ela em vez de derrubar a lista.
async function consultaComPedido(env, sql, binds) {
  try { return await env.DB.prepare(sql).bind(...binds).all(); } catch (e) {
    if (!/no such column: pedido_id/i.test(String(e && e.message))) throw e;
    console.error("coluna pedido_id ausente: aplique pedidos/migracao-2026-12-08-pedido.sql");
    return env.DB.prepare(sql.replace(", pedido_id", "")).bind(...binds).all();
  }
}

// O pedido já tem avaliação? (para não abrir a janela de novo)
export async function pedidoJaAvaliado(env, pedidoId) {
  try { return !!(await env.DB.prepare("SELECT 1 AS x FROM avaliacoes WHERE pedido_id=?1").bind(pedidoId).first()); } catch { return false; }
}

export async function cria(request, env) {
  const v = validaAvaliacao(await lerJson(request, 8192));
  if (v.erro) return erro(400, v.erro);
  const ip = await ipHash(request, env, { rede6: true });
  if (!(await limitar(env, "aval|" + ip, MAX_POR_CONEXAO_DIA, 86400))) return erro(429, "Você já enviou avaliações hoje. Obrigado! Tente de novo amanhã.");
  if (!(await limitar(env, "aval-geral", MAX_GERAL_DIA, 86400))) return erro(429, "Muitas avaliações hoje. Tente de novo amanhã.");
  const a = { id: novoId(), ...v.dados, criado_em: ahora() };
  await env.DB.prepare(
    "INSERT INTO avaliacoes (id, produto, nome, perfil, nota, texto, status, criado_em, ip_hash) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'publicada', ?7, ?8)",
  ).bind(a.id, a.produto, a.nome, a.perfil || null, a.nota, a.texto, a.criado_em, ip).run();
  avisarLian(env, "Nova avaliacao no site", `${PRODUTOS_AVALIACAO[a.produto]} · ${a.nota} de 5 · #${a.id}. Ja esta publicada; para ocultar, abra o painel.`);
  return json({ ok: true, avaliacao: publica(a) });
}

export async function lista(request, env) {
  const produto = new URL(request.url).searchParams.get("produto") || "";
  if (!temChave(PRODUTOS_AVALIACAO, produto)) return erro(400, "Produto inválido.");
  const r = await consultaComPedido(env, `SELECT id, produto, nome, perfil, nota, texto, criado_em, pedido_id FROM avaliacoes WHERE produto=?1 AND status='publicada' ORDER BY criado_em DESC LIMIT ${MAX_LISTA}`, [produto]);
  return json({ ok: true, avaliacoes: r.results.map(publica) });
}

// ---- painel do Lian ----
export async function listaAdmin(env) {
  const r = await consultaComPedido(env, "SELECT id, produto, nome, perfil, nota, texto, status, criado_em, pedido_id FROM avaliacoes ORDER BY criado_em DESC LIMIT 200", []);
  return json({ ok: true, avaliacoes: r.results });
}

export async function muda(env, id, acao) {
  if (!ID_RE.test(id || "")) return erro(404, "Avaliação não encontrada.");
  let r;
  if (acao === "ocultar") r = await env.DB.prepare("UPDATE avaliacoes SET status='oculta' WHERE id=?1").bind(id).run();
  else if (acao === "mostrar") r = await env.DB.prepare("UPDATE avaliacoes SET status='publicada' WHERE id=?1").bind(id).run();
  else if (acao === "apagar") r = await env.DB.prepare("DELETE FROM avaliacoes WHERE id=?1").bind(id).run();
  else return erro(404, "Ação desconhecida.");
  if (!r.meta.changes) return erro(404, "Avaliação não encontrada.");
  return json({ ok: true });
}
