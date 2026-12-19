"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SalaShell from "../../../components/SalaShell";
import { supabase } from "../../../lib/supabase";

function Admin() {
  const [msg, setMsg] = useState("");
  const [perfis, setPerfis] = useState([]);
  const [zoom, setZoom] = useState("");
  const [aviso, setAviso] = useState({ titulo: "", texto: "" });
  const [evento, setEvento] = useState({ titulo: "", data: "", hora: "", local: "", descricao: "" });
  const [materiais, setMateriais] = useState([]);
  const [material, setMaterial] = useState({ id: "", titulo: "", descricao: "", publicada: true, nivel_minimo: 1 });
  const [niveis, setNiveis] = useState([]);
  const [liberacoes, setLiberacoes] = useState([]);
  const [mostrarBloqueados, setMostrarBloqueados] = useState(false);
  const [filhoSel, setFilhoSel] = useState("");
  const [gravacao, setGravacao] = useState({ titulo: "", data: "", link: "", descricao: "" });
  const [pergunta, setPergunta] = useState({ numero: 1, ciclo: "", texto: "", reflexao: "", encerramento: "" });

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
  async function publicarAviso(e) { e.preventDefault();
    const { error } = await supabase.from("avisos").insert(aviso);
    if (error) return erro(error); setAviso({ titulo: "", texto: "" }); ok("Aviso publicado na Sala."); }
  async function salvarEvento(e) { e.preventDefault();
    const { error } = await supabase.from("eventos").insert(evento);
    if (error) return erro(error); setEvento({ titulo: "", data: "", hora: "", local: "", descricao: "" }); ok("Evento guardado no calendário."); }
  const rotuloMaterial = m => m.tipo === "aula" ? "Aula " + String(m.numero).padStart(2, "0") + " — " + m.titulo : m.titulo;
  function escolherMaterial(id) {
    const m = materiais.find(x => x.id === id);
    if (m) setMaterial({ id: m.id, titulo: m.titulo, descricao: m.descricao || "", publicada: m.publicada, nivel_minimo: m.nivel_minimo });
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
          <p>{p.email}{p.whatsapp ? " — WhatsApp " + p.whatsapp : ""}</p>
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

    <section className="cartao"><h2>Publicar aviso</h2>
      <form onSubmit={publicarAviso} className="formulario">
        <label>Título<input required value={aviso.titulo} onChange={e => setAviso({ ...aviso, titulo: e.target.value })} /></label>
        <label>Texto<textarea required rows={4} value={aviso.texto} onChange={e => setAviso({ ...aviso, texto: e.target.value })} /></label>
        <button className="botao">Publicar aviso</button></form></section>

    <section className="cartao"><h2>Novo evento no calendário</h2>
      <form onSubmit={salvarEvento} className="formulario">
        <label>Título<input required value={evento.titulo} onChange={e => setEvento({ ...evento, titulo: e.target.value })} /></label>
        <label>Data<input required type="date" value={evento.data} onChange={e => setEvento({ ...evento, data: e.target.value })} /></label>
        <label>Hora (se tiver)<input value={evento.hora} onChange={e => setEvento({ ...evento, hora: e.target.value })} placeholder="19h30" /></label>
        <label>Local<input value={evento.local} onChange={e => setEvento({ ...evento, local: e.target.value })} /></label>
        <label>Descrição<textarea rows={3} value={evento.descricao} onChange={e => setEvento({ ...evento, descricao: e.target.value })} /></label>
        <button className="botao">Guardar evento</button></form></section>

    <section className="cartao"><h2>Níveis de conhecimento</h2>
      <p>Cada filho tem um nível; cada aula/material pede um nível mínimo. Recém-iniciado começa no nível 1 e Pai Luiz sobe conforme o crescimento. Os nomes são da Casa — troque quando quiser.</p>
      <form onSubmit={salvarNiveis} className="formulario">
        {niveis.map((n, i) => (
          <label key={n.numero}>Nome do nível {n.numero}
            <input required value={n.nome} onChange={e => setNiveis(niveis.map((x, j) => j === i ? { ...x, nome: e.target.value } : x))} /></label>))}
        <button className="botao">Guardar nomes dos níveis</button></form>
      <label className="caixa"><input type="checkbox" checked={mostrarBloqueados} onChange={e => salvarMostrarBloqueados(e.target.checked)} />
        Mostrar cadeado nos materiais que o filho ainda não pode abrir (desligado: ele nem vê)</label>
    </section>

    <section className="cartao"><h2>Aula / material da Casa (capa, arquivo e nível)</h2>
      <p>As 21 aulas, O Caminhante e a Árvore de Antepassados. Aulas 19 e 21 nascem escondidas e no nível mais alto, por serem material interno.</p>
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
