import Link from "next/link";

export default function NaoAchou() {
  return (
    <section className="pagina">
      <div className="vazio grande">
        <b>Página não encontrada</b>
        <p>O endereço pode ter mudado. A lista de pregões acompanhados continua na tela de propostas.</p>
        <Link href="/pregoes" className="btn btn-primario">
          Abrir tela de propostas
        </Link>
      </div>
    </section>
  );
}
