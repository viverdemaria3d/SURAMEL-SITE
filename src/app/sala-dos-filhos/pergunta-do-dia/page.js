"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SalaShell from "../../../components/SalaShell";
import { supabase } from "../../../lib/supabase";

/* Pergunta do dia de O Caminhante: rotação automática pela data em
   America/Sao_Paulo (dia do ano 1 a 365; em ano bissexto, 31/12 repete a 365).
   Texto integral do livro, carregado pelo seed perguntas-caminhante.sql. */
function hojeSaoPaulo() {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const v = Object.fromEntries(partes.map(p => [p.type, p.value]));
  const ano = Number(v.year), mes = Number(v.month), dia = Number(v.day);
  const diaDoAno = Math.floor((Date.UTC(ano, mes - 1, dia) - Date.UTC(ano, 0, 0)) / 86400000);
  const numero = Math.min(365, diaDoAno);
  const rotulo = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(new Date());
  return { numero, rotulo };
}
function Pergunta() {
  const [p, setP] = useState(undefined);
  const { numero, rotulo } = hojeSaoPaulo();
  useEffect(() => { (async () => {
    const { data } = await supabase.from("perguntas").select("*").eq("numero", numero).maybeSingle();
    setP(data || null);
  })(); }, [numero]);
  return (<>
    <p><em>O Caminhante — Uma Pergunta para Hoje</em>, Biblioteca Patrimonial SURAMEL.</p>
    <p className="pequeno">Hoje, {rotulo} — a pergunta muda sozinha à meia-noite (horário de Brasília).</p>
    {p === undefined ? <p>Carregando…</p> : !p
      ? <div className="aviso"><h2>Pergunta {String(numero).padStart(3, "0")}</h2>
          <p>O texto integral desta pergunta ainda não foi guardado aqui. Em breve.</p></div>
      : <section className="cartao">
          {p.ciclo && <p className="pequeno">{p.ciclo}</p>}
          <h2>Pergunta {String(p.numero).padStart(3, "0")}</h2>
          <p className="citacao">{p.texto}</p>
          {p.reflexao && <><h3>Reflexão</h3><p>{p.reflexao}</p></>}
          {p.encerramento && <><h3>Ao final do dia</h3><p>{p.encerramento}</p></>}
        </section>}
    <Link className="botao secundario" href="/sala-dos-filhos">Voltar para a Sala</Link>{" "}
    <Link className="botao secundario" href="/biblioteca">Biblioteca</Link>
  </>);
}
export default function Page() { return <SalaShell titulo="Pergunta do dia"><Pergunta /></SalaShell>; }
