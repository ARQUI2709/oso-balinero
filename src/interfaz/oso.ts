import * as THREE from 'three';
import { elipse, esculpir, fundir, tubo, type Volumen } from './escultura';

/**
 * El oso es una sola figura, como un muñeco de vinilo. La forma sale de estos
 * volúmenes fundidos; ojos, anteojos, boca, pechera y plantas son pintura.
 * Medidas con el asiento en y = 0 y la cara hacia -z. Es simétrico en x.
 */
export const CUELLO = { y: 1.24, z: 0.24 };
export const HOMBRO = { y: 1.06, z: 0.16 };
const MANO = { x: 0.5, y: 0.8, z: -0.62 };
const PIE = { x: 0.45, y: 0.33, z: -0.84 };

const barriga = elipse(0, 0.6, 0.3, 0.64, 0.74, 0.55);
const craneo = elipse(0, 1.6, 0.17, 0.61, 0.53, 0.54);
const hocico = elipse(0, 1.44, -0.3, 0.27, 0.19, 0.21);
const nariz = elipse(0, 1.535, -0.5, 0.085, 0.055, 0.05);
const oreja = elipse(0.55, 1.83, 0.2, 0.18, 0.19, 0.11);
const cola = elipse(0, 0.36, 0.86, 0.13, 0.13, 0.12);
const brazoAlto = tubo([0.44, HOMBRO.y, HOMBRO.z], [0.64, 0.86, -0.2], 0.2, 0.175);
const brazoBajo = tubo([0.64, 0.86, -0.2], [MANO.x, MANO.y, MANO.z], 0.175, 0.185);
const pierna = tubo([0.32, 0.28, 0.12], [0.44, 0.25, -0.62], 0.29, 0.21);
const planta = elipse(PIE.x, PIE.y, PIE.z, 0.235, 0.3, 0.17);

const tronco: Volumen = (x, y, z) => {
  let d = fundir(barriga(x, y, z), craneo(x, y, z), 0.34);
  d = fundir(d, hocico(x, y, z), 0.13);
  d = fundir(d, nariz(x, y, z), 0.035);
  d = fundir(d, oreja(x, y, z), 0.1);
  return fundir(d, cola(x, y, z), 0.1);
};
const brazo: Volumen = (x, y, z) => fundir(brazoAlto(x, y, z), brazoBajo(x, y, z), 0.16);
const pata: Volumen = (x, y, z) => fundir(pierna(x, y, z), planta(x, y, z), 0.2);

export const figura: Volumen = (x, y, z) => {
  const a = Math.abs(x);
  const t = tronco(a, y, z);
  // Brazos y patas se funden con el cuerpo, pero no entre ellos
  return Math.min(fundir(t, brazo(a, y, z), 0.26), fundir(t, pata(a, y, z), 0.26));
};

// ------------------------------------------------------------------ Pintura

const PELO = '#3b261c';
const PELO_CLARO = '#5b3c2b';
const CREMA = '#f8e6c2';
const PIEL = '#c99871';
const TINTA = '#1b110d';

const LADO = 2048;
/** Píxeles por metro y esquina superior izquierda del dibujo del frente. */
const FRENTE = { escala: 1024, x: -0.78, y: 2.08 };
/** Los detalles de pies y manos van en la columna derecha del lienzo. */
const DETALLE = { escala: 780, x0: 1620, ancho: 420 };
const LISO: [number, number] = [1850, 1900];

function pintar(): THREE.CanvasTexture {
  const l = document.createElement('canvas');
  l.width = l.height = LADO;
  const c = l.getContext('2d')!;
  c.fillStyle = PELO;
  c.fillRect(0, 0, LADO, LADO);
  c.lineCap = c.lineJoin = 'round';

  const ovalo = (x: number, y: number, rx: number, ry: number, color: string, giro = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, giro, 0, Math.PI * 2);
    c.fill();
  };
  const difuso = (x: number, y: number, r: number, color: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };

  // --- Frente: se dibuja en metros, con y hacia arriba
  c.save();
  c.beginPath();
  c.rect(0, 0, 1600, LADO);
  c.clip();
  c.scale(FRENTE.escala, -FRENTE.escala);
  c.translate(-FRENTE.x, -FRENTE.y);

  difuso(0, 0.63, 0.25, PELO_CLARO + 'ff');
  // Pechera: media luna clara en el pecho, separada del hocico
  c.fillStyle = CREMA;
  c.beginPath();
  c.moveTo(-0.33, 1.19);
  c.bezierCurveTo(-0.2, 1.09, 0.2, 1.09, 0.33, 1.19);
  c.bezierCurveTo(0.33, 1.0, 0.16, 0.9, 0, 0.83);
  c.bezierCurveTo(-0.16, 0.9, -0.33, 1.0, -0.33, 1.19);
  c.fill();
  ovalo(0, 1.43, 0.33, 0.2, CREMA);
  for (const m of [-1, 1]) {
    ovalo(m * 0.565, 1.83, 0.1, 0.115, PIEL);
    // Los anteojos: aro crema alrededor de cada ojo
    ovalo(m * 0.215, 1.675, 0.185, 0.2, CREMA, m * 0.2);
    ovalo(m * 0.2, 1.665, 0.118, 0.14, TINTA);
    ovalo(m * 0.2, 1.665, 0.108, 0.13, '#ffffff');
    ovalo(m * 0.186, 1.655, 0.078, 0.1, TINTA);
    ovalo(m * 0.186 + 0.026, 1.695, 0.029, 0.033, '#ffffff');
    ovalo(m * 0.186 - 0.026, 1.617, 0.014, 0.016, '#ffffff');
    difuso(m * 0.33, 1.475, 0.085, '#ee8e79e0');
  }
  // Entrecejo oscuro que separa los aros
  c.fillStyle = PELO;
  c.beginPath();
  c.moveTo(-0.075, 1.95);
  c.quadraticCurveTo(-0.02, 1.76, 0, 1.68);
  c.quadraticCurveTo(0.02, 1.76, 0.075, 1.95);
  c.fill();
  ovalo(0, 1.535, 0.098, 0.066, TINTA);
  ovalo(0.03, 1.558, 0.026, 0.013, 'rgba(255,255,255,.75)', 0.2);
  c.strokeStyle = TINTA;
  c.lineWidth = 0.021;
  c.beginPath();
  c.moveTo(0, 1.48);
  c.lineTo(0, 1.435);
  c.moveTo(-0.13, 1.43);
  c.quadraticCurveTo(-0.075, 1.345, 0, 1.425);
  c.quadraticCurveTo(0.075, 1.345, 0.13, 1.43);
  c.stroke();
  c.restore();

  // --- Planta del pie
  const cx = DETALLE.x0 + DETALLE.ancho / 2;
  const k = DETALLE.escala;
  let cy = DETALLE.ancho * 0.6;
  ovalo(cx, cy + 0.075 * k, 0.118 * k, 0.1 * k, PIEL);
  for (const [dx, dy] of [
    [-0.115, -0.075],
    [-0.04, -0.125],
    [0.04, -0.125],
    [0.115, -0.075],
  ])
    ovalo(cx + dx * k, cy + dy * k, 0.034 * k, 0.042 * k, PIEL, dx * 3);

  // --- Garras
  cy = DETALLE.ancho * 1.75;
  c.strokeStyle = CREMA;
  c.lineWidth = 0.028 * k;
  for (const dx of [-0.075, 0, 0.075]) {
    c.beginPath();
    c.moveTo(cx + dx * k, cy - 0.01 * k);
    c.lineTo(cx + dx * 1.08 * k, cy + 0.05 * k);
    c.stroke();
  }

  const t = new THREE.CanvasTexture(l);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// ------------------------------------------------------------------ Malla

const suave = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const esculpirOso = () => esculpir(figura, [-1, -0.26, -1.16], [1, 2.28, 1.12], 0.04);

/** Huesos: 0 cuerpo, 1 cabeza, 2 brazos. */
export function crearFigura(): { geo: THREE.BufferGeometry; pintura: THREE.CanvasTexture } {
  const s = esculpirOso();
  const n = s.indice.length;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const hueso = new Uint16Array(n * 4);
  const peso = new Float32Array(n * 4);

  // Sombra propia pintada: más oscuro donde la figura se encierra
  const total = s.posicion.length / 3;
  const luz = new Float32Array(total);
  const wCabeza = new Float32Array(total);
  const wBrazo = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const [x, y, z] = s.posicion.subarray(i * 3, i * 3 + 3);
    const [a, b, c] = s.normal.subarray(i * 3, i * 3 + 3);
    let tapa = 0;
    for (const [d, f] of [
      [0.06, 1.2],
      [0.14, 0.9],
      [0.26, 0.55],
    ])
      tapa += Math.max(0, d - figura(x + a * d, y + b * d, z + c * d)) * f;
    luz[i] = 1 - Math.min(0.55, tapa * 1.9);
    const m = Math.abs(x);
    wBrazo[i] = suave(-0.05, 0.13, Math.min(tronco(m, y, z), pata(m, y, z)) - brazo(m, y, z));
    wCabeza[i] = suave(CUELLO.y - 0.14, CUELLO.y + 0.14, y) * (1 - wBrazo[i]);
  }

  for (let t = 0; t < n; t += 3) {
    const v = [s.indice[t], s.indice[t + 1], s.indice[t + 2]];
    const centro = [0, 1, 2].map((q) => v.reduce((r, i) => r + s.posicion[i * 3 + q], 0) / 3);
    const nz = v.reduce((r, i) => r + s.normal[i * 3 + 2], 0) / 3;
    const m = Math.abs(centro[0]);
    const [, y, z] = centro;
    const dT = tronco(m, y, z);
    const dB = brazo(m, y, z);
    const dP = pata(m, y, z);
    const zona =
      nz > -0.12
        ? 'liso'
        : dT <= dB && dT <= dP
          ? 'frente'
          : dP < dB
            ? z < PIE.z + 0.02
              ? 'pie'
              : 'liso'
            : z < MANO.z + 0.02
              ? 'mano'
              : 'liso';
    for (let e = 0; e < 3; e++) {
      const i = v[e];
      const o = t + e;
      pos.set(s.posicion.subarray(i * 3, i * 3 + 3), o * 3);
      nor.set(s.normal.subarray(i * 3, i * 3 + 3), o * 3);
      col.fill(luz[i], o * 3, o * 3 + 3);
      const [px, py] = [pos[o * 3], pos[o * 3 + 1]];
      let q = LISO;
      if (zona === 'frente') q = [(px - FRENTE.x) * FRENTE.escala, (FRENTE.y - py) * FRENTE.escala];
      else if (zona !== 'liso') {
        const c = zona === 'pie' ? PIE : MANO;
        q = [
          DETALLE.x0 + DETALLE.ancho / 2 + (Math.abs(px) - c.x) * DETALLE.escala,
          DETALLE.ancho * (zona === 'pie' ? 0.6 : 1.75) - (py - c.y) * DETALLE.escala,
        ];
      }
      uv.set([q[0] / LADO, 1 - q[1] / LADO], o * 2);
      hueso.set([0, 1, 2, 0], o * 4);
      peso.set([1 - wCabeza[i] - wBrazo[i], wCabeza[i], wBrazo[i], 0], o * 4);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(hueso, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(peso, 4));
  return { geo, pintura: pintar() };
}
