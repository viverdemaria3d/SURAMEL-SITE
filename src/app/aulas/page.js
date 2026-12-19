import Link from "next/link";
export const metadata={title:"Aulas — SURAMEL"};
export default function Page(){return(<><h1 className="pagina">Aulas</h1>
<section className="cartao"><h2>Aula semanal ao vivo</h2>
<p><strong>Todas as segundas-feiras, às 19h30</strong>, com duração de 1 hora, pelo Zoom: aulas de religião africana e espiritualidade.</p>
<p>O link da aula ao vivo fica na <strong>Sala dos filhos</strong>, para alunos e filhos identificados e aprovados pela Casa. Assim, ninguém entra sem a Casa saber quem é.</p>
<Link className="botao" href="/sala-dos-filhos">Ir para a Sala dos filhos</Link></section>
<section className="cartao"><h2>Gravações das aulas</h2>
<p>As aulas ao vivo poderão ser gravadas e guardadas no espaço de aulas da Sala dos filhos, para rever depois com calma.</p></section>
<div className="aviso"><strong>Quer participar?</strong><p>Fale com a Casa pela página de contato. O cadastro com identificação e aprovação de Pai Luiz é feito na Sala dos filhos.</p>
<Link className="botao secundario" href="/contato">Contato</Link></div></>)}
