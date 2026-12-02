import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// Base das cenas: o tamanho acompanha a caixa, a densidade de pixels tem limite,
// tudo pausa fora da tela ou com a aba escondida e é liberado ao desmontar.
export interface Palco {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  pequeno: boolean;
  alta: boolean;
  reduce: boolean;
  mat: (color: THREE.ColorRepresentation, o?: MatOpcoes) => THREE.Material & { color: THREE.Color; emissive: THREE.Color; emissiveIntensity: number };
  medida: () => { w: number; h: number };
  aoMudar: (fn: (w: number, h: number) => void) => void;
  laco: (fn: (dt: number, t: number) => void) => void;
  libera: () => void;
}

export interface MatOpcoes {
  aspero?: number;
  metal?: number;
  verniz?: number;
  map?: THREE.Texture;
  emissivo?: THREE.ColorRepresentation;
  brilho?: number;
  lado?: THREE.Side;
  opaco?: number;
}

export function monta(el: HTMLElement, o: { ambiente?: number; exposicao?: number } = {}): Palco | null {
  let lento = false;
  try {
    const sonda = document.createElement("canvas").getContext("webgl2");
    const info = sonda?.getExtension("WEBGL_debug_renderer_info");
    const nome = info && sonda ? String(sonda.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    lento = /swiftshader|llvmpipe|software/i.test(nome);
    sonda?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    lento = false;
  }
  const pequeno = window.innerWidth < 768;
  let forcada = false;
  try {
    forcada = localStorage.getItem("qualidade-3d") === "alta";
  } catch {
    forcada = false;
  }
  if (forcada) lento = false;
  const alta = !lento;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: alta, alpha: true, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  renderer.setPixelRatio(lento ? 0.85 : Math.min(window.devicePixelRatio || 1, pequeno ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = o.exposicao ?? 1.05;
  if (alta && !pequeno) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
  }
  renderer.domElement.style.display = "block";
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  let ambiente: THREE.Texture | null = null;
  if (alta) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const sala = new RoomEnvironment();
    ambiente = pmrem.fromScene(sala, 0.04).texture;
    scene.environment = ambiente;
    scene.environmentIntensity = o.ambiente ?? 0.5;
    pmrem.dispose();
  }

  let w = Math.max(1, el.clientWidth);
  let h = Math.max(1, el.clientHeight);
  renderer.setSize(w, h, false);
  const ouvintes: ((w: number, h: number) => void)[] = [];
  const ro = new ResizeObserver(() => {
    const nw = Math.max(1, el.clientWidth);
    const nh = Math.max(1, el.clientHeight);
    if (nw === w && nh === h) return;
    w = nw;
    h = nh;
    renderer.setSize(w, h, false);
    ouvintes.forEach((f) => f(w, h));
  });
  ro.observe(el);

  let naTela = true;
  const io = new IntersectionObserver((e) => {
    naTela = e[0]?.isIntersecting ?? true;
  });
  io.observe(el);

  let raf = 0;
  let anterior = performance.now();
  const t0 = anterior;
  let fn: ((dt: number, t: number) => void) | null = null;
  let desenhados = 0;
  let conta = 0;
  let inicio = anterior;
  const passo = () => {
    raf = requestAnimationFrame(passo);
    const agora = performance.now();
    const dt = Math.min((agora - anterior) / 1000, 0.25);
    anterior = agora;
    if (document.visibilityState === "hidden" || (!naTela && desenhados > 3)) return;
    desenhados++;
    conta++;
    fn?.(dt, (agora - t0) / 1000);
    if (agora - inicio > 1000) {
      el.dataset.fps = String(Math.round((conta * 1000) / (agora - inicio)));
      conta = 0;
      inicio = agora;
    }
  };
  raf = requestAnimationFrame(passo);

  return {
    renderer,
    scene,
    pequeno,
    alta,
    reduce,
    mat: (color, m = {}) => {
      const comum = { color, map: m.map ?? null, side: m.lado ?? THREE.FrontSide, transparent: (m.opaco ?? 1) < 1, opacity: m.opaco ?? 1, emissive: new THREE.Color(m.emissivo ?? 0x000000), emissiveIntensity: m.brilho ?? 1 };
      if (alta)
        return m.verniz
          ? new THREE.MeshPhysicalMaterial({ ...comum, roughness: m.aspero ?? 0.5, metalness: m.metal ?? 0, clearcoat: m.verniz, clearcoatRoughness: 0.25 })
          : new THREE.MeshStandardMaterial({ ...comum, roughness: m.aspero ?? 0.65, metalness: m.metal ?? 0 });
      return (m.metal ?? 0) > 0.4 || m.verniz ? new THREE.MeshPhongMaterial({ ...comum, shininess: 70, specular: new THREE.Color(0x555044) }) : new THREE.MeshLambertMaterial(comum);
    },
    medida: () => ({ w, h }),
    aoMudar: (f) => ouvintes.push(f),
    laco: (f) => (fn = f),
    libera: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mt = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach((y) => {
          (y as THREE.MeshBasicMaterial).map?.dispose();
          y.dispose();
        });
      });
      ambiente?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    },
  };
}

export const color = (n: string, f: string) => {
  const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  return v || f;
};

export const amortece = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

function texturaRadial(paradas: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  paradas.forEach(([p, v]) => r.addColorStop(p, v));
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Sombra de contato: um plano com degradê, bem mais leve que um mapa de sombras. */
export function sombra(w: number, d: number, opacidade = 0.4) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: texturaRadial([[0, "rgba(4,26,33,1)"], [0.5, "rgba(4,26,33,.5)"], [1, "rgba(4,26,33,0)"]]), transparent: true, opacity: opacidade, depthWrite: false }),
  );
  m.renderOrder = 1;
  return m;
}

export function rotulo(texto: string, o: { fundo: string; tinta: string; ponto?: string; w?: number; h?: number; px?: number }) {
  const W = o.w ?? 320;
  const H = o.h ?? 96;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = o.fundo;
  g.beginPath();
  g.roundRect(0, 0, W, H, H * 0.3);
  g.fill();
  const fam = getComputedStyle(document.body).fontFamily || "sans-serif";
  let px = o.px ?? 42;
  const esq = o.ponto ? H * 0.62 : 0;
  g.font = `600 ${px}px ${fam}`;
  while (g.measureText(texto).width > W - esq - 34 && px > 18) {
    px -= 2;
    g.font = `600 ${px}px ${fam}`;
  }
  if (o.ponto) {
    const total = g.measureText(texto).width + 34;
    const x0 = (W - total) / 2;
    g.fillStyle = o.ponto;
    g.beginPath();
    g.arc(x0 + 10, H / 2, 11, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = o.tinta;
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(texto, x0 + 34, H / 2 + 2);
  } else {
    g.fillStyle = o.tinta;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(texto, W / 2, H / 2 + 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Distância da câmera para enquadrar uma caixa de largura w e altura h. */
export function distancia(cam: { fov: number; aspect: number }, w: number, h: number) {
  const t = Math.tan(((cam.fov / 2) * Math.PI) / 180);
  return Math.max(h / 2 / t, w / 2 / (t * cam.aspect));
}

export const projeta = (m: THREE.Object3D, emite = true, recebe = true) =>
  m.traverse((x) => {
    if ((x as THREE.Mesh).isMesh) {
      x.castShadow = emite;
      x.receiveShadow = recebe;
    }
  });
