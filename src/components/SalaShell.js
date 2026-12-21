"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, supabaseConfigurado } from "../lib/supabase";

/* Porteiro da Sala dos filhos: sem login -> entrar/cadastrar;
   pendente -> aviso aguardando aprovação; bloqueado -> aviso;
   aprovado/admin -> conteúdo. A segurança de verdade está nas regras
   do banco (RLS); aqui é só a tela. */
export function useSessao() {
  const [estado, setEstado] = useState({ fase: "carregando" });
  useEffect(() => {
    if (!supabaseConfigurado) { setEstado({ fase: "sem-banco" }); return; }
    let vivo = true;
    async function carregar() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!vivo) return;
      if (!session) { setEstado({ fase: "sem-login" }); return; }
      let { data: perfil, error } = await supabase.from("perfis").select("*").eq("id", session.user.id).maybeSingle();
      if (error) { if (vivo) setEstado({ fase: "erro", msg: error.message }); return; }
      if (!perfil) {
        const meta = session.user.user_metadata || {};
        const novo = { id: session.user.id, nome: meta.nome || "", whatsapp: meta.whatsapp || "", email: session.user.email, status: "pendente", perfil: "filho", nivel: 1 };
        const ins = await supabase.from("perfis").insert(novo).select().single();
        perfil = ins.data;
        if (!perfil) {
          const deNovo = await supabase.from("perfis").select("*").eq("id", session.user.id).maybeSingle();
          perfil = deNovo.data;
          if (!perfil) { if (vivo) setEstado({ fase: "erro", msg: (ins.error || deNovo.error || {}).message || "perfil não encontrado" }); return; }
        }
      }
      if (vivo) setEstado({ fase: "logado", user: session.user, perfil });
    }
    carregar();
    const { data: sub } = supabase.auth.onAuthStateChange(() => carregar());
    return () => { vivo = false; sub.subscription.unsubscribe(); };
  }, []);
  return estado;
}

export async function sair() { await supabase.auth.signOut(); window.location.href = "/sala-dos-filhos"; }

function Entrar() {
  const [modo, setModo] = useState("entrar");
  const [nome, setNome] = useState(""); const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState(""); const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState(""); const [ocupado, setOcupado] = useState(false);
  async function enviar(e) {
    e.preventDefault(); setOcupado(true); setMsg("");
    try {
      if (modo === "cadastrar") {
        const { error } = await supabase.auth.signUp({ email, password: senha, options: { data: { nome, whatsapp }, emailRedirectTo: window.location.origin + "/sala-dos-filhos" } });
        if (error) throw error;
        setMsg("Cadastro feito. Aguarde a aprovação de Pai Luiz para entrar na Sala.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
      }
    } catch (err) { setMsg("Não deu: " + (err.message || err)); }
    setOcupado(false);
  }
  return (
    <div className="cartao">
      <h2>{modo === "cadastrar" ? "Pedir entrada na Sala" : "Entrar na Sala"}</h2>
      <p>Espaço dos filhos e alunos identificados. Quem se cadastra aguarda a aprovação de Pai Luiz.</p>
      <form onSubmit={enviar} className="formulario">
        {modo === "cadastrar" && <>
          <label>Nome completo<input required value={nome} onChange={e => setNome(e.target.value)} autoComplete="name" /></label>
          <label>WhatsApp<input required value={whatsapp} onChange={e => setWhatsapp(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="(51) 99999-9999" /></label>
        </>}
        <label>E-mail<input required type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></label>
        <label>Senha<input required type="password" minLength={6} value={senha} onChange={e => setSenha(e.target.value)} autoComplete={modo === "cadastrar" ? "new-password" : "current-password"} /></label>
        {msg && <p className="aviso" role="status">{msg}</p>}
        <button className="botao" disabled={ocupado}>{ocupado ? "Aguarde…" : modo === "cadastrar" ? "Enviar pedido de entrada" : "Entrar"}</button>
      </form>
      <button className="botao secundario" onClick={() => setModo(modo === "cadastrar" ? "entrar" : "cadastrar")}>
        {modo === "cadastrar" ? "Já tenho cadastro — entrar" : "Ainda não tenho cadastro — pedir entrada"}
      </button>
    </div>
  );
}

export default function SalaShell({ titulo, admin = false, children }) {
  const estado = useSessao();
  return (<>
    <h1 className="pagina">{titulo}</h1>
    {estado.fase === "carregando" && <p>Carregando…</p>}
    {estado.fase === "sem-banco" && <div className="aviso"><h2>Sala em preparação</h2><p>O banco da Sala ainda não foi ligado neste endereço. A sala pública segue funcionando normalmente.</p></div>}
    {estado.fase === "sem-login" && <Entrar />}
    {estado.fase === "erro" && (
      <div className="aviso"><h2>Não consegui ler seu cadastro</h2>
      <p>Deu um erro ao consultar o banco: {estado.msg}. Avise Pai Luiz. Você pode tentar de novo.</p>
      <button className="botao" onClick={() => window.location.reload()}>Tentar de novo</button>
      <button className="botao secundario" onClick={sair}>Sair</button></div>)}
    {estado.fase === "logado" && estado.perfil.status === "pendente" && (
      <div className="aviso"><h2>Aguardando aprovação</h2>
      <p>Olá, {estado.perfil.nome || "filho(a)"}. Seu pedido de entrada foi recebido e aguarda a aprovação de Pai Luiz. Assim que for aprovado, esta tela abre a Sala.</p>
      <button className="botao secundario" onClick={sair}>Sair</button></div>)}
    {estado.fase === "logado" && estado.perfil.status === "bloqueado" && (
      <div className="aviso"><h2>Acesso não liberado</h2><p>Este cadastro não está liberado para a Sala. Fale com a Casa.</p>
      <button className="botao secundario" onClick={sair}>Sair</button></div>)}
    {estado.fase === "logado" && estado.perfil.status === "aprovado" && admin && estado.perfil.perfil !== "admin" && (
      <div className="aviso"><h2>Área de administração</h2><p>Esta tela é só da administração da Casa.</p>
      <Link className="botao" href="/sala-dos-filhos">Voltar para a Sala</Link></div>)}
    {estado.fase === "logado" && estado.perfil.status === "aprovado" && (!admin || estado.perfil.perfil === "admin") && (
      <>{typeof children === "function" ? children(estado) : children}
      <button className="botao secundario" onClick={sair}>Sair da Sala</button></>)}
  </>);
}
