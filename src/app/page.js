import Link from "next/link";
import {institucional,escola,biblioteca,citacaoCapa} from "@/lib/textos";
export default function Home(){return(<>
<section className="hero"><div className="pequeno">Sociedade de Umbanda e Religião Africana Mensageiros da Luz</div>
<h1>SURAMEL</h1><div>Nação Jeje-Oió — Capão da Canoa/RS</div>
<p className="lema">Conhecer • Equilibrar • Evoluir</p>
<blockquote>“{citacaoCapa}”</blockquote></section>
<p>{institucional}</p>
<div className="grade">
<section className="cartao"><h2>Escola Filosófica SURAMEL</h2><p>{escola}</p><Link className="botao" href="/escola">Conhecer a Escola</Link></section>
<section className="cartao"><h2>Biblioteca Patrimonial SURAMEL</h2><p>{biblioteca}</p><Link className="botao" href="/biblioteca">Conhecer a Biblioteca</Link></section>
<section className="cartao"><h2>Manifesto do Caminhante</h2><p>O compromisso de quem caminha com consciência, ancestralidade e Axé.</p><Link className="botao" href="/manifesto">Ler o Manifesto</Link></section>
<section className="cartao"><h2>Aulas</h2><p>Aulas de religião africana e espiritualidade, todas as segundas-feiras, às 19h30, pelo Zoom.</p><Link className="botao secundario" href="/aulas">Como participar</Link></section>
</div></>)}
