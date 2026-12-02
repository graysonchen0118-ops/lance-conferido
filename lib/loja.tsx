"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { Motor } from "./motor";

const Ctx = createContext<Motor | null>(null);
const nada = () => () => {};

/** O motor só nasce no navegador; até lá as telas mostram o esqueleto. */
export function Provedor({ children }: { children: React.ReactNode }) {
  const [motor, setMotor] = useState<Motor | null>(null);
  useEffect(() => {
    const m = Motor.carrega(Date.now());
    m.tick(Date.now());
    setMotor(m);
    const t = setInterval(() => m.tick(Date.now()), 500);
    const sai = () => m.salva();
    window.addEventListener("pagehide", sai);
    return () => {
      clearInterval(t);
      window.removeEventListener("pagehide", sai);
      m.salva();
    };
  }, []);
  return <Ctx.Provider value={motor}>{children}</Ctx.Provider>;
}

export function useMotor() {
  const m = useContext(Ctx);
  const e = useSyncExternalStore(m ? m.assina : nada, () => (m ? m.e : null), () => null);
  return { m, e };
}
