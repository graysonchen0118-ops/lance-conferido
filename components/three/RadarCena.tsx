"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { amortece, color, monta, rotulo, sombra } from "./kit";
import { luzes, ponteiro } from "./luzes";

export interface PontoRadar {
  id: string;
  numero: string;
  lidoEm: number;
  pendentes: number;
}

/** Radar do chat: um disco com um marcador por pregão; cada leitura acende o marcador. */
export default function RadarCena({ pontos, selecionado }: { pontos: PontoRadar[]; selecionado: string | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const dados = useRef({ pontos, selecionado });
  dados.current = { pontos, selecionado };
  const chave = pontos.map((p) => p.id).join(",");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const p = monta(el, { ambiente: 0.5 });
    if (!p) return;
    luzes(p);
    const acento = color("--acento", "#7c7bff");
    const acento2 = color("--acento-2", "#45d0e6");
    const ok = color("--ok", "#34d399");
    const raiz = new THREE.Group();
    p.scene.add(raiz);
    const disco = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.3, 0.2, 64), p.mat("#121a2e", { aspero: 0.5, metal: 0.3 }));
    disco.position.y = -0.1;
    raiz.add(disco);
    const s = sombra(8, 8, 0.5);
    s.position.y = -0.22;
    raiz.add(s);
    [1.1, 2.0, 2.9].forEach((r) => {
      const anel = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 6, 96), new THREE.MeshBasicMaterial({ color: acento2, transparent: true, opacity: 0.45 }));
      anel.rotation.x = Math.PI / 2;
      anel.position.y = 0.01;
      raiz.add(anel);
    });
    const feixe = new THREE.Mesh(new THREE.CircleGeometry(3.05, 48, 0, 0.55), new THREE.MeshBasicMaterial({ color: acento, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
    feixe.rotation.x = -Math.PI / 2;
    feixe.position.y = 0.02;
    raiz.add(feixe);
    const lista = dados.current.pontos;
    const marcadores = lista.map((pt, i) => {
      const ang = (i / lista.length) * Math.PI * 2;
      const r = 1.1 + (i % 3) * 0.9;
      const g = new THREE.Group();
      g.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
      const pino = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.5, 16), p.mat("#3a4770", { aspero: 0.4, metal: 0.3 }));
      pino.position.y = 0.25;
      g.add(pino);
      const bola = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), p.mat(ok, { aspero: 0.3, emissivo: ok, brilho: 0.2 }));
      bola.position.y = 0.6;
      g.add(bola);
      const onda = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.02, 6, 40), new THREE.MeshBasicMaterial({ color: ok, transparent: true, opacity: 0 }));
      onda.rotation.x = Math.PI / 2;
      onda.position.y = 0.02;
      g.add(onda);
      const et = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.2), new THREE.MeshBasicMaterial({ map: rotulo(pt.numero, { fundo: "rgba(10,15,30,0.85)", tinta: "#e7ecf7", w: 300, h: 64, px: 34 }), transparent: true, toneMapped: false }));
      et.position.y = 0.98;
      g.add(et);
      raiz.add(g);
      return { id: pt.id, g, bola, onda, et, lido: pt.lidoEm, pulso: 0 };
    });
    const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    const ajusta = (w: number, h: number) => {
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    };
    const m0 = p.medida();
    ajusta(m0.w, m0.h);
    p.aoMudar(ajusta);
    const pt = ponteiro();
    let cx = 0;
    p.laco((dt, t) => {
      feixe.rotation.z = p.reduce ? 0.8 : -t * 0.9;
      const atual = dados.current;
      for (const mk of marcadores) {
        const d = atual.pontos.find((x) => x.id === mk.id);
        if (d && d.lidoEm !== mk.lido) {
          mk.lido = d.lidoEm;
          mk.pulso = 1;
        }
        mk.pulso = Math.max(0, mk.pulso - dt * 0.7);
        const sel = atual.selecionado === mk.id;
        const om = mk.onda.material as THREE.MeshBasicMaterial;
        om.opacity = mk.pulso * 0.9;
        mk.onda.scale.setScalar(1 + (1 - mk.pulso) * 2.2);
        mk.bola.position.y = amortece(mk.bola.position.y, sel ? 0.85 : 0.6, 6, dt);
        const bm = mk.bola.material as THREE.MeshStandardMaterial;
        bm.color.set(d && d.pendentes > 0 ? "#fbbf24" : ok);
        bm.emissiveIntensity = 0.2 + mk.pulso * 0.9 + (sel ? 0.4 : 0);
        mk.et.lookAt(cam.position);
      }
      cx = amortece(cx, pt.v.x, 2.5, dt);
      const ang = 0.3 + cx * 0.15 + (p.reduce ? 0 : t * 0.04);
      cam.position.set(Math.sin(ang) * 7.4, 5.2, Math.cos(ang) * 7.4);
      cam.lookAt(0, 0.2, 0);
      p.renderer.render(p.scene, cam);
    });
    return () => {
      pt.solta();
      p.libera();
    };
  }, [chave]);
  return <div ref={ref} className="tela3d radar3d" aria-hidden="true" />;
}
