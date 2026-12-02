"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCheck, Clock3, Search } from "lucide-react";
import { useMotor } from "@/lib/loja";
import { coberturaChat, NOMES_STATUS } from "@/lib/consulta";
import { ha, hora, sem } from "@/lib/util";
import { Radar } from "./three";
import { Esqueleto, Selo, Vazio } from "./ui";

export default function Chat() {
  const { e } = useMotor();
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [soNovas, setSoNovas] = useState(false);
  const lista = useRef<HTMLOListElement>(null);
  const ultimo = e ? e.mensagens.filter((m) => m.pregao === (sel ?? e.pregoes.find((p) => p.chat)?.id)).length : 0;
  useEffect(() => {
    const el = lista.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [sel, ultimo, q]);

  const seguidos = useMemo(() => (e ? e.pregoes.filter((p) => p.chat) : []), [e]);
  const pontos = useMemo(
    () =>
      e
        ? seguidos.map((p) => ({
            id: p.id,
            numero: p.numero,
            lidoEm: e.cursores[p.id]?.ate ?? 0,
            pendentes: e.mensagens.filter((m) => m.pregao === p.id && m.lidaEm == null).length,
          }))
        : [],
    [e, seguidos],
  );
  if (!e) return <Esqueleto linhas={7} />;
  const c = coberturaChat(e);
  const ativo = sel ?? seguidos[0]?.id ?? null;
  const pregao = seguidos.find((p) => p.id === ativo);
  const t = sem(q.trim());
  const msgs = e.mensagens.filter((m) => m.pregao === ativo && (!t || sem(m.texto).includes(t))).slice(-40);
  const ultima = (id: string) => {
    const ms = e.mensagens.filter((m) => m.pregao === id);
    return ms[ms.length - 1];
  };
  const visiveis = seguidos.filter((p) => !soNovas || c.pendentes(p.id) > 0 || (ultima(p.id)?.em ?? 0) > e.agora - 60_000);

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Chat do pregoeiro</h1>
          <p className="mudo">Cada pregão acompanhado tem leitura própria e guarda o ponto da última mensagem lida.</p>
        </div>
        <div className="cobertura" id="cobertura">
          <b>{c.emDia}</b>
          <span>
            de {c.seguidos} pregões
            <br />
            com tudo lido
          </span>
        </div>
      </header>

      <div className="grade-chat">
        <section className="cartao radar-cartao">
          <div className="cena-caixa radar-caixa">
            <Radar pontos={pontos} selecionado={ativo} />
          </div>
          <div className="lista-chat" id="lista-chat">
            <div className="linha-entre lista-chat-topo">
              <span className="rotulo-sec">Pregões acompanhados</span>
              <label className="alterna pequeno">
                <input type="checkbox" checked={soNovas} onChange={(ev) => setSoNovas(ev.target.checked)} /> Só com movimento
              </label>
            </div>
            {visiveis.map((p) => {
              const pend = c.pendentes(p.id);
              const cur = e.cursores[p.id];
              return (
                <button key={p.id} type="button" className={`chat-item ${ativo === p.id ? "ativo" : ""}`} onClick={() => setSel(p.id)} aria-pressed={ativo === p.id}>
                  <span className="chat-item-topo">
                    <b>{p.numero}</b>
                    <span className="mudo pequeno">Portal {p.portal} · {NOMES_STATUS[p.status]}</span>
                  </span>
                  <span className="chat-item-org">{p.orgao}</span>
                  <span className="chat-leitura">
                    {pend ? (
                      <Selo tom="alerta">{pend} para ler</Selo>
                    ) : (
                      <Selo tom="ok">em dia</Selo>
                    )}
                    <span className="marcador pequeno">
                      <Clock3 size={12} aria-hidden="true" /> lido até {cur ? hora(cur.ate) : "-"}
                    </span>
                  </span>
                </button>
              );
            })}
            {!visiveis.length ? <p className="mudo pequeno">Nenhum pregão com mensagem no último minuto.</p> : null}
          </div>
        </section>

        <section className="cartao conversa" id="conversa">
          <div className="cartao-titulo">
            <h2>{pregao ? `Pregão ${pregao.numero}` : "Chat"}</h2>
            <span className="mudo pequeno">{pregao?.orgao}</span>
            <label className="busca busca-p">
              <Search size={14} aria-hidden="true" />
              <span className="sr">Buscar no chat</span>
              <input type="search" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Buscar no chat" />
            </label>
          </div>
          {msgs.length ? (
            <ol className="mensagens" ref={lista}>
              {msgs.map((m, i) => {
                const mesmoSegundo = msgs[i - 1]?.em === m.em || msgs[i + 1]?.em === m.em;
                return (
                  <li key={m.id} className={`msg ${m.autor === "Sistema" ? "sistema" : ""} ${m.lidaEm == null ? "nao-lida" : ""}`}>
                    <div className="msg-topo">
                      <b>{m.autor}</b>
                      <span className="mudo pequeno">
                        {hora(m.em)}
                        {mesmoSegundo ? <em className="mesmo-seg">mesmo segundo</em> : null}
                      </span>
                    </div>
                    <p>{m.texto}</p>
                    <span className="lida pequeno">
                      {m.lidaEm != null ? (
                        <>
                          <CheckCheck size={13} aria-hidden="true" /> lida pelo robô {ha(m.lidaEm, e.agora)}
                        </>
                      ) : (
                        "chegando agora"
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <Vazio titulo="Nada por aqui" texto={q ? "Nenhuma mensagem com esse texto." : "O pregoeiro ainda não escreveu neste pregão."} />
          )}
        </section>
      </div>
    </div>
  );
}
