-- Aplicar uma vez (ANTES de publicar o código das avaliações):
--   npx.cmd wrangler d1 execute estudasimples-pedidos --remote --file=pedidos/migracao-2026-12-08.sql

-- Avaliações enviadas pelo site (8/12/2026): aparecem na hora; o Lian pode ocultar ou apagar no painel.
CREATE TABLE IF NOT EXISTS avaliacoes (
  id TEXT PRIMARY KEY,                 -- código curto (8 letras/números)
  produto TEXT NOT NULL,               -- kit | servico
  nome TEXT NOT NULL,                  -- como a pessoa quer aparecer (ex.: "Camila S.")
  perfil TEXT,                         -- opcional (ex.: "Administração, EAD")
  nota INTEGER NOT NULL,               -- 1 a 5
  texto TEXT NOT NULL,                 -- 15 a 600 letras, sem links
  status TEXT NOT NULL DEFAULT 'publicada', -- publicada | oculta
  criado_em INTEGER NOT NULL,
  ip_hash TEXT                         -- código derivado do IP (não o IP), só para limitar abusos
);
CREATE INDEX IF NOT EXISTS idx_avaliacoes_produto ON avaliacoes (produto, status, criado_em);
