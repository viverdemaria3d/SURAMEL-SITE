"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SalaShell from "../../../components/SalaShell";
import { supabase } from "../../../lib/supabase";

/* Pergunta do dia de O Caminhante: número pelo dia do ano (1 a 365).
   Texto sempre na íntegra, como Pai Luiz fornecer — nada inventado. */
function Pergunta() {
  const [p, setP] = useState(undefined);
  const agora = new Date();
  const numero = Math.min(365, Math.floor((agora - new Date(agora.getFullYear(), 0, 0)) / 86400000));
  useEffect(() => { (async () => {
    const { data } = await supabase.from("perguntas").select("*").eq("numero", numero).maybeSingle();
    setP(data || null);
  })(); }, [numero]);
  return (<>
    <p><em>O Caminhante — Uma Pergunta para Hoje</em>, Biblioteca Patrimonial SURAMEL.</p>
    {p === undefined ? <p>Carregando…</p> : !p
      ? <div className="aviso"><h2>Pergunta {String(numero).padStart(3, "0")}</h2>
          <p>O texto integral desta pergunta ainda não foi guardado aqui. Em breve.</p></div>
      : <section className="cartao">
          {p.ciclo && <p className="pequeno">{p.ciclo}</p>}
          <h2>Pergunta {String(p.numero).padStart(3, "0")}</h2>
          <p className="citacao">{p.texto}</p>
          {p.reflexao && <><h3>Reflexão</h3><p>{p.reflexao}</p></>}
          {p.encerramento && <><h3>Para encerrar o dia</h3><p>{p.encerramento}</p></>}
        </section>}
    <Link className="botao secundario" href="/sala-dos-filhos">Voltar para a Sala</Link>
  </>);
}
export default function Page() { return <SalaShell titulo="Pergunta do dia"><Pergunta /></SalaShell>; }
