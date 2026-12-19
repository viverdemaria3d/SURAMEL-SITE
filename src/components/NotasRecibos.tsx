"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { criarClienteSupabase } from "@/lib/supabase";
import {
  BUCKET_NOTAS_RECIBOS,
  ESPACO_TOTAL_BYTES,
  agruparPorAnoMes,
  caminhoNoCofre,
  documentosDemo,
  ehImagem,
  ehPdf,
  erroFaltaSqlNotasRecibos,
  faixaValorAproximado,
  filtrarDocumentos,
  fmtData,
  fmtReais,
  fmtTamanho,
  formularioDocumentoVazio,
  interpretarValor,
  mensagemFaltaSqlNotasRecibos,
  periodoDoMes,
  rotuloTipoDocumento,
  seloTipoDocumento,
  temFiltroAtivo,
  tiposDocumento,
  validarDocumento,
  type DocumentoFinanceiro,
  type FiltrosDocumentos,
  type FormularioDocumento,
  type TipoDocumento,
} from "@/lib/notasRecibos";

type EntidadeOpcao = { id: string; nome: string };

const filtrosVazios: FiltrosDocumentos = {
  de: "", ate: "", tipo: "", palavra: "", valorAproximado: "",
};

const classeCampo =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none";
const classeRotulo = "block text-sm font-semibold text-[#0b2a4d]";

/**
 * Foto grande de celular ocupa muito do cofre gratuito (1 GB).
 * Se der, reduz no próprio navegador para no máximo 2000 px de
 * largura, em JPG — a nota continua legível. Se algo falhar
 * (ex.: HEIC que o navegador não abre), sobe o arquivo original.
 */
async function reduzirFotoSeGrande(arquivo: File): Promise<File> {
  if (arquivo.size <= 1.5 * 1024 * 1024) return arquivo;
  if (!["image/jpeg", "image/png", "image/webp"].includes(arquivo.type)) {
    return arquivo;
  }
  try {
    const bitmap = await createImageBitmap(arquivo);
    const escala = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    if (escala >= 1) return arquivo;
    const tela = document.createElement("canvas");
    tela.width = Math.round(bitmap.width * escala);
    tela.height = Math.round(bitmap.height * escala);
    const ctx = tela.getContext("2d");
    if (!ctx) return arquivo;
    ctx.drawImage(bitmap, 0, 0, tela.width, tela.height);
    const blob = await new Promise<Blob | null>((resolver) =>
      tela.toBlob(resolver, "image/jpeg", 0.85),
    );
    if (!blob || blob.size >= arquivo.size) return arquivo;
    const nome = arquivo.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], nome, { type: "image/jpeg" });
  } catch {
    return arquivo;
  }
}

export default function NotasRecibos() {
  const supabase = criarClienteSupabase();
  const [documentos, setDocumentos] = useState<DocumentoFinanceiro[]>([]);
  const [entidades, setEntidades] = useState<EntidadeOpcao[]>([]);
  const [miniaturas, setMiniaturas] = useState<Record<string, string>>({});
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [filtros, setFiltros] = useState<FiltrosDocumentos>(filtrosVazios);

  const [mostrarForm, setMostrarForm] = useState(false);
  const [editando, setEditando] = useState<DocumentoFinanceiro | null>(null);
  const [form, setForm] = useState<FormularioDocumento>(formularioDocumentoVazio);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [errosForm, setErrosForm] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);
  const inputCamera = useRef<HTMLInputElement>(null);
  const inputArquivo = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLElement>(null);
  const avisoRef = useRef<HTMLParagraphElement>(null);
  const erroRef = useRef<HTMLParagraphElement>(null);

  // O formulário fica no topo da página e os cartões, lá embaixo:
  // sem rolar até ele, clicar em Editar parece não fazer nada
  // (foi o que o Luiz relatou em 19 dez 2026). Rola e foca o
  // primeiro campo, no computador e no celular.
  useEffect(() => {
    if (!mostrarForm) return;
    const temporizador = setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      formRef.current
        ?.querySelector<HTMLElement>("input:not([type='file']), select")
        ?.focus({ preventScroll: true });
    }, 50);
    return () => clearTimeout(temporizador);
  }, [mostrarForm, editando]);

  // Aviso/erro também ficam no topo: traz para a vista ao aparecer.
  useEffect(() => {
    if (aviso) avisoRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [aviso]);
  useEffect(() => {
    if (erro) erroRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [erro]);

  const carregar = useCallback(async () => {
    if (!supabase) {
      setDocumentos(documentosDemo);
      setCarregando(false);
      return;
    }
    setCarregando(true);
    const { data, error } = await supabase
      .from("documentos_financeiros")
      .select("*")
      .order("data_documento", { ascending: false })
      .order("criado_em", { ascending: false })
      .limit(2000);
    if (error) {
      setErro(
        erroFaltaSqlNotasRecibos(error)
          ? mensagemFaltaSqlNotasRecibos
          : "Não consegui carregar as notas e recibos. Confira a internet e tente de novo.",
      );
      setCarregando(false);
      return;
    }
    const docs = (data ?? []) as DocumentoFinanceiro[];
    setDocumentos(docs);
    setCarregando(false);

    // Miniaturas das fotos: endereços temporários do cofre privado.
    const fotos = docs.filter(ehImagem);
    if (fotos.length > 0) {
      const { data: assinadas } = await supabase.storage
        .from(BUCKET_NOTAS_RECIBOS)
        .createSignedUrls(fotos.map((d) => d.caminho_storage), 3600);
      if (assinadas) {
        const mapa: Record<string, string> = {};
        assinadas.forEach((item, i) => {
          if (item.signedUrl) mapa[fotos[i].id] = item.signedUrl;
        });
        setMiniaturas(mapa);
      }
    }
    const { data: cadastros } = await supabase
      .from("entidades")
      .select("id, nome")
      .eq("ativo", true)
      .order("nome", { ascending: true })
      .limit(500);
    if (cadastros) setEntidades(cadastros as EntidadeOpcao[]);
  }, [supabase]);

  useEffect(() => { carregar(); }, [carregar]);

  const filtrados = useMemo(
    () => filtrarDocumentos(documentos, filtros),
    [documentos, filtros],
  );
  const pastas = useMemo(() => agruparPorAnoMes(filtrados), [filtrados]);
  const todasPastas = useMemo(() => agruparPorAnoMes(documentos), [documentos]);
  const usadoBytes = documentos.reduce((s, d) => s + (d.tamanho_bytes ?? 0), 0);
  const percentualUso = Math.min(100, (usadoBytes / ESPACO_TOTAL_BYTES) * 100);
  const valorBuscado = interpretarValor(filtros.valorAproximado);
  const faixaBusca =
    valorBuscado !== null && !Number.isNaN(valorBuscado) && valorBuscado >= 0
      ? faixaValorAproximado(valorBuscado)
      : null;

  function abrirNovo() {
    setEditando(null);
    setForm(formularioDocumentoVazio());
    setArquivo(null);
    setErrosForm({});
    setMostrarForm(true);
    setAviso("");
  }

  function abrirEdicao(d: DocumentoFinanceiro) {
    setEditando(d);
    setForm({
      data_documento: d.data_documento,
      tipo: (tiposDocumento.some((t) => t.valor === d.tipo)
        ? d.tipo
        : "outro") as TipoDocumento,
      contraparte: d.contraparte ?? "",
      entidade_id: d.entidade_id ?? "",
      valor: d.valor === null ? "" : String(d.valor).replace(".", ","),
      observacao: d.observacao ?? "",
    });
    setArquivo(null);
    setErrosForm({});
    setMostrarForm(true);
    setAviso("");
  }

  async function salvar() {
    if (salvando) return;
    const erros = validarDocumento(
      form,
      arquivo
        ? { nome: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size }
        : null,
      !editando,
    );
    setErrosForm(erros);
    if (Object.keys(erros).length > 0) return;

    const dados = {
      data_documento: form.data_documento,
      tipo: form.tipo,
      contraparte: form.contraparte.trim() || null,
      entidade_id: form.entidade_id || null,
      valor: interpretarValor(form.valor),
      observacao: form.observacao.trim() || null,
    };

    // Modo demonstração: guarda só na tela.
    if (!supabase) {
      if (editando) {
        setDocumentos((atual) =>
          atual.map((d) => (d.id === editando.id ? { ...d, ...dados } : d)),
        );
        setAviso("Documento atualizado (demonstração, só nesta tela).");
      } else if (arquivo) {
        const novo: DocumentoFinanceiro = {
          id: `demo-${Date.now()}`,
          ...dados,
          nome_arquivo: arquivo.name,
          caminho_storage: caminhoNoCofre(form.data_documento, "demo", arquivo.name),
          tipo_arquivo: arquivo.type,
          tamanho_bytes: arquivo.size,
          criado_em: new Date().toISOString(),
          atualizado_em: new Date().toISOString(),
          criado_por: null,
        };
        setDocumentos((atual) => [novo, ...atual]);
        if (arquivo.type.startsWith("image/")) {
          setMiniaturas((atual) => ({
            ...atual,
            [novo.id]: URL.createObjectURL(arquivo),
          }));
        }
        setAviso("Documento guardado (demonstração, só nesta tela).");
      }
      setMostrarForm(false);
      setEditando(null);
      return;
    }

    setSalvando(true);
    setErro("");
    try {
      if (editando) {
        const { data: atualizados, error } = await supabase
          .from("documentos_financeiros")
          .update({ ...dados, atualizado_em: new Date().toISOString() })
          .eq("id", editando.id)
          .select("id");
        if (error) throw error;
        if (!atualizados || atualizados.length === 0) {
          throw new Error(
            "Não consegui salvar a alteração (o banco não confirmou). Confira a internet, tente de novo e, se continuar, mande foto desta tela para a Sara.",
          );
        }
        setAviso("Dados do documento atualizados.");
      } else if (arquivo) {
        const arquivoFinal = await reduzirFotoSeGrande(arquivo);
        const caminho = caminhoNoCofre(
          form.data_documento,
          crypto.randomUUID(),
          arquivoFinal.name,
        );
        const { error: erroUpload } = await supabase.storage
          .from(BUCKET_NOTAS_RECIBOS)
          .upload(caminho, arquivoFinal, { contentType: arquivoFinal.type });
        if (erroUpload) {
          throw new Error(
            "Não consegui guardar o arquivo no cofre. Se o SQL desta atualização já rodou, confira a internet e tente de novo; se continuar, mande foto desta tela para a Sara.",
          );
        }
        const { data: sessao } = await supabase.auth.getUser();
        const { error: erroInsert } = await supabase
          .from("documentos_financeiros")
          .insert({
            ...dados,
            nome_arquivo: arquivoFinal.name,
            caminho_storage: caminho,
            tipo_arquivo: arquivoFinal.type,
            tamanho_bytes: arquivoFinal.size,
            criado_por: sessao.user?.id ?? null,
          });
        if (erroInsert) {
          // Não deixa arquivo órfão no cofre se o registro falhar.
          await supabase.storage.from(BUCKET_NOTAS_RECIBOS).remove([caminho]);
          throw erroInsert;
        }
        setAviso(
          `Documento guardado na pasta de ${form.data_documento.slice(5, 7)}/${form.data_documento.slice(0, 4)}.`,
        );
      }
      setMostrarForm(false);
      setEditando(null);
      await carregar();
    } catch (e) {
      const erroObj = e as { message?: string; code?: string };
      setErro(
        erroFaltaSqlNotasRecibos(erroObj)
          ? mensagemFaltaSqlNotasRecibos
          : erroObj.message ||
              "Algo deu errado ao guardar. Confira a internet e tente de novo.",
      );
    } finally {
      setSalvando(false);
    }
  }

  async function abrirDocumento(d: DocumentoFinanceiro, baixar: boolean) {
    if (!supabase) {
      setAviso("Na demonstração o arquivo de exemplo não abre; no sistema publicado, abre aqui.");
      return;
    }
    // Abre a aba já no clique: abrir depois da espera pelo endereço
    // assinado pode cair no bloqueador de pop-up do navegador.
    const aba = window.open("", "_blank");
    const { data, error } = await supabase.storage
      .from(BUCKET_NOTAS_RECIBOS)
      .createSignedUrl(d.caminho_storage, 300, baixar ? { download: d.nome_arquivo } : undefined);
    if (error || !data?.signedUrl) {
      aba?.close();
      setErro("Não consegui abrir este arquivo agora. Confira a internet e tente de novo.");
      return;
    }
    if (aba) {
      aba.opener = null;
      aba.location.href = data.signedUrl;
    } else {
      window.location.href = data.signedUrl;
    }
  }

  async function excluir(d: DocumentoFinanceiro) {
    const rotulo = `${rotuloTipoDocumento(d.tipo)} de ${fmtData(d.data_documento)}${d.contraparte ? ` — ${d.contraparte}` : ""}`;
    if (!window.confirm(`Excluir de vez ${rotulo}?\n\nO arquivo sai do cofre e não volta.`)) {
      return;
    }
    if (!supabase) {
      setDocumentos((atual) => atual.filter((x) => x.id !== d.id));
      setAviso("Documento excluído (demonstração, só nesta tela).");
      return;
    }
    setErro("");
    const { error: erroArquivo } = await supabase.storage
      .from(BUCKET_NOTAS_RECIBOS)
      .remove([d.caminho_storage]);
    if (erroArquivo) {
      setErro("Não consegui tirar o arquivo do cofre; nada foi excluído. Tente de novo.");
      return;
    }
    const { data: excluidos, error } = await supabase
      .from("documentos_financeiros")
      .delete()
      .eq("id", d.id)
      .select("id");
    if (error || !excluidos || excluidos.length === 0) {
      setErro("O arquivo saiu do cofre, mas o registro ficou. Tente excluir de novo.");
      await carregar();
      return;
    }
    setAviso("Documento excluído.");
    await carregar();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0b2a4d]">🗂️ Notas e recibos</h1>
          <p className="mt-1 max-w-2xl text-slate-600">
            A pasta do Financeiro: notas fiscais, recibos e boletos —
            eletrônicos ou fotografados — guardados por <strong>ano e mês</strong>,
            num cofre que só quem está logado abre.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!supabase && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-300">
              Modo demonstração — exemplos, sem banco
            </span>
          )}
          <button
            type="button"
            onClick={abrirNovo}
            className="rounded-lg bg-gradient-to-r from-amber-500 to-amber-300 px-4 py-2.5 font-bold text-[#061a33] hover:brightness-105"
          >
            ＋ Guardar documento
          </button>
        </div>
      </div>

      {erro && (
        <p ref={erroRef} className="mt-4 scroll-mt-24 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-200">
          {erro}
        </p>
      )}
      {aviso && (
        <p ref={avisoRef} className="mt-4 scroll-mt-24 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
          ✅ {aviso}
        </p>
      )}

      {/* Espaço do cofre (só informa, nunca bloqueia) */}
      <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <p className="font-semibold text-[#0b2a4d]">
            Cofre de arquivos: {fmtTamanho(usadoBytes)} de 1 GB usados
            <span className="ml-2 font-normal text-slate-500">
              ({documentos.length} documento{documentos.length === 1 ? "" : "s"})
            </span>
          </p>
          <p className="text-slate-500">
            {percentualUso < 1
              ? "menos de 1%"
              : `${percentualUso.toFixed(0)}% do espaço gratuito`}
          </p>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className={
              percentualUso >= 95
                ? "h-full bg-red-500"
                : percentualUso >= 80
                  ? "h-full bg-amber-500"
                  : "h-full bg-gradient-to-r from-amber-500 to-amber-300"
            }
            style={{ width: `${Math.max(percentualUso, usadoBytes > 0 ? 1 : 0)}%` }}
          />
        </div>
        {percentualUso >= 80 && (
          <p className="mt-2 text-sm text-amber-800">
            ⚠️ O cofre está enchendo. Vale apagar o que não precisa mais ou
            falar com a Sara sobre espaço — nada trava por enquanto.
          </p>
        )}
        <p className="mt-2 text-xs text-slate-500">
          Foto grande de celular é reduzida aqui mesmo antes de guardar,
          para caber muita nota no espaço gratuito. Os arquivos não entram
          no backup JSON (só os dados deles); cópia dos arquivos é etapa futura.
        </p>
      </section>

      {/* Formulário guardar / editar */}
      {mostrarForm && (
        <section ref={formRef} className="mt-4 scroll-mt-24 rounded-2xl bg-white p-4 shadow-sm ring-2 ring-amber-400">
          <h2 className="text-base font-bold text-[#0b2a4d]">
            {editando
              ? `✏️ Editando: ${rotuloTipoDocumento(editando.tipo)} de ${fmtData(editando.data_documento)}${editando.contraparte ? ` — ${editando.contraparte}` : ""}`
              : "Guardar documento"}
          </h2>
          {!editando && (
            <div className="mt-3">
              <span className={classeRotulo}>Foto ou PDF do documento *</span>
              <div className="mt-1 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => inputCamera.current?.click()}
                  className="rounded-lg bg-[#0b2a4d] px-4 py-2.5 font-semibold text-white hover:bg-[#123a68]"
                >
                  📷 Fotografar agora
                </button>
                <button
                  type="button"
                  onClick={() => inputArquivo.current?.click()}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 font-semibold text-[#0b2a4d] hover:bg-slate-50"
                >
                  📎 Escolher arquivo
                </button>
                {arquivo && (
                  <span className="self-center text-sm text-slate-600">
                    {arquivo.name} ({fmtTamanho(arquivo.size)})
                  </span>
                )}
              </div>
              <input
                ref={inputCamera}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
              />
              <input
                ref={inputArquivo}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf"
                className="hidden"
                onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
              />
              <p className="mt-1 text-xs text-slate-500">
                No celular, “Fotografar agora” abre a câmera. No computador,
                “Escolher arquivo” pega a foto ou o PDF que já está salvo.
              </p>
              {errosForm.arquivo && (
                <p className="mt-1 text-sm text-red-700">{errosForm.arquivo}</p>
              )}
            </div>
          )}
          {editando && (
            <p className="mt-2 text-sm text-slate-600">
              Arquivo: <strong>{editando.nome_arquivo}</strong> (para trocar o
              arquivo, exclua este e guarde de novo).
            </p>
          )}
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label>
              <span className={classeRotulo}>Data do documento *</span>
              <input
                type="date"
                value={form.data_documento}
                onChange={(e) => setForm({ ...form, data_documento: e.target.value })}
                className={classeCampo}
              />
              {errosForm.data_documento && (
                <span className="text-sm text-red-700">{errosForm.data_documento}</span>
              )}
            </label>
            <label>
              <span className={classeRotulo}>Tipo</span>
              <select
                value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value as TipoDocumento })}
                className={classeCampo}
              >
                {tiposDocumento.map((t) => (
                  <option key={t.valor} value={t.valor}>{t.rotulo}</option>
                ))}
              </select>
            </label>
            <label>
              <span className={classeRotulo}>Valor (se tiver)</span>
              <input
                inputMode="decimal"
                placeholder="Ex.: 123,45"
                value={form.valor}
                onChange={(e) => setForm({ ...form, valor: e.target.value })}
                className={classeCampo}
              />
              {errosForm.valor && (
                <span className="text-sm text-red-700">{errosForm.valor}</span>
              )}
            </label>
            <label>
              <span className={classeRotulo}>De quem / para quem</span>
              <input
                placeholder="Ex.: nome da loja ou do cliente"
                value={form.contraparte}
                onChange={(e) => setForm({ ...form, contraparte: e.target.value })}
                className={classeCampo}
              />
              {errosForm.contraparte && (
                <span className="text-sm text-red-700">{errosForm.contraparte}</span>
              )}
            </label>
            <label>
              <span className={classeRotulo}>Ligar a um cadastro (opcional)</span>
              <select
                value={form.entidade_id}
                onChange={(e) => setForm({ ...form, entidade_id: e.target.value })}
                className={classeCampo}
              >
                <option value="">Sem vínculo</option>
                {entidades.map((ent) => (
                  <option key={ent.id} value={ent.id}>{ent.nome}</option>
                ))}
              </select>
            </label>
            <label>
              <span className={classeRotulo}>Observação</span>
              <input
                placeholder="Ex.: filamento, embalagem, frete…"
                value={form.observacao}
                onChange={(e) => setForm({ ...form, observacao: e.target.value })}
                className={classeCampo}
              />
              {errosForm.observacao && (
                <span className="text-sm text-red-700">{errosForm.observacao}</span>
              )}
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={salvar}
              disabled={salvando}
              className="rounded-lg bg-gradient-to-r from-amber-500 to-amber-300 px-5 py-2.5 font-bold text-[#061a33] hover:brightness-105 disabled:opacity-60"
            >
              {salvando ? "Guardando… aguarde" : editando ? "Salvar alterações" : "Guardar no cofre"}
            </button>
            <button
              type="button"
              onClick={() => { setMostrarForm(false); setEditando(null); }}
              className="rounded-lg border border-slate-300 px-4 py-2.5 font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
          </div>
        </section>
      )}

      {/* Busca ampla */}
      <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-base font-bold text-[#0b2a4d]">🔎 Procurar documento</h2>
        <p className="mt-1 text-sm text-slate-600">
          Perdeu uma nota e só lembra a data mais ou menos? Preencha o que
          lembrar — período, valor aproximado, tipo ou palavra — e deixe o
          resto em branco.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label>
            <span className={classeRotulo}>De (data)</span>
            <input
              type="date"
              value={filtros.de}
              onChange={(e) => setFiltros({ ...filtros, de: e.target.value })}
              className={classeCampo}
            />
          </label>
          <label>
            <span className={classeRotulo}>Até (data)</span>
            <input
              type="date"
              value={filtros.ate}
              onChange={(e) => setFiltros({ ...filtros, ate: e.target.value })}
              className={classeCampo}
            />
          </label>
          <label>
            <span className={classeRotulo}>Valor mais ou menos (R$)</span>
            <input
              inputMode="decimal"
              placeholder="Ex.: 300"
              value={filtros.valorAproximado}
              onChange={(e) => setFiltros({ ...filtros, valorAproximado: e.target.value })}
              className={classeCampo}
            />
            {faixaBusca && (
              <span className="text-xs text-slate-500">
                Procurando de {fmtReais(faixaBusca.minimo)} a {fmtReais(faixaBusca.maximo)}.
              </span>
            )}
          </label>
          <label>
            <span className={classeRotulo}>Tipo</span>
            <select
              value={filtros.tipo}
              onChange={(e) => setFiltros({ ...filtros, tipo: e.target.value })}
              className={classeCampo}
            >
              <option value="">Todos</option>
              {tiposDocumento.map((t) => (
                <option key={t.valor} value={t.valor}>{t.rotulo}</option>
              ))}
            </select>
          </label>
          <label>
            <span className={classeRotulo}>Palavra</span>
            <input
              placeholder="Nome, observação, arquivo…"
              value={filtros.palavra}
              onChange={(e) => setFiltros({ ...filtros, palavra: e.target.value })}
              className={classeCampo}
            />
          </label>
        </div>
        {temFiltroAtivo(filtros) && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold text-[#0b2a4d]">
              {filtrados.length} documento{filtrados.length === 1 ? "" : "s"} encontrado{filtrados.length === 1 ? "" : "s"}
            </p>
            <button
              type="button"
              onClick={() => setFiltros(filtrosVazios)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Limpar procura
            </button>
          </div>
        )}

        {/* Pastas ano/mês para navegar com um clique */}
        {todasPastas.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-sm font-semibold text-[#0b2a4d]">Pastas por ano e mês</p>
            <div className="mt-2 space-y-2">
              {todasPastas.map((ano) => (
                <div key={ano.ano} className="flex flex-wrap items-center gap-2">
                  <span className="w-12 font-bold text-[#0b2a4d]">{ano.ano}</span>
                  {ano.meses.map((mes) => (
                    <button
                      key={mes.chave}
                      type="button"
                      onClick={() =>
                        setFiltros({ ...filtrosVazios, ...periodoDoMes(mes.chave) })
                      }
                      className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700 ring-1 ring-slate-200 hover:bg-amber-100"
                    >
                      📁 {mes.rotulo.split(" de ")[0]} ({mes.documentos.length})
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Lista agrupada por ano → mês */}
      {carregando ? (
        <p className="mt-6 text-slate-500">Carregando documentos…</p>
      ) : documentos.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-white p-6 text-center text-slate-600 shadow-sm ring-1 ring-slate-200">
          Nenhum documento guardado ainda. Toque em <strong>＋ Guardar documento</strong> e
          fotografe a primeira nota.
        </p>
      ) : filtrados.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-white p-6 text-center text-slate-600 shadow-sm ring-1 ring-slate-200">
          Nada encontrado com essa procura. Alargue o período ou limpe a
          procura para ver tudo.
        </p>
      ) : (
        pastas.map((ano) => (
          <section key={ano.ano} className="mt-6">
            <h2 className="text-lg font-extrabold text-[#0b2a4d]">
              {ano.ano}
              <span className="ml-2 text-sm font-semibold text-slate-500">
                {ano.quantidade} documento{ano.quantidade === 1 ? "" : "s"}
                {ano.totalValor > 0 && <> · {fmtReais(ano.totalValor)} no total</>}
              </span>
            </h2>
            {ano.meses.map((mes) => (
              <div key={mes.chave} className="mt-3">
                <h3 className="text-sm font-bold uppercase tracking-wide text-amber-700">
                  📁 {mes.rotulo}
                  <span className="ml-2 font-semibold normal-case text-slate-500">
                    {mes.documentos.length} documento{mes.documentos.length === 1 ? "" : "s"}
                    {mes.totalValor > 0 && <> · {fmtReais(mes.totalValor)}</>}
                  </span>
                </h3>
                <ul className="mt-2 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {mes.documentos.map((d) => (
                    <li
                      key={d.id}
                      className={`flex gap-3 rounded-2xl bg-white p-3 shadow-sm ${
                        editando?.id === d.id && mostrarForm
                          ? "ring-2 ring-amber-400"
                          : "ring-1 ring-slate-200"
                      }`}
                    >
                      <div className="grid h-24 w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 text-3xl">
                        {ehImagem(d) && miniaturas[d.id] ? (
                          // Miniatura do cofre privado (endereço temporário).
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={miniaturas[d.id]}
                            alt={`Foto de ${d.nome_arquivo}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span aria-hidden>{ehPdf(d) ? "📄" : "🖼️"}</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${seloTipoDocumento(d.tipo)}`}>
                            {rotuloTipoDocumento(d.tipo)}
                          </span>
                          <span className="text-sm font-semibold text-[#0b2a4d]">
                            {fmtData(d.data_documento)}
                          </span>
                          {d.valor !== null && (
                            <span className="text-sm font-bold text-[#0b2a4d]">
                              {fmtReais(d.valor)}
                            </span>
                          )}
                        </p>
                        {d.contraparte && (
                          <p className="mt-1 truncate text-sm text-slate-700" title={d.contraparte}>
                            {d.contraparte}
                          </p>
                        )}
                        {d.observacao && (
                          <p className="truncate text-sm text-slate-500" title={d.observacao}>
                            {d.observacao}
                          </p>
                        )}
                        <p className="truncate text-xs text-slate-400" title={d.nome_arquivo}>
                          {d.nome_arquivo} · {fmtTamanho(d.tamanho_bytes)}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-sm">
                          <button
                            type="button"
                            onClick={() => abrirDocumento(d, false)}
                            className="rounded-lg bg-[#0b2a4d] px-3 py-1.5 font-semibold text-white hover:bg-[#123a68]"
                          >
                            Abrir
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirDocumento(d, true)}
                            className="rounded-lg border border-slate-400 bg-slate-100 px-3 py-1.5 font-bold text-[#0b2a4d] hover:bg-slate-200"
                          >
                            Baixar
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirEdicao(d)}
                            className="rounded-lg border border-amber-500 bg-amber-100 px-3 py-1.5 font-bold text-amber-900 hover:bg-amber-200"
                          >
                            ✏️ Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => excluir(d)}
                            className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 font-bold text-red-700 hover:bg-red-100"
                          >
                            Excluir
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))
      )}
    </div>
  );
}
