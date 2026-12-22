"use client";
import Link from "next/link";
import SalaShell from "../../components/SalaShell";
import { prologo, prologoFecho } from "../../lib/textos";

const botoes = [
  { href: "/sala-dos-filhos/aulas", icone: "❦", nome: "Aulas e materiais da Casa", detalhe: "21 aulas, O Caminhante e Árvore de Antepassados" },
  { href: "/sala-dos-filhos/ao-vivo", icone: "▶", nome: "Aula ao vivo e gravações", detalhe: "Segundas, 19h30, no Zoom" },
  { href: "/sala-dos-filhos/calendario", icone: "☀", nome: "Calendário da Casa", detalhe: "Aulas, festas, limpezas e obrigações" },
  { href: "/sala-dos-filhos/pergunta-do-dia", icone: "✒", nome: "Pergunta do dia", detalhe: "O Caminhante — uma pergunta para hoje" },
  { href: "/sala-dos-filhos/avisos", icone: "✉", nome: "Avisos e agenda", detalhe: "Próximos compromissos e recados da Casa" },
];

export default function Page() {
  return (
    <SalaShell titulo="Sala dos filhos">
      {({ perfil }) => (<>
        <p>Bem-vindo(a), <strong>{perfil.nome || "filho(a)"}</strong>.</p>
        <section className="cartao" aria-label="Prólogo">
          <h2>Prólogo</h2>
          {prologo.map((p, i) => <p key={i}>{p}</p>)}
          <p><strong>{prologoFecho}</strong></p>
        </section>
        <nav aria-label="Sala dos filhos">
          {botoes.map(b => (
            <Link key={b.href} href={b.href}>
              <span className="icone" aria-hidden="true">{b.icone}</span>
              <span>{b.nome}<small className="detalhe-botao">{b.detalhe}</small></span>
              <span className="seta" aria-hidden="true">›</span>
            </Link>
          ))}
          {perfil.perfil === "admin" && (
            <Link className="sala" href="/sala-dos-filhos/admin">
              <span className="icone" aria-hidden="true">⚜</span>
              Administração da Casa
              <span className="seta" aria-hidden="true">›</span>
            </Link>
          )}
        </nav>
      </>)}
    </SalaShell>
  );
}
