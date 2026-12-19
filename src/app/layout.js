import "./globals.css";
import Link from "next/link";
export const metadata={title:"SURAMEL — Sociedade de Umbanda e Religião Africana Mensageiros da Luz",description:"Nação Jeje-Oió, Capão da Canoa/RS. Conhecer, Equilibrar, Evoluir."};
export default function RootLayout({children}){return(<html lang="pt-BR"><body>
<header className="topo"><div className="topo-in">
<Link className="marca" href="/"><strong>SURAMEL</strong><span>Sociedade de Umbanda e Religião Africana Mensageiros da Luz</span></Link>
<nav aria-label="Principal">
<Link href="/">Início</Link><Link href="/escola">Escola Filosófica</Link><Link href="/biblioteca">Biblioteca</Link><Link href="/manifesto">Manifesto</Link><Link href="/aulas">Aulas</Link><Link href="/contato">Contato</Link><Link className="sala" href="/sala-dos-filhos">Sala dos filhos</Link>
</nav></div></header>
<main>{children}</main>
<footer><div>SURAMEL — Nação Jeje-Oió</div><div>Capão da Canoa – Rio Grande do Sul – Brasil</div><p className="lema">Conhecer • Equilibrar • Evoluir</p></footer>
</body></html>)}
