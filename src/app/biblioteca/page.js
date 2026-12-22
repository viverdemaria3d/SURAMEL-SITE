import Link from "next/link";
import { biblioteca, citacaoBiblioteca, epilogo } from "@/lib/textos";

export const metadata = { title: "Biblioteca Patrimonial SURAMEL" };

// Fichas de leitura aprovadas por Pai Luiz em 22 dez 2026: só título,
// autor, por que ler e onde conseguir. Nenhum arquivo ou link de
// download dos livros com direitos.
const leituras = [
  ["Lendas Africanas dos Orixás", "Pierre Fatumbi Verger", "Itãs recolhidos na África e no Brasil; base para conhecer os Orixás pelas histórias."],
  ["A Descendência do Òrìsà e sua Sobrevivência na Iniciação no Batuque do RS", "Rudinei Borba & Erick Wolff (2012)", "Nossa tradição gaúcha."],
  ["Apostila Umbanda — Estudo Básico", "Jorge Botelho (2009)", "Porta de entrada para o estudo da Umbanda."],
  ["A Demonização de uma Religião", "", "Texto sobre intolerância religiosa e defesa da nossa fé."],
  ["Ifá Divination", "William Bascom", "Estudo clássico do jogo de Ifá."],
  ["De onde vieram nossos ancestrais africanos?", "", "Origem e história dos povos que trouxeram a tradição."],
  ["Deuses Africanos no Brasil", "Reginaldo Prandi", "Panorama dos Orixás no Brasil."],
  ["Religiões Negras no Brasil", "Reginaldo Prandi", "História das religiões afro-brasileiras."],
  ["Jardim dos Orixás", "Ramatís, psicografia de Norberto Peixoto (2004)", ""],
  ["Introdução à Metafísica Monista das Religiões Afro", "", "Fundamento filosófico das religiões de matriz africana."],
  ["O Poder dos Chifres", "", "Simbolismo e força na tradição."],
  ["O Guardião da Meia-Noite", "Rubens Saraceni", "Umbanda e Exu."],
  ["O Sacrifício de Animais nos Cultos Afro-Brasileiros e na Umbanda", "Caio de Omulu", "Tema delicado, tratado com fundamento."],
  ["Umbanda: Mitos e Realidade", "Iassan Ayporê Pery", ""],
  ["Umbanda: Síntese de Magia Universal", "Míriam de Oxalá", ""],
  ["A Filosofia Oculta nas Religiões", "Eduardo Parra (2000)", ""],
  ["Mãos de Luz (Hands of Light)", "Barbara Ann Brennan", "Energia, aura e cura pelas mãos."],
  ["À Espreita do Pêndulo Cósmico", "Itzhak Bentov (1923–1979)", "Consciência e mecânica do universo."],
];

export default function Page() {
  return (
    <>
      <h1 className="pagina">Biblioteca Patrimonial SURAMEL</h1>
      <section className="cartao">
        <p className="pequeno">Obra em destaque</p>
        <h2>O Caminhante — Uma Pergunta para Hoje</h2>
        <p>Obra da Biblioteca Patrimonial SURAMEL, da Escola Filosófica SURAMEL, com organização editorial de Pai Luiz Fernando de Ogum Narue: 365 perguntas para um ano de reflexão, em sete ciclos.</p>
        <p><strong>Todo dia, uma pergunta nova, automática:</strong> na Sala dos filhos, a pergunta do dia muda sozinha à meia-noite (horário de Brasília), seguindo a ordem do livro — Pergunta 001 em 1º de janeiro até a 365 no fim do ano. Acesso identificado, com aprovação da Casa.</p>
        <p><Link className="botao" href="/sala-dos-filhos/pergunta-do-dia">Pergunta de hoje</Link></p>
        <h3>Epílogo</h3>
        {epilogo.map((p, i) => <p key={i}>{p}</p>)}
      </section>
      <p>{biblioteca}</p>
      <p className="citacao">{citacaoBiblioteca.map((l, i) => <span key={i}>{l}<br /></span>)}</p>

      <h2>Leituras recomendadas</h2>
      <p><strong>Onde conseguir:</strong> livrarias e Amazon. Na dúvida, pergunta ao Pai Luiz.</p>
      <div className="grade">
        {leituras.map(([titulo, autor, porque]) => (
          <section className="cartao" key={titulo}>
            <h3>{titulo}</h3>
            {autor ? <p><strong>{autor}</strong></p> : null}
            {porque ? <p>{porque}</p> : null}
          </section>
        ))}
      </div>
    </>
  );
}
