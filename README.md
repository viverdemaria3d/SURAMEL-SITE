# Site da SURAMEL

Sociedade de Umbanda e Religião Africana Mensageiros da Luz — Nação Jeje-Oió,
Capão da Canoa/RS. Lema: **Conhecer • Equilibrar • Evoluir**.

Projeto **separado** do VM Gestão (código, repositório e, quando houver, banco
próprios). Receita gratuita conhecida da Casa: Next.js + GitHub + Vercel;
Supabase entra só no módulo 2, quando houver login.

## Módulo 1 — Sala pública (este pacote)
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

Cores: preto, dourado e creme — da capa de *O Caminhante* (branco, preto e
dourado) e do padrão das aulas (fundo preto, moldura e título dourados).
Desenho pensado primeiro para celular: botões grandes, letra legível, sem zoom.

## Próximos módulos
2. Login com identificação e aprovação de Pai Luiz + Sala dos filhos:
   aulas e apostilas liberadas, calendário da Casa, pergunta do dia,
   **link da aula ao vivo** e **gravações**.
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
