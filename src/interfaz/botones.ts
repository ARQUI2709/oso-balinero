/** Después de cambiar de pantalla se ignoran los toques que ya venían en camino. */
const ESPERA = 260;
let ultimoCambio = -ESPERA;
export const pantallaCambio = () => (ultimoCambio = performance.now());

/**
 * Botón que responde aunque haya otro dedo en la pantalla. El navegador no
 * genera "click" en ese caso, así que los toques se atienden directamente;
 * el click queda para mouse y teclado.
 */
export function alPulsar(b: HTMLElement, hacer: () => void): void {
  let dedo: number | null = null;
  const activar = () => {
    if (performance.now() - ultimoCambio < ESPERA) return;
    if (!(b as HTMLButtonElement).disabled) hacer();
  };
  b.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    dedo = e.pointerId;
    b.classList.add('oprimido');
  });
  const soltar = () => {
    dedo = null;
    b.classList.remove('oprimido');
  };
  b.addEventListener('pointerup', (e) => {
    if (e.pointerId !== dedo) return;
    soltar();
    const r = b.getBoundingClientRect();
    const margen = 14;
    const encima =
      e.clientX > r.left - margen &&
      e.clientX < r.right + margen &&
      e.clientY > r.top - margen &&
      e.clientY < r.bottom + margen;
    if (encima) activar();
  });
  b.addEventListener('pointercancel', soltar);
  // Evita el click repetido, que además caería sobre la pantalla nueva
  b.addEventListener('touchend', (e) => e.cancelable && e.preventDefault(), { passive: false });
  b.addEventListener('click', activar);
}
