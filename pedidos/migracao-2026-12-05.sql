-- Aplicar uma vez (ANTES de publicar o código que grava a origem):
--   npx.cmd wrangler d1 execute estudasimples-pedidos --remote --file=pedidos/migracao-2026-12-05.sql

-- De qual página do site o pedido veio (5/12/2026). Coluna nova e vazia: os pedidos antigos ficam sem origem.
ALTER TABLE pedidos ADD COLUMN origem TEXT;
