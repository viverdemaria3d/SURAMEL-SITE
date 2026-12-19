import "./globals.css";
import Link from "next/link";

export const metadata = {
  title: "SURAMEL — Sociedade de Umbanda e Religião Africana Mensageiros da Luz",
  description: "Nação Jeje-Oió, Capão da Canoa/RS. Conhecer, Equilibrar, Evoluir.",
};

/* Menu em botões grandes, um por linha no celular (regra da Casa, 19 dez
   2026): ícone em círculo dourado + nome + seta. Coisa nova que entrar
   vai para dentro das páginas, nunca aperta estes botões. */
const menu = [
  { href: "/", icone: "⌂", nome: "Início" },
  { href: "/escola", icone: "⚜", nome: "Escola Filosófica" },
  { href: "/biblioteca", icone: "❦", nome: "Biblioteca" },
  { href: "/manifesto", icone: "✒", nome: "Manifesto" },
  { href: "/aulas", icone: "▶", nome: "Aulas" },
  { href: "/contato", icone: "✉", nome: "Contato" },
];

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="topo">
          <div className="topo-in">
            <Link className="marca" href="/">
              <strong>SURAMEL</strong>
              <span>Sociedade de Umbanda e Religião Africana Mensageiros da Luz</span>
            </Link>
            <nav aria-label="Principal">
              {menu.map((item) => (
                <Link key={item.href} href={item.href}>
                  <span className="icone" aria-hidden="true">{item.icone}</span>
                  {item.nome}
                  <span className="seta" aria-hidden="true">›</span>
                </Link>
              ))}
              <Link className="sala" href="/sala-dos-filhos">
                <span className="icone" aria-hidden="true">👥</span>
                Sala dos filhos
                <span className="seta" aria-hidden="true">›</span>
              </Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer>
          <div>SURAMEL — Nação Jeje-Oió</div>
          <div>Capão da Canoa – Rio Grande do Sul – Brasil</div>
          <p className="lema">Conhecer • Equilibrar • Evoluir</p>
        </footer>
      </body>
    </html>
  );
}
