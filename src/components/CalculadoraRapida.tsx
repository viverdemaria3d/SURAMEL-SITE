"use client";

/**
 * Calculadora rápida de custo (pedido do Luiz, 19 dez 2026;
 * ajuste v2 do mesmo dia, depois do primeiro uso).
 *
 * Botão dourado no topo de toda tela (no Dashboard é só ele, o
 * superior — a faixa grande saiu na v3, poluía), que abre uma
 * janela por cima da tela atual — a Marion precifica com o
 * cliente no telefone sem perder onde estava, e o preço sai
 * na hora.
 *
 * Ajuste v3 (Luiz/Marion, 19 dez 2026, depois de testar a v2):
 *  - Campo "valor final ajustado com o cliente" (total): se ela
 *    negociar outro valor, digita ali e markup/margem recalculam
 *    na hora; copiar preço usa o valor ajustado. Editar
 *    markup/margem limpa o ajustado e volta ao sugerido.
 *  - Valor da hora da mão de obra (Parâmetros) em destaque, com
 *    o tempo em horas + minutos ajustável na mão.
 *  - Um único botão "+ Adicionar cor": cores numa lista só, cada
 *    cor com peça, suporte, torre e expurgo.
 *
 * Ajuste v2 (Luiz, 19 dez 2026):
 *  - Mão de obra e embalagem entram SEMPRE, com os valores dos
 *    Parâmetros na tela: tempo de mão de obra em horas + minutos
 *    já preenchido com o padrão, embalagem com unidades × valor
 *    padrão. Ajustar vale só para aquela conta.
 *  - Mais de uma cor de filamento em TODOS os campos (peça,
 *    suporte, torre e expurgo): cada cor com seu peso e seu
 *    custo por grama, com botão de adicionar/remover cor.
 *
 * A conta é a mesma do orçamento (`calcularRapida` chama
 * `calcularItem`). Os parâmetros aparecem só para leitura: mudar
 * margem/markup, tempo ou embalagem aqui vale só para esta conta
 * e não grava nada — parâmetro de verdade só muda em
 * Administração → Parâmetros.
 *
 * Transformar em pedido (Luiz, 19 dez 2026): cliente aprovou o
 * preço mandado no WhatsApp, o botão "➡ Transformar em pedido"
 * leva tudo preenchido para o Novo Pedido (produto, quantidade,
 * valor ajustado ou sugerido e a fotografia da conta nas
 * observações) — só escolher o cliente, conferir e salvar.
 * Cancelar lá descarta: nada é gravado antes da confirmação.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { criarClienteSupabase } from "@/lib/supabase";
import {
  fmtMoeda,
  fmtNumero,
  fmtTempo,
  insumosDemo,
  numero,
  type Insumo,
} from "@/lib/insumos";
import {
  impostosPercentual,
  margemPorMarkup,
  markupPorMargem,
  parametrosPadrao,
  type Parametros,
} from "@/lib/orcamentos";
import { carregarParametros } from "@/components/Parametros";
import {
  calcularRapida,
  coresParaCampos,
  custoGramaMedioEstoque,
  resultadoValorAcordado,
} from "@/lib/calculadoraRapida";
import {
  CHAVE_RASCUNHO_CALCULO_PEDIDO,
  EVENTO_RASCUNHO_CALCULO_PEDIDO,
  montarRascunhoPedidoDoCalculo,
} from "@/lib/calculoParaPedido";

const campo =
  "mt-1 min-h-12 w-full rounded-lg border-2 border-slate-300 px-3 py-2 text-lg font-semibold text-[#0b2a4d] outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200";
const rotulo = "block text-sm font-bold text-slate-700";
const ajudaCampo = "mt-1 block text-xs font-normal text-slate-500";
const txt = (n: number | null | undefined) =>
  n == null ? "" : String(n).replace(".", ",");

type Filamento = Pick<Insumo, "id" | "nome_comercial" | "saldo" | "custo_medio_unitario">;

/** Uma cor na tela (lista única, v3): filamento, custo e os 4 pesos dela. */
type CorTela = {
  /** "media" = média do estoque; id do insumo; "manual" = R$/g digitado. */
  filamento: string;
  custoGrama: string;
  pecaG: string;
  suporteG: string;
  torreG: string;
  expurgoG: string;
};

const corNova = (custoMedia: string): CorTela => ({
  filamento: "media",
  custoGrama: custoMedia,
  pecaG: "",
  suporteG: "",
  torreG: "",
  expurgoG: "",
});

const PESOS_COR: { chave: "pecaG" | "suporteG" | "torreG" | "expurgoG"; rotulo: string }[] = [
  { chave: "pecaG", rotulo: "Peça (g)" },
  { chave: "suporteG", rotulo: "Suporte (g)" },
  { chave: "torreG", rotulo: "Torre (g)" },
  { chave: "expurgoG", rotulo: "Expurgo (g)" },
];

/** Minutos padrão dos Parâmetros viram horas + minutos na tela. */
const partirTempo = (minTotal: number) => {
  const total = Math.max(0, Math.round(minTotal || 0));
  return { horas: txt(Math.floor(total / 60)), minutos: txt(total % 60) };
};

export default function CalculadoraRapida() {
  // Só o botão superior (barra do topo, em toda tela). A faixa
  // grande do Dashboard saiu na v3: dois botões poluíam (Luiz).
  const supabase = criarClienteSupabase();
  const router = useRouter();
  const pathname = usePathname();
  const [aberta, setAberta] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [parametros, setParametros] = useState<Parametros>(parametrosPadrao);
  const [filamentos, setFilamentos] = useState<Filamento[]>([]);
  const [produto, setProduto] = useState("");
  const [quantidade, setQuantidade] = useState("1");
  const [tempoHoras, setTempoHoras] = useState("");
  const [tempoMinutos, setTempoMinutos] = useState("");
  const [cores, setCores] = useState<CorTela[]>(() => [corNova("")]);
  // Mão de obra e embalagem: sempre na conta, já preenchidas com o
  // padrão dos Parâmetros ao abrir; ajuste vale só nesta conta.
  const [maoObraHoras, setMaoObraHoras] = useState("");
  const [maoObraMinutos, setMaoObraMinutos] = useState("");
  const [embalagemUnidades, setEmbalagemUnidades] = useState("1");
  const [embalagemValor, setEmbalagemValor] = useState("");
  const [acabamento, setAcabamento] = useState("");
  const [margem, setMargem] = useState(txt(parametrosPadrao.margemPadraoPercentual));
  const [markup, setMarkup] = useState("");
  // Valor final ajustado com o cliente (TOTAL). Vazio = vale o sugerido.
  const [valorAcordado, setValorAcordado] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [avisoTransformar, setAvisoTransformar] = useState("");
  const primeiroCampoRef = useRef<HTMLInputElement>(null);

  const mediaEstoque = custoGramaMedioEstoque(filamentos);
  const custoMediaTxt =
    mediaEstoque > 0 ? txt(Math.round(mediaEstoque * 10000) / 10000) : "";
  const impostos = impostosPercentual(parametros);

  const aplicarPadroes = useCallback((p: Parametros) => {
    // Margem/markup, tempo de mão de obra e embalagem sempre
    // começam no padrão dos Parâmetros: ajuste feito numa conta
    // não vaza para a próxima.
    setMargem(txt(p.margemPadraoPercentual));
    setMarkup(
      txt(
        Math.round(
          markupPorMargem(p.margemPadraoPercentual, p.comissaoPercentual, impostosPercentual(p)) * 10,
        ) / 10,
      ),
    );
    const tempo = partirTempo(p.tempoMaoObraPadraoMin);
    setMaoObraHoras(tempo.horas);
    setMaoObraMinutos(tempo.minutos);
    setEmbalagemUnidades("1");
    setEmbalagemValor(txt(p.embalagemPadraoUnidade));
  }, []);

  const abrir = useCallback(async () => {
    setAberta(true);
    setCopiado(false);
    setAvisoTransformar("");
    setCarregando(true);
    // Parâmetros e filamentos fresquinhos a cada abertura, só leitura.
    const [p, lista] = await Promise.all([
      carregarParametros(),
      (async (): Promise<Filamento[]> => {
        if (!supabase) {
          return insumosDemo.filter((i) => i.ativo && i.grupo === "filamento");
        }
        const { data, error } = await supabase
          .from("insumos")
          .select("id, nome_comercial, saldo, custo_medio_unitario")
          .eq("ativo", true)
          .eq("grupo", "filamento")
          .order("nome_comercial");
        if (error || !data) return [];
        return data.map((i: Filamento) => ({
          ...i,
          saldo: Number(i.saldo),
          custo_medio_unitario: Number(i.custo_medio_unitario),
        }));
      })(),
    ]);
    setParametros(p);
    setFilamentos(lista);
    aplicarPadroes(p);
    setValorAcordado("");
    // Cores na média do estoque ganham a média fresquinha; cor
    // escolhida ou custo digitado ficam como a Marion deixou.
    const media = custoGramaMedioEstoque(lista);
    const mediaTxt = media > 0 ? txt(Math.round(media * 10000) / 10000) : "";
    setCores((atual) =>
      atual.map((cor) =>
        cor.filamento === "media" ? { ...cor, custoGrama: mediaTxt } : cor,
      ),
    );
    setCarregando(false);
  }, [supabase, aplicarPadroes]);

  const fechar = useCallback(() => setAberta(false), []);

  // Esc fecha; o fundo da tela não rola com a janela aberta.
  useEffect(() => {
    if (!aberta) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar();
    };
    document.addEventListener("keydown", aoTeclar);
    const rolagemAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // No computador já cai no primeiro campo; no celular, sem abrir
    // o teclado por cima do preço.
    if (window.innerWidth >= 640) primeiroCampoRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = rolagemAnterior;
    };
  }, [aberta, fechar]);

  // Margem e markup são o mesmo lucro em duas medidas (igual ao
  // orçamento): editar um recalcula o outro, só nesta conta.
  function mudarMargem(valor: string) {
    setValorAcordado("");
    setMargem(valor);
    const m = numero(valor);
    if (m != null) {
      setMarkup(txt(Math.round(markupPorMargem(m, parametros.comissaoPercentual, impostos) * 10) / 10));
    }
  }
  function mudarMarkup(valor: string) {
    setValorAcordado("");
    setMarkup(valor);
    const mk = numero(valor);
    if (mk != null) {
      setMargem(txt(Math.round(margemPorMarkup(mk, parametros.comissaoPercentual, impostos) * 100) / 100));
    }
  }

  function mudarCor(indice: number, mudanca: Partial<CorTela>) {
    setCores((atual) =>
      atual.map((cor, i) => (i === indice ? { ...cor, ...mudanca } : cor)),
    );
  }

  function escolherFilamento(indice: number, valor: string) {
    if (valor === "media") {
      mudarCor(indice, { filamento: valor, custoGrama: custoMediaTxt });
    } else if (valor === "manual") {
      mudarCor(indice, { filamento: valor });
    } else {
      const insumo = filamentos.find((i) => i.id === valor);
      mudarCor(indice, {
        filamento: valor,
        custoGrama: insumo ? txt(insumo.custo_medio_unitario) : "",
      });
    }
  }

  // Um único botão: clica, abre a próxima cor, e assim por diante.
  function adicionarCor() {
    setCores((atual) => [...atual, corNova(custoMediaTxt)]);
  }

  function removerCor(indice: number) {
    setCores((atual) =>
      atual.length > 1 ? atual.filter((_, i) => i !== indice) : atual,
    );
  }

  function limpar() {
    setProduto("");
    setQuantidade("1");
    setTempoHoras("");
    setTempoMinutos("");
    setCores([corNova(custoMediaTxt)]);
    setValorAcordado("");
    setAcabamento("");
    aplicarPadroes(parametros);
    setCopiado(false);
    setAvisoTransformar("");
    primeiroCampoRef.current?.focus();
  }

  const tempoImpressaoMin =
    (numero(tempoHoras) ?? 0) * 60 + (numero(tempoMinutos) ?? 0);
  const tempoMaoObraMin =
    (numero(maoObraHoras) ?? 0) * 60 + (numero(maoObraMinutos) ?? 0);
  const campos = coresParaCampos(
    cores.map((cor) => ({
      custoGrama: numero(cor.custoGrama) ?? 0,
      pecaG: numero(cor.pecaG) ?? 0,
      suporteG: numero(cor.suporteG) ?? 0,
      torreG: numero(cor.torreG) ?? 0,
      expurgoG: numero(cor.expurgoG) ?? 0,
    })),
  );
  const resultado = calcularRapida(
    {
      ...campos,
      tempoImpressaoMin,
      tempoMaoObraMin,
      embalagemUnidades: numero(embalagemUnidades) ?? 0,
      embalagemValorUnidade: numero(embalagemValor) ?? 0,
      acabamento: numero(acabamento) ?? 0,
      quantidade: numero(quantidade) ?? 1,
      margemPercentual: numero(margem) ?? parametros.margemPadraoPercentual,
    },
    parametros,
  );
  // Valor ajustado com o cliente: markup/margem que sobram dele.
  const acordado = resultadoValorAcordado(
    numero(valorAcordado) ?? 0,
    resultado.custoUnitario,
    resultado.quantidade,
    parametros,
  );
  const margemExibida = acordado
    ? txt(Math.round(acordado.margemPercentual * 100) / 100)
    : margem;
  const markupExibido = acordado
    ? txt(Math.round(acordado.markupPercentual * 10) / 10)
    : markup;

  async function copiarPreco() {
    const nome = produto.trim();
    const precoUnitario = acordado?.precoUnitario ?? resultado.precoUnitario;
    const precoTotal = acordado?.precoTotal ?? resultado.precoTotal;
    const texto =
      resultado.quantidade > 1
        ? `${nome ? `${nome} — ` : ""}${fmtMoeda(precoUnitario)} cada, total ${fmtMoeda(precoTotal)} (${fmtNumero(resultado.quantidade)} un.)`
        : `${nome ? `${nome} — ` : ""}${fmtMoeda(precoUnitario)}`;
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // Navegador antigo/sem permissão: copia pelo caminho clássico.
      const area = document.createElement("textarea");
      area.value = texto;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2500);
  }

  /**
   * Cliente aprovou o preço: leva a conta para o Novo Pedido já
   * preenchido (rascunho no sessionStorage, lido uma vez pela
   * tela de Pedidos). Nada é salvo aqui — salvar é lá, depois de
   * escolher o cliente e conferir; cancelar descarta.
   */
  function transformarEmPedido() {
    const precoTotalFinal = acordado?.precoTotal ?? resultado.precoTotal;
    if (!produto.trim()) {
      setAvisoTransformar(
        "Escreva o nome do produto ali em cima para transformar em pedido — a conta continua aqui, nada se perde.",
      );
      primeiroCampoRef.current?.focus();
      return;
    }
    if (precoTotalFinal <= 0) {
      setAvisoTransformar(
        "Ainda não há preço nesta conta: preencha peso e tempo (ou o valor ajustado) antes de transformar em pedido.",
      );
      return;
    }
    const rascunho = montarRascunhoPedidoDoCalculo({
      produto,
      quantidade: resultado.quantidade,
      precoTotalFinal,
      precoSugeridoTotal: resultado.precoTotal,
      valorAjustado: !!acordado,
      custoUnitario: resultado.custoUnitario,
      markupPercentual: acordado
        ? acordado.markupPercentual
        : (numero(markup) ?? 0),
      margemPercentual: acordado
        ? acordado.margemPercentual
        : (numero(margem) ?? parametros.margemPadraoPercentual),
      tempoImpressaoMin,
      tempoMaoObraMin,
      maoObraHora: parametros.maoDeObraHora,
      embalagemUnidades: numero(embalagemUnidades) ?? 0,
      embalagemValorUnidade: numero(embalagemValor) ?? 0,
      acabamento: numero(acabamento) ?? 0,
      cores: cores.map((cor) => ({
        nome:
          cor.filamento === "media"
            ? "Média do estoque"
            : cor.filamento === "manual"
              ? "Custo digitado na mão"
              : (filamentos.find((i) => i.id === cor.filamento)
                  ?.nome_comercial ?? "Filamento escolhido"),
        custoGrama: numero(cor.custoGrama) ?? 0,
        pecaG: numero(cor.pecaG) ?? 0,
        suporteG: numero(cor.suporteG) ?? 0,
        torreG: numero(cor.torreG) ?? 0,
        expurgoG: numero(cor.expurgoG) ?? 0,
      })),
    });
    if (!rascunho) {
      setAvisoTransformar(
        "Falta produto ou preço para transformar em pedido. Complete ali em cima e tente de novo.",
      );
      return;
    }
    try {
      window.sessionStorage.setItem(
        CHAVE_RASCUNHO_CALCULO_PEDIDO,
        JSON.stringify(rascunho),
      );
    } catch {
      setAvisoTransformar(
        "O navegador não deixou guardar o rascunho do pedido. Copie o preço e monte o pedido na tela de Pedidos.",
      );
      return;
    }
    fechar();
    if (pathname === "/pedidos") {
      // Já estamos em Pedidos: avisa a tela para abrir o formulário.
      window.dispatchEvent(new Event(EVENTO_RASCUNHO_CALCULO_PEDIDO));
    } else {
      router.push("/pedidos");
    }
  }

  const botao = (
    <button
      type="button"
      onClick={abrir}
      title="Calculadora rápida de custo — preço na hora, com o cliente no telefone"
      aria-label="Abrir a calculadora rápida de custo"
      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border-2 border-amber-700 bg-gradient-to-r from-amber-500 to-amber-300 px-2.5 py-2 text-base font-extrabold text-[#061a33] shadow hover:brightness-105 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-amber-200 sm:px-3.5"
    >
      🧮
      <span className="hidden xl:inline">Calculadora rápida</span>
    </button>
  );

  if (!aberta) return botao;

  const secaoCores = (
    <fieldset className="mt-3 rounded-2xl bg-slate-50 p-3 ring-2 ring-slate-200">
      <legend className="px-1 text-sm font-extrabold text-[#0b2a4d]">
        🎨 Cores e pesos (g)
      </legend>
      <p className="text-xs text-slate-500">
        Uma cor por quadro: peso da peça pronta e das perdas (suporte,
        torre e expurgo somam ao peso). Precisa de outra cor? Um clique
        no botão dourado abre a próxima.
      </p>
      {cores.map((cor, indice) => (
        <div key={indice} className="mt-2 rounded-xl bg-white p-2.5 ring-1 ring-slate-200">
          <div className="flex items-end gap-2">
            <label className={`${rotulo} min-w-0 flex-1`}>
              Cor {indice + 1} — filamento
              <select
                value={cor.filamento}
                onChange={(e) => escolherFilamento(indice, e.target.value)}
                className={`${campo} text-base`}
              >
                <option value="media">
                  Média do estoque
                  {mediaEstoque > 0 ? ` (${fmtMoeda(mediaEstoque, 4)}/g)` : ""}
                </option>
                {filamentos.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.nome_comercial} ({fmtMoeda(i.custo_medio_unitario, 4)}/g)
                  </option>
                ))}
                <option value="manual">Custo digitado na mão</option>
              </select>
            </label>
            {cores.length > 1 && (
              <button
                type="button"
                onClick={() => removerCor(indice)}
                aria-label={`Remover a cor ${indice + 1}`}
                className="btn-perigo min-h-12 shrink-0 px-3"
              >
                ✕
              </button>
            )}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {PESOS_COR.map(({ chave, rotulo: rotuloPeso }) => (
              <label key={chave} className={rotulo}>
                {rotuloPeso}
                <input
                  inputMode="decimal"
                  value={cor[chave]}
                  onChange={(e) => mudarCor(indice, { [chave]: e.target.value })}
                  className={campo}
                  placeholder="0"
                />
              </label>
            ))}
            <label className={rotulo}>
              Custo (R$/g)
              <input
                inputMode="decimal"
                value={cor.custoGrama}
                onChange={(e) =>
                  mudarCor(indice, { custoGrama: e.target.value, filamento: "manual" })
                }
                className={campo}
                placeholder="Ex.: 0,11"
              />
            </label>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={adicionarCor}
        className="btn-primario mt-2 min-h-12 w-full"
      >
        + Adicionar cor
      </button>
    </fieldset>
  );

  return (
    <>
      {botao}
      <div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) fechar();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Calculadora rápida de custo"
          className="flex max-h-[96dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white text-slate-800 shadow-2xl sm:rounded-3xl"
        >
          <div className="flex items-start justify-between gap-3 bg-[#061a33] px-4 py-3 text-white sm:px-5">
            <div>
              <h2 className="text-lg font-extrabold leading-tight">
                🧮 Calculadora rápida de custo
              </h2>
              <p className="text-xs text-slate-300">
                Preço na hora, com o cliente no telefone. Aprovou?
                Transforme em pedido sem redigitar nada.
              </p>
            </div>
            <button
              type="button"
              onClick={fechar}
              aria-label="Fechar a calculadora"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-white/10 text-xl font-bold ring-1 ring-white/25 hover:bg-white/20"
            >
              ✕
            </button>
          </div>

          <div className="overflow-y-auto px-4 py-4 sm:px-5">
            <div className="grid grid-cols-2 gap-3">
              <label className={`${rotulo} col-span-2 sm:col-span-1`}>
                Produto (opcional)
                <input
                  ref={primeiroCampoRef}
                  value={produto}
                  onChange={(e) => setProduto(e.target.value)}
                  className={campo}
                  placeholder="Ex.: imagem da Iemanjá 20 cm"
                />
              </label>
              <label className={rotulo}>
                Quantidade
                <input
                  inputMode="numeric"
                  value={quantidade}
                  onChange={(e) => setQuantidade(e.target.value)}
                  className={campo}
                />
              </label>
              <div className="col-span-2 sm:col-span-1">
                <span className={rotulo}>Tempo de impressão</span>
                <div className="grid grid-cols-2 gap-2">
                  <label className={rotulo}>
                    Horas
                    <input
                      inputMode="numeric"
                      value={tempoHoras}
                      onChange={(e) => setTempoHoras(e.target.value)}
                      className={campo}
                      placeholder="0"
                    />
                  </label>
                  <label className={rotulo}>
                    Minutos
                    <input
                      inputMode="numeric"
                      value={tempoMinutos}
                      onChange={(e) => setTempoMinutos(e.target.value)}
                      className={campo}
                      placeholder="Ex.: 90"
                    />
                  </label>
                </div>
                <span className={ajudaCampo}>
                  {fmtTempo(Math.round(tempoImpressaoMin))} — 90 min vira 1h30min
                </span>
              </div>
            </div>

            {secaoCores}

            <fieldset className="mt-4 rounded-2xl bg-emerald-50 p-3 ring-2 ring-emerald-300">
              <legend className="px-1 text-sm font-extrabold text-[#0b2a4d]">
                👷 Mão de obra e 📦 embalagem — sempre entram
              </legend>
              <p className="text-xs text-slate-600">
                Já vêm preenchidas com os Parâmetros. Ajustar aqui vale só
                para esta conta; o padrão só muda em Administração →
                Parâmetros.
              </p>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <span className={rotulo}>Mão de obra — tempo</span>
                  <span className="mb-1 mt-1 inline-block rounded-full bg-emerald-600 px-3 py-1 text-sm font-extrabold text-white">
                    {fmtMoeda(parametros.maoDeObraHora)}/hora (Parâmetros)
                  </span>
                  <span className={ajudaCampo}>
                    Aumente ou diminua o tempo na mão, em horas e minutos —
                    vale só para esta conta.
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <label className={rotulo}>
                      Horas
                      <input
                        inputMode="numeric"
                        value={maoObraHoras}
                        onChange={(e) => setMaoObraHoras(e.target.value)}
                        className={campo}
                        placeholder="0"
                      />
                    </label>
                    <label className={rotulo}>
                      Minutos
                      <input
                        inputMode="numeric"
                        value={maoObraMinutos}
                        onChange={(e) => setMaoObraMinutos(e.target.value)}
                        className={campo}
                        placeholder="Ex.: 90"
                      />
                    </label>
                  </div>
                  <span className={ajudaCampo}>
                    {fmtTempo(Math.round(tempoMaoObraMin))} ={" "}
                    {fmtMoeda(resultado.item.maoDeObra)} nesta conta (padrão:{" "}
                    {fmtTempo(Math.round(parametros.tempoMaoObraPadraoMin))})
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className={rotulo}>Embalagem</span>
                  <div className="grid grid-cols-2 gap-2">
                    <label className={rotulo}>
                      Unidades
                      <input
                        inputMode="numeric"
                        value={embalagemUnidades}
                        onChange={(e) => setEmbalagemUnidades(e.target.value)}
                        className={campo}
                      />
                    </label>
                    <label className={rotulo}>
                      Valor/unidade (R$)
                      <input
                        inputMode="decimal"
                        value={embalagemValor}
                        onChange={(e) => setEmbalagemValor(e.target.value)}
                        className={campo}
                        placeholder="0,00"
                      />
                    </label>
                  </div>
                  <span className={ajudaCampo}>
                    {fmtNumero(numero(embalagemUnidades) ?? 0)} ×{" "}
                    {fmtMoeda(numero(embalagemValor) ?? 0)} ={" "}
                    {fmtMoeda(resultado.embalagemTotal)} nesta conta (padrão:{" "}
                    {fmtMoeda(parametros.embalagemPadraoUnidade)}/unidade)
                  </span>
                </div>
                <label className={rotulo}>
                  Acabamento extra (R$, opcional)
                  <input
                    inputMode="decimal"
                    value={acabamento}
                    onChange={(e) => setAcabamento(e.target.value)}
                    className={campo}
                    placeholder="0,00"
                  />
                </label>
              </div>
            </fieldset>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-amber-50 p-3 ring-2 ring-amber-300">
              <label className={`${rotulo} col-span-2`}>
                🤝 Valor final ajustado com o cliente — total (R$)
                <input
                  inputMode="decimal"
                  value={valorAcordado}
                  onChange={(e) => setValorAcordado(e.target.value)}
                  className={`${campo} border-amber-500 bg-white text-xl`}
                  placeholder={
                    resultado.precoTotal > 0
                      ? `sugerido: ${txt(Math.round(resultado.precoTotal * 100) / 100)}`
                      : "Ex.: 230,00"
                  }
                />
                <span className={ajudaCampo}>
                  {acordado
                    ? `Valor ajustado valendo: ${fmtMoeda(acordado.precoTotal)}${resultado.quantidade > 1 ? ` (${fmtMoeda(acordado.precoUnitario)} cada)` : ""} — markup e margem abaixo já são os que sobram dele. Apague para voltar ao sugerido.`
                    : "Negociou outro valor com o cliente? Digite o total aqui e o markup/margem abaixo recalculam na hora. Em branco, vale o preço sugerido."}
                </span>
              </label>
              <label className={rotulo}>
                Markup sobre o custo (%)
                <input
                  inputMode="decimal"
                  value={markupExibido}
                  onChange={(e) => mudarMarkup(e.target.value)}
                  className={campo}
                />
                <span className={ajudaCampo}>
                  padrão dos Parâmetros; mexer aqui vale só nesta conta
                </span>
              </label>
              <label className={rotulo}>
                Margem desejada (%)
                <input
                  inputMode="decimal"
                  value={margemExibida}
                  onChange={(e) => mudarMargem(e.target.value)}
                  className={campo}
                />
                <span className={ajudaCampo}>
                  o mesmo lucro, medido sobre o preço — um recalcula o outro
                </span>
              </label>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-500">
              {carregando ? (
                "Carregando os parâmetros…"
              ) : (
                <>
                  Parâmetros (só leitura): margem padrão{" "}
                  {fmtNumero(parametros.margemPadraoPercentual)}% · markup padrão{" "}
                  {fmtNumero(
                    markupPorMargem(
                      parametros.margemPadraoPercentual,
                      parametros.comissaoPercentual,
                      impostos,
                    ),
                    1,
                  )}
                  % · energia {fmtMoeda(parametros.tarifaEnergiaKwh)}/kWh ·
                  impressora {fmtNumero(parametros.consumoImpressoraW)} W ·
                  depreciação {fmtMoeda(parametros.depreciacaoHora)}/h · mão de
                  obra {fmtMoeda(parametros.maoDeObraHora)}/h, tempo padrão{" "}
                  {fmtTempo(Math.round(parametros.tempoMaoObraPadraoMin))} ·
                  embalagem padrão {fmtMoeda(parametros.embalagemPadraoUnidade)}
                  /unidade · indiretos {fmtNumero(parametros.indiretosPercentual)}
                  % · comissão {fmtNumero(parametros.comissaoPercentual)}% ·
                  impostos (MEI + reserva) {fmtNumero(impostos, 2)}% do preço.
                  Para alterar:{" "}
                  <Link
                    href="/parametros"
                    onClick={fechar}
                    className="font-bold text-[#0b2a4d] underline"
                  >
                    Administração → Parâmetros
                  </Link>
                  .
                </>
              )}
            </p>

            {resultado.corSemCusto && (
              <p className="mt-3 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 ring-1 ring-red-200">
                ⚠️ Tem cor com peso e sem custo de filamento: o preço está
                saindo sem esse material. Escolha o filamento ou digite o
                custo por grama da cor.
              </p>
            )}
            {!resultado.precoFecha && (
              <p className="mt-3 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 ring-1 ring-red-200">
                ⚠️ Margem + comissão + impostos passa de 100% do preço: assim o
                preço não fecha. Baixe a margem/markup desta conta.
              </p>
            )}

            {acordado?.abaixoDoCusto && (
              <p className="mt-3 rounded-xl bg-red-600 px-3 py-2.5 text-sm font-bold text-white">
                ⚠️ Valor ajustado abaixo do custo: prejuízo de{" "}
                {fmtMoeda(Math.abs(acordado.lucroTotal))} nesta venda
                (margem {fmtNumero(acordado.margemPercentual, 1)}%). Confira
                antes de fechar com o cliente.
              </p>
            )}

            <p className="mt-3 text-xs leading-5 text-slate-600">
              Conta por peça: filamento {fmtMoeda(resultado.item.filamento)} (
              {fmtNumero(resultado.pesoTotalG)} g: peça{" "}
              {fmtNumero(resultado.pesoPecaG)} g + suporte{" "}
              {fmtNumero(resultado.suporteG)} g + torre{" "}
              {fmtNumero(resultado.torreG)} g + expurgo{" "}
              {fmtNumero(resultado.expurgoG)} g) · energia{" "}
              {fmtMoeda(resultado.item.energia)} · depreciação{" "}
              {fmtMoeda(resultado.item.depreciacao)} · mão de obra{" "}
              {fmtMoeda(resultado.item.maoDeObra)} (
              {fmtTempo(Math.round(resultado.tempoMaoObraMin))} ×{" "}
              {fmtMoeda(parametros.maoDeObraHora)}/h) · embalagem{" "}
              {fmtMoeda(resultado.embalagemTotal)}
              {resultado.item.acabamento > 0
                ? ` · acabamento ${fmtMoeda(resultado.item.acabamento)}`
                : ""}{" "}
              · indiretos {fmtMoeda(resultado.item.indiretos)} · impostos{" "}
              {fmtMoeda(((acordado?.precoUnitario ?? resultado.precoUnitario) * impostos) / 100)} (
              {fmtNumero(impostos, 2)}% do preço) · lucro{" "}
              {fmtMoeda(acordado?.lucroUnitario ?? resultado.lucroUnitario)}.
            </p>
          </div>

          <div className="border-t-2 border-amber-300 bg-[#0b2a4d] px-4 py-3 text-white sm:px-5">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
              <p className="text-sm">
                Custo {resultado.quantidade > 1 ? "total" : "da peça"}
                <strong className="block text-xl">
                  {fmtMoeda(resultado.custoTotal)}
                </strong>
                {resultado.quantidade > 1 && (
                  <span className="text-xs text-slate-300">
                    {fmtMoeda(resultado.custoUnitario)} cada
                  </span>
                )}
              </p>
              <p className="text-right text-sm">
                {acordado
                  ? `Valor ajustado com o cliente${resultado.quantidade > 1 ? " (total)" : ""}`
                  : `Preço sugerido${resultado.quantidade > 1 ? " total" : ""}`}
                <strong className="block text-3xl font-extrabold leading-tight text-amber-300">
                  {fmtMoeda(acordado?.precoTotal ?? resultado.precoTotal)}
                </strong>
                <span className="text-xs text-slate-200">
                  {acordado
                    ? `${resultado.quantidade > 1 ? `${fmtMoeda(acordado.precoUnitario)} cada · ` : ""}sugerido era ${fmtMoeda(resultado.precoTotal)} · margem ${fmtNumero(acordado.margemPercentual, 1)}% · markup ${fmtNumero(acordado.markupPercentual, 1)}%`
                    : `${resultado.quantidade > 1 ? `${fmtMoeda(resultado.precoUnitario)} cada · ` : ""}arredondado: ${fmtMoeda(resultado.precoTotalArredondado)}${resultado.quantidade > 1 ? ` (${fmtMoeda(resultado.precoUnitarioArredondado)} cada)` : ""}`}
                </span>
              </p>
            </div>
            {avisoTransformar && (
              <p className="mt-3 rounded-xl bg-red-600 px-3 py-2.5 text-sm font-bold text-white">
                ⚠️ {avisoTransformar}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copiarPreco}
                disabled={(acordado?.precoUnitario ?? resultado.precoUnitario) <= 0}
                className="btn-primario flex-1 disabled:opacity-50"
              >
                {copiado ? "✓ Preço copiado" : "📋 Copiar preço"}
              </button>
              <button
                type="button"
                onClick={transformarEmPedido}
                disabled={(acordado?.precoTotal ?? resultado.precoTotal) <= 0}
                className="btn-acao flex-1 border-2 !border-amber-400 disabled:opacity-50"
                title="Cliente aprovou? Abre o Novo Pedido já preenchido com esta conta"
              >
                ➡ Transformar em pedido
              </button>
              <button type="button" onClick={limpar} className="btn-neutro">
                Limpar
              </button>
              <button type="button" onClick={fechar} className="btn-acao">
                Fechar
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
