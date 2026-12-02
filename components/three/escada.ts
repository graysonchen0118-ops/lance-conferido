import * as THREE from "three";
import { amortece, color, rotulo, sombra, type Palco } from "./kit";

// A escada de lances: cada lance é uma placa que pousa em cima da anterior, a mais nova no topo.
// Nosso lance aceito brilha e acende o selo; sem resposta fica translúcido até a releitura;
// recusado escorrega e cai.

export type TipoPlaca = "concorrente" | "nosso" | "fantasma" | "recusado";

interface Placa {
  id: string;
  grupo: THREE.Group;
  corpo: THREE.Mesh;
  etiqueta: THREE.Mesh;
  tipo: TipoPlaca;
  y: number;
  alvoY: number;
  x: number;
  vy: number;
  rot: number;
  vida: number;
  saindo: boolean;
}

interface Coluna {
  x: number;
  placas: Placa[];
  selo: THREE.Mesh;
  brilho: number;
}

const MAX = 7;
const ALT = 0.25;

export function criaEscada(p: Palco, o: { colunas: number; largura?: number; fotos?: (THREE.Texture | null)[]; nomes?: string[] }) {
  const cores = {
    acento: color("--acento", "#7c7bff"),
    acento2: color("--acento-2", "#45d0e6"),
    ok: color("--ok", "#34d399"),
    erro: color("--erro", "#fb7185"),
    alerta: color("--alerta", "#fbbf24"),
    placa: "#2a3553",
    base: "#141c31",
  };
  const raiz = new THREE.Group();
  p.scene.add(raiz);
  const L = o.largura ?? 2.1;
  const W = o.colunas * L;

  // a mesa
  const mesa = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.22, 2.1), p.mat(cores.base, { aspero: 0.55, metal: 0.25 }));
  mesa.position.y = -0.11;
  raiz.add(mesa);
  const borda = new THREE.Mesh(new THREE.BoxGeometry(W + 0.82, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: cores.acento2, transparent: true, opacity: 0.7 }));
  borda.position.set(0, 0.005, 1.05);
  raiz.add(borda);
  const s = sombra(W + 2.2, 3.4, 0.55);
  s.position.y = -0.23;
  raiz.add(s);

  const geoPlaca = new THREE.BoxGeometry(1.6, 0.21, 0.92);
  const colunas: Coluna[] = [];
  for (let c = 0; c < o.colunas; c++) {
    const x = (c - (o.colunas - 1) / 2) * L;
    // placa com a foto do item, na frente da mesa
    const foto = o.fotos?.[c];
    if (foto) {
      const quadro = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.52), new THREE.MeshBasicMaterial({ map: foto, toneMapped: false }));
      quadro.position.set(x, -0.05, 1.12);
      quadro.rotation.x = -0.32;
      raiz.add(quadro);
    }
    if (o.nomes?.[c]) {
      const t = rotulo(o.nomes[c], { fundo: "rgba(10,15,30,0.86)", tinta: "#e7ecf7", w: 360, h: 72, px: 34 });
      const n = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.25), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
      n.position.set(x, -0.42, 1.24);
      n.rotation.x = -0.32;
      raiz.add(n);
    }
    const selo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.035, 10, 64), new THREE.MeshBasicMaterial({ color: cores.ok, transparent: true, opacity: 0, depthWrite: false }));
    selo.rotation.x = Math.PI / 2;
    selo.position.set(x, 1.6, 0);
    raiz.add(selo);
    colunas.push({ x, placas: [], selo, brilho: 0 });
  }

  const matDe = (tipo: TipoPlaca) => {
    if (tipo === "nosso") return p.mat(cores.acento, { aspero: 0.3, metal: 0.2, verniz: 0.6, emissivo: cores.acento, brilho: 0.35 });
    if (tipo === "fantasma") return p.mat(cores.alerta, { aspero: 0.4, opaco: 0.32, emissivo: cores.alerta, brilho: 0.25 });
    if (tipo === "recusado") return p.mat(cores.erro, { aspero: 0.4, emissivo: cores.erro, brilho: 0.3 });
    return p.mat(cores.placa, { aspero: 0.5, metal: 0.3 });
  };
  const etiquetaDe = (texto: string, tipo: TipoPlaca) =>
    rotulo(texto, {
      fundo: tipo === "nosso" ? "rgba(40,36,120,0.0)" : "rgba(0,0,0,0)",
      tinta: tipo === "concorrente" ? "#c9d2e8" : "#ffffff",
      ponto: tipo === "nosso" ? cores.ok : tipo === "fantasma" ? cores.alerta : tipo === "recusado" ? "#ffffff" : undefined,
      w: 480,
      h: 64,
      px: 40,
    });

  function adiciona(col: number, id: string, texto: string, tipo: TipoPlaca) {
    const c = colunas[col];
    if (!c || c.placas.some((x) => x.id === id)) return;
    const grupo = new THREE.Group();
    const corpo = new THREE.Mesh(geoPlaca, matDe(tipo));
    grupo.add(corpo);
    const etiqueta = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.2), new THREE.MeshBasicMaterial({ map: etiquetaDe(texto, tipo), transparent: true, toneMapped: false, depthWrite: false }));
    etiqueta.position.set(0, 0, 0.465);
    grupo.add(etiqueta);
    const vivas = c.placas.filter((x) => !x.saindo);
    const alvoY = 0.08 + vivas.length * ALT;
    const placa: Placa = { id, grupo, corpo, etiqueta, tipo, y: alvoY + 1.8, alvoY, x: c.x, vy: 0, rot: 0, vida: 1, saindo: false };
    grupo.position.set(c.x, placa.y, 0);
    raiz.add(grupo);
    c.placas.push(placa);
    if (tipo === "fantasma") placa.alvoY += 0.32;
    if (tipo === "recusado") {
      placa.saindo = true;
      placa.vy = 0.6;
    }
    reorganiza(c);
  }

  function reorganiza(c: Coluna) {
    const vivas = c.placas.filter((x) => !x.saindo);
    while (vivas.length > MAX) {
      const velha = vivas.shift()!;
      velha.saindo = true;
      velha.vida = 0.999;
    }
    vivas.forEach((pl, i) => {
      pl.alvoY = 0.08 + i * ALT + (pl.tipo === "fantasma" ? 0.32 : 0);
    });
  }

  function muda(col: number, id: string, tipo: TipoPlaca, texto?: string) {
    const c = colunas[col];
    const pl = c?.placas.find((x) => x.id === id);
    if (!c || !pl || pl.tipo === tipo) return;
    const antes = pl.corpo.material as THREE.Material;
    pl.corpo.material = matDe(tipo);
    antes.dispose();
    if (texto) {
      const m = pl.etiqueta.material as THREE.MeshBasicMaterial;
      m.map?.dispose();
      m.map = etiquetaDe(texto, tipo);
      m.needsUpdate = true;
    }
    pl.tipo = tipo;
    if (tipo === "recusado") {
      pl.saindo = true;
      pl.vy = 0.6;
    }
    if (tipo === "nosso") c.brilho = 1;
    reorganiza(c);
  }

  function some(col: number, id: string) {
    const c = colunas[col];
    const pl = c?.placas.find((x) => x.id === id);
    if (!pl || pl.saindo) return;
    pl.saindo = true;
    pl.vida = 0.999;
    reorganiza(c);
  }

  function acende(col: number) {
    const c = colunas[col];
    if (c) c.brilho = 1;
  }

  function solta(pl: Placa) {
    raiz.remove(pl.grupo);
    (pl.corpo.material as THREE.Material).dispose();
    const m = pl.etiqueta.material as THREE.MeshBasicMaterial;
    m.map?.dispose();
    m.dispose();
    pl.etiqueta.geometry.dispose();
  }

  function passo(dt: number, t: number) {
    for (const c of colunas) {
      for (const pl of c.placas) {
        if (pl.saindo && pl.tipo === "recusado") {
          pl.vy -= 9 * dt;
          pl.y += pl.vy * dt;
          pl.x += 1.1 * dt;
          pl.rot += 2.4 * dt;
          pl.vida -= dt * 0.8;
        } else if (pl.saindo) {
          pl.vida -= dt * 1.4;
          pl.y = amortece(pl.y, pl.y - 0.1, 3, dt);
        } else {
          pl.y = amortece(pl.y, pl.alvoY + (pl.tipo === "fantasma" ? Math.sin(t * 3) * 0.04 : 0), 7, dt);
        }
        pl.grupo.position.set(pl.x, pl.y, 0);
        pl.grupo.rotation.z = -pl.rot;
        const vis = Math.max(0, Math.min(1, pl.vida));
        const mc = pl.corpo.material as THREE.Material;
        if (pl.saindo || pl.tipo === "fantasma") {
          mc.transparent = true;
          mc.opacity = pl.tipo === "fantasma" ? 0.34 + Math.sin(t * 4) * 0.08 : vis;
        }
        (pl.etiqueta.material as THREE.MeshBasicMaterial).opacity = vis;
      }
      const fora = c.placas.filter((pl) => pl.vida <= 0 || pl.y < -3);
      fora.forEach(solta);
      if (fora.length) c.placas = c.placas.filter((pl) => !fora.includes(pl));
      // selo do lance aceito
      const topo = c.placas.filter((x) => !x.saindo).at(-1);
      const topoY = topo ? topo.y : 0;
      c.brilho = Math.max(0, c.brilho - dt * 0.45);
      const ms = c.selo.material as THREE.MeshBasicMaterial;
      ms.opacity = c.brilho * 0.9;
      c.selo.position.y = topoY + (1 - c.brilho) * 0.35;
      c.selo.scale.setScalar(0.85 + (1 - c.brilho) * 0.5);
      void t;
    }
  }

  function limpa() {
    for (const c of colunas) {
      c.placas.forEach(solta);
      c.placas = [];
    }
  }

  const topo = (col = 0) => {
    const vivas = colunas[col]?.placas.filter((x) => !x.saindo) ?? [];
    return vivas.length ? vivas[vivas.length - 1].alvoY : 0;
  };

  return { raiz, adiciona, muda, some, acende, passo, limpa, colunas, topo, largura: W };
}

export const textoLance = (valor: number, quem: string) => `${valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 })}  ${quem}`;
