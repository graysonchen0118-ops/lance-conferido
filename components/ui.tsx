"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, CircleX, Info, LoaderCircle, X } from "lucide-react";
import { useMotor } from "@/lib/loja";
import { urlFoto } from "@/lib/fotos";
import type { Tom } from "@/lib/tipos";

export function IconeTom({ tom, size = 16 }: { tom: Tom; size?: number }) {
  if (tom === "ok") return <CheckCircle2 size={size} aria-hidden="true" />;
  if (tom === "alerta") return <AlertTriangle size={size} aria-hidden="true" />;
  if (tom === "erro") return <CircleX size={size} aria-hidden="true" />;
  return <Info size={size} aria-hidden="true" />;
}

export function Selo({ tom = "info", children, icone = true, className = "" }: { tom?: Tom | "neutro"; children: React.ReactNode; icone?: boolean; className?: string }) {
  return (
    <span className={`selo s-${tom} ${className}`}>
      {icone && tom !== "neutro" ? <IconeTom tom={tom} size={13} /> : null}
      {children}
    </span>
  );
}

export function Toasts() {
  const { m } = useMotor();
  if (!m) return null;
  return (
    <div className="toasts" aria-live="polite">
      {m.toasts.map((t) => (
        <div key={t.id} className={`toast t-${t.tom}`} role="status">
          <IconeTom tom={t.tom} size={18} />
          <span>{t.texto}</span>
          <button type="button" aria-label="Fechar aviso" onClick={() => m.fechaAviso(t.id)}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function Skel({ w = "100%", h = 14, r = 8 }: { w?: string | number; h?: number; r?: number }) {
  return <span className="skel" style={{ width: w, height: h, borderRadius: r }} />;
}

export function Esqueleto({ linhas = 6 }: { linhas?: number }) {
  return (
    <div className="esqueleto" aria-busy="true" aria-label="Carregando">
      <Skel h={34} w="42%" />
      <div className="esq-grade">
        {Array.from({ length: 4 }, (_, i) => (
          <Skel key={i} h={92} r={16} />
        ))}
      </div>
      {Array.from({ length: linhas }, (_, i) => (
        <Skel key={i} h={46} r={12} />
      ))}
    </div>
  );
}

/** Botão que mostra a própria espera até a ação terminar. */
export function Botao({ aoFazer, children, className = "", disabled, title, type = "button", id }: { aoFazer?: () => void | Promise<void>; children: React.ReactNode; className?: string; disabled?: boolean; title?: string; type?: "button" | "submit"; id?: string }) {
  const [ocupado, setOcupado] = useState(false);
  const vivo = useRef(true);
  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);
  return (
    <button
      id={id}
      type={type}
      title={title}
      className={`btn ${className}`}
      disabled={disabled || ocupado}
      aria-busy={ocupado}
      onClick={async () => {
        if (!aoFazer) return;
        setOcupado(true);
        try {
          await aoFazer();
        } finally {
          if (vivo.current) setOcupado(false);
        }
      }}
    >
      {ocupado ? <LoaderCircle size={16} className="gira" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

/** Janela montada no body: nunca fica presa embaixo do cabeçalho. */
export function Janela({ aberta, titulo, aoFechar, children, largura = 600 }: { aberta: boolean; titulo: string; aoFechar: () => void; children: React.ReactNode; largura?: number }) {
  const [pronta, setPronta] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const fechar = useRef(aoFechar);
  useEffect(() => {
    fechar.current = aoFechar;
  });
  useEffect(() => setPronta(true), []);
  useEffect(() => {
    if (!aberta) return;
    const antes = document.activeElement as HTMLElement | null;
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && fechar.current();
    window.addEventListener("keydown", esc);
    caixa.current?.focus();
    return () => {
      window.removeEventListener("keydown", esc);
      antes?.focus?.();
    };
  }, [aberta]);
  if (!pronta || !aberta) return null;
  return createPortal(
    <div className="janela-fundo" onMouseDown={(ev) => ev.target === ev.currentTarget && aoFechar()}>
      <div ref={caixa} tabIndex={-1} className="janela" role="dialog" aria-modal="true" aria-label={titulo} style={{ maxWidth: largura }}>
        <div className="janela-topo">
          <h3>{titulo}</h3>
          <button type="button" className="btn-icone" aria-label="Fechar" onClick={aoFechar}>
            <X size={18} />
          </button>
        </div>
        <div className="janela-corpo">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Campo({ rotulo, erro, ajuda, children }: { rotulo: string; erro?: string; ajuda?: string; children: (id: string, descreve: string | undefined) => React.ReactNode }) {
  const id = useId();
  const d = erro || ajuda ? `${id}-d` : undefined;
  return (
    <div className={`campo ${erro ? "com-erro" : ""}`}>
      <label htmlFor={id}>{rotulo}</label>
      {children(id, d)}
      {erro ? (
        <p id={d} className="campo-erro" role="alert">
          {erro}
        </p>
      ) : ajuda ? (
        <p id={d} className="campo-ajuda">
          {ajuda}
        </p>
      ) : null}
    </div>
  );
}

export function Foto({ k, w, h, className = "", prioridade = false, alt }: { k: string; w: number; h: number; className?: string; prioridade?: boolean; alt: string }) {
  return (
    <img
      src={urlFoto(k, w, h)}
      srcSet={`${urlFoto(k, Math.round(w / 2), Math.round(h / 2))} ${Math.round(w / 2)}w, ${urlFoto(k, w, h)} ${w}w`}
      sizes={`(max-width: 700px) 100vw, ${Math.round(w * 0.6)}px`}
      width={w}
      height={h}
      alt={alt}
      loading={prioridade ? "eager" : "lazy"}
      decoding="async"
      className={`foto ${className}`}
    />
  );
}

/** Inclina em perspectiva com o ponteiro, e a luz acompanha. */
export function Inclina({ children, className = "", max = 5, id }: { children: React.ReactNode; className?: string; max?: number; id?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      id={id}
      className={`inclina ${className}`}
      onPointerMove={(ev) => {
        const el = ref.current;
        if (!el || ev.pointerType === "touch") return;
        const r = el.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width - 0.5;
        const y = (ev.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateY(${x * max}deg) rotateX(${-y * max}deg) translateY(-3px)`;
        el.style.setProperty("--lx", `${(x + 0.5) * 100}%`);
        el.style.setProperty("--ly", `${(y + 0.5) * 100}%`);
      }}
      onPointerLeave={() => {
        if (ref.current) ref.current.style.transform = "";
      }}
    >
      {children}
    </div>
  );
}

export function Revela({ children, className = "", atraso = 0, id }: { children: React.ReactNode; className?: string; atraso?: number; id?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es[0]?.isIntersecting) {
          setVisto(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} id={id} className={`revela ${visto ? "visto" : ""} ${className}`} style={{ transitionDelay: `${atraso}ms` }}>
      {children}
    </div>
  );
}

export function Vazio({ titulo, texto, children }: { titulo: string; texto: string; children?: React.ReactNode }) {
  return (
    <div className="vazio">
      <b>{titulo}</b>
      <p>{texto}</p>
      {children}
    </div>
  );
}

export function Paginas({ pagina, total, aoIr }: { pagina: number; total: number; aoIr: (n: number) => void }) {
  if (total <= 1) return null;
  return (
    <nav className="paginas" aria-label="Páginas">
      <button type="button" className="btn-icone" aria-label="Página anterior" disabled={pagina === 1} onClick={() => aoIr(pagina - 1)}>
        <ChevronLeft size={18} />
      </button>
      <span>
        Página {pagina} de {total}
      </span>
      <button type="button" className="btn-icone" aria-label="Próxima página" disabled={pagina === total} onClick={() => aoIr(pagina + 1)}>
        <ChevronRight size={18} />
      </button>
    </nav>
  );
}

export function Estado({ conf }: { conf: { estado: string } | null }) {
  if (!conf) return <Selo tom="neutro" icone={false} className="selo-enviando"><LoaderCircle size={12} className="gira" aria-hidden="true" /> Aguardando portal</Selo>;
  if (conf.estado === "aceito") return <Selo tom="ok">Aceito</Selo>;
  if (conf.estado === "recusado") return <Selo tom="erro">Recusado</Selo>;
  return <Selo tom="alerta">Sem resposta</Selo>;
}
