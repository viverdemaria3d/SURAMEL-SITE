"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SalaShell from "../../../components/SalaShell";
import { supabase } from "../../../lib/supabase";

function Calendario() {
  const [eventos, setEventos] = useState(null);
  useEffect(() => { (async () => {
    const hoje = new Date().toISOString().slice(0, 10);
    const { data } = await supabase.from("eventos").select("*").gte("data", hoje).order("data");
    setEventos(data || []);
  })(); }, []);
  const fmt = d => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return (<>
    <section className="cartao"><h2>Aula semanal</h2>
      <p><strong>Todas as segundas-feiras, às 19h30</strong> (1 hora), no Zoom.</p>
      <Link className="botao" href="/sala-dos-filhos/ao-vivo">Aula ao vivo</Link></section>
    {!eventos ? <p>Carregando…</p> : eventos.map(e => (
      <section className="cartao" key={e.id}><h2>{e.titulo}</h2>
        <p><strong>{fmt(e.data)}</strong>{e.hora ? " — " + e.hora : ""}{e.local ? " — " + e.local : ""}</p>
        {e.descricao && <p>{e.descricao}</p>}</section>
    ))}
    <Link className="botao secundario" href="/sala-dos-filhos">Voltar para a Sala</Link>
  </>);
}
export default function Page() { return <SalaShell titulo="Calendário da Casa"><Calendario /></SalaShell>; }
