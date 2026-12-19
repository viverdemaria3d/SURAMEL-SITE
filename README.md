# Site da SURAMEL

Sociedade de Umbanda e Religião Africana Mensageiros da Luz — Nação Jeje-Oió,
Capão da Canoa/RS. Lema: **Conhecer • Equilibrar • Evoluir**.

Projeto **separado** do VM Gestão (código, repositório e, quando houver, banco
próprios). Receita gratuita conhecida da Casa: Next.js + GitHub + Vercel;
Supabase entra só no módulo 2, quando houver login.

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
- `/sala-dos-filhos` aviso do próximo módulo (sem login falso)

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

## Próximos módulos
2. Login com identificação e aprovação de Pai Luiz + Sala dos filhos:
   as **21 aulas da Casa** (PDF, PPS ou Word), cada uma listada com a
   **sua capa** — a primeira página de cada aula, como nas capas que
   Pai Luiz mostrou em 19 dez 2026 — para abrir e baixar; arquivos a
   serem fornecidos por Pai Luiz. Mais: demais aulas e apostilas
   liberadas, calendário da Casa, pergunta do dia, **link da aula ao
   vivo** e **gravações**. As capas não vão para a sala pública.
3. Calendário para identificados.
4. Administração privada: agenda, cadastro dos filhos, mensalidades e
   contribuições, documentos internos, backup.

## Aulas ao vivo e gravações (desenho)
- A aula acontece no **Zoom** (segundas, 19h30, 1 hora). O **link** fica só na
  Sala dos filhos, visível para identificados aprovados — nunca na sala pública.
- **Gravar**: gravar no Zoom (nuvem ou computador de quem conduz). Atenção: a
  gravação em nuvem do plano gratuito do Zoom tem prazo curto e espaço pequeno;
  o caminho seguro é baixar o arquivo depois da aula e guardar a cópia no
  espaço de aulas do site (armazenamento do Supabase, módulo 2) ou, para
  arquivos grandes, em serviço de vídeo não listado com o link só na Sala dos
  filhos. Decisão de Pai Luiz no módulo 2.
- Cada gravação entra na lista de aulas com data e assunto, para rever depois.

## Rodar localmente
`npm install` e depois `npm run dev`. Publicação: Vercel, projeto novo,
ligado ao repositório novo no GitHub (ver roteiro).
