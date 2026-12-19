import {escola,missao,principios} from "@/lib/textos";
export const metadata={title:"Escola Filosófica SURAMEL"};
export default function Page(){return(<><h1 className="pagina">Escola Filosófica SURAMEL</h1><p>{escola}</p>
<h2>Nossa missão</h2>{missao.map((p,i)=><p key={i}>{p}</p>)}
<h2>Nossos princípios</h2><ul className="grande">{principios.map(p=><li key={p}>{p}</li>)}</ul>
<p className="citacao">“Formar consciências é semear um futuro em que o conhecimento se transforma em sabedoria, a tradição em legado e o Axé em serviço à vida.”</p></>)}
