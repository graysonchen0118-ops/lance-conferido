"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { amortece, monta } from "./kit";
import { criaEscada, type TipoPlaca } from "./escada";
import { carregaFoto, luzes, ponteiro } from "./luzes";
import { urlFoto } from "@/lib/fotos";

export interface PlacaSala {
  id: string;
  texto: string;
  tipo: TipoPlaca | "sumiu";
}

type Escada = ReturnType<typeof criaEscada>;

/** A escada de um item da sala, alimentada pelos lances reais da simulação. */
export default function SalaCena({ foto, nome, placas }: { foto: string; nome: string; placas: PlacaSala[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const esc = useRef<Escada | null>(null);
  const vistos = useRef(new Map<string, string>());
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const p = monta(el, { ambiente: 0.55 });
    if (!p) return;
    luzes(p);
    const tex = carregaFoto(urlFoto(foto, 480, 250), () => undefined);
    const e = criaEscada(p, { colunas: 1, fotos: [tex], nomes: [nome] });
    esc.current = e;
    vistos.current = new Map();
    const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    const ajusta = (w: number, h: number) => {
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    };
    const m0 = p.medida();
    ajusta(m0.w, m0.h);
    p.aoMudar(ajusta);
    const pt = ponteiro();
    let cx = 0;
    let alvo = 0.8;
    p.laco((dt, t) => {
      e.passo(dt, t);
      cx = amortece(cx, pt.v.x, 2.5, dt);
      alvo = amortece(alvo, Math.max(0.45, e.topo(0) * 0.5 + 0.1), 2, dt);
      const ang = 0.38 + (p.reduce ? 0 : Math.sin(t * 0.25) * 0.08) + cx * 0.1;
      cam.position.set(Math.sin(ang) * 5.3, alvo + 1.7, Math.cos(ang) * 5.3);
      cam.lookAt(0, alvo, 0);
      p.renderer.render(p.scene, cam);
    });
    return () => {
      pt.solta();
      e.limpa();
      esc.current = null;
      tex.dispose();
      p.libera();
    };
  }, [foto, nome]);

  useEffect(() => {
    const e = esc.current;
    if (!e) return;
    for (const pl of placas) {
      const antes = vistos.current.get(pl.id);
      if (pl.tipo === "sumiu") {
        if (antes && antes !== "sumiu") e.some(0, pl.id);
      } else if (!antes) e.adiciona(0, pl.id, pl.texto, pl.tipo);
      else if (antes !== pl.tipo) e.muda(0, pl.id, pl.tipo, pl.texto);
      if (pl.tipo === "nosso" && antes && antes !== "nosso") e.acende(0);
      vistos.current.set(pl.id, pl.tipo);
    }
  });

  return <div ref={ref} className="tela3d sala3d" aria-hidden="true" />;
}
