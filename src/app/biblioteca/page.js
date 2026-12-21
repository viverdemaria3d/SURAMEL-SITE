import {biblioteca,citacaoBiblioteca,epilogo} from "@/lib/textos";
export const metadata={title:"Biblioteca Patrimonial SURAMEL"};
export default function Page(){return(<><h1 className="pagina">Biblioteca Patrimonial SURAMEL</h1><p>{biblioteca}</p>
<p className="citacao">{citacaoBiblioteca.map((l,i)=><span key={i}>{l}<br/></span>)}</p>
<section className="cartao"><h2>O Caminhante — Uma Pergunta para Hoje</h2>
<p>Obra da Biblioteca Patrimonial SURAMEL, da Escola Filosófica SURAMEL, com organização editorial de Pai Luiz Fernando de Ogum Narue: 365 perguntas para um ano de reflexão, em sete ciclos.</p>
<p>A pergunta do dia fará parte da Sala dos filhos, com acesso identificado e aprovação da Casa.</p>
<h3>Epílogo</h3>
{epilogo.map((p,i)=><p key={i}>{p}</p>)}</section></>)}
