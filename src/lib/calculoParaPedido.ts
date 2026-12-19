/**
 * Transformar cálculo rápido em pedido (Luiz, 19 dez 2026).
 *
 * A Marion manda o preço da calculadora rápida para o cliente
 * (WhatsApp), o cliente aprova — e aí ninguém redigita nada: o
 * botão "Transformar em pedido" leva produto, quantidade, valor
 * (ajustado com o cliente, se houver; senão o sugerido) e a
 * fotografia da conta para o formulário de Novo Pedido já
 * preenchido. Ela só escolhe o cliente, confere e salva.
 * Cancelar descarta: nada é gravado antes do "Salvar pedido".
 *
 * O caminho é um rascunho no sessionStorage do navegador (só
 * nesta aba, some ao fechar): a calculadora grava, a tela de
 * Pedidos lê uma vez e apaga. Sem SQL, sem tabela nova — o
 * pedido usa os campos que já existem (item com preço unitário
 * e custo fotografia, observações com o resumo da conta).
 */

import { fmtMoeda, fmtNumero, fmtTempo } from "@/lib/insumos";

/** Chave do rascunho no sessionStorage (calculadora → Pedidos). */
export const CHAVE_RASCUNHO_CALCULO_PEDIDO =
  "vm-gestao:calculo-rapido-para-pedido";

/** Evento para quando a calculadora é aberta já na tela de Pedidos. */
export const EVENTO_RASCUNHO_CALCULO_PEDIDO =
  "vm-gestao:calculo-rapido-para-pedido";

export type CorSnapshotCalculo = {
  /** Nome do filamento (ou "Média do estoque" / "Custo digitado na mão"). */
  nome: string;
  custoGrama: number;
  pecaG: number;
  suporteG: number;
  torreG: number;
  expurgoG: number;
};

export type EntradaCalculoParaPedido = {
  produto: string;
  quantidade: number;
  /** Valor que vale: ajustado com o cliente, se digitado; senão o sugerido. TOTAL. */
  precoTotalFinal: number;
  /** Preço sugerido pela conta (TOTAL), para o resumo. */
  precoSugeridoTotal: number;
  /** true quando o valor final é o ajustado com o cliente. */
  valorAjustado: boolean;
  custoUnitario: number;
  markupPercentual: number;
  margemPercentual: number;
  tempoImpressaoMin: number;
  tempoMaoObraMin: number;
  maoObraHora: number;
  embalagemUnidades: number;
  embalagemValorUnidade: number;
  acabamento: number;
  cores: CorSnapshotCalculo[];
};

export type RascunhoPedidoDoCalculo = {
  descricao: string;
  quantidade: number;
  /**
   * Preço unitário com até 4 casas: total ÷ quantidade sem perder
   * centavo no total (ex.: R$ 100,00 ÷ 3 = 33,3333; a tela mostra
   * R$ 33,33 e o total do pedido fecha nos R$ 100,00 aprovados).
   */
  precoUnitario: number;
  precoTotal: number;
  custoUnitario: number;
  observacoes: string;
  /** Cliente aprovou o preço: já entra aguardando produção. */
  situacao: "aguardando_producao";
  canal: "WhatsApp";
};

const seguro = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const arredondar = (n: number, casas: number) => {
  const fator = 10 ** casas;
  return Math.round(n * fator) / fator;
};

/**
 * Monta o rascunho do pedido a partir da conta rápida.
 * Devolve null quando falta o essencial — produto sem nome ou
 * preço zerado não viram pedido (a tela avisa e pede para
 * completar, sem perder a conta).
 */
export function montarRascunhoPedidoDoCalculo(
  entrada: EntradaCalculoParaPedido,
): RascunhoPedidoDoCalculo | null {
  const descricao = (entrada.produto ?? "").trim();
  const quantidade = seguro(entrada.quantidade) || 1;
  const precoTotal = arredondar(seguro(entrada.precoTotalFinal), 2);
  if (!descricao || precoTotal <= 0) return null;

  const precoUnitario = arredondar(precoTotal / quantidade, 4);
  const custoUnitario = arredondar(seguro(entrada.custoUnitario), 2);
  const maoObraTotal =
    (seguro(entrada.tempoMaoObraMin) / 60) * seguro(entrada.maoObraHora);
  const embalagemTotal =
    seguro(entrada.embalagemUnidades) *
    seguro(entrada.embalagemValorUnidade);

  const linhasCores = (entrada.cores ?? [])
    .filter(
      (c) =>
        seguro(c.pecaG) + seguro(c.suporteG) + seguro(c.torreG) +
          seguro(c.expurgoG) >
        0,
    )
    .map(
      (c, i) =>
        `Cor ${i + 1} — ${c.nome} (${fmtMoeda(seguro(c.custoGrama), 4)}/g): ` +
        `peça ${fmtNumero(seguro(c.pecaG), 2)} g, ` +
        `suporte ${fmtNumero(seguro(c.suporteG), 2)} g, ` +
        `torre ${fmtNumero(seguro(c.torreG), 2)} g, ` +
        `expurgo ${fmtNumero(seguro(c.expurgoG), 2)} g.`,
    );

  const observacoes = [
    "Pedido vindo da calculadora rápida de custo (cliente aprovou o preço).",
    entrada.valorAjustado
      ? `Valor final ajustado com o cliente: ${fmtMoeda(precoTotal)} total` +
        `${quantidade > 1 ? ` (${fmtMoeda(precoUnitario)} cada)` : ""}; ` +
        `o sugerido pela conta era ${fmtMoeda(seguro(entrada.precoSugeridoTotal))}.`
      : `Preço sugerido pela conta: ${fmtMoeda(precoTotal)} total` +
        `${quantidade > 1 ? ` (${fmtMoeda(precoUnitario)} cada)` : ""}.`,
    `Custo calculado: ${fmtMoeda(custoUnitario)}/un` +
      `${quantidade > 1 ? ` (total ${fmtMoeda(custoUnitario * quantidade)})` : ""}. ` +
      `Markup ${fmtNumero(entrada.markupPercentual, 1)}% · ` +
      `margem ${fmtNumero(entrada.margemPercentual, 1)}%.`,
    ...(linhasCores.length
      ? [`Cores e pesos por peça: ${linhasCores.join(" ")}`]
      : []),
    `Tempo de impressão: ${fmtTempo(Math.round(seguro(entrada.tempoImpressaoMin)))}. ` +
      `Mão de obra: ${fmtTempo(Math.round(seguro(entrada.tempoMaoObraMin)))} × ` +
      `${fmtMoeda(seguro(entrada.maoObraHora))}/hora = ${fmtMoeda(maoObraTotal)}. ` +
      `Embalagem: ${fmtNumero(seguro(entrada.embalagemUnidades))} un. × ` +
      `${fmtMoeda(seguro(entrada.embalagemValorUnidade))} = ${fmtMoeda(embalagemTotal)}.` +
      (seguro(entrada.acabamento) > 0
        ? ` Acabamento extra: ${fmtMoeda(seguro(entrada.acabamento))}.`
        : ""),
  ].join("\n");

  return {
    descricao,
    quantidade,
    precoUnitario,
    precoTotal,
    custoUnitario,
    observacoes,
    situacao: "aguardando_producao",
    canal: "WhatsApp",
  };
}

/** Confere o rascunho lido do sessionStorage antes de preencher a tela. */
export function rascunhoValido(
  valor: unknown,
): RascunhoPedidoDoCalculo | null {
  if (!valor || typeof valor !== "object") return null;
  const r = valor as Partial<RascunhoPedidoDoCalculo>;
  if (
    typeof r.descricao !== "string" ||
    !r.descricao.trim() ||
    typeof r.quantidade !== "number" ||
    !(r.quantidade > 0) ||
    typeof r.precoUnitario !== "number" ||
    !(r.precoUnitario > 0) ||
    typeof r.observacoes !== "string"
  ) {
    return null;
  }
  return {
    descricao: r.descricao,
    quantidade: r.quantidade,
    precoUnitario: r.precoUnitario,
    precoTotal:
      typeof r.precoTotal === "number" && r.precoTotal > 0
        ? r.precoTotal
        : arredondar(r.precoUnitario * r.quantidade, 2),
    custoUnitario:
      typeof r.custoUnitario === "number" && r.custoUnitario > 0
        ? r.custoUnitario
        : 0,
    observacoes: r.observacoes,
    situacao: "aguardando_producao",
    canal: "WhatsApp",
  };
}
