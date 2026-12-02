"use client";

import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { useMotor } from "@/lib/loja";
import { NOMES_TIPO } from "@/lib/consulta";
import type { TipoAcao, Tom } from "@/lib/tipos";
import { data, hora, sem } from "@/lib/util";
import { Botao, Esqueleto, IconeTom, Paginas, Vazio } from "./ui";

const POR_PAGINA = 14;

export default function Registro() {
  const { m, e } = useMotor();
  const [q, setQ] = useState("");
  const [tipo, setTipo] = useState<"" | TipoAcao>("");
  const [tom, setTom] = useState<"" | Tom>("");
  const [pregao, setPregao] = useState("");
  const [pagina, setPagina] = useState(1);

  const lista = useMemo(() => {
    if (!e) return [];
    const t = sem(q.trim());
    return e.acoes
      .filter((a) => (!tipo || a.tipo === tipo) && (!tom || (a.tom ?? "info") === tom) && (!pregao || a.pregaoId === pregao))
      .filter((a) => !t || sem(a.texto).includes(t))
      .slice()
      .reverse();
  }, [e, q, tipo, tom, pregao]);

  if (!e || !m) return <Esqueleto linhas={10} />;
  const total = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const pag = Math.min(pagina, total);
  const vis = lista.slice((pag - 1) * POR_PAGINA, pag * POR_PAGINA);
  const numero = (id: string) => e.pregoes.find((p) => p.id === id)?.numero ?? "removido";
  const com = (f: () => void) => {
    f();
    setPagina(1);
  };

  const exporta = async () => {
    await new Promise((r) => setTimeout(r, 500));
    const linhas = [["data", "hora", "pregao", "tipo", "item", "detalhe"], ...lista.map((a) => [data(a.em), hora(a.em), numero(a.pregaoId), NOMES_TIPO[a.tipo], a.item ? String(a.item) : "", a.texto])];
    const csv = linhas.map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `registro-robo-${new Date(e.agora).toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    m.aviso("ok", `${lista.length} linhas exportadas.`);
  };

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Registro de cada ação</h1>
          <p className="mudo">O que o robô viu, enviou e recebeu, na ordem em que aconteceu. É daqui que sai a conferência de cada marco.</p>
        </div>
        <Botao className="btn-fantasma" aoFazer={exporta}>
          <Download size={16} aria-hidden="true" /> Exportar CSV
        </Botao>
      </header>

      <div className="barra-filtros">
        <label className="busca">
          <Search size={16} aria-hidden="true" />
          <span className="sr">Buscar no registro</span>
          <input type="search" value={q} onChange={(ev) => com(() => setQ(ev.target.value))} placeholder="Buscar valor, item ou motivo" />
        </label>
        <div className="chips" role="group" aria-label="Tipo de ação">
          {(["", "entrou", "leu", "enviou", "resposta", "releu", "chat"] as const).map((t) => (
            <button key={t || "todos"} type="button" className={`chip ${tipo === t ? "ativo" : ""}`} aria-pressed={tipo === t} onClick={() => com(() => setTipo(t))}>
              {t ? NOMES_TIPO[t] : "Tudo"}
            </button>
          ))}
        </div>
        <div className="filtros-dir">
          <select value={tom} onChange={(ev) => com(() => setTom(ev.target.value as "" | Tom))} aria-label="Resultado">
            <option value="">Qualquer resultado</option>
            <option value="ok">Aceitos</option>
            <option value="alerta">Atenção</option>
            <option value="erro">Recusas</option>
            <option value="info">Informação</option>
          </select>
          <select value={pregao} onChange={(ev) => com(() => setPregao(ev.target.value))} aria-label="Pregão">
            <option value="">Todos os pregões</option>
            {e.pregoes
              .filter((p) => e.acoes.some((a) => a.pregaoId === p.id))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.numero} · Portal {p.portal}
                </option>
              ))}
          </select>
        </div>
      </div>

      <p className="mudo pequeno contagem">{lista.length} ações</p>
      {vis.length ? (
        <div className="cartao sem-pad">
          <div className="tabela-rolagem">
            <table className="tabela tabela-registro" id="tabela-registro">
              <thead>
                <tr>
                  <th>Quando</th>
                  <th>Pregão</th>
                  <th>Tipo</th>
                  <th>Item</th>
                  <th>O que aconteceu</th>
                </tr>
              </thead>
              <tbody>
                {vis.map((a) => (
                  <tr key={a.id} className={`t-${a.tom ?? "info"}`}>
                    <td className="num">
                      {data(a.em).slice(0, 5)} {hora(a.em)}
                    </td>
                    <td className="num">{numero(a.pregaoId)}</td>
                    <td>
                      <span className="tipo">
                        <IconeTom tom={a.tom ?? "info"} size={14} />
                        {NOMES_TIPO[a.tipo]}
                      </span>
                    </td>
                    <td>{a.item ?? "-"}</td>
                    <td className="texto">{a.texto}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <Vazio titulo="Nada com esse filtro" texto="Troque o tipo, o resultado ou a busca." />
      )}
      <Paginas pagina={pag} total={total} aoIr={setPagina} />
    </div>
  );
}
