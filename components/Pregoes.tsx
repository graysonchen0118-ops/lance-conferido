"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDownUp, Bot, CalendarClock, LogIn, MessagesSquare, Pencil, Play, Plus, Search, Trash2 } from "lucide-react";
import { useMotor } from "@/lib/loja";
import { NOMES_STATUS } from "@/lib/consulta";
import { PRODUTOS } from "@/lib/mock/catalogo";
import type { Item, PortalId, Pregao, StatusPregao } from "@/lib/tipos";
import { centavos, data, espera, horaCurta, real, sem } from "@/lib/util";
import { Botao, Campo, Esqueleto, Foto, Janela, Paginas, Revela, Selo, Vazio } from "./ui";

const POR_PAGINA = 9;
const TONS: Record<StatusPregao, "ok" | "alerta" | "info" | "neutro"> = { em_disputa: "ok", em_analise: "alerta", agendado: "info", encerrado: "neutro" };

export default function Pregoes() {
  const { m, e } = useMotor();
  const [q, setQ] = useState("");
  const [portal, setPortal] = useState<"" | PortalId>("");
  const [status, setStatus] = useState<"" | StatusPregao>("");
  const [ordem, setOrdem] = useState<"proxima" | "recente">("proxima");
  const [pagina, setPagina] = useState(1);
  const [novo, setNovo] = useState(false);
  const [editando, setEditando] = useState<Pregao | null>(null);
  const [removendo, setRemovendo] = useState<Pregao | null>(null);

  const lista = useMemo(() => {
    if (!e) return [];
    const t = sem(q.trim());
    const peso: Record<StatusPregao, number> = { em_disputa: 0, agendado: 1, em_analise: 2, encerrado: 3 };
    return e.pregoes
      .filter((p) => (!portal || p.portal === portal) && (!status || p.status === status))
      .filter((p) => !t || sem(`${p.numero} ${p.orgao} ${p.objeto} ${p.uasg} ${p.itens.map((i) => i.descricao).join(" ")}`).includes(t))
      .sort((a, b) => (ordem === "proxima" ? peso[a.status] - peso[b.status] || Math.abs(a.sessao - e.agora) - Math.abs(b.sessao - e.agora) : b.sessao - a.sessao));
  }, [e, q, portal, status, ordem]);

  if (!e || !m) return <Esqueleto linhas={8} />;
  const total = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const pag = Math.min(pagina, total);
  const vis = lista.slice((pag - 1) * POR_PAGINA, pag * POR_PAGINA);
  const conta = (s: StatusPregao) => e.pregoes.filter((p) => p.status === s).length;

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Tela de propostas</h1>
          <p className="mudo">Os pregões em que a empresa já enviou proposta, nos dois portais. Daqui o robô acha cada um e entra na sala.</p>
        </div>
        <button type="button" className="btn btn-primario" id="novo-pregao" onClick={() => setNovo(true)}>
          <Plus size={16} aria-hidden="true" /> Acompanhar pregão
        </button>
      </header>

      <div className="barra-filtros">
        <label className="busca">
          <Search size={16} aria-hidden="true" />
          <span className="sr">Buscar</span>
          <input
            value={q}
            onChange={(ev) => {
              setQ(ev.target.value);
              setPagina(1);
            }}
            placeholder="Número, órgão, UASG ou item"
            type="search"
          />
        </label>
        <div className="chips" role="group" aria-label="Situação">
          {(["", "em_disputa", "agendado", "em_analise", "encerrado"] as const).map((s) => (
            <button
              key={s || "todos"}
              type="button"
              className={`chip ${status === s ? "ativo" : ""}`}
              aria-pressed={status === s}
              onClick={() => {
                setStatus(s);
                setPagina(1);
              }}
            >
              {s ? NOMES_STATUS[s] : "Todos"} <em>{s ? conta(s) : e.pregoes.length}</em>
            </button>
          ))}
        </div>
        <div className="filtros-dir">
          <select value={portal} onChange={(ev) => setPortal(ev.target.value as "" | PortalId)} aria-label="Portal">
            <option value="">Os dois portais</option>
            <option value="A">Portal A</option>
            <option value="B">Portal B</option>
          </select>
          <button type="button" className="btn btn-fantasma btn-p" onClick={() => setOrdem(ordem === "proxima" ? "recente" : "proxima")}>
            <ArrowDownUp size={14} aria-hidden="true" /> {ordem === "proxima" ? "Mais urgentes" : "Mais recentes"}
          </button>
        </div>
      </div>

      {vis.length ? (
        <div className="lista-pregoes" id="lista-pregoes">
          {vis.map((p, i) => (
            <Revela key={p.id} atraso={i * 40}>
              <article className={`pregao ${p.novo ? "novo" : ""}`} data-pregao={p.numero}>
                <Foto k={p.itens[0].foto} w={200} h={200} alt={p.itens[0].descricao} className="pregao-foto" />
                <div className="pregao-info">
                  <div className="linha-entre">
                    <h3>
                      Pregão {p.numero} <span className="mudo">· Portal {p.portal}</span>
                    </h3>
                    <Selo tom={TONS[p.status]} icone={p.status !== "encerrado"}>
                      {NOMES_STATUS[p.status]}
                    </Selo>
                  </div>
                  <p className="pregao-orgao">{p.orgao}</p>
                  <p className="mudo pequeno">
                    {p.objeto} · {p.itens.length} {p.itens.length === 1 ? "item" : "itens"}
                  </p>
                  <div className="pregao-meta">
                    <span>
                      <CalendarClock size={14} aria-hidden="true" /> {data(p.sessao)} às {horaCurta(p.sessao)}
                    </span>
                    <span className={p.robo ? "on" : "off"}>
                      <Bot size={14} aria-hidden="true" /> {p.robo ? "robô dá lances" : "robô só observa"}
                    </span>
                    <span className={p.chat ? "on" : "off"}>
                      <MessagesSquare size={14} aria-hidden="true" /> {p.chat ? "chat acompanhado" : "chat fora"}
                    </span>
                  </div>
                </div>
                <div className="pregao-acoes">
                  {p.status === "em_disputa" ? (
                    <Link href={`/sala/${p.id}?entrar=1`} className="btn btn-primario btn-p">
                      <LogIn size={15} aria-hidden="true" /> Entrar na sala
                    </Link>
                  ) : p.status === "agendado" ? (
                    <Botao
                      className="btn-fantasma btn-p"
                      title="Simula o pregoeiro abrindo a sessão agora"
                      aoFazer={async () => {
                        await espera(650);
                        m.abreSessao(p.id, Date.now());
                        m.aviso("ok", `Sessão do ${p.numero} aberta. O robô já pode entrar na sala.`);
                      }}
                    >
                      <Play size={14} aria-hidden="true" /> Abrir sessão
                    </Botao>
                  ) : (
                    <Link href="/chat" className="btn btn-fantasma btn-p">
                      <MessagesSquare size={14} aria-hidden="true" /> Ver chat
                    </Link>
                  )}
                  <div className="acoes-icone">
                    <button type="button" className="btn-icone" aria-label={`Editar pregão ${p.numero}`} onClick={() => setEditando(p)}>
                      <Pencil size={16} />
                    </button>
                    <button type="button" className="btn-icone perigo" aria-label={`Parar de acompanhar ${p.numero}`} onClick={() => setRemovendo(p)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </article>
            </Revela>
          ))}
        </div>
      ) : (
        <Vazio titulo="Nenhum pregão com esse filtro" texto="Tente outro número, outro órgão ou limpe a busca.">
          <button
            type="button"
            className="btn btn-fantasma"
            onClick={() => {
              setQ("");
              setStatus("");
              setPortal("");
            }}
          >
            Limpar filtros
          </button>
        </Vazio>
      )}
      <Paginas pagina={pag} total={total} aoIr={setPagina} />

      <Janela aberta={novo} titulo="Acompanhar pregão" aoFechar={() => setNovo(false)} largura={620}>
        {novo ? (
          <FormPregao
            aoSalvar={async (d) => {
              await espera(700);
              m.criaPregao(d);
              setNovo(false);
              setStatus("");
              setQ("");
              setPagina(1);
            }}
            aoCancelar={() => setNovo(false)}
          />
        ) : null}
      </Janela>
      <Janela aberta={!!editando} titulo={editando ? `Pregão ${editando.numero}` : ""} aoFechar={() => setEditando(null)} largura={620}>
        {editando ? (
          <FormPregao
            inicial={editando}
            aoSalvar={async (d) => {
              await espera(600);
              m.editaPregao(editando.id, d);
              setEditando(null);
            }}
            aoCancelar={() => setEditando(null)}
          />
        ) : null}
      </Janela>
      <Janela aberta={!!removendo} titulo="Parar de acompanhar" aoFechar={() => setRemovendo(null)} largura={460}>
        {removendo ? (
          <div className="confirma">
            <p>
              O robô deixa de entrar na sala e de ler o chat do pregão <b>{removendo.numero}</b>. O registro do que já foi feito continua guardado.
            </p>
            <div className="janela-pe">
              <button type="button" className="btn btn-fantasma" onClick={() => setRemovendo(null)}>
                Cancelar
              </button>
              <Botao
                className="btn-perigo"
                aoFazer={async () => {
                  await espera(550);
                  m.removePregao(removendo.id);
                  setRemovendo(null);
                }}
              >
                Parar de acompanhar
              </Botao>
            </div>
          </div>
        ) : null}
      </Janela>
    </div>
  );
}

type Dados = Omit<Pregao, "id" | "status" | "robo" | "chat" | "novo">;

function FormPregao({ inicial, aoSalvar, aoCancelar }: { inicial?: Pregao; aoSalvar: (d: Dados & Partial<Pregao>) => Promise<void>; aoCancelar: () => void }) {
  const hoje = new Date(Date.now() + 86400000);
  const [numero, setNumero] = useState(inicial?.numero ?? "");
  const [portal, setPortal] = useState<PortalId>(inicial?.portal ?? "A");
  const [orgao, setOrgao] = useState(inicial?.orgao ?? "");
  const [uasg, setUasg] = useState(inicial?.uasg ?? "");
  const [quando, setQuando] = useState(() => {
    const d = new Date(inicial?.sessao ?? hoje.setHours(9, 0, 0, 0));
    const z = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`;
  });
  const [produto, setProduto] = useState(inicial?.itens[0]?.foto ?? "luvas");
  const [itens, setItens] = useState<Item[]>(inicial?.itens ?? []);
  const [robo, setRobo] = useState(inicial?.robo ?? true);
  const [chat, setChat] = useState(inicial?.chat ?? true);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);

  const limpa = (k: string) => setErros((x) => {
    const { [k]: _, ...resto } = x;
    return resto;
  });

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const er: Record<string, string> = {};
    if (!/^\d{1,5}\/20\d\d$/.test(numero.trim())) er.numero = "Use o formato do portal, como 058/2026.";
    if (orgao.trim().length < 4) er.orgao = "Informe o órgão comprador.";
    if (uasg && !/^\d{6}$/.test(uasg)) er.uasg = "A UASG tem 6 dígitos.";
    const lista = inicial ? itens : itens.length ? itens : novoItem(produto);
    if (inicial && itens.some((i) => !(i.piso > 0) || i.piso > i.estimado)) er.piso = "O piso de cada item fica entre zero e o valor estimado.";
    setErros(er);
    if (Object.keys(er).length) return;
    setSalvando(true);
    const pr = PRODUTOS.find((p) => p.chave === lista[0].foto);
    await aoSalvar({ numero: numero.trim(), portal, orgao: orgao.trim(), uasg: uasg || String(900000 + Math.floor(Math.random() * 90000)), objeto: inicial?.objeto ?? `Aquisição de ${pr?.objeto ?? "material"}`, sessao: new Date(quando).getTime(), itens: lista, ...(inicial ? { robo, chat } : {}) });
  };

  return (
    <form onSubmit={enviar} className="form" noValidate>
      <div className="form-grade">
        <Campo rotulo="Número do pregão" erro={erros.numero}>
          {(id, d) => <input id={id} aria-describedby={d} value={numero} onChange={(ev) => { setNumero(ev.target.value); limpa("numero"); }} placeholder="058/2026" disabled={!!inicial} />}
        </Campo>
        <Campo rotulo="Portal">
          {(id) => (
            <select id={id} value={portal} onChange={(ev) => setPortal(ev.target.value as PortalId)} disabled={!!inicial}>
              <option value="A">Portal A</option>
              <option value="B">Portal B</option>
            </select>
          )}
        </Campo>
        <Campo rotulo="Órgão" erro={erros.orgao}>
          {(id, d) => <input id={id} aria-describedby={d} value={orgao} onChange={(ev) => { setOrgao(ev.target.value); limpa("orgao"); }} placeholder="Secretaria Municipal de Saúde" />}
        </Campo>
        <Campo rotulo="UASG" erro={erros.uasg} ajuda="Opcional">
          {(id, d) => <input id={id} aria-describedby={d} value={uasg} inputMode="numeric" onChange={(ev) => { setUasg(ev.target.value.replace(/\D/g, "").slice(0, 6)); limpa("uasg"); }} placeholder="925871" />}
        </Campo>
        <Campo rotulo="Sessão pública">
          {(id) => <input id={id} type="datetime-local" value={quando} onChange={(ev) => setQuando(ev.target.value)} />}
        </Campo>
        {!inicial ? (
          <Campo rotulo="Primeiro item" ajuda="O piso começa em 82% do estimado; ajuste depois.">
            {(id, d) => (
              <select id={id} aria-describedby={d} value={produto} onChange={(ev) => setProduto(ev.target.value)}>
                {PRODUTOS.map((p) => (
                  <option key={p.chave} value={p.chave}>
                    {p.descricao}
                  </option>
                ))}
              </select>
            )}
          </Campo>
        ) : null}
      </div>
      {inicial ? (
        <>
          <div className="itens-edita">
            <p className="rotulo-sec">Piso por item (o robô nunca dá lance abaixo dele)</p>
            {itens.map((it, k) => (
              <label key={it.n} className="item-edita">
                <span>
                  <b>Item {it.n}</b> {it.descricao}
                  <small> · estimado {real(it.estimado)}</small>
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={it.piso}
                  aria-label={`Piso do item ${it.n}`}
                  onChange={(ev) => {
                    const v = Number(ev.target.value);
                    setItens(itens.map((x, j) => (j === k ? { ...x, piso: v } : x)));
                    limpa("piso");
                  }}
                />
              </label>
            ))}
            {erros.piso ? <p className="campo-erro" role="alert">{erros.piso}</p> : null}
          </div>
          <div className="alternas">
            <label className="alterna">
              <input type="checkbox" checked={robo} onChange={(ev) => setRobo(ev.target.checked)} /> Robô dá lances neste pregão
            </label>
            <label className="alterna">
              <input type="checkbox" checked={chat} onChange={(ev) => setChat(ev.target.checked)} /> Acompanhar o chat do pregoeiro
            </label>
          </div>
        </>
      ) : null}
      <div className="janela-pe">
        <button type="button" className="btn btn-fantasma" onClick={aoCancelar}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primario" disabled={salvando} aria-busy={salvando}>
          {salvando ? "Salvando…" : inicial ? "Salvar" : "Acompanhar"}
        </button>
      </div>
    </form>
  );
}

function novoItem(chave: string): Item[] {
  const pr = PRODUTOS.find((p) => p.chave === chave)!;
  return [{ n: 1, descricao: pr.descricao, unidade: pr.unidade, qtd: Math.round((pr.qtd[0] + pr.qtd[1]) / 20) * 10, estimado: pr.estimado, piso: centavos(pr.estimado * 0.82), decremento: pr.decremento, foto: pr.chave }];
}
