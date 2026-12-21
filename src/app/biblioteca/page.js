import Link from "next/link";
import {biblioteca,citacaoBiblioteca,epilogo} from "@/lib/textos";
export const metadata={title:"Biblioteca Patrimonial SURAMEL"};
export default function Page(){return(<><h1 className="pagina">Biblioteca Patrimonial SURAMEL</h1>
<section className="cartao"><p className="pequeno">Obra em destaque</p>
<h2>O Caminhante — Uma Pergunta para Hoje</h2>
<p>Obra da Biblioteca Patrimonial SURAMEL, da Escola Filosófica SURAMEL, com organização editorial de Pai Luiz Fernando de Ogum Narue: 365 perguntas para um ano de reflexão, em sete ciclos.</p>
<p><strong>Todo dia, uma pergunta nova, automática:</strong> na Sala dos filhos, a pergunta do dia muda sozinha à meia-noite (horário de Brasília), seguindo a ordem do livro — Pergunta 001 em 1º de janeiro até a 365 no fim do ano. Acesso identificado, com aprovação da Casa.</p>
<p><Link className="botao" href="/sala-dos-filhos/pergunta-do-dia">Pergunta de hoje</Link></p>
<h3>Epílogo</h3>
{epilogo.map((p,i)=><p key={i}>{p}</p>)}</section>
<p>{biblioteca}</p>
<p className="citacao">{citacaoBiblioteca.map((l,i)=><span key={i}>{l}<br/></span>)}</p>
</>)}
