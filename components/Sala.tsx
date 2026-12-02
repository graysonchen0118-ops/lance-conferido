"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Bot, Check, CircleDot, Eye, FlaskConical, LoaderCircle, MonitorSmartphone, RotateCcw, ScanSearch } from "lucide-react";
import { useMotor } from "@/lib/loja";
import { ROTULO_RESPOSTA } from "@/lib/motor";
import { NOMES_FASE } from "@/lib/consulta";
import type { Campo } from "@/lib/robo/conferir";
import type { Resposta } from "@/lib/tipos";
import { hora, real, relogio } from "@/lib/util";
import { SalaEscada } from "./three";
import type { PlacaSala } from "./three/SalaCena";
import { textoLance } from "./three/escada";
import { Esqueleto, Estado, Foto, Vazio } from "./ui";

const NOMES_CAMPO: Record<Campo, string> = { melhorLance: "Melhor lance", nossaPosicao: "Posição", tempoRestante: "Tempo", fase: "Fase" };
const EXPLICA: Record<Resposta, string> = {
  normal: "O portal registra e responde em menos de um segundo.",
  lenta: "O portal registra o lance, mas a resposta não chega. Vale a releitura.",
  perdido: "O lance não chega ao portal e nada volta. A releitura não acha nada.",
  recusa: "O portal recusa e escreve o motivo.",
};

export default function Sala({ id }: { id: string }) {
  const { m, e } = useMotor();
  const busca = useSearchParams();
  const router = useRouter();
  const entrar = busca.get("entrar") === "1";
  const [passo, setPasso] = useState(entrar ? 0 : 3);
  const [itemSel, setItemSel] = useState<number | null>(null);
  const [filtroItem, setFiltroItem] = useState<number | 0>(0);

  useEffect(() => {
    if (!entrar || !m) return;
    let vivo = true;
    const t1 = setTimeout(() => vivo && setPasso(1), 900);
    const t2 = setTimeout(() => {
      if (!vivo) return;
      m.registraEntrada(id, Date.now());
      setPasso(2);
    }, 1900);
    const t3 = setTimeout(() => {
      if (!vivo) return;
      setPasso(3);
      router.replace(`/sala/${id}`, { scroll: false });
    }, 2900);
    return () => {
      vivo = false;
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [entrar, m, id, router]);

  const p = e?.pregoes.find((x) => x.id === id);
  const sala = e?.salas[id];
  const leitura = e?.leituras[id];
  const lancesDaSala = useMemo(() => (e ? e.lances.filter((l) => l.pregaoId === id) : []), [e, id]);

  const item = useMemo(() => {
    if (!p) return null;
    if (itemSel) return p.itens.find((x) => x.n === itemSel) ?? p.itens[0];
    const fora = leitura?.itens.find((x) => x.item.nossaPosicao !== 1);
    return p.itens.find((x) => x.n === fora?.numero) ?? p.itens[0];
  }, [p, itemSel, leitura]);

  const placas = useMemo<PlacaSala[]>(() => {
    if (!sala || !item) return [];
    const robo = lancesDaSala.filter((l) => l.item === item.n);
    const usados = new Set<string>();
    const out: (PlacaSala & { em: number })[] = sala.lances
      .filter((l) => l.item === item.n)
      .map((l) => {
        if (!l.nosso) return { id: l.id, em: l.em, texto: textoLance(l.valor, l.fornecedor.replace("Fornecedor", "Forn.")), tipo: "concorrente" as const };
        const r = robo.find((x) => x.valor === l.valor && !usados.has(x.id));
        if (r) usados.add(r.id);
        const confirmado = !r || r.conf?.estado === "aceito";
        return { id: l.id, em: l.em, texto: textoLance(l.valor, "Nós"), tipo: confirmado ? ("nosso" as const) : ("fantasma" as const) };
      });
    for (const r of robo) {
      if (usados.has(r.id)) continue;
      if (r.conf?.estado === "recusado") out.push({ id: r.id, em: r.enviadoEm, texto: textoLance(r.valor, "Recusado"), tipo: "recusado" });
      else if (r.conf?.estado === "sem_resposta" && r.releitura) out.push({ id: r.id, em: r.enviadoEm, texto: textoLance(r.valor, "Nós"), tipo: "sumiu" });
      else if (!r.conf || r.conf.estado === "sem_resposta") out.push({ id: r.id, em: r.enviadoEm, texto: textoLance(r.valor, "Nós"), tipo: "fantasma" });
    }
    return out.sort((a, b) => a.em - b.em).slice(-9);
  }, [sala, item, lancesDaSala]);

  if (!e || !m) return <Esqueleto linhas={6} />;
  if (!p) return <Vazio titulo="Pregão não encontrado" texto="Ele pode ter saído da lista do robô. Volte para a tela de propostas." />;

  if (passo < 3) {
    const passos = [`Procurando o pregão ${p.numero} na tela de propostas do Portal ${p.portal}`, "Entrando na sala de disputa", "Primeira leitura: itens, melhor lance, posição, tempo e fase"];
    return (
      <div className="entrando" id="entrando">
        <div className="entrando-caixa">
          <Bot size={26} aria-hidden="true" />
          <h1>Robô entrando na sala</h1>
          <ol>
            {passos.map((t, i) => (
              <li key={t} className={i < passo ? "feito" : i === passo ? "agora" : ""}>
                {i < passo ? <Check size={16} aria-hidden="true" /> : i === passo ? <LoaderCircle size={16} className="gira" aria-hidden="true" /> : <CircleDot size={16} aria-hidden="true" />}
                {t}
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  if (!sala) {
    return (
      <div className="pagina">
        <Vazio titulo={`A sala do ${p.numero} ainda não abriu`} texto="O robô entra assim que o pregoeiro abrir a disputa. Enquanto isso, ele acompanha o chat.">
          <Link href={`/sala/${p.id}?entrar=1`} className="btn btn-primario">
            Entrar agora
          </Link>
        </Vazio>
      </div>
    );
  }

  const resta = sala.fase === "encerrada" ? 0 : (sala.fimEm - e.agora) / 1000;
  const bate = leitura ? leitura.itens.filter((x) => x.diverge.length === 0).length : 0;
  const proxima = e.proxima[id] ?? "normal";
  const lista = lancesDaSala.filter((l) => !filtroItem || l.item === filtroItem).slice(-14).reverse();

  return (
    <div className="pagina sala">
      <Link href="/pregoes" className="link-volta">
        <ArrowLeft size={15} aria-hidden="true" /> Tela de propostas
      </Link>
      <header className="sala-topo">
        <div className="sala-id">
          <Foto k={p.itens[0].foto} w={120} h={120} alt={p.itens[0].descricao} className="sala-foto" />
          <div>
            <h1>Pregão {p.numero}</h1>
            <p className="mudo">
              {p.orgao} · Portal {p.portal} · UASG {p.uasg}
            </p>
            <p className="pequeno">{p.objeto}</p>
          </div>
        </div>
        <div className={`relogio-grande f-${sala.fase}`} id="relogio-sala" role="timer" aria-live="off">
          <span>{NOMES_FASE[sala.fase]}</span>
          <b>{relogio(resta)}</b>
        </div>
        <div className="sala-robo">
          <button type="button" className={`interruptor ${p.robo ? "ligado" : ""}`} role="switch" aria-checked={p.robo} onClick={() => m.alternaRobo(p.id)}>
            <span aria-hidden="true" />
            {p.robo ? "Robô dá lances" : "Robô só observa"}
          </button>
        </div>
      </header>

      {sala.fase === "encerrada" ? (
        <div className="faixa faixa-info">
          <span>Fase de lances encerrada. O robô continua lendo o chat deste pregão.</span>
          <button type="button" className="btn btn-fantasma btn-p" onClick={() => m.registraEntrada(p.id, Date.now())}>
            <RotateCcw size={14} aria-hidden="true" /> Reabrir a simulação
          </button>
        </div>
      ) : null}

      <div className="grade-sala">
        <section className="cartao portal" id="tela-portal" aria-label="Tela do portal">
          <div className="cartao-titulo">
            <MonitorSmartphone size={17} aria-hidden="true" />
            <h2>Tela do portal</h2>
            <span className="mudo pequeno">como a sala aparece no Portal {p.portal}</span>
          </div>
          <div className="tabela-rolagem">
            <table className="tabela tabela-portal">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Melhor lance</th>
                  <th>Nosso lance</th>
                  <th>Posição</th>
                  <th>Tempo</th>
                </tr>
              </thead>
              <tbody>
                {leitura?.itens.map((c) => {
                  const it = p.itens.find((x) => x.n === c.numero)!;
                  const tela = c.item;
                  return (
                    <tr key={c.numero} className={item?.n === c.numero ? "sel" : ""} onClick={() => setItemSel(c.numero)} tabIndex={0} onKeyDown={(ev) => ev.key === "Enter" && setItemSel(c.numero)} aria-selected={item?.n === c.numero}>
                      <td>
                        <span className="item-cel">
                          <Foto k={it.foto} w={64} h={64} alt="" className="mini" />
                          <span>
                            <b>{c.numero}</b> <span className="desc">{it.descricao}</span>
                          </span>
                        </span>
                      </td>
                      <td className="num">{real(tela.melhorLance)}</td>
                      <td className="num">{real(tela.nossoLance)}</td>
                      <td>
                        <span className={`posicao ${tela.nossaPosicao === 1 ? "primeiro" : ""}`}>{tela.nossaPosicao ? `${tela.nossaPosicao}º` : "-"}</span>
                      </td>
                      <td className="num">{relogio(tela.tempoRestante)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="pe-portal pequeno">Clique num item para ver a escada de lances dele. A tela é relida a cada meio segundo, junto com os dados que o portal manda à sala.</p>
        </section>

        <section className="cartao robo" id="leitura-robo" aria-label="Leitura do robô">
          <div className="cartao-titulo">
            <ScanSearch size={17} aria-hidden="true" />
            <h2>Leitura do robô</h2>
            <span className="mudo pequeno">{leitura ? `às ${hora(leitura.em)}` : ""}</span>
          </div>
          <div id="conferencia">
            <p className={`resumo-leitura ${bate === leitura?.itens.length ? "ok" : "alerta"}`}>
              <Check size={16} aria-hidden="true" />
              {bate} de {leitura?.itens.length ?? 0} itens batem com a tela, campo por campo
            </p>
            <ul className="conferencia">
              {leitura?.itens.map((c) => {
                const it = p.itens.find((x) => x.n === c.numero)!;
                return (
                  <li key={c.numero} className={item?.n === c.numero ? "sel" : ""}>
                    <div className="conf-topo">
                      <b>Item {c.numero}</b>
                      <span className="mudo pequeno">piso {real(it.piso)} · decremento {real(it.decremento)}</span>
                    </div>
                    <div className="conf-campos">
                      {(Object.keys(NOMES_CAMPO) as Campo[]).map((k) => (
                        <span key={k} className={`conf-campo ${c.diverge.includes(k) ? "diverge" : ""}`} title={c.fonte[k] === "dados" ? "Valor vindo dos dados que o portal manda à sala" : "O portal não mandou este campo; vale o que a tela mostra"}>
                          <Check size={12} aria-hidden="true" />
                          {NOMES_CAMPO[k]}
                          <em className={`fonte f-${c.fonte[k]}`}>{c.fonte[k]}</em>
                        </span>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mudo pequeno legenda-fonte">
              <em className="fonte f-dados">dados</em> veio do que o portal manda à sala · <em className="fonte f-tela">tela</em> o portal não mandou, vale a tela
            </p>
          </div>
        </section>
      </div>

      <div className="grade-sala">
        <section className="cartao cena-cartao" id="escada-item">
          <div className="cartao-titulo">
            <Eye size={17} aria-hidden="true" />
            <h2>Item {item?.n}: a escada de lances</h2>
          </div>
          <div className="cena-caixa">{item ? <SalaEscada foto={item.foto} nome={`Item ${item.n}`} placas={placas} /> : null}</div>
          <div className="legenda-escada">
            <span className="lg nosso">Nosso, confirmado</span>
            <span className="lg fantasma">Aguardando confirmação</span>
            <span className="lg recusado">Recusado</span>
            <span className="lg concorrente">Concorrente</span>
          </div>
          <div className="seletor-itens" role="tablist" aria-label="Item da escada">
            {p.itens.map((it) => (
              <button key={it.n} type="button" role="tab" aria-selected={item?.n === it.n} className={item?.n === it.n ? "ativo" : ""} onClick={() => setItemSel(it.n)}>
                Item {it.n}
              </button>
            ))}
          </div>
        </section>

        <section className="cartao" id="teste-portal">
          <div className="cartao-titulo">
            <FlaskConical size={17} aria-hidden="true" />
            <h2>Testar o portal</h2>
          </div>
          <p className="mudo pequeno">Escolha como o portal se comporta no próximo lance do robô nesta sala.</p>
          <div className="opcoes-resposta" role="radiogroup" aria-label="Próxima resposta do portal">
            {(Object.keys(ROTULO_RESPOSTA) as Resposta[]).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={proxima === k} className={`opcao ${proxima === k ? "ativa" : ""}`} data-modo={k} onClick={() => m.setProxima(p.id, k)} disabled={sala.fase === "encerrada"}>
                <b>{ROTULO_RESPOSTA[k]}</b>
                <span>{EXPLICA[k]}</span>
              </button>
            ))}
          </div>
          <p className="pequeno nota-teste">
            {proxima === "normal" ? "Sem teste armado: o portal responde normal." : `Armado para o próximo lance: ${ROTULO_RESPOSTA[proxima].toLowerCase()}.`}
          </p>
        </section>
      </div>

      <section className="cartao" id="lances-robo">
        <div className="cartao-titulo">
          <Bot size={17} aria-hidden="true" />
          <h2>Lances do robô nesta sala</h2>
          <label className="filtro-pequeno">
            <span className="sr">Filtrar por item</span>
            <select value={filtroItem} onChange={(ev) => setFiltroItem(Number(ev.target.value))}>
              <option value={0}>Todos os itens</option>
              {p.itens.map((it) => (
                <option key={it.n} value={it.n}>
                  Item {it.n}
                </option>
              ))}
            </select>
          </label>
        </div>
        {lista.length ? (
          <div className="tabela-rolagem">
            <table className="tabela tabela-lances">
              <thead>
                <tr>
                  <th>Hora</th>
                  <th>Item</th>
                  <th>Valor</th>
                  <th>Resposta do portal</th>
                  <th className="col-prova">Conferência</th>
                  <th className="col-estado">Estado</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((l) => (
                  <tr key={l.id} className={`linha-lance e-${l.conf?.estado ?? "caminho"}`}>
                    <td className="num">{hora(l.enviadoEm)}</td>
                    <td>{l.item}</td>
                    <td className="num forte">{real(l.valor)}</td>
                    <td className="pequeno">{l.conf?.estado === "recusado" ? l.conf.motivo : l.ms != null ? `respondeu em ${l.ms} ms` : l.conf ? "sem resposta em 4 s" : "aguardando…"}</td>
                    <td className="pequeno col-prova">
                      {l.conf?.estado === "aceito" ? (l.conf.prova === "resposta e sala" ? "resposta e sala concordam" : "achado na releitura da sala") : l.conf?.estado === "sem_resposta" ? (l.releitura ? "releitura: não está na sala" : "relendo a sala…") : l.conf?.estado === "recusado" ? "motivo do portal guardado" : "-"}
                    </td>
                    <td className="col-estado">
                      <Estado conf={l.conf} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Vazio titulo="Nenhum lance ainda" texto="O robô dá o primeiro lance quando um concorrente passar à frente em algum item." />
        )}
      </section>
    </div>
  );
}

export function SalaPadrao() {
  const { e } = useMotor();
  const router = useRouter();
  const alvo = e ? Object.values(e.salas).filter((s) => s.fase !== "encerrada").sort((a, b) => a.fimEm - b.fimEm)[0]?.pregaoId ?? Object.keys(e.salas)[0] : null;
  useEffect(() => {
    if (alvo) router.replace(`/sala/${alvo}`);
  }, [alvo, router]);
  if (e && !alvo) return <Vazio titulo="Nenhuma sala aberta" texto="Quando uma sessão começar, a sala aparece aqui." />;
  return <Esqueleto linhas={5} />;
}

