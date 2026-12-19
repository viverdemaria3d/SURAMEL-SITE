/**
 * Ajuda rápida do botão ? da barra superior: um resumo curto da tela
 * onde a pessoa está, tirado do Manual de uso do VM Gestão
 * (tela por tela, entregue em 18 dez 2026). O texto fica no código,
 * sem buscar nada fora; o manual completo continua sendo a referência.
 */

export type AjudaTela = {
  titulo: string;
  paraQueServe: string;
  passos: string[];
  cuidado?: string;
};

const AJUDAS: { rota: string; ajuda: AjudaTela }[] = [
  {
    rota: "/cadastros",
    ajuda: {
      titulo: "Cadastros — clientes e fornecedores",
      paraQueServe:
        "Guardar quem compra da gente e de quem a gente compra, num cadastro só, sem duplicar. A mesma pessoa pode ser cliente e fornecedor: um cadastro, dois papéis.",
      passos: [
        "Pesquise o nome antes de cadastrar: se a pessoa já existe, edite o cadastro dela.",
        "Novo cadastro: só o nome é obrigatório; marque o papel Cliente e/ou Fornecedor.",
        "Preencha o que tiver (WhatsApp, e-mail, endereço, cidade) e salve.",
        "Para ver tudo que o cliente comprou e em que estágio está, clique em “Ver compras” na linha dele (ou “Ver compras e estágio” no detalhe): orçamentos, pedidos, produção, contas a receber e solicitações numa tela só.",
      ],
      cuidado:
        "Cadastro com movimento não se apaga: inative. Assim o histórico de pedidos e contas continua inteiro.",
    },
  },
  {
    rota: "/produtos",
    ajuda: {
      titulo: "Produtos e Insumos",
      paraQueServe:
        "Cadastrar o que a gente vende (Produtos) e o material que a gente usa (Insumos, principalmente filamento em gramas).",
      passos: [
        "Produto novo: nome que o cliente usa, peso estimado em gramas, tempo de impressão e perdas previstas em % (expurgo, erro, suportes).",
        "Insumo novo: nome no padrão Material + Cor + Marca; peso bruto, tara do carretel e preço pago — o custo por grama sai sozinho.",
        "Defina o estoque mínimo: abaixo dele aparece o aviso ⚠️ e o sininho 🔔 avisa.",
      ],
      cuidado:
        "Filamento é controlado em gramas; quilo só nos resumos. Guarde os carretéis vazios: são a tara para pesar os próximos.",
    },
  },
  {
    rota: "/insumos",
    ajuda: {
      titulo: "Insumos",
      paraQueServe:
        "O material que a gente usa, principalmente filamento controlado em gramas, com custo por grama automático.",
      passos: [
        "Novo insumo: nome Material + Cor + Marca, peso bruto, tara e preço pago.",
        "Confira o custo por grama calculado e o estoque mínimo.",
        "Entrada, uso, perda ou ajuste: abra o insumo e registre a movimentação — fica no histórico.",
      ],
      cuidado: "Cada cor e cada marca é um insumo separado.",
    },
  },
  {
    rota: "/estoque",
    ajuda: {
      titulo: "Estoque",
      paraQueServe:
        "Ver quanto material tem guardado, quanto vale e o que está acabando (abaixo do mínimo ⚠️).",
      passos: [
        "Olhe aqui antes de aceitar pedido grande, para saber se o filamento dá.",
        "Para registrar entrada, uso ou perda, abra o insumo em Insumos → Registrar movimentação. Esta tela é de consulta.",
      ],
      cuidado:
        "Compra que ainda não chegou não é estoque: só entra no saldo quando o recebimento é registrado em Compras.",
    },
  },
  {
    rota: "/compras",
    ajuda: {
      titulo: "Compras",
      paraQueServe:
        "Controlar o que foi encomendado, o que já chegou e o que falta pagar — três coisas separadas, como na vida real.",
      passos: [
        "Nova compra: fornecedor, itens ligados aos insumos, frete e desconto rateados.",
        "Chegou? Registre o recebimento (total ou parcial): é aí que entra no estoque, com custo médio recalculado.",
        "Se ainda não pagou, gere a conta a pagar e confirme o valor.",
      ],
      cuidado:
        "Não registre recebimento antes de conferir a caixa: é ele que mexe no estoque e no custo.",
    },
  },
  {
    rota: "/solicitacoes",
    ajuda: {
      titulo: "Solicitações — link público do cliente",
      paraQueServe:
        "Receber pedido de orçamento pelo link vm-gestao-rho.vercel.app/pedido, sem o cliente precisar de login. A solicitação cai aqui como pendente, com nome, endereço, WhatsApp, e-mail, o que ele quer e a data automática.",
      passos: [
        "Clique na solicitação pendente e confira os dados.",
        "Converse no WhatsApp (foto da peça vem por lá; no link não tem anexo).",
        "Cadastre/vincule o cliente sem duplicar e gere o orçamento em rascunho para custear.",
        "Para mandar o link a alguém: botão Copiar link do cliente.",
      ],
      cuidado:
        "Solicitação nunca vira pedido nem produção sozinha, e preço nunca fecha sem a equipe revisar.",
    },
  },
  {
    rota: "/orcamentos",
    ajuda: {
      titulo: "Orçamentos",
      paraQueServe:
        "Calcular o custo de verdade da peça e montar o preço para o cliente, sem chute: filamento com perdas, energia, desgaste, mão de obra, embalagem, indiretos e impostos do MEI.",
      passos: [
        "Novo orçamento: cliente do cadastro ou nome avulso.",
        "Item: produto ou descrição livre, filamento, quantidade, peso da peça, perdas previstas em gramas, tempos, embalagem e acabamento.",
        "Trabalhe o preço pela margem ou pelo markup sobre o custo — mexeu num, o outro recalcula. Margem padrão: 70%.",
        "Cliente no telefone e só precisa do preço? Botão dourado 🧮 Calculadora rápida no topo da tela: cores (um botão + Adicionar cor abre a próxima), tempo, mão de obra pelo valor da hora dos Parâmetros e embalagem já preenchidas — mesma conta do orçamento, sem salvar nada. Negociou outro valor? Digite no campo valor final ajustado com o cliente e veja o markup/margem que sobram. Cliente aprovou o preço? Botão ➡ Transformar em pedido abre o Novo Pedido já preenchido (só escolher o cliente e salvar).",
        "Salve, gere o 🧾 PDF para o cliente (sem custo e sem margem) e envie.",
        "Cliente respondeu? Mude a situação de cada item e converta os aprovados em pedido.",
      ],
      cuidado:
        "Perda em gramas soma ao peso da peça pronta. Preço digitado na mão é respeitado; para voltar ao calculado, use “voltar ao sugerido”. Situação é por item: o cliente pode aprovar só uma parte.",
    },
  },
  {
    rota: "/pedidos",
    ajuda: {
      titulo: "Pedidos",
      paraQueServe:
        "Acompanhar a venda fechada, do recebido ao entregue, com sinal, saldo e histórico de cada mudança.",
      passos: [
        "Pedido nasce da conversão do orçamento (só itens aprovados), direto sem orçamento, ou da calculadora rápida: cliente aprovou o preço no WhatsApp, botão ➡ Transformar em pedido traz produto, quantidade, valor e a conta nas observações — escolha o cliente, confira e salve (cancelar descarta).",
        "Item aprovado depois gera pedido novo em sequência: X, X.1, X.2.",
        "Precisa de nota fiscal? Botão 🧾 Emitir nota fiscal no pedido: dados da venda para copiar e passo a passo para emitir sozinha no balcão.",
      ],
      cuidado:
        "Nota é obrigatória para cliente com CNPJ; pessoa física, só se pedir. O DAS já cobre os impostos — emitir não gera imposto novo.",
    },
  },
  {
    rota: "/producao",
    ajuda: {
      titulo: "Produção",
      paraQueServe:
        "Registrar cada fabricação com impressora, filamento e consumo real. Toda fabricação começa com uma Ordem de Produção (OP).",
      passos: [
        "Nova OP: venda, estoque, uso próprio/presente ou amostra; produto, quantidade, impressora (obrigatória) e filamento.",
        "Ao terminar, conclua informando quantidade produzida/perdida, tempo real e consumo real separado: peça, expurgo, erro, suportes e torre.",
        "O sistema baixa o estoque por motivo, soma o horímetro e manda o pedido para “Pronto para expedição”.",
        "Produção antiga que ainda não está no sistema? Botão “Registrar produção já feita”: data da produção, o que foi feito, quantidade, impressora e gramas. Ela conta nos cartões do mês dela.",
      ],
      cuidado:
        "Consumo maior que o saldo não conclui — confira a pesagem. A baixa é uma vez só. No registro retroativo, deixe “Já descontado do estoque (inventário)” para não descontar duas vezes o que a contagem das bobinas já tinha tirado do saldo.",
    },
  },
  {
    rota: "/equipamentos",
    ajuda: {
      titulo: "Equipamentos — as impressoras",
      paraQueServe:
        "Cadastrar as impressoras antes de produzir e cuidar da manutenção. A Jocefina já está cadastrada.",
      passos: [
        "Impressora nova: cadastre aqui antes da primeira OP (nome, modelo, consumo em watts, bico, garantia).",
        "Registre cada manutenção com data, tipo e próxima revisão.",
        "O horímetro soma o tempo real das ordens de produção.",
      ],
      cuidado:
        "Disponibilidade é só informativa, não trava nada. Manutenção próxima ou vencida aparece com ⚠️ e no sininho 🔔.",
    },
  },
  {
    rota: "/financeiro",
    ajuda: {
      titulo: "Financeiro",
      paraQueServe:
        "Contas a receber e a pagar, banco e caixa, e o fluxo do mês — só com a confirmação de vocês, nada entra sozinho.",
      passos: [
        "Os quatro cartões do topo são atalhos: clique e a lista abre já filtrada (recebimentos/pagamentos do mês, a receber/a pagar em aberto). A faixa amarela mostra o filtro; ✕ Limpar filtro volta ao normal.",
        "Cliente pagou: aba A receber → clique no título → registre a baixa (valor, data, conta, forma).",
        "Pedido com saldo: use Gerar conta a receber, conferindo o valor antes de confirmar.",
        "Lançamento avulso pode ser parcelado por mês; baixa errada tem estorno, com histórico.",
      ],
      cuidado:
        "Transferência entre banco e caixa não é receita nem despesa. Próximos vencimentos mostram só compromissos já lançados.",
    },
  },
  {
    rota: "/notas-e-recibos",
    ajuda: {
      titulo: "Notas e recibos",
      paraQueServe:
        "A pasta do Financeiro: notas fiscais, recibos e boletos — eletrônicos ou fotografados — separados por ano e mês, num cofre que só quem está logado abre.",
      passos: [
        "＋ Guardar documento: 📷 Fotografar agora (celular) ou 📎 Escolher arquivo; data, tipo, de quem é e valor.",
        "Perdeu uma nota e só lembra a data mais ou menos? Procurar documento por período, valor mais ou menos, tipo e palavra — preencha só o que lembrar.",
        "Clicar numa pastinha de mês filtra aquele mês.",
      ],
      cuidado:
        "As fotos e PDFs daqui não entram no backup JSON (só os dados deles). Para trocar o arquivo, exclua e guarde de novo.",
    },
  },
  {
    rota: "/expedicao",
    ajuda: {
      titulo: "Expedição e Entregas",
      paraQueServe: "Registrar a saída da peça pronta e confirmar a entrega.",
      passos: [
        "Ache o pedido pronto para expedição (em destaque).",
        "Registre a expedição: forma, rastreio se houver, frete e quem pagou.",
        "Cliente recebeu? Volte aqui e confirme a entrega com a data.",
      ],
    },
  },
  {
    rota: "/relatorios",
    ajuda: {
      titulo: "Relatórios e BI",
      paraQueServe:
        "Enxergar o negócio em números, com os dados que já estão no sistema. Nada é digitado aqui.",
      passos: [
        "Escolha o período: mês atual, mês passado, 90 dias, este ano ou tudo.",
        "Olhe vendas, margem média, perdas por motivo, estoque e financeiro.",
        "Exportar CSV abre no Excel em português.",
      ],
      cuidado:
        "Número estranho aqui se conserta no lançamento original (pedido, produção, financeiro), não no relatório.",
    },
  },
  {
    rota: "/parametros",
    ajuda: {
      titulo: "Administração — Parâmetros",
      paraQueServe:
        "Os ajustes que valem para o sistema inteiro: parâmetros de cálculo, impostos do MEI, dados da empresa e logomarca. Mexer aqui é com calma.",
      passos: [
        "Cálculo: energia, mão de obra, indiretos, comissão, margem padrão (70%) e markup ao lado — mexeu num, o outro acompanha.",
        "Dados da empresa e logomarca aparecem no PDF do orçamento; a logomarca é a do sistema inteiro.",
        "O WhatsApp da empresa daqui é para onde o link público direciona o cliente.",
      ],
      cuidado:
        "Parâmetro de cálculo mexe no preço de tudo que for orçado depois (orçamento antigo guarda a fotografia do dia). Mudou, faça um orçamento de teste e confira.",
    },
  },
  {
    rota: "/usuarios",
    ajuda: {
      titulo: "Usuários — quem entra no sistema",
      paraQueServe:
        "Convidar pessoa nova, trocar perfil e inativar/reativar acesso. Só o administrador mexe aqui.",
      passos: [
        "Convidar: nome, e-mail da pessoa e perfil → ✉️ Convidar por e-mail. Ela clica no link e cria a própria senha.",
        "Quem já tem acesso: troque o perfil na lista, inative/reative ou mande link de senha nova.",
        "Convite aguardando: reenvie o link ou cancele, se foi engano.",
      ],
      cuidado:
        "Ninguém sabe a senha de ninguém — cada um cria a sua pelo e-mail. O sistema nunca fica sem administrador: o último não pode ser rebaixado nem inativado.",
    },
  },
  {
    rota: "/backup",
    ajuda: {
      titulo: "Backup — cópia de segurança",
      paraQueServe:
        "Baixar uma cópia de todos os dados do sistema, para guardar fora do computador. É a nossa rede de proteção.",
      passos: [
        "Confira a contagem de registros e clique em Baixar backup (um arquivo com a data no nome).",
        "Copie para o HD externo “Meu tem Tudo”, pasta “Cópia de segurança VM-Gestão”.",
        "Rotina: uma vez por semana; a Sara lembra toda segunda de manhã.",
      ],
      cuidado:
        "O arquivo não tem senhas, mas tem dados de clientes e do financeiro: guarde com cuidado. Fotos e PDFs de Notas e recibos não vão nele.",
    },
  },
];

const AJUDA_PADRAO: AjudaTela = {
  titulo: "Dashboard — a primeira tela",
  paraQueServe:
    "Ver de relance como está a Viver de Maria hoje: vendas do mês, produção, filamento, margem média e os avisos que pedem atenção.",
  passos: [
    "Abra o sistema de manhã e olhe os alertas; o sininho 🔔 no topo mostra os avisos ativos, com atalho para cada tela.",
    "Cada cartão grande é um atalho: clique (ou toque) no cartão inteiro, no selo \"Ver ... →\", e ele abre a tela do detalhe — Vendas e Margem média abrem Relatórios, Recebido abre os recebimentos do mês no Financeiro, Créditos a receber abre os títulos em aberto (com o vencido destacado), Filamento consumido também abre Relatórios, já no mês atual. Vendas (mês) é a verdade do mês: títulos de venda do Financeiro mais pedidos ainda sem título, sem contar duas vezes.",
    "Alertas, próximos prazos e indicadores também são atalhos para a tela do assunto.",
    "Precisa de preço com o cliente no telefone? Botão dourado 🧮 Calculadora rápida no topo da tela (só ele aqui no Dashboard): produto, cores e pesos — um único botão + Adicionar cor abre a próxima cor —, tempo de impressão, mão de obra (valor da hora dos Parâmetros, tempo em horas e minutos) e embalagem (unidades × valor) já preenchidas. O preço sugerido sai na hora, pela mesma conta do orçamento; se negociar outro valor, digite o total no campo valor final ajustado com o cliente e o markup/margem recalculam. Ajustar ali vale só para aquela conta; cliente aprovou, o botão ➡ Transformar em pedido leva tudo preenchido para Pedidos.",
    "O botão ? mostra a ajuda da tela onde você está; o ⚙ leva direto aos Parâmetros.",
  ],
  cuidado:
    "O Dashboard só mostra e leva para a tela certa; quem mexe nos dados são as outras telas. Número estranho aqui quase sempre é lançamento faltando em alguma tela.",
};

/** Ajuda da rota atual; telas sem texto próprio caem na ajuda geral. */
export function ajudaDaRota(pathname: string): AjudaTela {
  const rota = pathname.startsWith("/produtos-e-insumos")
    ? "/produtos"
    : pathname;
  const achada = AJUDAS.find(
    (a) => rota === a.rota || rota.startsWith(`${a.rota}/`),
  );
  return achada?.ajuda ?? AJUDA_PADRAO;
}
