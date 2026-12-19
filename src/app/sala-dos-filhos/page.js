export const metadata = { title: "Sala dos filhos — SURAMEL" };

export default function Page() {
  return (
    <>
      <h1 className="pagina">Sala dos filhos</h1>
      <div className="aviso">
        <h2>Em construção — próximo módulo</h2>
        <p>
          Este espaço será de acesso identificado, com cadastro e aprovação
          de Pai Luiz. Nele ficarão:
        </p>
        <ul className="grande">
          <li>
            as <strong>21 aulas da Casa</strong>, cada uma com a sua capa,
            para abrir e baixar (PDF, PPS ou Word);
          </li>
          <li>as demais aulas e apostilas liberadas para filhos e alunos;</li>
          <li>o link da aula ao vivo de segunda-feira, às 19h30, no Zoom;</li>
          <li>as gravações das aulas ao vivo;</li>
          <li>o calendário da Casa e os avisos aos filhos;</li>
          <li>a pergunta do dia de <em>O Caminhante</em>.</li>
        </ul>
        <p>
          Nenhum login está ativo ainda. Quando abrir, cada filho entrará
          com a própria identificação.
        </p>
      </div>
    </>
  );
}
