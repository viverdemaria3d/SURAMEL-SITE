-- SURAMEL — pastas Umbanda e Quimbanda (22 dez 2026)
-- Rodar uma vez no Supabase, projeto SURAMEL, SQL Editor > New query > Run.
-- Idempotente: rodar de novo não duplica nem apaga arquivo já subido.
alter table public.materiais drop constraint if exists materiais_tipo_check;
alter table public.materiais add constraint materiais_tipo_check
  check (tipo in ('aula','livro','arvore','umbanda','quimbanda'));

insert into public.materiais (tipo, numero, parte, titulo, descricao, publicada, nivel_minimo, ordem) values
  ('umbanda', 1, 1, '1º Congresso Brasileiro do Espiritismo de Umbanda (1941)',
   'Trabalhos apresentados ao congresso reunido no Rio de Janeiro, de 19 a 26 de outubro de 1941. Federação Espírita de Umbanda, 1942. Obra coletiva em domínio público.',
   false, 1, 901),
  ('umbanda', 2, 1, 'Hermes — O Trimegisto',
   'Anotação e compilação de Pai Luiz para aula da Casa.',
   false, 1, 902)
on conflict (tipo, numero, parte) do update
  set titulo = excluded.titulo, descricao = excluded.descricao, updated_at = now();

-- Conferência: devem aparecer as 2 linhas da Umbanda.
select tipo, numero, titulo, publicada, nivel_minimo
from public.materiais where tipo in ('umbanda','quimbanda') order by ordem;
