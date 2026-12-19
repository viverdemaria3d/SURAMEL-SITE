"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SalaShell from "../../../components/SalaShell";
import { supabase } from "../../../lib/supabase";

function Avisos() {
  const [avisos, setAvisos] = useState(null);
  useEffect(() => { (async () => {
    const { data } = await supabase.from("avisos").select("*").eq("ativo", true).order("publicado_em", { ascending: false });
    setAvisos(data || []);
  })(); }, []);
  return (<>
    {!avisos ? <p>Carregando…</p> : avisos.length === 0
      ? <p className="aviso">Nenhum aviso no momento.</p>
      : avisos.map(a => (
        <section className="cartao" key={a.id}><h2>{a.titulo}</h2>
          <p><small>{new Date(a.publicado_em).toLocaleDateString("pt-BR")}</small></p>
          <p style={{ whiteSpace: "pre-wrap" }}>{a.texto}</p></section>))}
    <Link className="botao secundario" href="/sala-dos-filhos">Voltar para a Sala</Link>
  </>);
}
export default function Page() { return <SalaShell titulo="Avisos"><Avisos /></SalaShell>; }
