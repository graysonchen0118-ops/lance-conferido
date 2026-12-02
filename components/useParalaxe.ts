"use client";

import { useEffect } from "react";

/** Cada camada com data-vel anda em sua velocidade, medida a partir do centro da seção. */
export function useParalaxe() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const poe = () => {
      raf = 0;
      document.querySelectorAll<HTMLElement>("[data-vel]").forEach((el) => {
        const r = el.parentElement?.getBoundingClientRect();
        if (!r || r.bottom < -200 || r.top > window.innerHeight + 200) return;
        const d = r.top + r.height / 2 - window.innerHeight / 2;
        el.style.transform = `translate3d(0, ${(d * Number(el.dataset.vel)).toFixed(1)}px, 0)`;
      });
    };
    const aoRolar = () => {
      if (!raf) raf = requestAnimationFrame(poe);
    };
    poe();
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar);
    return () => {
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
      cancelAnimationFrame(raf);
    };
  }, []);
}
