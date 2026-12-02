const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });
const brl4 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 4 });
const num = new Intl.NumberFormat("pt-BR");
const FUSO = "America/Sao_Paulo";

export const real = (v: number | null | undefined) => (v == null ? "-" : brl.format(v));
export const real4 = (v: number) => brl4.format(v);
export const numero = (v: number) => num.format(v);
export const hora = (ms: number) => new Date(ms).toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit", second: "2-digit" });
export const horaCurta = (ms: number) => new Date(ms).toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
export const data = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", year: "numeric" });
export const dataCurta = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit" });
export const diaSemana = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { timeZone: FUSO, weekday: "short" }).replace(".", "");

export const relogio = (seg: number | null) => {
  if (seg == null) return "-";
  const s = Math.max(0, Math.round(seg));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export const ha = (ms: number, agora: number) => {
  const s = Math.max(0, Math.round((agora - ms) / 1000));
  if (s < 2) return "agora";
  if (s < 60) return `há ${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  return h < 24 ? `há ${h} h` : `há ${Math.floor(h / 24)} d`;
};

export const sem = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function rng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const centavos = (v: number) => Math.round(v * 100) / 100;
