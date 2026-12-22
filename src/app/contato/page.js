export const metadata={title:"Contato — SURAMEL"};

const WHATSAPP="https://wa.me/5551998377182?text="+encodeURIComponent(
  "Olá, Pai Luiz. Meu nome é ____ e gostaria de falar sobre ____."
);

export default function Page(){return(<>
<h1 className="pagina">Contato</h1>
<p>A SURAMEL fica em <strong>Capão da Canoa – Rio Grande do Sul – Brasil</strong>.</p>
<p>Para conhecer a Casa, o caminho é o contato direto com a <strong>SURAMEL</strong>. Toque no botão abaixo e você será encaminhado ao WhatsApp da Casa, abrindo uma conversa nova. Diga seu nome e o assunto, que retornamos em breve.</p>
<a className="botao" href={WHATSAPP} target="_blank" rel="noreferrer">📲 Falar com a SURAMEL</a>
<p><strong>Obs.:</strong> As datas dos trabalhos não são públicas. Os trabalhos e as datas são informados aos filhos e amigos pelo <strong>WhatsApp da Casa</strong>.</p>
</>)}
