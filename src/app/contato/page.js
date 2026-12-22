export const metadata={title:"Contato — SURAMEL"};

const WHATSAPP="https://wa.me/5551998377182?text="+encodeURIComponent(
  "Olá, Pai Luiz. Meu nome é ____ e gostaria de falar sobre ____."
);

export default function Page(){return(<>
<h1 className="pagina">Contato</h1>
<p>A SURAMEL fica em <strong>Capão da Canoa – Rio Grande do Sul – Brasil</strong>.</p>
<p>Para conhecer a Casa, o caminho é o <strong>contato direto com Pai Luiz</strong>. Toque no botão abaixo: o WhatsApp abre como uma conversa nova, para você se apresentar — diga seu nome e o assunto — e falar com ele.</p>
<a className="botao" href={WHATSAPP} target="_blank" rel="noreferrer">📲 Falar com Pai Luiz no WhatsApp</a>
<p>As datas dos trabalhos não são públicas, porque podem mudar por emergências e atendimentos não programados. Os trabalhos e as datas são informados aos filhos e amigos pelo <strong>WhatsApp da Casa</strong>.</p>
</>)}
