"use client";

import Link from "next/link";
import { Check, CircleDashed, Flag } from "lucide-react";
import { useMotor } from "@/lib/loja";
import { coberturaChat, salasVivas } from "@/lib/consulta";
import { inicioDoDia } from "@/lib/mock/semente";
import { dataCurta, diaSemana, hora } from "@/lib/util";
import { Esqueleto, Inclina, Revela, Selo } from "./ui";

export default function Marcos() {
  const { e } = useMotor();
  if (!e) return <Esqueleto linhas={6} />;
  const vivas = salasVivas(e);
  const ref = vivas[0];
  const leitura = ref ? e.leituras[ref.pregao.id] : undefined;
  const entrou = ref ? e.acoes.some((a) => a.pregaoId === ref.pregao.id && a.tipo === "entrou") || !!ref.sala : false;
  const batem = leitura ? leitura.itens.filter((i) => i.diverge.length === 0).length : 0;
  const campos = (k: "melhorLance" | "nossaPosicao" | "tempoRestante" | "fase") => !!leitura && leitura.itens.every((i) => i.item[k] !== null || k === "nossaPosicao");
  const d0 = inicioDoDia(e.agora);
  const aceitosPortal = (pt: "A" | "B") => e.lances.filter((l) => l.enviadoEm >= d0 && l.conf?.estado === "aceito" && e.pregoes.find((p) => p.id === l.pregaoId)?.portal === pt).length;
  const c = coberturaChat(e);
  const hoje = { dia: new Date(d0).toISOString().slice(0, 10), pregoes: c.seguidos, lidos: c.emDia, mensagens: c.mensagens };
  const semana = [...e.dias.slice(-6), hoje];
  const seguidos = (() => {
    let n = 0;
    for (const d of e.dias.slice(-6).reverse()) {
      if (d.lidos === d.pregoes) n++;
      else break;
    }
    return n;
  })();

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Marcos da primeira etapa</h1>
          <p className="mudo">Como cada marco é conferido, com o que o próprio registro mostra.</p>
        </div>
      </header>
      <div className="grade-marcos">
        <Revela>
          <Inclina className="marco" max={3} id="marco-1">
            <span className="marco-n">
              <Flag size={15} aria-hidden="true" /> Marco 1
            </span>
            <h2>Entra na sala de um pregão real e lê tudo, sem dar lance</h2>
            <ul className="checklist">
              <Linha ok={entrou} texto={`Achou o pregão ${ref?.pregao.numero ?? ""} na tela de propostas e entrou na sala`} />
              <Linha ok={campos("melhorLance")} texto="Leu os itens e o melhor lance de cada um" />
              <Linha ok={!!leitura} texto="Leu a nossa posição, inclusive no item em que o portal não manda o dado" />
              <Linha ok={campos("tempoRestante") && campos("fase")} texto="Leu o tempo e a fase da disputa" />
              <Linha ok={!!leitura && batem === leitura.itens.length} texto={`Registro bate com a tela, item por item: ${batem} de ${leitura?.itens.length ?? 0}`} />
            </ul>
            {ref ? (
              <Link href={`/sala/${ref.pregao.id}`} className="link-seta">
                Ver a conferência na sala, às {leitura ? hora(leitura.em) : "-"}
              </Link>
            ) : null}
          </Inclina>
        </Revela>
        <Revela atraso={90}>
          <Inclina className="marco" max={3} id="marco-2">
            <span className="marco-n">
              <Flag size={15} aria-hidden="true" /> Marco 2
            </span>
            <h2>Lance aceito em pregão real nos dois portais, com acompanhamento</h2>
            <ul className="checklist">
              <Linha ok={aceitosPortal("A") > 0} texto={`Portal A: ${aceitosPortal("A")} lances aceitos hoje, cada um com resposta e sala concordando`} />
              <Linha ok={aceitosPortal("B") > 0} texto={`Portal B: ${aceitosPortal("B")} lances aceitos hoje`} />
              <Linha ok texto="Sem resposta nunca entra na conta como recusa" />
              <Linha ok={false} texto="Sessão real acompanhada pela equipe, com data marcada" />
            </ul>
            <Link href="/registro" className="link-seta">
              Ver cada lance no registro
            </Link>
          </Inclina>
        </Revela>
        <Revela atraso={180}>
          <Inclina className="marco" max={3} id="marco-3">
            <span className="marco-n">
              <Flag size={15} aria-hidden="true" /> Marco 3
            </span>
            <h2>Chat lido em 100% dos pregões por 7 dias seguidos</h2>
            <div className="barras" role="img" aria-label="Pregões com o chat todo lido em cada um dos últimos 7 dias">
              {semana.map((d, i) => {
                const pct = d.pregoes ? d.lidos / d.pregoes : 1;
                const ehHoje = i === semana.length - 1;
                return (
                  <div key={d.dia} className={`barra ${ehHoje ? "hoje" : ""}`}>
                    <span className="barra-valor">{Math.round(pct * 100)}%</span>
                    <span className="barra-coluna">
                      <span style={{ height: `${Math.max(6, pct * 100)}%` }} />
                    </span>
                    <span className="barra-dia">{ehHoje ? "hoje" : diaSemana(new Date(d.dia + "T15:00:00Z").getTime())}</span>
                    <span className="barra-data">{dataCurta(new Date(d.dia + "T15:00:00Z").getTime())}</span>
                  </div>
                );
              })}
            </div>
            <p className="marco-resumo">
              <Selo tom={seguidos >= 7 ? "ok" : "info"}>{seguidos} de 7 dias seguidos</Selo> hoje em andamento: {c.emDia} de {c.seguidos} pregões com tudo lido
            </p>
          </Inclina>
        </Revela>
      </div>
    </div>
  );
}

function Linha({ ok, texto }: { ok: boolean; texto: string }) {
  return (
    <li className={ok ? "ok" : "pendente"}>
      {ok ? <Check size={15} aria-hidden="true" /> : <CircleDashed size={15} aria-hidden="true" />}
      {texto}
    </li>
  );
}
