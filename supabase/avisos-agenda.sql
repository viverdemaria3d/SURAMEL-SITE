-- SURAMEL — Avisos viram agenda (22 dez 2026)
-- Rodar uma vez no Supabase, projeto SURAMEL, SQL Editor > New query > Run.
-- Idempotente: rodar de novo não duplica nem apaga nada.
-- NÃO apaga recado nenhum: só cria a coluna de data e mostra os avisos atuais.
alter table public.avisos add column if not exists compromisso_em timestamptz;

-- Conferência: manda este resultado para a Sara (foto ou copiar as linhas).
-- Com ele ela prepara o ajuste: apagar os de teste ou pôr data nos de verdade
-- (limpezas 28-30/12/26, Festa da Jurema 18/01/27 20h, Gira de Exu 01/03/27,
--  obrigação 21/04/27, contribuição dia 10).
select id, titulo, texto, ativo, publicado_em, compromisso_em
from public.avisos order by publicado_em;
