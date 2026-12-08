-- Aplicar uma vez (ANTES de publicar o código da janela de avaliação do pedido):
--   npx.cmd wrangler d1 execute estudasimples-pedidos --remote --file=pedidos/migracao-2026-12-08-pedido.sql

-- Avaliação logo depois do pagamento (8/12/2026): liga a avaliação ao pedido pago (selo «Cliente verificado»), uma por pedido.
ALTER TABLE avaliacoes ADD COLUMN pedido_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_avaliacoes_pedido ON avaliacoes (pedido_id) WHERE pedido_id IS NOT NULL;
