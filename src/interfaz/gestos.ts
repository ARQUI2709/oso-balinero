export interface Gestos {
  /** Desplazamiento lateral, como fracción del ancho de la pantalla. */
  girar: (fraccion: number) => void;
  /** 1 hacia arriba, -1 hacia abajo. */
  voltear: (sentido: 1 | -1) => void;
  enAire: () => boolean;
}

const UMBRAL = 34;

/** Un dedo para todo: arrastrar gira, deslizar en el aire da la voltereta. */
export function escucharGestos(zona: HTMLElement, g: Gestos): () => void {
  let dedo: number | null = null;
  let x = 0;
  let anclaX = 0;
  let anclaY = 0;
  let volaba = false;

  zona.addEventListener('pointerdown', (e) => {
    if (dedo !== null) return;
    dedo = e.pointerId;
    x = anclaX = e.clientX;
    anclaY = e.clientY;
    zona.setPointerCapture(e.pointerId);
  });
  zona.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dedo) return;
    g.girar((e.clientX - x) / Math.min(window.innerWidth, 520));
    x = e.clientX;

    const vuela = g.enAire();
    if (vuela !== volaba) {
      volaba = vuela;
      anclaX = e.clientX;
      anclaY = e.clientY;
    }
    if (!vuela) return;
    const dy = e.clientY - anclaY;
    const dx = e.clientX - anclaX;
    if (Math.abs(dy) > UMBRAL && Math.abs(dy) > Math.abs(dx)) {
      g.voltear(dy < 0 ? 1 : -1);
      anclaX = e.clientX;
      anclaY = e.clientY;
    }
  });
  const soltar = (e: PointerEvent) => {
    if (e.pointerId === dedo) dedo = null;
  };
  zona.addEventListener('pointerup', soltar);
  zona.addEventListener('pointercancel', soltar);

  // Teclado, para probar en el computador
  const teclas = new Set<string>();
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && !e.repeat) g.voltear(1);
    if (e.key === 'ArrowDown' && !e.repeat) g.voltear(-1);
    teclas.add(e.key);
  });
  window.addEventListener('keyup', (e) => teclas.delete(e.key));
  window.addEventListener('blur', () => teclas.clear());
  return () => {
    if (teclas.has('ArrowLeft')) g.girar(-0.012);
    if (teclas.has('ArrowRight')) g.girar(0.012);
  };
}
