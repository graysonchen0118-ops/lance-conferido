"use client";

import Link from "next/link";
import { ArrowRight, Clock3, Eye, MessagesSquare, RefreshCcw, ShieldCheck, Timer, XCircle } from "lucide-react";
import { useMotor } from "@/lib/loja";
import { coberturaChat, lancesHoje, NOMES_FASE, NOMES_TIPO, salasVivas } from "@/lib/consulta";
import { ha, hora, numero, real, relogio } from "@/lib/util";
import { Escada } from "./three";
import { Esqueleto, Foto, IconeTom, Inclina, Revela, Selo } from "./ui";
import { useParalaxe } from "./useParalaxe";

export default function Inicio() {
  const { e } = useMotor();
  useParalaxe();
  return (
    <div className="inicio">
      <section className="hero">
        <div className="hero-cena">
          <Escada />
        </div>
        <div className="hero-texto">
          <span className="kicker">
            <span className="ponto-vivo" aria-hidden="true" /> Sala de disputa
          </span>
          <h1>Cada lance conferido com o que o portal registrou</h1>
          <p>O robô entra na sala, lê itens, melhor lance, posição, tempo e fase, dá o lance que o sistema decidir e só marca aceito quando a resposta do portal e a sala concordam.</p>
          <div className="hero-acoes">
            <Link href="/sala" className="btn btn-primario" id="abrir-sala">
              Abrir sala ao vivo <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link href="/pregoes" className="btn btn-fantasma">
              Tela de propostas
            </Link>
          </div>
        </div>
      </section>
      {!e ? (
        <div className="pagina">
          <Esqueleto linhas={3} />
        </div>
      ) : (
        <Painel />
      )}
    </div>
  );
}

function Painel() {
  const { e } = useMotor();
  if (!e) return null;
  const h = lancesHoje(e);
  const c = coberturaChat(e);
  const vivas = salasVivas(e);
  const ultimas = e.acoes.slice(-7).reverse();
  return (
    <div className="pagina camadas">
      <div className="kpis" id="kpis">
        <Kpi rotulo="Salas em disputa agora" valor={String(vivas.length)} nota={`${e.pregoes.filter((p) => p.status === "agendado").length} sessões agendadas`} icone={<Timer size={18} />} />
        <Kpi rotulo="Lances do robô hoje" valor={numero(h.total)} nota={`${h.aceitos} aceitos · ${h.recusados} recusados`} icone={<ShieldCheck size={18} />} />
        <Kpi rotulo="Aceitos pela releitura" valor={numero(h.pelaReleitura)} nota="portal calado, lance achado na sala" icone={<RefreshCcw size={18} />} />
        <Kpi rotulo="Chat lido hoje" valor={c.mensagens ? `${Math.round((c.lidas / c.mensagens) * 100)}%` : "100%"} nota={`${c.emDia} de ${c.seguidos} pregões em dia`} icone={<MessagesSquare size={18} />} />
      </div>

      <section className="secao">
        <div className="secao-topo">
          <h2>Salas agora</h2>
          <Link href="/pregoes" className="link-seta">
            Todos os pregões <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        <div className="grade-salas">
          {vivas.map(({ sala, pregao }, i) => {
            const leitura = e.leituras[pregao.id];
            const primeiros = leitura?.itens.filter((x) => x.item.nossaPosicao === 1).length ?? 0;
            const resta = (sala.fimEm - e.agora) / 1000;
            return (
              <Revela key={pregao.id} atraso={i * 90}>
                <Inclina className="cartao-sala">
                  <Link href={`/sala/${pregao.id}`} className="cartao-sala-link">
                    <div className="cartao-foto">
                      <Foto k={pregao.itens[0].foto} w={560} h={300} alt={pregao.itens[0].descricao} />
                      <span className={`fase-chip f-${sala.fase}`}>{NOMES_FASE[sala.fase]}</span>
                    </div>
                    <div className="cartao-corpo">
                      <div className="linha-entre">
                        <b>Pregão {pregao.numero}</b>
                        <Selo tom="neutro" icone={false}>Portal {pregao.portal}</Selo>
                      </div>
                      <p className="mudo">{pregao.orgao}</p>
                      <div className="cartao-numeros">
                        <span>
                          <Clock3 size={14} aria-hidden="true" /> {relogio(resta)}
                        </span>
                        <span>{pregao.itens.length} itens</span>
                        <span className="forte">{primeiros} em 1º</span>
                      </div>
                    </div>
                  </Link>
                </Inclina>
              </Revela>
            );
          })}
          {!vivas.length ? <p className="mudo">Nenhuma sala aberta agora. A próxima sessão aparece aqui quando o pregoeiro abrir.</p> : null}
        </div>
      </section>

      <div className="duas">
        <section className="secao painel-caixa" data-vel="-0.03">
          <div className="secao-topo">
            <h2>Últimas ações</h2>
            <Link href="/registro" className="link-seta">
              Registro completo <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <ul className="lista-acoes">
            {ultimas.map((a) => (
              <li key={a.id} className={`acao t-${a.tom ?? "info"}`}>
                <IconeTom tom={a.tom ?? "info"} size={15} />
                <div>
                  <p>{a.texto}</p>
                  <small>
                    {NOMES_TIPO[a.tipo]} · {e.pregoes.find((p) => p.id === a.pregaoId)?.numero} · {hora(a.em)}
                  </small>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="secao painel-caixa estados" data-vel="0.02">
          <h2>Como um lance é confirmado</h2>
          <div className="estado-linha ok">
            <ShieldCheck size={20} aria-hidden="true" />
            <div>
              <b>Aceito</b>
              <p>A resposta do portal e a sala mostram o lance como nosso. Hoje: {h.aceitos}.</p>
            </div>
          </div>
          <div className="estado-linha erro">
            <XCircle size={20} aria-hidden="true" />
            <div>
              <b>Recusado</b>
              <p>Guarda o motivo que o portal escreveu, palavra por palavra. Hoje: {h.recusados}.</p>
            </div>
          </div>
          <div className="estado-linha alerta">
            <Eye size={20} aria-hidden="true" />
            <div>
              <b>Sem resposta</b>
              <p>Nunca vira recusa. O robô relê a sala antes de qualquer lance novo. Achados na releitura hoje: {h.pelaReleitura}.</p>
            </div>
          </div>
          <p className="mudo pequeno">Última leitura {vivas[0] ? ha(e.leituras[vivas[0].pregao.id]?.em ?? e.agora, e.agora) : "-"} · melhor lance do item 1 da primeira sala: {real(vivas[0] ? e.leituras[vivas[0].pregao.id]?.itens[0]?.item.melhorLance : null)}</p>
        </section>
      </div>
    </div>
  );
}

function Kpi({ rotulo, valor, nota, icone }: { rotulo: string; valor: string; nota: string; icone: React.ReactNode }) {
  return (
    <Inclina className="kpi" max={4}>
      <span className="kpi-icone" aria-hidden="true">
        {icone}
      </span>
      <span className="kpi-rotulo">{rotulo}</span>
      <b className="kpi-valor">{valor}</b>
      <span className="kpi-nota">{nota}</span>
    </Inclina>
  );
}
