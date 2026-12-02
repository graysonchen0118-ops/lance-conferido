"use client";

import dynamic from "next/dynamic";

const espera = (c: string) => {
  const Espera = () => <div className={`tela3d espera3d ${c}`} aria-hidden="true" />;
  return Espera;
};
export const Escada = dynamic(() => import("./EscadaCena"), { ssr: false, loading: espera("escada3d") });
export const SalaEscada = dynamic(() => import("./SalaCena"), { ssr: false, loading: espera("sala3d") });
export const Radar = dynamic(() => import("./RadarCena"), { ssr: false, loading: espera("radar3d") });
