"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { amortece, monta } from "./kit";
import { criaEscada, textoLance } from "./escada";
import { carregaFoto, luzes, ponteiro } from "./luzes";
import { urlFoto } from "@/lib/fotos";

// Hero: três itens de um pregão de saúde, com os lances pousando um sobre o outro.
const ITENS = [
  { foto: "luvas", nome: "Item 1 · Luvas", valor: 27.4, dec: 0.05 },
  { foto: "seringas", nome: "Item 2 · Seringas", valor: 0.49, dec: 0.01 },
  { foto: "papel", nome: "Item 3 · Papel A4", valor: 23.8, dec: 0.05 },
];

export default function EscadaCena() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const p = monta(el, { ambiente: 0.55 });
    if (!p) return;
    luzes(p);
    const fotos = ITENS.map((i) => carregaFoto(urlFoto(i.foto, 480, 250), () => undefined));
    const esc = criaEscada(p, { colunas: 3, fotos, nomes: ITENS.map((i) => i.nome) });
    const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    const ajusta = (w: number, h: number) => {
      cam.aspect = w / h;
      if (w > 900) cam.setViewOffset(w, h, -w * 0.3, 0, w, h);
      else cam.clearViewOffset();
      cam.updateProjectionMatrix();
    };
    const m0 = p.medida();
    ajusta(m0.w, m0.h);
    p.aoMudar(ajusta);
    const pt = ponteiro();
    const valores = ITENS.map((i) => i.valor);
    let seq = 0;
    // começa com alguns lances já na mesa
    ITENS.forEach((it, c) => {
      for (let k = 0; k < 4; k++) {
        valores[c] = Math.round((valores[c] - it.dec) * 100) / 100;
        esc.adiciona(c, `i${seq++}`, textoLance(valores[c], k === 3 ? "Nós" : `Forn. ${2 + ((k * 3 + c) % 7)}`), k === 3 ? "nosso" : "concorrente");
      }
    });
    let proximo = 1.2;
    let fase = 0;
    let col = 0;
    let fantasma: { col: number; id: string; ate: number } | null = null;
    let cx = 0;
    let cy = 0;
    p.laco((dt, t) => {
      if (!p.reduce) {
        proximo -= dt;
        if (fantasma && t > fantasma.ate) {
          esc.muda(fantasma.col, fantasma.id, "nosso");
          fantasma = null;
        }
        if (proximo <= 0) {
          if (fase === 0) {
            col = Math.floor(Math.random() * 3);
            valores[col] = Math.round((valores[col] - ITENS[col].dec) * 100) / 100;
            esc.adiciona(col, `i${seq++}`, textoLance(valores[col], `Forn. ${2 + Math.floor(Math.random() * 8)}`), "concorrente");
            fase = 1;
            proximo = 1.1;
          } else {
            const sorte = Math.random();
            const v = Math.round((valores[col] - ITENS[col].dec) * 100) / 100;
            const id = `i${seq++}`;
            if (sorte < 0.18) {
              esc.adiciona(col, id, textoLance(v, "Nós"), "recusado");
            } else if (sorte < 0.38 && !fantasma) {
              valores[col] = v;
              esc.adiciona(col, id, textoLance(v, "Nós"), "fantasma");
              fantasma = { col, id, ate: t + 1.9 };
            } else {
              valores[col] = v;
              esc.adiciona(col, id, textoLance(v, "Nós"), "nosso");
              esc.acende(col);
            }
            fase = 0;
            proximo = 1.5 + Math.random() * 0.9;
          }
        }
      }
      esc.passo(dt, t);
      cx = amortece(cx, pt.v.x, 2.5, dt);
      cy = amortece(cy, pt.v.y, 2.5, dt);
      const giro = p.reduce ? 0 : Math.sin(t * 0.18) * 0.12;
      const raio = p.pequeno ? 11.5 : 11.8;
      const ang = 0.5 + giro + cx * 0.12;
      cam.position.set(Math.sin(ang) * raio, 3.4 - cy * 0.5, Math.cos(ang) * raio);
      cam.lookAt(0, 1.1, 0);
      p.renderer.render(p.scene, cam);
    });
    return () => {
      pt.solta();
      esc.limpa();
      fotos.forEach((f) => f.dispose());
      p.libera();
    };
  }, []);
  return <div ref={ref} className="tela3d escada3d" aria-hidden="true" />;
}
