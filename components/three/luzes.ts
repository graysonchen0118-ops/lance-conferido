import * as THREE from "three";
import type { Palco } from "./kit";

export function luzes(p: Palco) {
  const hemi = new THREE.HemisphereLight("#c9d4ff", "#0b1020", p.alta ? 0.9 : 1.5);
  p.scene.add(hemi);
  const sol = new THREE.DirectionalLight("#ffffff", p.alta ? 1.6 : 1.9);
  sol.position.set(3, 6, 5);
  p.scene.add(sol);
  const contra = new THREE.DirectionalLight("#7c7bff", 0.9);
  contra.position.set(-4, 3, -4);
  p.scene.add(contra);
}

export function carregaFoto(url: string, pronta: () => void) {
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");
  const t = loader.load(url, () => pronta());
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Ponteiro normalizado (-1 a 1) para a paralaxe da câmera. */
export function ponteiro() {
  const v = { x: 0, y: 0 };
  const mover = (ev: PointerEvent) => {
    v.x = (ev.clientX / window.innerWidth) * 2 - 1;
    v.y = (ev.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", mover, { passive: true });
  return { v, solta: () => window.removeEventListener("pointermove", mover) };
}
