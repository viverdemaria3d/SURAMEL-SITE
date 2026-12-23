"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SalaShell, { ehEmailInterno } from "../../../components/SalaShell";
import { supabase } from "../../../lib/supabase";

function Admin() {
  const [msg, setMsg] = useState("");
  const [perfis, setPerfis] = useState([]);
  const [zoom, setZoom] = useState("");
  const [aviso, setAviso] = useState({ titulo: "", texto: "", data: "", hora: "", ativo: true });
  const [avisos, setAvisos] = useState([]);
  const [editandoAviso, setEditandoAviso] = useState(null);
  const [excluindoAviso, setExcluindoAviso] = useState(null);
  const [ultimoAviso, setUltimoAviso] = useState(null);
  const [evento, setEvento] = useState({ titulo: "", data: "", hora: "", local: "", descricao: "" });
  const [materiais, setMateriais] = useState([]);
  const [material, setMaterial] = useState({ id: "", titulo: "", descricao: "", publicada: true, nivel_minimo: 1 });
  const [niveis, setNiveis] = useState([]);
  const [liberacoes, setLiberacoes] = useState([]);
  const [mostrarBloqueados, setMostrarBloqueados] = useState(false);
  const [confirmandoAdmin, setConfirmandoAdmin] = useState(null);
  const [filhoSel, setFilhoSel] = useState("");
  const [gravacao, setGravacao] = useState({ titulo: "", data: "", link: "", descricao: "" });
  const [pergunta, setPergunta] = useState({ numero: 1, ciclo: "", texto: "", reflexao: "", encerramento: "" });
  const [lote, setLote] = useState([]);
  const [subindoLote, setSubindoLote] = useState(false);

  async function carregar() {
    const { data: p } = await supabase.from("perfis").select("*").order("created_at");
    setPerfis(p || []);
    const { data: cfg } = await supabase.from("configuracoes").select("*");
    setZoom(cfg?.find(c => c.chave === "link_zoom")?.valor || "");
    setMostrarBloqueados(cfg?.find(c => c.chave === "mostrar_bloqueados")?.valor === "sim");
    const { data: a } = await supabase.from("materiais").select("*").order("ordem");
    setMateriais(a || []);
    if (a?.length) setMaterial({ id: a[0].id, titulo: a[0].titulo, descricao: a[0].descricao || "", publicada: a[0].publicada, nivel_minimo: a[0].nivel_minimo });
    const { data: n } = await supabase.from("niveis").select("*").order("numero");
    setNiveis(n || []);
    const { data: l } = await supabase.from("liberacoes").select("*");
    setLiberacoes(l || []);
    const { data: av } = await supabase.from("avisos").select("*")
      .order("compromisso_em", { ascending: true, nullsFirst: false })
      .order("publicado_em", { ascending: false });
    setAvisos(av || []);
  }
  useEffect(() => { carregar(); }, []);
  const ok = t => { setMsg(t); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const erro = e => setMsg("Não deu: " + (e.message || e));

  async function decidir(perfil, status) {
    const { error } = await supabase.from("perfis").update({ status }).eq("id", perfil.id);
    if (error) return erro(error);
    ok(status === "aprovado" ? perfil.nome + " aprovado(a) para a Sala." : perfil.nome + " não liberado(a).");
    carregar();
  }
  async function salvarZoom(e) { e.preventDefault();
    const { error } = await supabase.from("configuracoes").upsert({ chave: "link_zoom", valor: zoom.trim(), updated_at: new Date().toISOString() });
    error ? erro(error) : ok("Link da aula ao vivo guardado."); }
  const avisoVazio = { titulo: "", texto: "", data: "", hora: "", ativo: true };
  async function publicarAviso(e) { e.preventDefault();
    const registro = { titulo: aviso.titulo, texto: aviso.texto, ativo: aviso.ativo,
      compromisso_em: aviso.data ? new Date(aviso.data + "T" + (aviso.hora || "20:00") + ":00-03:00").toISOString() : null };
    const { error } = editandoAviso
      ? await supabase.from("avisos").update(registro).eq("id", editandoAviso)
      : await supabase.from("avisos").insert(registro);
    if (error) return erro(error.message && error.message.includes("compromisso_em")
      ? new Error("falta rodar o SQL avisos-agenda.sql no Supabase para guardar a data") : error);
    setUltimoAviso({ ...registro }); setAviso(avisoVazio); setEditandoAviso(null);
    ok(editandoAviso ? "Recado alterado. Se quiser, sinaliza no WhatsApp com o botão abaixo."
      : "Aviso publicado na Sala. Se quiser, sinaliza no WhatsApp com o botão abaixo.");
    carregar(); }
  function editarAviso(a) {
    let data = "", hora = "";
    if (a.compromisso_em) {
      const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo",
        year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
        .formatToParts(new Date(a.compromisso_em));
      const v = t => partes.find(x => x.type === t)?.value || "";
      data = v("year") + "-" + v("month") + "-" + v("day");
      hora = v("hour").padStart(2, "0") + ":" + v("minute");
    }
    setAviso({ titulo: a.titulo, texto: a.texto, data, hora, ativo: a.ativo !== false });
    setEditandoAviso(a.id); setExcluindoAviso(null); setUltimoAviso(null);
    document.getElementById("form-aviso")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function cancelarEdicaoAviso() { setAviso(avisoVazio); setEditandoAviso(null); }
  async function excluirAviso(a) {
    const { error } = await supabase.from("avisos").delete().eq("id", a.id);
    if (error) return erro(error);
    setExcluindoAviso(null);
    if (editandoAviso === a.id) cancelarEdicaoAviso();
    ok("Recado excluído: " + a.titulo); carregar();
  }
  const quandoAviso = a => a.compromisso_em
    ? new Date(a.compromisso_em).toLocaleString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })
    : "Sem data (recado da Casa)";
  const textoWhats = a => {
    const quando = a.compromisso_em ? "\n📅 " + new Date(a.compromisso_em).toLocaleString("pt-BR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }) : "";
    return "🕊️ SURAMEL — " + a.titulo + quando + "\n\n" + a.texto + "\n\nDetalhes na Sala dos filhos: suramel-site.vercel.app";
  };
  async function salvarEvento(e) { e.preventDefault();
    const { error } = await supabase.from("eventos").insert(evento);
    if (error) return erro(error); setEvento({ titulo: "", data: "", hora: "", local: "", descricao: "" }); ok("Evento guardado no calendário."); }
  const rotuloMaterial = m => m.tipo === "aula" ? "Aula " + String(m.numero).padStart(2, "0") + ((m.parte || 1) > 1 ? " Parte " + m.parte : "") + " — " + m.titulo : m.titulo;
  // Níveis decididos por Pai Luiz em 21 dez 2026 (subida em lote).
  const NIVEIS_LOTE = { "arvore-1-1":1, "aula-1-1":1, "aula-2-1":2, "aula-3-1":1, "aula-4-1":3, "aula-5-1":3, "aula-6-1":2, "aula-7-1":1, "aula-8-1":1, "aula-9-1":2, "aula-10-1":1, "aula-11-1":1, "aula-12-1":1, "aula-13-1":2, "aula-13-2":2, "aula-14-1":3, "aula-14-2":3, "aula-15-1":3, "aula-16-1":1, "aula-17-1":2, "aula-18-1":3, "aula-19-1":1, "aula-20-1":3, "livro-1-1":1 };
  function identificarArquivo(nome) {
    const n = nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    let m = n.match(/Aula[-_ ](\d{1,2})\b.*?Parte[-_ ](\d)/i);
    if (m) return { tipo: "aula", numero: Number(m[1]), parte: Number(m[2]) };
    m = n.match(/Aula[-_ ](\d{1,2})\b/i);
    if (m) return { tipo: "aula", numero: Number(m[1]), parte: 1 };
    if (/Arvore/i.test(n)) return { tipo: "arvore", numero: 1, parte: 1 };
    if (/Caminhante/i.test(n)) return { tipo: "livro", numero: 1, parte: 1 };
    if (/Congresso.*Umbanda/i.test(n)) return { tipo: "umbanda", numero: 1, parte: 1 };
    if (/Hermes/i.test(n)) return { tipo: "umbanda", numero: 2, parte: 1 };
    return null;
  }
  function prepararLote(arquivos) {
    const lista = Array.from(arquivos || []);
    const pdfs = lista.filter(f => /\.pdf$/i.test(f.name));
    const capas = lista.filter(f => /\.(jpe?g|png|webp)$/i.test(f.name));
    const vistos = new Set();
    const itens = pdfs.map(arquivo => {
      const id = identificarArquivo(arquivo.name);
      const chave = id ? id.tipo + "-" + id.numero + "-" + id.parte : "";
      const material = id ? materiais.find(m => m.tipo === id.tipo && m.numero === id.numero && (m.parte || 1) === id.parte) : null;
      const capa = capas.find(c => { const ci = identificarArquivo(c.name); return ci && id && ci.tipo === id.tipo && ci.numero === id.numero && ci.parte === id.parte; }) || null;
      const duplicado = chave && vistos.has(chave); if (chave) vistos.add(chave);
      return { arquivo, capa, material, nivel: NIVEIS_LOTE[chave] || material?.nivel_minimo || 1,
        publicar: true, estado: !id ? "não reconhecido pelo nome" : !material ? "material não achado (rode o SQL do lote)" : duplicado ? "duplicado na seleção" : "pronto para conferir" };
    });
    setLote(itens);
    setMsg(itens.length ? itens.length + " PDF(s) selecionados. Confira a lista abaixo antes de subir — nada foi publicado ainda." : "Nenhum PDF selecionado.");
  }
  async function subirLote() {
    const prontos = lote.filter(i => i.material && i.estado === "pronto para conferir");
    if (!prontos.length) return setMsg("Nada pronto para subir: confira os avisos da lista.");
    setSubindoLote(true);
    let feitos = 0;
    for (const item of prontos) {
      setLote(atual => atual.map(x => x === item ? { ...x, estado: "subindo…" } : x));
      try {
        const dados = { nivel_minimo: Number(item.nivel), publicada: item.publicar, updated_at: new Date().toISOString() };
        dados.arquivo_path = await subir("aulas", item.arquivo, "material-" + item.material.id);
        dados.arquivo_nome = item.arquivo.name;
        if (item.capa) dados.capa_path = await subir("capas", item.capa, "material-" + item.material.id);
        const { error } = await supabase.from("materiais").update(dados).eq("id", item.material.id);
        if (error) throw error;
        feitos++;
        setLote(atual => atual.map(x => x === item ? { ...x, estado: "✓ guardado" + (item.publicar ? " e publicado no nível " + item.nivel : " (escondido)") } : x));
      } catch (err) {
        setLote(atual => atual.map(x => x === item ? { ...x, estado: "não deu: " + (err.message || err) } : x));
      }
    }
    setSubindoLote(false);
    ok(feitos + " de " + prontos.length + " materiais guardados no lote."); carregar();
  }
  function escolherMaterial(id) {
    const m = materiais.find(x => x.id === id);
    if (m) setMaterial({ id: m.id, titulo: m.titulo, descricao: m.descricao || "", publicada: m.publicada, nivel_minimo: m.nivel_minimo });
  }
  // Administração: campo perfis.perfil ('admin'/'filho'). A regra
  // perfis_admin (RLS) já deixa a administração atualizar perfis.
  // Nunca retirar o último administrador aprovado.
  async function alternarAdmin(perfil) {
    const virarAdmin = perfil.perfil !== "admin";
    if (!virarAdmin && perfis.filter(p => p.perfil === "admin" && p.status === "aprovado").length <= 1) {
      setConfirmandoAdmin(null);
      return setMsg("Não dá para retirar: " + perfil.nome + " é a única administração aprovada da Casa.");
    }
    const { data, error } = await supabase.from("perfis")
      .update({ perfil: virarAdmin ? "admin" : "filho", status: "aprovado" })
      .eq("id", perfil.id).select();
    if (error) return erro(error);
    if (!data?.length) return setMsg("Não deu: o banco não deixou alterar " + perfil.nome + ". Avise a Sara.");
    setConfirmandoAdmin(null);
    ok(virarAdmin ? perfil.nome + " agora é administração da Casa. Na próxima entrada dela já aparece a Administração."
      : perfil.nome + " voltou a ser só filho(a) da Casa, sem administração.");
    carregar();
  }
  async function mudarNivel(perfil, nivel) {
    const { error } = await supabase.from("perfis").update({ nivel: Number(nivel) }).eq("id", perfil.id);
    if (error) return erro(error);
    ok(perfil.nome + " agora está no nível " + nivel + "."); carregar();
  }
  async function salvarNiveis(e) { e.preventDefault();
    for (const n of niveis) {
      const { error } = await supabase.from("niveis").update({ nome: n.nome }).eq("numero", n.numero);
      if (error) return erro(error);
    }
    ok("Nomes dos níveis guardados."); carregar(); }
  async function alternarLiberacao(perfil, m) {
    const tem = liberacoes.some(l => l.perfil_id === perfil.id && l.material_id === m.id);
    const { error } = tem
      ? await supabase.from("liberacoes").delete().eq("perfil_id", perfil.id).eq("material_id", m.id)
      : await supabase.from("liberacoes").insert({ perfil_id: perfil.id, material_id: m.id });
    if (error) return erro(error);
    ok(tem ? "Liberação retirada." : rotuloMaterial(m) + " liberado para " + perfil.nome + "."); carregar();
  }
  async function salvarMostrarBloqueados(valor) {
    setMostrarBloqueados(valor);
    const { error } = await supabase.from("configuracoes").upsert({ chave: "mostrar_bloqueados", valor: valor ? "sim" : "nao", updated_at: new Date().toISOString() });
    error ? erro(error) : ok(valor ? "Filhos verão cadeado nos próximos materiais." : "Filhos só veem o que já podem abrir.");
  }
  async function subir(bucket, arquivo, prefixo) {
    const caminho = prefixo + "/" + Date.now() + "-" + arquivo.name.replace(/[^\w.\-]+/g, "_");
    const { error } = await supabase.storage.from(bucket).upload(caminho, arquivo, { upsert: true });
    if (error) throw error; return caminho;
  }
  async function salvarMaterial(e) { e.preventDefault();
    try {
      const capa = e.target.capa.files[0]; const arq = e.target.arquivo.files[0];
      const dados = { titulo: material.titulo, descricao: material.descricao || null, publicada: material.publicada, nivel_minimo: Number(material.nivel_minimo), updated_at: new Date().toISOString() };
      if (capa) dados.capa_path = await subir("capas", capa, "material-" + material.id);
      if (arq) { dados.arquivo_path = await subir("aulas", arq, "material-" + material.id); dados.arquivo_nome = arq.name; }
      const { error } = await supabase.from("materiais").update(dados).eq("id", material.id);
      if (error) throw error;
      e.target.reset(); ok("Material guardado."); carregar();
    } catch (err) { erro(err); } }
  async function salvarGravacao(e) { e.preventDefault();
    try {
      const arq = e.target.arquivo.files[0];
      const dados = { ...gravacao, link: gravacao.link || null, descricao: gravacao.descricao || null };
      if (arq) dados.arquivo_path = await subir("aulas", arq, "gravacoes");
      const { error } = await supabase.from("gravacoes").insert(dados);
      if (error) throw error;
      e.target.reset(); setGravacao({ titulo: "", data: "", link: "", descricao: "" }); ok("Gravação guardada.");
    } catch (err) { erro(err); } }
  async function salvarPergunta(e) { e.preventDefault();
    const { error } = await supabase.from("perguntas").upsert({ ...pergunta, numero: Number(pergunta.numero), ciclo: pergunta.ciclo || null, reflexao: pergunta.reflexao || null, encerramento: pergunta.encerramento || null });
    error ? erro(error) : ok("Pergunta " + pergunta.numero + " guardada na íntegra."); }

  const pendentes = perfis.filter(p => p.status === "pendente");
  const demais = perfis.filter(p => p.status !== "pendente");
  return (<>
    {msg && <p className="aviso" role="status">{msg}</p>}

    <section className="cartao"><h2>Pedidos de entrada ({pendentes.length})</h2>
      {pendentes.length === 0 ? <p>Nenhum pedido aguardando.</p> : pendentes.map(p => (
        <div className="cartao" key={p.id}><strong>{p.nome || "(sem nome)"}</strong>
          <p>{p.whatsapp ? "WhatsApp " + p.whatsapp : ""}{p.email && !ehEmailInterno(p.email) ? (p.whatsapp ? " — " : "") + p.email : ""}</p>
          <button className="botao" onClick={() => decidir(p, "aprovado")}>✓ Aprovar</button>
          <button className="botao secundario" onClick={() => decidir(p, "bloqueado")}>Recusar</button></div>))}
      {demais.length > 0 && <><h3>Quem já tem cadastro</h3>
        {demais.map(p => (
          <div className="cartao" key={p.id}><strong>{p.nome}</strong> — {p.status}{p.perfil === "admin" ? " (administração)" : ""}
            {p.perfil !== "admin" && p.status === "aprovado" && (
              <div className="formulario">
                <label>Nível de conhecimento de {p.nome}
                  <select value={p.nivel || 1} onChange={e => mudarNivel(p, e.target.value)}>
                    {niveis.map(n => <option key={n.numero} value={n.numero}>{n.numero} — {n.nome}</option>)}
                  </select></label>
                <button className="botao secundario" onClick={() => setFilhoSel(filhoSel === p.id ? "" : p.id)}>
                  {filhoSel === p.id ? "Fechar liberações" : "Liberar aula específica para " + p.nome}</button>
                {filhoSel === p.id && materiais.filter(m => m.publicada && m.nivel_minimo > (p.nivel || 1)).map(m => {
                  const tem = liberacoes.some(l => l.perfil_id === p.id && l.material_id === m.id);
                  return <button key={m.id} className={tem ? "botao" : "botao secundario"} onClick={() => alternarLiberacao(p, m)}>
                    {tem ? "✓ Liberado — tocar para retirar: " : "Liberar: "}{rotuloMaterial(m)}</button>;
                })}
                {filhoSel === p.id && materiais.filter(m => m.publicada && m.nivel_minimo > (p.nivel || 1)).length === 0 &&
                  <p>Este filho já alcança todos os materiais publicados pelo nível.</p>}
              </div>)}
            {p.status === "aprovado" && (confirmandoAdmin === p.id ? (
              <div className="formulario">
                <p><strong>{p.perfil === "admin"
                  ? "Retirar a administração de " + p.nome + "? Ela(e) continua filho(a) aprovado(a), só perde a Administração."
                  : "Tornar " + p.nome + " administrador(a) da Casa? Vai poder aprovar filhos, publicar avisos e mexer em tudo da Administração."}</strong></p>
                <button className="botao" onClick={() => alternarAdmin(p)}>
                  {p.perfil === "admin" ? "Sim, retirar administração" : "Sim, tornar administrador(a)"}</button>
                <button className="botao secundario" onClick={() => setConfirmandoAdmin(null)}>Não, deixar como está</button>
              </div>
            ) : p.perfil === "admin" && perfis.filter(x => x.perfil === "admin" && x.status === "aprovado").length <= 1 ? (
              <p><strong>Única administração da Casa</strong> — para retirar, primeiro torne outra pessoa administradora.</p>
            ) : (
              <button className="botao" onClick={() => setConfirmandoAdmin(p.id)}>
                {p.perfil === "admin" ? "Retirar administração de " + p.nome : "Tornar " + p.nome + " administrador(a)"}</button>
            ))}
            {p.perfil !== "admin" && (p.status === "aprovado"
              ? <button className="botao secundario" onClick={() => decidir(p, "bloqueado")}>Bloquear {p.nome}</button>
              : <button className="botao" onClick={() => decidir(p, "aprovado")}>Liberar {p.nome}</button>)}
          </div>))}
      </>}
    </section>

    <section className="cartao"><h2>Link da aula ao vivo (Zoom)</h2>
      <form onSubmit={salvarZoom} className="formulario">
        <label>Link da reunião<input value={zoom} onChange={e => setZoom(e.target.value)} placeholder="https://zoom.us/j/…" inputMode="url" /></label>
        <button className="botao">Guardar link</button></form></section>

    <section className="cartao" id="form-aviso"><h2>{editandoAviso ? "Editar recado / compromisso" : "Publicar aviso / compromisso"}</h2>
      <form onSubmit={publicarAviso} className="formulario">
        <label>Título<input required value={aviso.titulo} onChange={e => setAviso({ ...aviso, titulo: e.target.value })} /></label>
        <label>Texto<textarea required rows={4} value={aviso.texto} onChange={e => setAviso({ ...aviso, texto: e.target.value })} /></label>
        <label>Data do compromisso (se tiver)<input type="date" value={aviso.data} onChange={e => setAviso({ ...aviso, data: e.target.value })} /></label>
        <label>Hora do compromisso<input type="time" value={aviso.hora} onChange={e => setAviso({ ...aviso, hora: e.target.value })} /></label>
        <label className="caixa"><input type="checkbox" checked={aviso.ativo} onChange={e => setAviso({ ...aviso, ativo: e.target.checked })} /> Mostrar na Sala dos filhos (desmarcado: fica escondido)</label>
        <button className="botao">{editandoAviso ? "Guardar alteração" : "Publicar aviso"}</button>
        {editandoAviso && <button type="button" className="botao secundario" onClick={cancelarEdicaoAviso}>Cancelar edição</button>}
      </form>
      {ultimoAviso && <p style={{ marginTop: "1rem" }}>
        <a className="botao" href={"https://wa.me/?text=" + encodeURIComponent(textoWhats(ultimoAviso))} target="_blank" rel="noreferrer">📲 Sinalizar no WhatsApp</a>
        <small style={{ display: "block", marginTop: "0.5rem" }}>Abre o WhatsApp com o recado pronto: escolhe o grupo ou a lista da SURAMEL e envia.</small></p>}
      <h3>Recados e compromissos já publicados ({avisos.length})</h3>
      {avisos.length === 0 ? <p>Nenhum recado publicado ainda.</p> : avisos.map(a => (
        <div className="cartao" key={a.id}>
          <strong>{a.titulo}</strong>
          <p>📅 {quandoAviso(a)}{a.ativo === false ? " — escondido da Sala" : ""}</p>
          <p>{a.texto}</p>
          <div className="formulario">
            <button className="botao" onClick={() => editarAviso(a)}>✏️ Editar este recado</button>
            <a className="botao secundario" href={"https://wa.me/?text=" + encodeURIComponent(textoWhats(a))} target="_blank" rel="noreferrer">📲 Sinalizar no WhatsApp</a>
            {excluindoAviso === a.id ? <>
              <p><strong>Excluir de vez “{a.titulo}”? Não tem volta.</strong></p>
              <button className="botao" onClick={() => excluirAviso(a)}>Sim, excluir</button>
              <button className="botao secundario" onClick={() => setExcluindoAviso(null)}>Não, manter</button>
            </> : <button className="botao secundario" onClick={() => setExcluindoAviso(a.id)}>Excluir este recado</button>}
          </div>
        </div>))}
    </section>

    <section className="cartao"><h2>Novo evento no calendário</h2>
      <form onSubmit={salvarEvento} className="formulario">
        <label>Título<input required value={evento.titulo} onChange={e => setEvento({ ...evento, titulo: e.target.value })} /></label>
        <label>Data<input required type="date" value={evento.data} onChange={e => setEvento({ ...evento, data: e.target.value })} /></label>
        <label>Hora (se tiver)<input value={evento.hora} onChange={e => setEvento({ ...evento, hora: e.target.value })} placeholder="19h30" /></label>
        <label>Local<input value={evento.local} onChange={e => setEvento({ ...evento, local: e.target.value })} /></label>
        <label>Descrição<textarea rows={3} value={evento.descricao} onChange={e => setEvento({ ...evento, descricao: e.target.value })} /></label>
        <button className="botao">Guardar evento</button></form></section>

    <section className="cartao"><h2>Níveis de conhecimento</h2>
      <div style={{ fontSize: "19px", lineHeight: 1.55 }}>
        <p><strong>Nível maior vê mais.</strong> Cada filho tem um nível; cada aula/material pede um nível mínimo. Filho novo entra no <strong>nível 1</strong> e Pai Luiz sobe conforme o crescimento.</p>
        <p><strong>Nível 1 — a base:</strong> Árvore Genealógica, Fundamentos (Aulas 01, 03, 07, 08, 10), Orixás e lendas (11, 16), Entre a Matéria e o Sagrado (12), Numerologia (19), O Caminhante e a pasta Umbanda.</p>
        <p><strong>Nível 2 — tudo do 1, mais:</strong> Cozinha Ritual (02), Estrutura e Funcionamento (06), Hierarquia e Conduta (09), Chacras (13) e Odus e Ifá (17).</p>
        <p><strong>Nível 3 — tudo do 2, mais:</strong> Assentamentos e Rituais (04, 05), Ancestralidade (14), Axés (15), Axexé/Arasun (18) e Serviços e Outros Axes (20).</p>
        <p><strong>Nível 4 — tudo, reservado.</strong> Nenhuma aula está no 4 por enquanto; fica para material mais restrito.</p>
        <p><strong>Liberação individual:</strong> dá para abrir um material específico para um filho sem subir o nível dele — na lista de quem tem cadastro, em cima.</p>
      </div>
      <p>Os nomes dos níveis são da Casa — troque quando quiser.</p>
      <form onSubmit={salvarNiveis} className="formulario">
        {niveis.map((n, i) => (
          <label key={n.numero}>Nome do nível {n.numero}
            <input required value={n.nome} onChange={e => setNiveis(niveis.map((x, j) => j === i ? { ...x, nome: e.target.value } : x))} /></label>))}
        <button className="botao">Guardar nomes dos níveis</button></form>
      <label className="caixa"><input type="checkbox" checked={mostrarBloqueados} onChange={e => salvarMostrarBloqueados(e.target.checked)} />
        Mostrar cadeado nos materiais que o filho ainda não pode abrir (desligado: ele nem vê)</label>
    </section>

    <section className="cartao"><h2>Subir aulas em lote (PDFs corrigidos + capas)</h2>
      <p>Selecione de uma vez os PDFs corrigidos e as capas (imagem da primeira página, nome Capa-Aula-01.jpg etc.). O sistema casa cada arquivo pelo número da aula e pela parte, mostra a conferência com o nível decidido e só publica quando tocar no botão de subir. Aulas 13 e 14 têm Parte 1 e Parte 2.</p>
      <div className="formulario">
        <label>PDFs e capas do lote<input type="file" multiple accept=".pdf,image/*" onChange={e => prepararLote(e.target.files)} /></label>
      </div>
      {lote.length > 0 && <>
        <h3>Conferência antes de publicar ({lote.length})</h3>
        {lote.map((item, i) => (
          <div className="cartao" key={i}>
            <strong>{item.material ? rotuloMaterial(item.material) : item.arquivo.name}</strong>
            <p>Arquivo: {item.arquivo.name} ({(item.arquivo.size / 1048576).toFixed(1)} MB){item.capa ? " · capa: " + item.capa.name : " · sem capa selecionada"}</p>
            <p>Estado: {item.estado}</p>
            {item.material && item.estado === "pronto para conferir" && <div className="formulario">
              <label>Nível mínimo<select value={item.nivel} onChange={e => setLote(lote.map((x, j) => j === i ? { ...x, nivel: e.target.value } : x))}>
                {niveis.map(n => <option key={n.numero} value={n.numero}>{n.numero} — {n.nome}</option>)}
              </select></label>
              <label className="caixa"><input type="checkbox" checked={item.publicar} onChange={e => setLote(lote.map((x, j) => j === i ? { ...x, publicar: e.target.checked } : x))} /> Publicar na Sala (para quem tem o nível)</label>
              <button className="botao secundario" onClick={() => setLote(lote.filter((x, j) => j !== i))}>Tirar da lista</button>
            </div>}
          </div>))}
        <button className="botao" disabled={subindoLote} onClick={subirLote}>{subindoLote ? "Subindo…" : "Subir lote conferido"}</button>
      </>}
    </section>

    <section className="cartao"><h2>Aula / material da Casa (capa, arquivo e nível)</h2>
      <p>Aulas uma a uma, se precisar corrigir alguma depois do lote. Aulas 16, 20 e 21 ficam escondidas até serem revisadas.</p>
      <form onSubmit={salvarMaterial} className="formulario">
        <label>Material<select value={material.id} onChange={e => escolherMaterial(e.target.value)}>
          {materiais.map(m => <option key={m.id} value={m.id}>{rotuloMaterial(m)}{m.arquivo_path ? " ✓ arquivo" : ""}{m.publicada ? "" : " (escondido)"}</option>)}
        </select></label>
        <label>Título<input required value={material.titulo} onChange={e => setMaterial({ ...material, titulo: e.target.value })} /></label>
        <label>Descrição<textarea rows={2} value={material.descricao} onChange={e => setMaterial({ ...material, descricao: e.target.value })} /></label>
        <label>Nível mínimo para abrir<select value={material.nivel_minimo} onChange={e => setMaterial({ ...material, nivel_minimo: e.target.value })}>
          {niveis.map(n => <option key={n.numero} value={n.numero}>{n.numero} — {n.nome}</option>)}
        </select></label>
        <label>Capa (imagem da primeira página)<input type="file" name="capa" accept="image/*" /></label>
        <label>Arquivo (PDF, PPS ou Word)<input type="file" name="arquivo" accept=".pdf,.pps,.ppsx,.ppt,.pptx,.doc,.docx" /></label>
        <label className="caixa"><input type="checkbox" checked={material.publicada} onChange={e => setMaterial({ ...material, publicada: e.target.checked })} /> Mostrar na Sala dos filhos (para quem tem o nível)</label>
        <button className="botao">Guardar material</button></form></section>

    <section className="cartao"><h2>Gravação de aula ao vivo</h2>
      <form onSubmit={salvarGravacao} className="formulario">
        <label>Título / assunto<input required value={gravacao.titulo} onChange={e => setGravacao({ ...gravacao, titulo: e.target.value })} /></label>
        <label>Data da aula<input required type="date" value={gravacao.data} onChange={e => setGravacao({ ...gravacao, data: e.target.value })} /></label>
        <label>Link da gravação (se estiver em outro lugar)<input value={gravacao.link} onChange={e => setGravacao({ ...gravacao, link: e.target.value })} inputMode="url" /></label>
        <label>Ou arquivo da gravação<input type="file" name="arquivo" accept="video/*,audio/*" /></label>
        <label>Descrição<textarea rows={2} value={gravacao.descricao} onChange={e => setGravacao({ ...gravacao, descricao: e.target.value })} /></label>
        <button className="botao">Guardar gravação</button></form></section>

    <section className="cartao"><h2>Pergunta do dia — O Caminhante</h2>
      <p>Texto na íntegra, como está no livro. Só filhos aprovados veem.</p>
      <form onSubmit={salvarPergunta} className="formulario">
        <label>Número (1 a 365)<input required type="number" min={1} max={365} value={pergunta.numero} onChange={e => setPergunta({ ...pergunta, numero: e.target.value })} /></label>
        <label>Ciclo<input value={pergunta.ciclo} onChange={e => setPergunta({ ...pergunta, ciclo: e.target.value })} /></label>
        <label>Pergunta<textarea required rows={3} value={pergunta.texto} onChange={e => setPergunta({ ...pergunta, texto: e.target.value })} /></label>
        <label>Reflexão<textarea rows={4} value={pergunta.reflexao} onChange={e => setPergunta({ ...pergunta, reflexao: e.target.value })} /></label>
        <label>Encerramento<textarea rows={3} value={pergunta.encerramento} onChange={e => setPergunta({ ...pergunta, encerramento: e.target.value })} /></label>
        <button className="botao">Guardar pergunta</button></form></section>

    <Link className="botao secundario" href="/sala-dos-filhos">Voltar para a Sala</Link>
  </>);
}
export default function Page() { return <SalaShell titulo="Administração da Casa" admin><Admin /></SalaShell>; }
