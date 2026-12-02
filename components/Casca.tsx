"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Activity, Bot, ClipboardList, Gavel, LayoutDashboard, ListChecks, Menu, MessagesSquare, Pause, Play, X } from "lucide-react";
import { useMotor } from "@/lib/loja";
import { hora } from "@/lib/util";

const NAV = [
  { href: "/", rotulo: "Início", icone: LayoutDashboard },
  { href: "/pregoes", rotulo: "Tela de propostas", icone: ClipboardList },
  { href: "/sala", rotulo: "Sala ao vivo", icone: Gavel },
  { href: "/chat", rotulo: "Chat do pregoeiro", icone: MessagesSquare },
  { href: "/registro", rotulo: "Registro", icone: Activity },
  { href: "/marcos", rotulo: "Marcos", icone: ListChecks },
];

export default function Casca({ children }: { children: React.ReactNode }) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);
  const { m, e } = useMotor();
  useEffect(() => setAberto(false), [caminho]);
  const ativo = (h: string) => (h === "/" ? caminho === "/" : caminho.startsWith(h));
  const salas = e ? Object.values(e.salas).filter((s) => s.fase !== "encerrada").length : 0;
  const chats = e ? e.pregoes.filter((p) => p.chat).length : 0;
  return (
    <div className="app">
      <aside className={`lateral ${aberto ? "aberta" : ""}`} aria-label="Menu principal">
        <Link href="/" className="marca">
          <span className="marca-icone" aria-hidden="true">
            <Gavel size={18} strokeWidth={2.4} />
          </span>
          <span>
            Lance <b>Conferido</b>
          </span>
        </Link>
        <button type="button" className="btn-icone fecha-menu" aria-label="Fechar menu" onClick={() => setAberto(false)}>
          <X size={18} />
        </button>
        <nav className="nav">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`nav-item ${ativo(n.href) ? "ativo" : ""}`} aria-current={ativo(n.href) ? "page" : undefined}>
              <n.icone size={18} aria-hidden="true" />
              {n.rotulo}
            </Link>
          ))}
        </nav>
        <div className={`robo-card ${e && !e.roboLigado ? "pausado" : ""}`} id="robo-card">
          <div className="robo-topo">
            <span className="robo-luz" aria-hidden="true" />
            <Bot size={18} aria-hidden="true" />
            <b>{!e ? "Robô" : e.roboLigado ? "Robô ligado" : "Robô em pausa"}</b>
          </div>
          <p>
            {salas} {salas === 1 ? "sala" : "salas"} em disputa · {chats} chats
          </p>
          <button type="button" className="btn btn-fantasma btn-p" disabled={!m} onClick={() => m?.alternaRoboGeral()}>
            {e && !e.roboLigado ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            {e && !e.roboLigado ? "Ligar lances" : "Pausar lances"}
          </button>
        </div>
      </aside>
      <div className={`scrim ${aberto ? "show" : ""}`} onClick={() => setAberto(false)} aria-hidden="true" />
      <div className="principal">
        <header className="topo">
          <button type="button" className="btn-icone abre-menu" aria-label="Abrir menu" onClick={() => setAberto(true)}>
            <Menu size={20} />
          </button>
          <span className="topo-portais">
            <span className="ponto-vivo" aria-hidden="true" />
            Portal A e Portal B · mesmo sistema
          </span>
          <span className="topo-relogio" title="Horário de Brasília">
            {e ? hora(e.agora) : "--:--:--"} <small>Brasília</small>
          </span>
        </header>
        <main className="main">{children}</main>
        <footer className="rodape">
          <span>Lance Conferido · 2026</span>
          <span>Fotos: Unsplash</span>
        </footer>
      </div>
    </div>
  );
}
