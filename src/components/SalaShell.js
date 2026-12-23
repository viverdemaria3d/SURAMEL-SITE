"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, supabaseConfigurado } from "../lib/supabase";

/* Porteiro da Sala dos filhos: sem login -> entrar/cadastrar;
   pendente -> aviso aguardando aprovação; bloqueado -> aviso;
   aprovado/admin -> conteúdo. A segurança de verdade está nas regras
   do banco (RLS); aqui é só a tela.

   Entrada por WhatsApp + senha (decisão de Pai Luiz, 23 dez 2026):
   filho novo não precisa de e-mail. Por baixo, o número normalizado
   vira um e-mail interno que não recebe mensagem de verdade
   (wa<numero>@suramel-site.vercel.app), só para o banco guardar a
   conta. Quem já tinha cadastro com e-mail continua entrando com ele. */
const WHATSAPP_CASA = "https://wa.me/5551998377182?text=" +
  encodeURIComponent("Olá, sou filho(a) da SURAMEL e esqueci minha senha da Sala dos filhos. Podem me ajudar?");

/* Aviso de cadastro novo (decisão de Pai Luiz, 23 dez 2026): botão
   gratuito que abre o WhatsApp da Casa com o texto pronto, para Pai
   Luiz saber do pedido sem ficar olhando a Administração. */
function linkAvisoCadastro(nome) {
  const quem = (nome || "").trim();
  return "https://wa.me/5551998377182?text=" + encodeURIComponent(
    "Olá, sou " + (quem || "filho(a) da SURAMEL") +
    ", acabei de me cadastrar na Sala dos filhos da SURAMEL e aguardo liberação.");
}
function BotaoAvisarCasa({ nome }) {
  return (<>
    <p><strong>Toque no botão abaixo para avisar a Casa pelo WhatsApp</strong> — assim Pai Luiz sabe do teu cadastro sem ficar olhando, e libera mais rápido.</p>
    <a className="botao" href={linkAvisoCadastro(nome)} target="_blank" rel="noreferrer">📲 Avisar a Casa pelo WhatsApp</a>
  </>);
}

export function normalizarWhats(texto) {
  let digitos = String(texto || "").replace(/\D/g, "");
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55")) digitos = digitos.slice(2);
  return digitos;
}
function whatsValido(digitos) { return digitos.length === 10 || digitos.length === 11; }
function emailDoWhats(digitos) { return "wa" + digitos + "@suramel-site.vercel.app"; }
export function ehEmailInterno(email) { return /^wa\d{10,11}@suramel-site\.vercel\.app$/.test(email || ""); }

function traduzirErro(err, modo) {
  const m = (err && err.message) || String(err || "");
  if (/already registered|already exists/i.test(m))
    return "Este WhatsApp já tem cadastro. Toca em “Já tenho cadastro — entrar” e entra com tua senha. Se não lembrares a senha, fala com a Casa pelo WhatsApp.";
  if (/invalid login credentials/i.test(m))
    return modo === "cadastrar"
      ? "Não consegui fazer o cadastro. Confere o WhatsApp e a senha e tenta de novo."
      : "WhatsApp (ou e-mail) e senha não conferem. Confere se o número está com DDD e se a senha é a mesma do cadastro.";
  if (/password/i.test(m) && /(least|short|6)/i.test(m))
    return "A senha está curta demais. Usa pelo menos 6 letras ou números.";
  if (/rate limit|too many/i.test(m))
    return "Muitas tentativas seguidas. Espera um pouquinho e tenta de novo.";
  if (/invalid.*email|email.*invalid/i.test(m))
    return "Confere o número do WhatsApp, com DDD, e tenta de novo.";
  return "Não deu certo agora. Tenta de novo; se continuar, manda uma foto desta tela para Pai Luiz.";
}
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
        const interno = ehEmailInterno(session.user.email);
        const novo = { id: session.user.id, nome: meta.nome || "",
          whatsapp: meta.whatsapp || (interno ? session.user.email.slice(2).split("@")[0] : ""),
          email: interno ? "" : session.user.email, status: "pendente", perfil: "filho", nivel: 1 };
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
  const [identificador, setIdentificador] = useState(""); const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState(""); const [ocupado, setOcupado] = useState(false);
  const [cadastrou, setCadastrou] = useState(false);
  async function enviar(e) {
    e.preventDefault(); setOcupado(true); setMsg("");
    try {
      if (senha.length < 6) { setMsg("A senha está curta demais. Usa pelo menos 6 letras ou números."); return; }
      if (modo === "cadastrar") {
        const digitos = normalizarWhats(whatsapp);
        if (!whatsValido(digitos)) { setMsg("Confere o WhatsApp: precisa ter DDD + número, por exemplo (51) 99999-9999."); return; }
        const { data, error } = await supabase.auth.signUp({
          email: emailDoWhats(digitos), password: senha,
          options: { data: { nome: nome.trim(), whatsapp: digitos } },
        });
        if (error) throw error;
        if (data && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setMsg("Este WhatsApp já tem cadastro. Toca em “Já tenho cadastro — entrar” e entra com tua senha. Se não lembrares a senha, fala com a Casa pelo WhatsApp.");
          return;
        }
        setCadastrou(true);
        setMsg("Cadastro feito. Aguarde a aprovação de Pai Luiz. Depois é só entrar aqui com teu WhatsApp e tua senha — não precisa de e-mail.");
      } else {
        const texto = identificador.trim();
        let email;
        if (texto.includes("@")) {
          email = texto.toLowerCase();
        } else {
          const digitos = normalizarWhats(texto);
          if (!whatsValido(digitos)) { setMsg("Confere o WhatsApp: precisa ter DDD + número, por exemplo (51) 99999-9999. Quem já tinha cadastro com e-mail pode digitar o e-mail."); return; }
          email = emailDoWhats(digitos);
        }
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
      }
    } catch (err) { setMsg(traduzirErro(err, modo)); }
    finally { setOcupado(false); }
  }
  return (
    <div className="cartao">
      <h2>{modo === "cadastrar" ? "Pedir entrada na Sala" : "Entrar na Sala"}</h2>
      <p>Espaço dos filhos e alunos identificados. Quem se cadastra aguarda a aprovação de Pai Luiz.</p>
      <form onSubmit={enviar} className="formulario">
        {modo === "cadastrar" ? <>
          <label>Nome completo<input required value={nome} onChange={e => setNome(e.target.value)} autoComplete="name" /></label>
          <label>Teu WhatsApp (com DDD)<input required value={whatsapp} onChange={e => setWhatsapp(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="(51) 99999-9999" /></label>
        </> : (
          <label>Teu WhatsApp (com DDD)<input required value={identificador} onChange={e => setIdentificador(e.target.value)} autoComplete="username" placeholder="(51) 99999-9999" />
            <small>Quem já tinha cadastro com e-mail pode digitar o e-mail aqui.</small></label>
        )}
        <label>Senha<input required type="password" minLength={6} value={senha} onChange={e => setSenha(e.target.value)} autoComplete={modo === "cadastrar" ? "new-password" : "current-password"} />
          {modo === "cadastrar" && <small>Escolhe uma senha com pelo menos 6 letras ou números e guarda bem: é com ela e teu WhatsApp que vais entrar.</small>}</label>
        {msg && <p className="aviso" role="status">{msg}</p>}
        <button className="botao" disabled={ocupado}>{ocupado ? "Aguarde…" : modo === "cadastrar" ? "Enviar pedido de entrada" : "Entrar"}</button>
      </form>
      {cadastrou && <BotaoAvisarCasa nome={nome} />}
      {modo === "entrar" && (
        <p><strong>Esqueci minha senha:</strong> como a entrada é pelo WhatsApp, não chega e-mail de recuperação.{" "}
          <a href={WHATSAPP_CASA} target="_blank" rel="noreferrer">Fala com a Casa pelo WhatsApp</a> que a gente resolve.</p>
      )}
      <button className="botao secundario" onClick={() => { setModo(modo === "cadastrar" ? "entrar" : "cadastrar"); setMsg(""); setCadastrou(false); }}>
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
      <BotaoAvisarCasa nome={estado.perfil.nome} />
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
