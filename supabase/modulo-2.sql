-- ============================================================
-- SURAMEL — Módulo 2: login com aprovação + Sala dos filhos
-- + níveis de conhecimento por aula/material (19 dez 2026, integrado:
--   uma aplicação só; substitui o pacote anterior do módulo 2)
-- Rodar UMA vez no projeto Supabase NOVO da SURAMEL (separado do
-- VM Gestão): SQL Editor -> New query -> colar tudo -> Run.
-- É idempotente: rodar de novo não duplica nem apaga dados.
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- Tabelas ----------
create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  whatsapp text not null default '',
  email text not null default '',
  status text not null default 'pendente' check (status in ('pendente','aprovado','bloqueado')),
  perfil text not null default 'filho' check (perfil in ('filho','admin')),
  nivel int not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.configuracoes (
  chave text primary key,
  valor text not null default '',
  updated_at timestamptz not null default now()
);

-- Níveis de conhecimento: nomes neutros, editáveis na administração.
-- Pai Luiz dá os nomes da Casa quando quiser (não inventamos doutrina).
create table if not exists public.niveis (
  numero int primary key check (numero between 1 and 9),
  nome text not null
);

-- Materiais da Sala: as 21 aulas + O Caminhante (livro) + Árvore de
-- Antepassados. Cada um tem nível mínimo; filho só vê/baixa o que está
-- publicado e no seu nível (ou liberado individualmente para ele).
create table if not exists public.materiais (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('aula','livro','arvore')),
  numero int check (numero between 1 and 99),
  titulo text not null,
  descricao text,
  capa_path text,
  arquivo_path text,
  arquivo_nome text,
  publicada boolean not null default true,
  nivel_minimo int not null default 1,
  ordem int not null default 0,
  updated_at timestamptz not null default now(),
  unique (tipo, numero)
);

-- Liberação individual: Pai Luiz libera um material específico para um
-- filho específico, acima do nível dele; pode revogar a qualquer hora.
create table if not exists public.liberacoes (
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  material_id uuid not null references public.materiais(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (perfil_id, material_id)
);

create table if not exists public.eventos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  data date not null,
  hora text not null default '',
  local text not null default '',
  descricao text not null default '',
  created_at timestamptz not null default now(),
  unique (titulo, data)
);

create table if not exists public.avisos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  texto text not null,
  ativo boolean not null default true,
  publicado_em timestamptz not null default now()
);

create table if not exists public.gravacoes (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  data date not null,
  link text,
  arquivo_path text,
  descricao text,
  created_at timestamptz not null default now()
);

create table if not exists public.perguntas (
  numero int primary key check (numero between 1 and 365),
  ciclo text,
  texto text not null,
  reflexao text,
  encerramento text,
  updated_at timestamptz not null default now()
);

-- ---------- Quem é quem (usado pelas regras) ----------
create or replace function public.e_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where id = auth.uid() and perfil = 'admin' and status = 'aprovado');
$$;

create or replace function public.e_aprovado()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where id = auth.uid() and status = 'aprovado');
$$;

create or replace function public.meu_nivel()
returns int language sql stable security definer set search_path = public as $$
  select coalesce((select nivel from public.perfis where id = auth.uid() and status = 'aprovado'), 0);
$$;

-- Pode abrir/baixar este material? Administração tudo; filho aprovado só
-- publicado e (nível suficiente OU liberação individual).
create or replace function public.pode_acessar_material(mid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.e_admin() or (
    public.e_aprovado() and exists (
      select 1 from public.materiais m where m.id = mid and m.publicada
        and (m.nivel_minimo <= public.meu_nivel()
             or exists (select 1 from public.liberacoes l
                        where l.perfil_id = auth.uid() and l.material_id = m.id))));
$$;

-- Mostrar cadeado nos materiais acima do nível? Padrão: NÃO mostrar o que
-- o filho ainda não pode ver (sem frustração). Administração pode ligar.
create or replace function public.mostrar_bloqueados()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select valor = 'sim' from public.configuracoes
                   where chave = 'mostrar_bloqueados'), false);
$$;

-- Arquivo privado: só baixa quem pode acessar o material dono do arquivo
-- (capa ou arquivo). Gravações: qualquer filho aprovado.
create or replace function public.pode_acessar_arquivo(bucket text, caminho text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.e_admin() or (
    public.e_aprovado() and (
      (bucket = 'aulas' and caminho like 'gravacoes/%')
      or exists (select 1 from public.materiais m
                 where (m.arquivo_path = caminho or m.capa_path = caminho)
                   and public.pode_acessar_material(m.id))));
$$;

-- Cadastro novo nasce pendente, como filho (nunca admin sozinho).
create or replace function public.criar_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome, whatsapp, email, status, perfil, nivel)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'nome',''),
          coalesce(new.raw_user_meta_data->>'whatsapp',''),
          coalesce(new.email,''), 'pendente', 'filho', 1)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists ao_cadastrar on auth.users;
create trigger ao_cadastrar after insert on auth.users
  for each row execute function public.criar_perfil();

-- ---------- Regras de acesso (RLS) ----------
alter table public.perfis enable row level security;
alter table public.configuracoes enable row level security;
alter table public.niveis enable row level security;
alter table public.materiais enable row level security;
alter table public.liberacoes enable row level security;
alter table public.eventos enable row level security;
alter table public.avisos enable row level security;
alter table public.gravacoes enable row level security;
alter table public.perguntas enable row level security;

-- Permissões da API: projetos novos do Supabase NÃO expõem tabelas novas
-- automaticamente. Sem estes GRANTs, o site (papel authenticated) não lê
-- nem o próprio perfil, mesmo com as policies certas abaixo.
-- Quem pode ver o quê continua sendo decidido pelas policies (RLS).
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.perfis, public.configuracoes,
  public.niveis, public.materiais, public.liberacoes, public.eventos,
  public.avisos, public.gravacoes, public.perguntas to authenticated;

-- Perfis: cada um vê o seu; administração vê e decide todos.
-- Ninguém se aprova sozinho: atualizar perfil é só da administração.
drop policy if exists perfis_ver on public.perfis;
create policy perfis_ver on public.perfis for select to authenticated
  using (id = auth.uid() or public.e_admin());
drop policy if exists perfis_criar on public.perfis;
create policy perfis_criar on public.perfis for insert to authenticated
  with check (id = auth.uid() and status = 'pendente' and perfil = 'filho' and nivel = 1);
drop policy if exists perfis_admin on public.perfis;
create policy perfis_admin on public.perfis for update to authenticated
  using (public.e_admin()) with check (public.e_admin());

-- Conteúdo da Sala: só aprovado lê; só administração escreve.
-- (Pendente, bloqueado e visitante não veem nada disto.)
do $$
declare t text;
begin
  foreach t in array array['configuracoes','eventos','avisos','gravacoes','niveis'] loop
    execute format('drop policy if exists %I_ler on public.%I', t, t);
    execute format('create policy %I_ler on public.%I for select to authenticated using (public.e_aprovado())', t, t);
    execute format('drop policy if exists %I_admin on public.%I', t, t);
    execute format('create policy %I_admin on public.%I for all to authenticated using (public.e_admin()) with check (public.e_admin())', t, t);
  end loop;
end $$;

-- Materiais: filho vê o que pode acessar; se a administração ligar
-- "mostrar bloqueados", vê também o título/capa-reserva com cadeado
-- (o arquivo continua bloqueado no storage). Só administração escreve.
drop policy if exists materiais_ler on public.materiais;
create policy materiais_ler on public.materiais for select to authenticated
  using (public.pode_acessar_material(id)
         or (public.e_aprovado() and publicada and public.mostrar_bloqueados()));
drop policy if exists materiais_admin on public.materiais;
create policy materiais_admin on public.materiais for all to authenticated
  using (public.e_admin()) with check (public.e_admin());

-- Liberações: cada filho vê as suas; só administração libera/revoga.
drop policy if exists liberacoes_ler on public.liberacoes;
create policy liberacoes_ler on public.liberacoes for select to authenticated
  using (perfil_id = auth.uid() or public.e_admin());
drop policy if exists liberacoes_admin on public.liberacoes;
create policy liberacoes_admin on public.liberacoes for all to authenticated
  using (public.e_admin()) with check (public.e_admin());

-- Pergunta do dia é parte de O Caminhante: só lê quem pode acessar o livro.
drop policy if exists perguntas_ler on public.perguntas;
create policy perguntas_ler on public.perguntas for select to authenticated
  using (public.e_admin() or exists (
    select 1 from public.materiais m where m.tipo = 'livro'
      and public.pode_acessar_material(m.id)));
drop policy if exists perguntas_admin on public.perguntas;
create policy perguntas_admin on public.perguntas for all to authenticated
  using (public.e_admin()) with check (public.e_admin());

-- ---------- Arquivos privados (aulas, capas, gravações) ----------
insert into storage.buckets (id, name, public) values ('aulas','aulas',false), ('capas','capas',false)
on conflict (id) do update set public = false;

drop policy if exists arquivos_ler on storage.objects;
create policy arquivos_ler on storage.objects for select to authenticated
  using (bucket_id in ('aulas','capas') and public.pode_acessar_arquivo(bucket_id, name));
drop policy if exists arquivos_admin on storage.objects;
create policy arquivos_admin on storage.objects for all to authenticated
  using (bucket_id in ('aulas','capas') and public.e_admin())
  with check (bucket_id in ('aulas','capas') and public.e_admin());

-- ---------- As 21 aulas (aguardando capas e arquivos de Pai Luiz) ----------
-- Títulos conhecidos das capas mostradas em 19 dez 2026: 02 e 15.
-- Aulas 19 e 21 nascem NÃO publicadas (material interno da Casa):
-- só aparecem se Pai Luiz marcar "Mostrar na Sala" na administração.
insert into public.niveis (numero, nome) values
  (1,'Nível 1'), (2,'Nível 2'), (3,'Nível 3'), (4,'Nível 4')
on conflict (numero) do nothing;

-- Aulas começam no nível 1, exceto 19 e 21 (material interno): nível
-- mais alto e NÃO publicadas. Pai Luiz ajusta nível a nível na tela.
insert into public.materiais (tipo, numero, titulo, publicada, nivel_minimo, ordem)
select 'aula', n,
  case n when 2 then 'Cozinha Ritual na Nação Jeje-Oió'
         when 15 then 'Lendas dos Orixás'
         else 'aguardando título' end,
  n not in (19, 21),
  case when n in (19, 21) then 4 else 1 end,
  n
from generate_series(1, 21) as n
on conflict (tipo, numero) do nothing;

-- O Caminhante (livro; a pergunta do dia anda ligada a ele) e a Árvore
-- de Antepassados (aguardando o arquivo de Pai Luiz; nasce escondida).
insert into public.materiais (tipo, numero, titulo, descricao, publicada, nivel_minimo, ordem) values
  ('livro', 1, 'O Caminhante — Uma Pergunta para Hoje',
   'Biblioteca Patrimonial SURAMEL. A pergunta do dia é parte deste livro.', true, 1, 101),
  ('arvore', 1, 'Árvore de Antepassados',
   'Aguardando o arquivo de Pai Luiz.', false, 2, 102)
on conflict (tipo, numero) do nothing;

-- ---------- Calendário da Casa (sem valores) ----------
insert into public.eventos (titulo, data, hora, local, descricao) values
  ('Limpezas de final de ano', '2026-12-28', '', 'Fazendinha', 'Limpezas de final de ano: 28, 29 e 30 de dezembro.'),
  ('Festa da Jurema, com batizado das crianças', '2027-01-21', '', 'Fazendinha', 'Trazer frutas para as gamelas.'),
  ('Primeira Gira de Exu do ano', '2027-03-01', '', 'Fazendinha', 'Trazer bebidas e cigarros.'),
  ('Obrigação e batuque na Casa', '2027-04-21', '', 'Fazendinha', '')
on conflict (titulo, data) do nothing;

insert into public.configuracoes (chave, valor) values ('link_zoom',''), ('mostrar_bloqueados','nao')
on conflict (chave) do nothing;

-- ---------- Conferência (21 aulas, 23 materiais, 4 níveis, 4 eventos) ----------
select (select count(*) from public.materiais where tipo = 'aula') as aulas,
       (select count(*) from public.materiais) as materiais,
       (select count(*) from public.niveis) as niveis,
       (select count(*) from public.eventos) as eventos,
       (select count(*) from storage.buckets where id in ('aulas','capas') and not public) as pastas_privadas;

-- ============================================================
-- DEPOIS, só depois de Pai Luiz criar a própria conta no site,
-- rodar (trocando pelo e-mail dele) para virar administração:
--
-- update public.perfis set perfil = 'admin', status = 'aprovado', nivel = 4
-- where email = 'EMAIL-DO-PAI-LUIZ';
-- ============================================================
