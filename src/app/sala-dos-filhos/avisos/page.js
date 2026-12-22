"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SalaShell from "../../../components/SalaShell";
import { supabase } from "../../../lib/supabase";

const fmtData = d => new Date(d).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });
const fmtHora = d => new Date(d).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

function Cartao({ a }) {
  return (
    <section className="cartao">
      <h2>{a.titulo}</h2>
      {a.compromisso_em
        ? <p><strong>📅 {fmtData(a.compromisso_em)} · {fmtHora(a.compromisso_em)}</strong></p>
        : <p><small>Publicado em {new Date(a.publicado_em).toLocaleDateString("pt-BR")}</small></p>}
      <p style={{ whiteSpace: "pre-wrap" }}>{a.texto}</p>
    </section>
  );
}

function Avisos() {
  const [avisos, setAvisos] = useState(null);
  useEffect(() => { (async () => {
    const { data } = await supabase.from("avisos").select("*").eq("ativo", true);
    setAvisos(data || []);
  })(); }, []);
  if (!avisos) return <p>Carregando…</p>;
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const comData = avisos.filter(a => a.compromisso_em);
  const proximos = comData.filter(a => new Date(a.compromisso_em) >= hoje)
    .sort((x, y) => new Date(x.compromisso_em) - new Date(y.compromisso_em));
  const passados = comData.filter(a => new Date(a.compromisso_em) < hoje)
    .sort((x, y) => new Date(y.compromisso_em) - new Date(x.compromisso_em));
  const recados = avisos.filter(a => !a.compromisso_em)
    .sort((x, y) => new Date(y.publicado_em) - new Date(x.publicado_em));
  return (<>
    <h2>Próximos compromissos</h2>
    {proximos.length === 0
      ? <p className="aviso">Nenhum compromisso marcado no momento.</p>
      : proximos.map(a => <Cartao key={a.id} a={a} />)}
    {recados.length > 0 && <>
      <h2>Recados da Casa</h2>
      {recados.map(a => <Cartao key={a.id} a={a} />)}
    </>}
    {passados.length > 0 && (
      <details>
        <summary style={{ fontSize: "1.15rem", fontWeight: "bold", padding: "0.8rem 0", cursor: "pointer" }}>
          Já passaram ({passados.length})
        </summary>
        {passados.map(a => <Cartao key={a.id} a={a} />)}
      </details>
    )}
    <Link className="botao secundario" href="/sala-dos-filhos">Voltar para a Sala</Link>
  </>);
}
export default function Page() { return <SalaShell titulo="Avisos e agenda"><Avisos /></SalaShell>; }
