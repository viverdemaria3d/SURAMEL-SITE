-- ============================================================
-- SURAMEL — Correção: Sala mostrava "Aguardando aprovação"
-- mesmo com o perfil aprovado no banco (19 dez 2026).
--
-- Causa: projetos novos do Supabase não expõem tabelas novas
-- automaticamente para a API. O modulo-2.sql criou as tabelas
-- e as regras (RLS), mas faltaram as permissões (GRANT) para o
-- papel "authenticated" — então o site não conseguia ler o
-- perfil de quem entrava.
--
-- Rodar UMA vez: Supabase -> projeto SURAMEL -> SQL Editor ->
-- New query -> colar tudo -> Run. É idempotente.
-- Quem pode ver o quê continua sendo decidido pelas regras RLS.
-- ============================================================

grant usage on schema public to authenticated;

grant select, insert, update, delete on
  public.perfis, public.configuracoes, public.niveis,
  public.materiais, public.liberacoes, public.eventos,
  public.avisos, public.gravacoes, public.perguntas
to authenticated;

-- Garantia extra: a regra de leitura do próprio perfil existe.
drop policy if exists perfis_ver on public.perfis;
create policy perfis_ver on public.perfis for select to authenticated
  using (id = auth.uid() or public.e_admin());

-- Conferência: permissões concedidas + perfil de Pai Luiz.
select table_name, privilege_type
from information_schema.role_table_grants
where grantee = 'authenticated' and table_schema = 'public'
order by table_name, privilege_type;

select email, perfil, status, nivel from public.perfis;
