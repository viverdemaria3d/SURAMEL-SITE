"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, supabaseConfigurado } from "../lib/supabase";

/* Botão Administração ao lado de ENTRAR (pedido de Pai Luiz, 23 dez
   2026): aparece SOMENTE para quem está logado com perfil admin
   aprovado (ele e Mãe Marion). Visitante e filho comum não veem. */
export default function BotaoAdmin() {
  const [ehAdmin, setEhAdmin] = useState(false);

  useEffect(() => {
    if (!supabaseConfigurado) return;
    let vivo = true;

    async function conferir(session) {
      if (!session?.user) { if (vivo) setEhAdmin(false); return; }
      const { data: perfil } = await supabase
        .from("perfis")
        .select("perfil,status")
        .eq("id", session.user.id)
        .maybeSingle();
      if (vivo) setEhAdmin(perfil?.perfil === "admin" && perfil?.status === "aprovado");
    }

    supabase.auth.getSession().then(({ data }) => conferir(data.session));
    const { data: ouvinte } = supabase.auth.onAuthStateChange((_evento, session) => conferir(session));
    return () => { vivo = false; ouvinte.subscription.unsubscribe(); };
  }, []);

  if (!ehAdmin) return null;

  return (
    <Link className="admin" href="/sala-dos-filhos/admin">
      <span className="icone" aria-hidden="true">⚙</span>
      Administração
      <span className="seta" aria-hidden="true">›</span>
    </Link>
  );
}
