# Site da SURAMEL

Sociedade de Umbanda e Religião Africana Mensageiros da Luz — Nação Jeje-Oió,
Capão da Canoa/RS. Lema: **Conhecer • Equilibrar • Evoluir**.

Projeto **separado** do VM Gestão (código, repositório e, quando houver, banco
próprios). Receita gratuita conhecida da Casa: Next.js + GitHub + Vercel;
Supabase (projeto novo, separado) entra no módulo 2, com o login.

No ar em **suramel-site.vercel.app** (repositório
github.com/viverdemaria3d/SURAMEL-SITE), publicado em 19 dez 2026 e
conferido no celular de Pai Luiz.

## Módulo 1 — Sala pública
Sem login, tudo estático e rápido no celular:
- `/` apresentação da SURAMEL
- `/escola` Escola Filosófica SURAMEL (missão e princípios)
- `/biblioteca` Biblioteca Patrimonial SURAMEL e *O Caminhante*
- `/manifesto` Manifesto do Caminhante SURAMEL (texto integral)
- `/aulas` aula semanal, segundas 19h30 no Zoom, como participar
- `/contato` a completar com o que Pai Luiz decidir tornar público
- `/sala-dos-filhos` entrada da Sala (módulo 2)

Textos institucionais, missão, princípios e Manifesto são transcrições integrais
de *O Caminhante — Uma Pergunta para Hoje* (Biblioteca Patrimonial SURAMEL),
guardados em `src/lib/textos.js`. Regra da Casa: texto na íntegra, sem alteração;
só Pai Luiz autoriza mudança. Material interno e sensível nunca entra no espaço
público.

## Padrão visual — claro, com botões grandes (19 dez 2026)
A primeira versão saiu em preto/dourado/creme e Pai Luiz achou **bem
escura**. Aprovou, a partir de imagem gerada como ideia (misto da capa
"SURAMEL — Nossa Ancestralidade Jeje-Oyo" com a da Apostila 15, em tons
mais claros), o **padrão claro**: fundo creme/marfim, letra marrom escura,
dourado na moldura dupla ornamentada, no título e nos detalhes, búzios
discretos nas laterais do hero (só CSS, sem imagem pesada) e o escuro só
em faixa (rodapé). No celular fica claro e fácil de entender.

**Regra da Casa (receio de Pai Luiz): botão sempre grande, um por linha
no celular, mesmo quando entrar coisa nova.** O menu é uma lista de
botões largos (ícone em círculo dourado + nome + seta, altura mínima de
62px), com a **Sala dos filhos em dourado cheio**, em destaque. O que
crescer vai para **dentro das páginas**, nunca aperta o menu. No
computador o menu vira duas colunas, com os botões do mesmo tamanho e a
Sala dos filhos ocupando a largura toda.

## Módulo 2 — Login com aprovação + Sala dos filhos
Preparado em 19 dez 2026 (ver `../ROTEIRO-modulo-2.md` e
`supabase/modulo-2.sql`). Supabase em **projeto novo e separado** do
VM Gestão; chaves só nas variáveis de ambiente da Vercel
(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`), nunca no
código nem na conversa. Sem as chaves, a sala pública segue no ar e a
Sala mostra aviso de preparação.

- Cadastro com identificação (nome, WhatsApp, e-mail) nasce **pendente**;
  Pai Luiz aprova ou recusa na tela de administração. Perfis: filho e
  administração; estados: pendente, aprovado, bloqueado.
- Regras no banco (RLS): só aprovado lê o conteúdo da Sala; só
  administração escreve e decide cadastros; ninguém se aprova sozinho.
- Sala (botões grandes, um por linha): **Aulas e materiais** (as 21 aulas
  + *O Caminhante* + Árvore de Antepassados, cada um com a sua capa;
  arquivo PDF/PPS/Word em pasta privada, abrir/baixar por link
  temporário; 19 e 21 nascem não publicadas e no nível mais alto, por
  serem material interno; Árvore nasce escondida, aguardando arquivo),
  **Aula ao vivo e gravações** (link do Zoom guardado pela administração,
  só para aprovados), **Calendário** (aula de segunda 19h30 + eventos
  semeados, sem valores), **Pergunta do dia** de *O Caminhante* (só
  identificados, texto integral quando Pai Luiz fornecer) e **Avisos**.
- **Níveis de conhecimento** (decisão de Pai Luiz, 19 dez 2026): publicar
  tudo e liberar conforme o crescimento de cada filho — recém-iniciado
  tem um acesso, outros têm outros. Níveis 1–4 com nomes neutros
  editáveis na administração (a Casa dá os nomes); cada filho tem um
  nível, cada material pede um nível mínimo, e a regra vale no banco
  (RLS) e no arquivo (storage): sem nível, não vê nem baixa. Além do
  nível, Pai Luiz pode **liberar um material específico para um filho
  específico** (e revogar). Por padrão o filho nem vê o que ainda não
  pode abrir; a administração pode ligar o cadeado visível. A pergunta
  do dia anda ligada a *O Caminhante*: só lê quem pode abrir o livro.
- Administração mínima: aprovações, nível de cada filho, liberações
  individuais, nomes dos níveis, link do Zoom, aviso, evento, material
  (título, capa, arquivo, nível mínimo, mostrar/ocultar), gravação e
  pergunta. Financeiro fica para o módulo 3.

**Aprofundamento de 21 dez 2026** (pedido de Pai Luiz: a abertura estava
"muito clarinha e sem vida"): creme mais dourado, marrom mais presente,
botões e moldura com contraste maior — o padrão claro continua, sem
voltar ao escuro demais. Na mesma atualização nasceu o **ícone da
SURAMEL no celular**: manifest + ícones dourados em `public/icons`
(S em moldura dupla sobre o marrom da faixa, da identidade do site),
botão grande no rodapé **"Pôr o ícone da SURAMEL neste celular"** com o
caminho do Android e do iPhone, e service worker mínimo sem guardar
cópia de página (a Sala nunca mostra tela velha).

## Próximos módulos
3. Administração privada completa: agenda interna, cadastro dos filhos,
   mensalidades e contribuições, documentos internos, backup.

## Aulas ao vivo e gravações (desenho)
- A aula acontece no **Zoom** (segundas, 19h30, 1 hora). O **link** fica só na
  Sala dos filhos, visível para identificados aprovados — nunca na sala pública.
- **Gravar**: gravar no Zoom (nuvem ou computador de quem conduz). Atenção: a
  gravação em nuvem do plano gratuito do Zoom tem prazo curto e espaço pequeno;
  o caminho seguro é baixar o arquivo depois da aula e guardar a cópia no
  espaço de aulas do site (armazenamento privado do Supabase, módulo 2) ou, para
  arquivos grandes, em serviço de vídeo não listado com o link só na Sala dos
  filhos. A tela já aceita link ou arquivo; a escolha é de Pai Luiz a cada gravação.
- Cada gravação entra na lista de aulas com data e assunto, para rever depois.

## Rodar localmente
`npm install` e depois `npm run dev`. Publicação: Vercel, projeto novo,
ligado ao repositório novo no GitHub (ver roteiro).

## Cores da Casa + logo (21 dez 2026)
Aprovado por Pai Luiz a partir de imagem de sugestão: fundo azul bem
clarinho, bordas azul-marinho, azul/verde/vermelho discretos, último
botão (Sala dos filhos) em degradê das três cores e logo da Casa —
pomba branca, espadas cruzadas e âncora azul, rabo em leque — no círculo
superior da abertura e como ícone do celular.
