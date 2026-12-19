"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useBuscaDaUrl } from "@/lib/buscaUrl";
import { criarClienteSupabase } from "@/lib/supabase";
import { entidadesDemo, mensagemDeErro } from "@/lib/cadastros";
import { fmtMoeda, fmtNumero, numero, produtosDemo, type Produto } from "@/lib/insumos";
import { erroFaltaSql, mensagemFaltaSql } from "@/lib/orcamentos";
import {
  canaisPedido, novoHistorico, pedidosDemo, rotuloFormaEntrega,
  rotuloSituacaoPedido, saldoPedido, seloSituacaoPedido, situacoesPedido,
  type FormaEntrega, type Pedido, type SituacaoPedido,
} from "@/lib/pedidos";
import NotaFiscalPedido from "@/components/NotaFiscalPedido";
import {
  CHAVE_RASCUNHO_CALCULO_PEDIDO,
  EVENTO_RASCUNHO_CALCULO_PEDIDO,
  rascunhoValido,
} from "@/lib/calculoParaPedido";

const campo = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200";
const rotulo = "block text-sm font-medium text-slate-700";
const txt = (n: number | null | undefined) => (n == null || n === 0 ? "" : String(n).replace(".", ","));
const fmtData = (d: string | null) => {
  if (!d) return "—";
  const [ano, mes, dia] = d.slice(0, 10).split("-");
  return dia ? `${dia}/${mes}/${ano}` : d;
};
const fmtDataHora = (d: string) => {
  const data = new Date(d);
  return Number.isNaN(data.getTime()) ? d
    : data.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

type Cliente = { id: string; nome: string };
type ItemForm = {
  produtoId: string; descricao: string; quantidade: string; precoUnitario: string;
  /** Custo fotografia (ex.: vindo da calculadora rápida); null = sem fotografia. */
  custoUnitario: number | null;
};
const itemVazio = (): ItemForm => ({
  produtoId: "", descricao: "", quantidade: "1", precoUnitario: "", custoUnitario: null,
});

type Formulario = {
  id: string | null; clienteId: string; clienteAvulso: string; canal: string;
  situacao: SituacaoPedido; prazo: string; formaEntrega: FormaEntrega;
  desconto: string; frete: string; sinal: string; observacoes: string;
  itens: ItemForm[];
  /** true quando o formulário veio da calculadora rápida (cliente aprovou). */
  origemCalculo?: boolean;
  orcamentoId: string | null; historico: Pedido["situacao_historico"];
  situacaoOriginal: string | null;
};
const formularioVazio = (): Formulario => ({
  id: null, clienteId: "", clienteAvulso: "", canal: "Instagram",
  situacao: "recebido", prazo: "", formaEntrega: "retirada",
  desconto: "", frete: "", sinal: "", observacoes: "", itens: [itemVazio()],
  orcamentoId: null, historico: [], situacaoOriginal: null,
});

export default function Pedidos() {
  const supabase = criarClienteSupabase();
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(""); const [aviso, setAviso] = useState("");
  const [busca, setBusca] = useState(""); const [filtroSituacao, setFiltroSituacao] = useState("todas");
  useBuscaDaUrl(setBusca);
  const [selecionadoId, setSelecionadoId] = useState<string | null>(null);
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [motivoCancelamento, setMotivoCancelamento] = useState("");
  const [notaAberta, setNotaAberta] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true); setErro("");
    if (!supabase) {
      setClientes(entidadesDemo.filter((e) => e.ativo && e.papeis.includes("cliente")).map((e) => ({ id: e.id, nome: e.nome })));
      setProdutos(produtosDemo.filter((p) => p.ativo));
      setPedidos((a) => (a.length ? a : pedidosDemo));
      setCarregando(false); return;
    }
    const [ent, prod, ped] = await Promise.all([
      supabase.from("entidades").select("id, nome, entidade_papeis(papel)").eq("ativo", true).order("nome"),
      supabase.from("produtos").select("*").eq("ativo", true).order("nome"),
      supabase.from("pedidos").select("*, pedido_itens(*), entidades(nome, documento), orcamentos(numero)").order("numero", { ascending: false }),
    ]);
    setCarregando(false);
    const falha = ent.error || prod.error || ped.error;
    if (falha) { setErro(erroFaltaSql(falha) ? mensagemFaltaSql : mensagemDeErro(falha)); return; }
    setClientes((ent.data ?? [])
      .filter((e: { entidade_papeis?: { papel: string }[] }) => e.entidade_papeis?.some((p) => p.papel === "cliente"))
      .map((e: { id: string; nome: string }) => ({ id: e.id, nome: e.nome })));
    setProdutos((prod.data ?? []).map((p: Produto) => ({ ...p, preco_venda: p.preco_venda == null ? null : Number(p.preco_venda) })));
    setPedidos((ped.data ?? []).map((o: Record<string, unknown>) => ({
      id: o.id as string, numero: (o.numero as number) ?? null,
      numero_exibicao: (o.numero_exibicao as string) ?? null,
      sequencia_orcamento: o.sequencia_orcamento == null ? null : Number(o.sequencia_orcamento),
      cliente_id: (o.cliente_id as string) ?? null,
      cliente_nome_avulso: (o.cliente_nome_avulso as string) ?? null,
      cliente_nome: ((o.entidades as { nome?: string } | null)?.nome) ?? (o.cliente_nome_avulso as string) ?? "Cliente",
      cliente_documento: ((o.entidades as { documento?: string } | null)?.documento) ?? null,
      orcamento_id: (o.orcamento_id as string) ?? null,
      orcamento_numero: ((o.orcamentos as { numero?: number } | null)?.numero) ?? null,
      canal: (o.canal as string) ?? null,
      situacao: o.situacao as string,
      valor_produtos: Number(o.valor_produtos ?? 0),
      valor_frete: Number(o.valor_frete ?? 0),
      valor_desconto: Number(o.valor_desconto ?? 0),
      valor_total: Number(o.valor_total ?? 0),
      valor_sinal: Number(o.valor_sinal ?? 0),
      data_prevista_entrega: (o.data_prevista_entrega as string) ?? null,
      forma_entrega: ((o.forma_entrega as FormaEntrega) ?? "retirada"),
      observacoes: (o.observacoes as string) ?? null,
      nota_fiscal_numero: (o.nota_fiscal_numero as string) ?? null,
      nota_fiscal_chave: (o.nota_fiscal_chave as string) ?? null,
      situacao_historico: Array.isArray(o.situacao_historico) ? o.situacao_historico : [],
      motivo_cancelamento: (o.motivo_cancelamento as string) ?? null,
      cancelado_em: (o.cancelado_em as string) ?? null,
      criado_em: o.criado_em as string,
      itens: ((o.pedido_itens as Pedido["itens"]) ?? []).map((i) => ({
        ...i, quantidade: Number(i.quantidade), preco_unitario: Number(i.preco_unitario),
        custo_unitario_fotografia: i.custo_unitario_fotografia == null ? null : Number(i.custo_unitario_fotografia),
      })),
    })));
  }, [supabase]);
  useEffect(() => { carregar(); }, [carregar]);

  /**
   * Rascunho da calculadora rápida ("Transformar em pedido", Luiz
   * 19 dez 2026): lê uma vez do sessionStorage, apaga e abre o
   * Novo Pedido já preenchido — cliente vazio para escolher,
   * situação Aguardando produção (cliente já aprovou o preço).
   * Nada é salvo aqui: só no "Salvar pedido"; cancelar descarta.
   */
  const consumirRascunhoCalculo = useCallback(() => {
    let bruto: string | null = null;
    try {
      bruto = window.sessionStorage.getItem(CHAVE_RASCUNHO_CALCULO_PEDIDO);
      if (bruto) window.sessionStorage.removeItem(CHAVE_RASCUNHO_CALCULO_PEDIDO);
    } catch {
      return;
    }
    if (!bruto) return;
    let rascunho = null;
    try {
      rascunho = rascunhoValido(JSON.parse(bruto));
    } catch {
      rascunho = null;
    }
    if (!rascunho) return;
    setFormulario({
      ...formularioVazio(),
      canal: rascunho.canal,
      situacao: rascunho.situacao,
      observacoes: rascunho.observacoes,
      origemCalculo: true,
      itens: [{
        produtoId: "",
        descricao: rascunho.descricao,
        quantidade: txt(rascunho.quantidade) || "1",
        precoUnitario: txt(rascunho.precoUnitario),
        custoUnitario: rascunho.custoUnitario > 0 ? rascunho.custoUnitario : null,
      }],
    });
    setSelecionadoId(null);
    setErro("");
    setAviso(
      "Pedido montado a partir da calculadora rápida: escolha o cliente, confira valor e prazo e clique em Salvar pedido. Cancelar descarta — nada foi salvo ainda.",
    );
  }, []);

  useEffect(() => {
    consumirRascunhoCalculo();
    window.addEventListener(EVENTO_RASCUNHO_CALCULO_PEDIDO, consumirRascunhoCalculo);
    return () =>
      window.removeEventListener(EVENTO_RASCUNHO_CALCULO_PEDIDO, consumirRascunhoCalculo);
  }, [consumirRascunhoCalculo]);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return pedidos.filter((p) => {
      if (filtroSituacao !== "todas" && p.situacao !== filtroSituacao) return false;
      if (!termo) return true;
      return [String(p.numero ?? ""), p.numero_exibicao ?? "", p.cliente_nome ?? "", p.cliente_nome_avulso ?? "", p.canal ?? ""]
        .join(" ").toLowerCase().includes(termo);
    });
  }, [pedidos, busca, filtroSituacao]);

  const selecionado = pedidos.find((p) => p.id === selecionadoId) ?? null;
  const nomeCliente = (p: Pedido) => p.cliente_nome ?? p.cliente_nome_avulso ?? "Cliente";

  // ---- cálculo ao vivo do formulário ----
  const valorProdutosForm = (formulario?.itens ?? []).reduce(
    (s, i) => s + (numero(i.quantidade) ?? 0) * (numero(i.precoUnitario) ?? 0), 0);
  const descontoForm = formulario ? numero(formulario.desconto) ?? 0 : 0;
  const freteForm = formulario ? numero(formulario.frete) ?? 0 : 0;
  const sinalForm = formulario ? numero(formulario.sinal) ?? 0 : 0;
  const totalForm = Math.max(0, valorProdutosForm - descontoForm) + freteForm;

  function atualizarItem(indice: number, mudanca: Partial<ItemForm>) {
    if (!formulario) return;
    setFormulario({ ...formulario, itens: formulario.itens.map((i, x) => (x === indice ? { ...i, ...mudanca } : i)) });
  }
  function escolherProduto(indice: number, produtoId: string) {
    const produto = produtos.find((p) => p.id === produtoId);
    if (!produto) { atualizarItem(indice, { produtoId }); return; }
    atualizarItem(indice, {
      produtoId, descricao: produto.nome,
      precoUnitario: produto.preco_venda != null ? txt(produto.preco_venda) : "",
      custoUnitario: null,
    });
  }

  function paraFormulario(p: Pedido): Formulario {
    return {
      id: p.id, clienteId: p.cliente_id ?? "", clienteAvulso: p.cliente_nome_avulso ?? "",
      canal: p.canal ?? "Instagram", situacao: p.situacao as SituacaoPedido,
      prazo: p.data_prevista_entrega ?? "", formaEntrega: p.forma_entrega,
      desconto: txt(p.valor_desconto), frete: txt(p.valor_frete), sinal: txt(p.valor_sinal),
      observacoes: p.observacoes ?? "",
      itens: p.itens.length ? p.itens.map((i) => ({
        produtoId: i.produto_id ?? "", descricao: i.descricao,
        quantidade: txt(i.quantidade) || "1", precoUnitario: txt(i.preco_unitario),
        custoUnitario: i.custo_unitario_fotografia,
      })) : [itemVazio()],
      orcamentoId: p.orcamento_id, historico: p.situacao_historico,
      situacaoOriginal: p.situacao,
    };
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!formulario) return;
    if (!formulario.clienteId && !formulario.clienteAvulso.trim()) {
      setErro("Escolha o cliente do cadastro ou escreva o nome avulso."); return;
    }
    if (formulario.itens.some((i) => !i.descricao.trim() || (numero(i.quantidade) ?? 0) <= 0)) {
      setErro("Cada item precisa de descrição e quantidade maior que zero."); return;
    }
    setSalvando(true); setErro(""); setAviso("");
    const historico = formulario.situacaoOriginal === formulario.situacao && formulario.id
      ? formulario.historico
      : novoHistorico(formulario.historico, formulario.situacao,
          formulario.id
            ? undefined
            : formulario.origemCalculo
              ? "Pedido criado a partir da calculadora rápida de custo (cliente aprovou o preço)."
              : "Pedido criado direto na tela de Pedidos.");
    const dadosPedido = {
      cliente_id: formulario.clienteId || null,
      cliente_nome_avulso: formulario.clienteId ? null : formulario.clienteAvulso.trim(),
      orcamento_id: formulario.orcamentoId,
      canal: formulario.canal || null,
      situacao: formulario.situacao,
      valor_produtos: Math.round(valorProdutosForm * 100) / 100,
      valor_frete: freteForm, valor_desconto: descontoForm,
      valor_total: Math.round(totalForm * 100) / 100,
      valor_sinal: sinalForm,
      data_prevista_entrega: formulario.prazo || null,
      forma_entrega: formulario.formaEntrega,
      observacoes: formulario.observacoes.trim() || null,
      situacao_historico: historico,
      atualizado_em: new Date().toISOString(),
    };
    const dadosItens = formulario.itens.map((i) => {
      const anterior = selecionado?.itens.find((x) => x.descricao === i.descricao.trim());
      return {
        produto_id: i.produtoId || null,
        descricao: i.descricao.trim(),
        quantidade: numero(i.quantidade) ?? 1,
        // 4 casas: preço vindo da calculadora (total ÷ quantidade)
        // não perde centavo no total aprovado pelo cliente.
        preco_unitario: Math.round((numero(i.precoUnitario) ?? 0) * 10000) / 10000,
        custo_unitario_fotografia:
          i.custoUnitario ?? anterior?.custo_unitario_fotografia ?? null,
      };
    });

    if (!supabase) {
      const id = formulario.id ?? `demo-${Date.now()}`;
      const anterior = pedidos.find((p) => p.id === id);
      const registro: Pedido = {
        id, numero: anterior?.numero ?? Math.max(0, ...pedidos.map((p) => p.numero ?? 0)) + 1,
        numero_exibicao: anterior?.numero_exibicao ?? null,
        sequencia_orcamento: anterior?.sequencia_orcamento ?? null,
        cliente_nome: clientes.find((c) => c.id === formulario.clienteId)?.nome ?? formulario.clienteAvulso.trim(),
        orcamento_numero: anterior?.orcamento_numero ?? null,
        cliente_documento: anterior?.cliente_documento ?? null,
        nota_fiscal_numero: anterior?.nota_fiscal_numero ?? null,
        nota_fiscal_chave: anterior?.nota_fiscal_chave ?? null,
        motivo_cancelamento: anterior?.motivo_cancelamento ?? null,
        cancelado_em: anterior?.cancelado_em ?? null,
        criado_em: anterior?.criado_em ?? new Date().toISOString(),
        ...dadosPedido, data_prevista_entrega: dadosPedido.data_prevista_entrega,
        itens: dadosItens,
      };
      setPedidos((a) => formulario.id ? a.map((x) => x.id === id ? registro : x) : [registro, ...a]);
      setSelecionadoId(id); setFormulario(null); setSalvando(false);
      setAviso("Demonstração: pedido salvo só nesta tela (sem banco conectado)."); return;
    }

    let id = formulario.id;
    if (id) {
      const { error } = await supabase.from("pedidos").update(dadosPedido).eq("id", id);
      if (error) { setErro(erroFaltaSql(error) ? mensagemFaltaSql : mensagemDeErro(error)); setSalvando(false); return; }
      const { error: erroApagar } = await supabase.from("pedido_itens").delete().eq("pedido_id", id);
      if (erroApagar) { setErro(erroFaltaSql(erroApagar) ? mensagemFaltaSql : mensagemDeErro(erroApagar)); setSalvando(false); return; }
    } else {
      const { data, error } = await supabase.from("pedidos").insert(dadosPedido).select("id").single();
      if (error || !data) { setErro(erroFaltaSql(error) ? mensagemFaltaSql : mensagemDeErro(error)); setSalvando(false); return; }
      id = data.id;
    }
    const { error: erroItens } = await supabase.from("pedido_itens")
      .insert(dadosItens.map((i) => ({ ...i, pedido_id: id })));
    setSalvando(false);
    if (erroItens) { setErro(erroFaltaSql(erroItens) ? mensagemFaltaSql : mensagemDeErro(erroItens)); return; }
    setFormulario(null); setSelecionadoId(id);
    setAviso(
      formulario.id
        ? "Pedido atualizado."
        : formulario.origemCalculo
          ? "Pedido criado a partir da calculadora rápida. Situação: Aguardando produção."
          : `Pedido criado. Situação: ${rotuloSituacaoPedido(formulario.situacao)}.`,
    );
    await carregar();
  }

  async function mudarSituacao(p: Pedido, situacao: SituacaoPedido) {
    setErro(""); setAviso("");
    if (situacao === "cancelado") {
      setErro("Para cancelar, escreva o motivo no campo abaixo dos detalhes e clique em “Cancelar pedido”. Assim o histórico fica completo.");
      return;
    }
    const historico = novoHistorico(p.situacao_historico, situacao);
    if (!supabase) {
      setPedidos((a) => a.map((x) => x.id === p.id ? { ...x, situacao, situacao_historico: historico } : x));
      setAviso(`Demonstração: situação mudada para ${rotuloSituacaoPedido(situacao)} nesta tela.`); return;
    }
    const { error } = await supabase.from("pedidos")
      .update({ situacao, situacao_historico: historico, atualizado_em: new Date().toISOString() })
      .eq("id", p.id);
    if (error) { setErro(erroFaltaSql(error) ? mensagemFaltaSql : mensagemDeErro(error)); return; }
    setAviso(`Situação mudada para ${rotuloSituacaoPedido(situacao)} e registrada no histórico.`);
    await carregar();
  }

  async function cancelarPedido(p: Pedido) {
    setErro(""); setAviso("");
    const motivo = motivoCancelamento.trim();
    if (!motivo) { setErro("Escreva o motivo do cancelamento antes de cancelar."); return; }
    const historico = novoHistorico(p.situacao_historico, "cancelado", motivo);
    if (!supabase) {
      setPedidos((a) => a.map((x) => x.id === p.id
        ? { ...x, situacao: "cancelado", motivo_cancelamento: motivo, cancelado_em: new Date().toISOString(), situacao_historico: historico } : x));
      setMotivoCancelamento("");
      setAviso("Demonstração: pedido cancelado nesta tela, histórico preservado."); return;
    }
    const { error } = await supabase.from("pedidos").update({
      situacao: "cancelado", motivo_cancelamento: motivo,
      cancelado_em: new Date().toISOString(), situacao_historico: historico,
      atualizado_em: new Date().toISOString(),
    }).eq("id", p.id);
    if (error) { setErro(erroFaltaSql(error) ? mensagemFaltaSql : mensagemDeErro(error)); return; }
    setMotivoCancelamento("");
    setAviso("Pedido cancelado, com motivo e histórico preservados. Nada foi apagado.");
    await carregar();
  }

  /** Registra número/chave da nota emitida no emissor da Fazenda. */
  async function salvarNotaFiscal(p: Pedido, numeroNota: string, chaveNota: string): Promise<string | null> {
    const dados = {
      nota_fiscal_numero: numeroNota || null,
      nota_fiscal_chave: chaveNota || null,
    };
    if (!supabase) {
      setPedidos((a) => a.map((x) => x.id === p.id ? { ...x, ...dados } : x));
      return null;
    }
    const { error } = await supabase.from("pedidos")
      .update({ ...dados, atualizado_em: new Date().toISOString() })
      .eq("id", p.id);
    if (error) {
      return erroFaltaSql(error)
        ? "Falta um passo no banco: rode o arquivo supabase/atualizacao-nota-fiscal.sql no SQL Editor do Supabase (New query, colar, Executar) e salve de novo. A nota emitida na Fazenda continua valendo — é só o registro aqui que espera."
        : mensagemDeErro(error);
    }
    setPedidos((a) => a.map((x) => x.id === p.id ? { ...x, ...dados } : x));
    return null;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0b2a4d]">🛍 Pedidos</h1>
          <p className="mt-1 text-slate-600">Do recebido ao entregue, com situação, prazo, sinal e saldo a receber.</p>
        </div>
        <div className="flex items-center gap-3">
          {!supabase && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-300">Modo demonstração — dados de exemplo</span>}
          <button onClick={() => { setFormulario(formularioVazio()); setSelecionadoId(null); setErro(""); setAviso(""); }}
            className="rounded-lg bg-gradient-to-r from-amber-500 to-amber-300 px-4 py-2.5 font-bold text-[#061a33] hover:brightness-105">
            + Novo pedido
          </button>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <Link href="/orcamentos" className="btn-secundario">Orçamentos</Link>
        <span className="rounded-lg bg-[#0b2a4d] px-4 py-2 text-sm font-semibold text-white">Pedidos</span>
        <Link href="/parametros" className="btn-secundario">Parâmetros de cálculo</Link>
      </div>

      {erro && <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{erro}</p>}
      {aviso && <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">{aviso}</p>}

      {formulario ? (
        <form onSubmit={salvar} className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-base font-bold text-[#0b2a4d]">{formulario.id ? "Editar pedido" : "Novo pedido"}</h2>
          <p className="mt-1 text-xs text-slate-500">
            Pedido também nasce de orçamento aprovado: em <Link href="/orcamentos" className="font-semibold underline">Orçamentos</Link>,
            abra o aprovado e clique em “Converter em pedido”.
          </p>
          {formulario.origemCalculo && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-semibold text-amber-900 ring-2 ring-amber-300">
              🧮 Veio da calculadora rápida: produto, quantidade e valor já
              preenchidos, com a conta nas observações. Escolha o cliente,
              confira e salve — cancelar descarta, nada foi gravado ainda.
            </p>
          )}
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <label className={rotulo}>Cliente (cadastro)
              <select value={formulario.clienteId} onChange={(e) => setFormulario({ ...formulario, clienteId: e.target.value })} className={campo}>
                <option value="">— escolher —</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select></label>
            <label className={rotulo}>Ou nome avulso
              <input value={formulario.clienteAvulso} disabled={!!formulario.clienteId}
                onChange={(e) => setFormulario({ ...formulario, clienteAvulso: e.target.value })}
                className={`${campo} disabled:opacity-50`} placeholder="Cliente ainda sem cadastro" /></label>
            <label className={rotulo}>Canal
              <select value={formulario.canal} onChange={(e) => setFormulario({ ...formulario, canal: e.target.value })} className={campo}>
                {canaisPedido.map((c) => <option key={c} value={c}>{c}</option>)}
              </select></label>
            <label className={rotulo}>Situação
              <select value={formulario.situacao} onChange={(e) => setFormulario({ ...formulario, situacao: e.target.value as SituacaoPedido })} className={campo}>
                {situacoesPedido.filter((s) => s.valor !== "cancelado").map((s) => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}
              </select></label>
            <label className={rotulo}>Prazo de entrega
              <input type="date" value={formulario.prazo} onChange={(e) => setFormulario({ ...formulario, prazo: e.target.value })} className={campo} /></label>
            <label className={rotulo}>Forma de entrega
              <select value={formulario.formaEntrega} onChange={(e) => setFormulario({ ...formulario, formaEntrega: e.target.value as FormaEntrega })} className={campo}>
                {(Object.keys(rotuloFormaEntrega) as FormaEntrega[]).map((f) => <option key={f} value={f}>{rotuloFormaEntrega[f]}</option>)}
              </select></label>
          </div>

          <div className="mt-5 space-y-3">
            {formulario.itens.map((item, indice) => (
              <fieldset key={indice} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
                <div className="flex items-center justify-between">
                  <legend className="float-left text-sm font-bold text-[#0b2a4d]">Item {indice + 1}</legend>
                  {formulario.itens.length > 1 && (
                    <button type="button" onClick={() => setFormulario({ ...formulario, itens: formulario.itens.filter((_, x) => x !== indice) })}
                      className="btn-remover">✕ remover item</button>
                  )}
                </div>
                <div className="clear-both grid gap-3 md:grid-cols-4">
                  <label className={rotulo}>Produto cadastrado
                    <select value={item.produtoId} onChange={(e) => escolherProduto(indice, e.target.value)} className={campo}>
                      <option value="">— descrição livre —</option>
                      {produtos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                    </select></label>
                  <label className={`${rotulo} md:col-span-2`}>Descrição *
                    <input value={item.descricao} onChange={(e) => atualizarItem(indice, { descricao: e.target.value })} className={campo} placeholder="Ex.: Cubo mágico articulado preto" /></label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className={rotulo}>Quantidade
                      <input inputMode="decimal" value={item.quantidade} onChange={(e) => atualizarItem(indice, { quantidade: e.target.value })} className={campo} /></label>
                    <label className={rotulo}>Preço unit. (R$)
                      <input inputMode="decimal" value={item.precoUnitario} onChange={(e) => atualizarItem(indice, { precoUnitario: e.target.value })} className={campo} placeholder="0,00" /></label>
                  </div>
                </div>
              </fieldset>
            ))}
            <button type="button" onClick={() => setFormulario({ ...formulario, itens: [...formulario.itens, itemVazio()] })}
              className="btn-adicionar w-full sm:w-auto">
              + Adicionar item
            </button>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-4">
            <label className={rotulo}>Desconto (R$)
              <input inputMode="decimal" value={formulario.desconto} onChange={(e) => setFormulario({ ...formulario, desconto: e.target.value })} className={campo} placeholder="0,00" /></label>
            <label className={rotulo}>Frete cobrado (R$)
              <input inputMode="decimal" value={formulario.frete} onChange={(e) => setFormulario({ ...formulario, frete: e.target.value })} className={campo} placeholder="0,00" /></label>
            <label className={rotulo}>Sinal / entrada recebida (R$)
              <input inputMode="decimal" value={formulario.sinal} onChange={(e) => setFormulario({ ...formulario, sinal: e.target.value })} className={campo} placeholder="0,00" />
              <span className="mt-1 block text-xs font-normal text-slate-500">o que o cliente já pagou</span></label>
          </div>
          <label className={`${rotulo} mt-3`}>Observações
            <textarea value={formulario.observacoes} onChange={(e) => setFormulario({ ...formulario, observacoes: e.target.value })}
              className={campo} rows={formulario.origemCalculo ? 7 : 2} placeholder="Cor, personalização, endereço de entrega, condições…" /></label>

          <div className="mt-5 grid gap-3 rounded-xl bg-[#0b2a4d] p-4 text-white md:grid-cols-4">
            <p className="text-sm">Produtos<br /><strong className="text-lg">{fmtMoeda(valorProdutosForm)}</strong></p>
            <p className="text-sm">Total do pedido<br /><strong className="text-lg text-amber-300">{fmtMoeda(totalForm)}</strong>
              <span className="block text-xs text-slate-300">{descontoForm > 0 ? `− desconto ${fmtMoeda(descontoForm)} ` : ""}{freteForm > 0 ? `+ frete ${fmtMoeda(freteForm)}` : ""}</span></p>
            <p className="text-sm">Sinal recebido<br /><strong className="text-lg">{fmtMoeda(sinalForm)}</strong></p>
            <p className="text-sm">Saldo a receber<br /><strong className="text-lg">{fmtMoeda(Math.round((totalForm - sinalForm) * 100) / 100)}</strong>
              <span className="block text-xs text-slate-300">o financeiro completo vem no próximo módulo</span></p>
          </div>

          <div className="mt-5 flex gap-2">
            <button type="submit" disabled={salvando} className="flex-1 rounded-lg bg-[#0b2a4d] px-4 py-2.5 font-bold text-white hover:bg-[#123a66] disabled:opacity-60">
              {salvando ? "Salvando…" : "Salvar pedido"}</button>
            <button type="button" onClick={() => setFormulario(null)} className="btn-neutro">Cancelar</button>
          </div>
        </form>
      ) : (
        <div className="mt-4 grid gap-4 xl:grid-cols-3">
          <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 xl:col-span-2">
            <div className="flex flex-wrap gap-2">
              <input value={busca} onChange={(e) => setBusca(e.target.value)}
                placeholder="Pesquisar por cliente, número ou canal…"
                className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200" />
              <select value={filtroSituacao} onChange={(e) => setFiltroSituacao(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label="Filtrar por situação">
                <option value="todas">Todas as situações</option>
                {situacoesPedido.map((s) => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}
              </select>
            </div>
            {carregando ? <p className="py-10 text-center text-sm text-slate-500">Carregando pedidos…</p>
            : filtrados.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                {pedidos.length === 0
                  ? "Nenhum pedido ainda. Aprove um orçamento e clique em “Converter em pedido”, ou crie um direto em “Novo pedido”."
                  : "Nenhum pedido encontrado com essa pesquisa/filtro."}
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="py-2 pr-3">Nº</th><th className="py-2 pr-3">Cliente</th>
                    <th className="py-2 pr-3">Data</th><th className="py-2 pr-3">Prazo</th>
                    <th className="py-2 pr-3">Total</th><th className="py-2 pr-3">Saldo</th>
                    <th className="py-2">Situação</th>
                  </tr></thead>
                  <tbody>
                    {filtrados.map((p) => (
                      <tr key={p.id} onClick={() => { setSelecionadoId(p.id); setMotivoCancelamento(""); setNotaAberta(false); }}
                        className={`cursor-pointer border-b border-slate-100 hover:bg-slate-50 ${p.id === selecionadoId ? "bg-amber-50" : ""} ${p.situacao === "cancelado" ? "opacity-60" : ""}`}>
                        <td className="py-2.5 pr-3 font-semibold text-[#0b2a4d]">{p.numero_exibicao ?? p.numero ?? "—"}</td>
                        <td className="py-2.5 pr-3">{nomeCliente(p)}{(p.nota_fiscal_numero || p.nota_fiscal_chave) && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">🧾 nota registrada</span>}</td>
                        <td className="py-2.5 pr-3">{fmtData(p.criado_em)}</td>
                        <td className="py-2.5 pr-3">{fmtData(p.data_prevista_entrega)}</td>
                        <td className="py-2.5 pr-3 font-semibold">{fmtMoeda(p.valor_total)}</td>
                        <td className="py-2.5 pr-3">{saldoPedido(p) > 0 ? fmtMoeda(saldoPedido(p)) : "quitado"}</td>
                        <td className="py-2.5"><span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${seloSituacaoPedido(p.situacao)}`}>{rotuloSituacaoPedido(p.situacao)}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-3 text-xs text-slate-500">{filtrados.length} pedido(s) na lista. Clique num para ver itens, histórico e ações.</p>
          </section>

          <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            {selecionado ? (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-bold text-[#0b2a4d]">Pedido {selecionado.numero_exibicao ?? selecionado.numero ?? ""}</h2>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${seloSituacaoPedido(selecionado.situacao)}`}>{rotuloSituacaoPedido(selecionado.situacao)}</span>
                </div>
                <dl className="mt-4 space-y-2 text-sm">
                  <div><dt className="font-semibold text-slate-500">Cliente</dt><dd>{nomeCliente(selecionado)}{selecionado.canal ? ` · ${selecionado.canal}` : ""}</dd></div>
                  {selecionado.orcamento_id && (
                    <div><dt className="font-semibold text-slate-500">Origem</dt>
                      <dd>Orçamento {selecionado.orcamento_numero != null ? `nº ${selecionado.orcamento_numero}` : "aprovado"}</dd></div>
                  )}
                  <div><dt className="font-semibold text-slate-500">Prazo de entrega</dt><dd>{fmtData(selecionado.data_prevista_entrega)}</dd></div>
                  <div><dt className="font-semibold text-slate-500">Forma de entrega</dt><dd>{rotuloFormaEntrega[selecionado.forma_entrega]}</dd></div>
                </dl>
                <div className="mt-3 space-y-2">
                  {selecionado.itens.map((i, x) => (
                    <div key={i.id ?? x} className="rounded-lg bg-slate-50 px-3 py-2 text-sm ring-1 ring-slate-200">
                      <p className="font-semibold text-[#0b2a4d]">{fmtNumero(i.quantidade)} × {i.descricao}</p>
                      <p className="text-xs text-slate-600">
                        preço {fmtMoeda(i.preco_unitario)}/un.
                        {i.custo_unitario_fotografia != null && <> · custo {fmtMoeda(i.custo_unitario_fotografia)}/un. (fotografia)</>}
                      </p>
                    </div>
                  ))}
                </div>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-slate-500">Produtos</dt><dd>{fmtMoeda(selecionado.valor_produtos)}</dd></div>
                  {selecionado.valor_desconto > 0 && <div className="flex justify-between"><dt className="text-slate-500">Desconto</dt><dd>− {fmtMoeda(selecionado.valor_desconto)}</dd></div>}
                  {selecionado.valor_frete > 0 && <div className="flex justify-between"><dt className="text-slate-500">Frete cobrado</dt><dd>{fmtMoeda(selecionado.valor_frete)}</dd></div>}
                  <div className="flex justify-between font-bold text-[#0b2a4d]"><dt>Total</dt><dd>{fmtMoeda(selecionado.valor_total)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Sinal recebido</dt><dd>{fmtMoeda(selecionado.valor_sinal)}</dd></div>
                  <div className="flex justify-between font-bold text-[#0b2a4d]"><dt>Saldo a receber</dt><dd>{fmtMoeda(saldoPedido(selecionado))}</dd></div>
                  {selecionado.observacoes && <div><dt className="font-semibold text-slate-500">Observações</dt><dd>{selecionado.observacoes}</dd></div>}
                  {selecionado.situacao === "cancelado" && selecionado.motivo_cancelamento && (
                    <div><dt className="font-semibold text-red-600">Motivo do cancelamento</dt><dd>{selecionado.motivo_cancelamento}</dd></div>
                  )}
                </dl>

                {(selecionado.nota_fiscal_numero || selecionado.nota_fiscal_chave) && (
                  <div className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900 ring-1 ring-emerald-300">
                    <p className="font-bold">🧾 Nota fiscal registrada</p>
                    {selecionado.nota_fiscal_numero && <p>Número: <strong>{selecionado.nota_fiscal_numero}</strong></p>}
                    {selecionado.nota_fiscal_chave && <p className="break-all">Chave: <strong>{selecionado.nota_fiscal_chave}</strong></p>}
                  </div>
                )}

                <button onClick={() => setNotaAberta((a) => !a)}
                  className="mt-4 w-full rounded-lg bg-gradient-to-r from-amber-500 to-amber-300 px-3 py-3 text-sm font-bold text-[#061a33] hover:brightness-105">
                  {notaAberta ? "Fechar a nota fiscal" : "🧾 Emitir nota fiscal"}
                </button>
                {notaAberta && (
                  <NotaFiscalPedido
                    pedido={selecionado}
                    nomeCliente={nomeCliente(selecionado)}
                    aoSalvar={(numeroNota, chaveNota) => salvarNotaFiscal(selecionado, numeroNota, chaveNota)}
                  />
                )}

                {selecionado.situacao_historico.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-semibold text-slate-500">Histórico de situações</p>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                      {selecionado.situacao_historico.map((h, x) => (
                        <li key={x} className="rounded-lg bg-slate-50 px-3 py-1.5 ring-1 ring-slate-200">
                          <strong className="text-[#0b2a4d]">{rotuloSituacaoPedido(h.situacao)}</strong> · {fmtDataHora(h.em)}
                          {h.observacao && <span className="block">{h.observacao}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-5 grid grid-cols-1 gap-2">
                  <button onClick={() => setFormulario(paraFormulario(selecionado))}
                    className="rounded-lg bg-[#0b2a4d] px-3 py-2.5 text-sm font-bold text-white hover:bg-[#123a66]">Editar pedido</button>
                </div>
                {selecionado.situacao !== "cancelado" && selecionado.situacao !== "entregue" && (
                  <>
                    <label className={`${rotulo} mt-3`}>Mudar situação
                      <select value={selecionado.situacao}
                        onChange={(e) => mudarSituacao(selecionado, e.target.value as SituacaoPedido)} className={campo}>
                        {situacoesPedido.map((s) => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}
                      </select></label>
                    <label className={`${rotulo} mt-3`}>Motivo, se for cancelar
                      <input value={motivoCancelamento} onChange={(e) => setMotivoCancelamento(e.target.value)}
                        className={campo} placeholder="Ex.: cliente desistiu" /></label>
                    <button onClick={() => cancelarPedido(selecionado)}
                      className="mt-2 w-full  btn-perigo">
                      Cancelar pedido (preserva o histórico)
                    </button>
                  </>
                )}
                <p className="mt-3 text-xs text-slate-500">
                  Reserva de estoque e baixa na expedição entram nas etapas de Produção e Expedição.
                  Por enquanto, a situação acompanha o andamento sem mexer no estoque.
                </p>
              </div>
            ) : (
              <div className="py-8 text-center">
                <p className="text-3xl">🛍</p>
                <p className="mt-2 text-sm font-semibold text-[#0b2a4d]">Detalhes do pedido</p>
                <p className="mx-auto mt-1 max-w-[240px] text-sm text-slate-500">Clique num pedido da lista para ver aqui, ou em “Novo pedido”.</p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
