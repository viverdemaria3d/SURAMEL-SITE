import {manifesto,compromissos,compromissoFinal} from "@/lib/textos";
export const metadata={title:"Manifesto do Caminhante SURAMEL"};
export default function Page(){return(<><h1 className="pagina">Manifesto do Caminhante SURAMEL</h1>
{manifesto.map((p,i)=><p key={i}>{p}</p>)}
<h2>Compromissos do Caminhante</h2><ul className="grande">{compromissos.map(p=><li key={p}>{p}</li>)}</ul>
<p className="citacao">{compromissoFinal.map((l,i)=><span key={i}>{l}<br/></span>)}</p>
<p>Este é o compromisso do Caminhante SURAMEL.</p><p><strong>Escola Filosófica SURAMEL</strong></p></>)}
