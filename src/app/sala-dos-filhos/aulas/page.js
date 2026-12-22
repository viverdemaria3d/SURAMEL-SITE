"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SalaShell from "../../../components/SalaShell";
import { supabase } from "../../../lib/supabase";

/* Aulas e materiais da Casa: as 21 aulas + O Caminhante + Árvore de
   Antepassados. O banco (RLS) só entrega o que o filho pode ver pelo
   nível dele ou por liberação individual de Pai Luiz; por padrão, o que
   ele ainda não pode ver nem aparece. Se a administração ligar "mostrar
   bloqueados", aparece com cadeado — mas o arquivo segue bloqueado. */
/* Assuntos decididos por Pai Luiz em 22 dez 2026. Níveis inalterados. */
const ASSUNTOS = [
  { titulo: "Fundamentos", aulas: [1,3,7,8], arvore: true },
  { titulo: "Casa e conduta", aulas: [6,9,10] },
  { titulo: "Orixás e lendas", aulas: [11,16] },
  { titulo: "Prática ritual", aulas: [2,4,5,15,18,20] },
  { titulo: "Consciência e destino", aulas: [12,13,17,19], livro: true },
  { titulo: "Ancestralidade", aulas: [14] },
  { titulo: "Umbanda", tipo: "umbanda", sempre: true, vazio: "Materiais de Umbanda em preparação." },
  { titulo: "Quimbanda", tipo: "quimbanda", sempre: true, vazio: "Materiais de Quimbanda em preparação." },
];
const rotulo = m => m.tipo === "aula"
  ? "Aula " + String(m.numero).padStart(2, "0") + ((m.parte || 1) > 1 ? " Parte " + m.parte : "") + " — " + m.titulo
  : m.titulo;
const reserva = m => m.tipo === "aula" ? String(m.numero).padStart(2, "0")
  : m.tipo === "livro" ? "✒" : m.tipo === "arvore" ? "❦" : "SURAMEL";
const pertence = (m, a) => a.tipo ? m.tipo === a.tipo
  : (m.tipo === "aula" && a.aulas.includes(m.numero))
    || (a.arvore && m.tipo === "arvore") || (a.livro && m.tipo === "livro");

function Materiais({ perfil }) {
  const [materiais, setMateriais] = useState(null);
  const [capas, setCapas] = useState({});
  const [liberados, setLiberados] = useState(new Set());
  useEffect(() => { (async () => {
    const { data } = await supabase.from("materiais").select("*").order("ordem");
    setMateriais(data || []);
    const { data: libs } = await supabase.from("liberacoes").select("material_id").eq("perfil_id", perfil.id);
    setLiberados(new Set((libs || []).map(l => l.material_id)));
    const urls = {};
    for (const m of data || []) if (m.capa_path) {
      const { data: s } = await supabase.storage.from("capas").createSignedUrl(m.capa_path, 3600);
      if (s) urls[m.id] = s.signedUrl;
    }
    setCapas(urls);
  })(); }, [perfil.id]);

  const pode = m => perfil.perfil === "admin" || m.nivel_minimo <= (perfil.nivel || 1) || liberados.has(m.id);

  async function abrir(m, baixar) {
    const { data, error } = await supabase.storage.from("aulas").createSignedUrl(m.arquivo_path, 3600, baixar ? { download: m.arquivo_nome || true } : undefined);
    if (error || !data) { alert("Não foi possível abrir o arquivo agora."); return; }
    window.open(data.signedUrl, "_blank");
  }
  if (!materiais) return <p>Carregando as aulas e materiais…</p>;
  return (<>
    <p>As aulas e materiais liberados para o seu caminho, cada um com a sua capa, para abrir e baixar (PDF, PPS ou Word). Conforme o crescimento, Pai Luiz libera os próximos.</p>
    {ASSUNTOS.map(g => {
      const itens = materiais.filter(m => pertence(m, g));
      if (!itens.length && !g.sempre) return null;
      return (<div key={g.titulo}>
        <h2>{g.titulo}</h2>
        {!itens.length && <p className="aviso">{g.vazio}</p>}
        <div className="grade">
          {itens.map(m => (
            <section className="cartao aula" key={m.id}>
              {capas[m.id]
                ? <img className="capa" src={capas[m.id]} alt={"Capa de " + m.titulo} />
                : <div className="capa capa-reserva" aria-hidden="true"><span>SURAMEL</span><strong>{reserva(m)}</strong><small>Nossa Ancestralidade</small></div>}
              <h3>{rotulo(m)}</h3>
              {m.descricao && <p>{m.descricao}</p>}
              {!pode(m)
                ? <p className="aviso">🔒 Liberado conforme o seu caminho na Casa.</p>
                : m.arquivo_path ? <>
                    <button className="botao" onClick={() => abrir(m, false)}>Abrir</button>
                    <button className="botao secundario" onClick={() => abrir(m, true)}>Baixar</button>
                  </> : <p className="aviso">Arquivo ainda não guardado aqui — em breve.</p>}
              {m.tipo === "livro" && pode(m) && <Link className="botao secundario" href="/sala-dos-filhos/pergunta-do-dia">Pergunta do dia</Link>}
            </section>
          ))}
        </div>
      </div>);
    })}
    {materiais.length === 0 && <p className="aviso">Nenhum material liberado ainda. Fale com a Casa.</p>}
    <Link className="botao secundario" href="/sala-dos-filhos">Voltar para a Sala</Link>
  </>);
}
export default function Page() {
  return <SalaShell titulo="Aulas e materiais da Casa">{estado => <Materiais perfil={estado.perfil} />}</SalaShell>;
}
