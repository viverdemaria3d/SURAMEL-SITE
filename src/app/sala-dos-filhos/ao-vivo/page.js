"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SalaShell from "../../../components/SalaShell";
import { supabase } from "../../../lib/supabase";

function AoVivo() {
  const [zoom, setZoom] = useState(undefined); const [gravacoes, setGravacoes] = useState(null);
  useEffect(() => { (async () => {
    const { data: cfg } = await supabase.from("configuracoes").select("valor").eq("chave", "link_zoom").maybeSingle();
    setZoom(cfg?.valor || "");
    const { data } = await supabase.from("gravacoes").select("*").order("data", { ascending: false });
    setGravacoes(data || []);
  })(); }, []);
  async function abrirArquivo(g) {
    const { data, error } = await supabase.storage.from("aulas").createSignedUrl(g.arquivo_path, 3600);
    if (error || !data) { alert("Não foi possível abrir a gravação agora."); return; }
    window.open(data.signedUrl, "_blank");
  }
  return (<>
    <section className="cartao"><h2>Aula ao vivo</h2>
      <p><strong>Segundas-feiras, às 19h30</strong> (1 hora), pelo Zoom.</p>
      {zoom === undefined ? <p>Carregando…</p> : zoom
        ? <a className="botao" href={zoom} target="_blank" rel="noreferrer">▶ Entrar na aula</a>
        : <p className="aviso">O link da aula ainda não foi guardado aqui. Fale com a Casa.</p>}
    </section>
    <h2>Gravações das aulas</h2>
    {!gravacoes ? <p>Carregando…</p> : gravacoes.length === 0
      ? <p className="aviso">Nenhuma gravação guardada ainda. Depois de cada aula, a gravação entra aqui.</p>
      : gravacoes.map(g => (
        <section className="cartao" key={g.id}><h3>{g.titulo}</h3>
          <p>{new Date(g.data + "T12:00:00").toLocaleDateString("pt-BR")}</p>
          {g.descricao && <p>{g.descricao}</p>}
          {g.link && <a className="botao" href={g.link} target="_blank" rel="noreferrer">▶ Assistir</a>}
          {g.arquivo_path && <button className="botao" onClick={() => abrirArquivo(g)}>▶ Assistir / baixar</button>}
        </section>))}
    <Link className="botao secundario" href="/sala-dos-filhos">Voltar para a Sala</Link>
  </>);
}
export default function Page() { return <SalaShell titulo="Aula ao vivo e gravações"><AoVivo /></SalaShell>; }
