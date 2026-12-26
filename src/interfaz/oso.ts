import * as THREE from 'three';
import { elipse, esculpir, fundir, tubo, type Superficie, type Volumen } from './escultura';

/**
 * El oso, su manta y sus vendas. Cada uno es una sola figura esculpida y todo
 * el detalle (anteojos, ojos, boca, tejido) es pintura.
 * Medidas con el asiento en y = 0 y la cara hacia -z.
 */
export const CUELLO = { y: 1.2, z: 0.24 };
export const HOMBRO = { y: 1.06, z: 0.16 };
/** Donde la cabeza llena la boca del sombrero. */
export const SOMBRERO = { y: 1.93, z: 0.175, inclina: 0.06 };
const CODO = { x: 0.65, y: 0.85, z: -0.2 };
export const MANO = { x: 0.5, y: 0.8, z: -0.62 };
export const PIE = { x: 0.45, y: 0.33, z: -0.84 };

// ------------------------------------------------------------------ Volúmenes

const barriga = elipse(0, 0.6, 0.3, 0.64, 0.74, 0.55);
const craneo = elipse(0, 1.61, 0.17, 0.57, 0.52, 0.52);
const mejilla = elipse(0.34, 1.42, 0.08, 0.29, 0.27, 0.33);
const hocico = elipse(0, 1.44, -0.29, 0.24, 0.185, 0.31);
const nariz = elipse(0, 1.525, -0.585, 0.11, 0.075, 0.06);
const oreja = elipse(0.545, 1.8, 0.14, 0.17, 0.185, 0.1);
const cola = elipse(0, 0.36, 0.86, 0.13, 0.13, 0.12);
const brazoAlto = tubo([0.44, HOMBRO.y, HOMBRO.z], [CODO.x, CODO.y, CODO.z], 0.2, 0.18);
const brazoBajo = tubo([CODO.x, CODO.y, CODO.z], [MANO.x, MANO.y, MANO.z], 0.175, 0.17);
const mano = elipse(MANO.x, MANO.y, MANO.z - 0.03, 0.18, 0.17, 0.2);
const pierna = tubo([0.32, 0.28, 0.12], [0.44, 0.25, -0.62], 0.29, 0.21);
const planta = elipse(PIE.x, PIE.y, PIE.z, 0.235, 0.3, 0.17);
/** Mechones que rompen el contorno, como en un dibujo a mano. */
const mechones = [
  tubo([0.44, 1.42, 0.0], [0.655, 1.27, 0.04], 0.12, 0.014),
  tubo([0.4, 1.33, -0.02], [0.56, 1.13, -0.02], 0.11, 0.014),
];

const tronco: Volumen = (x, y, z) => {
  let d = fundir(craneo(x, y, z), mejilla(x, y, z), 0.16);
  if (d < 0.4) for (const m of mechones) d = fundir(d, m(x, y, z), 0.05);
  d = fundir(d, barriga(x, y, z), 0.3);
  d = fundir(d, hocico(x, y, z), 0.13);
  d = fundir(d, nariz(x, y, z), 0.03);
  d = fundir(d, oreja(x, y, z), 0.07);
  return fundir(d, cola(x, y, z), 0.1);
};
const brazo: Volumen = (x, y, z) =>
  fundir(fundir(brazoAlto(x, y, z), brazoBajo(x, y, z), 0.14), mano(x, y, z), 0.08);
const pata: Volumen = (x, y, z) => fundir(pierna(x, y, z), planta(x, y, z), 0.2);

export const figura: Volumen = (x, y, z) => {
  const a = Math.abs(x);
  const t = tronco(a, y, z);
  // Brazos y patas se funden con el cuerpo, pero no entre ellos
  return Math.min(fundir(t, brazo(a, y, z), 0.24), fundir(t, pata(a, y, z), 0.26));
};
export const esculpirOso = () => esculpir(figura, [-1, -0.26, -1.16], [1, 2.28, 1.12], 0.037);

// --- Manta: cae desde un cuello enrollado y termina en punta por la espalda
const vuelta = (x: number, z: number) => Math.atan2(x, -(z - 0.22));
const ruedo = (a: number) =>
  0.85 +
  0.12 * Math.cos(a) +
  0.035 * Math.sin(a) -
  0.12 * Math.exp(-(((Math.PI - Math.abs(a)) / 0.5) ** 2));
const caida = elipse(0, 0.84, 0.25, 0.75, 0.56, 0.6);
const manta: Volumen = (x, y, z) => {
  const m = Math.abs(x);
  const a = vuelta(x, z);
  let d = fundir(barriga(m, y, z), brazoAlto(m, y, z), 0.3) - 0.05;
  d = fundir(d, caida(m, y, z), 0.16);
  // Pliegues, más hondos hacia el ruedo
  const baja = Math.max(0, Math.min(1, (1.12 - y) / 0.3));
  d += 0.017 * baja * Math.sin(a * 9 + Math.sin(a * 2) * 1.3);
  d = Math.max(d, y - 1.17);
  const alto = 1.125 - 0.05 * Math.cos(a) + 0.012 * Math.sin(a * 3 + 1);
  const aro = (Math.hypot(x / 0.49, (z - 0.2) / 0.45) - 1) * 0.47;
  const grueso = 0.1 + 0.01 * Math.sin(a * 5 + y * 22);
  d = fundir(d, Math.hypot(aro, (y - alto) * 0.95) - grueso, 0.05);
  return Math.max(d, ruedo(a) - y);
};

// --- Vendas: en las muñecas y los tobillos
type P3 = [number, number, number];
interface Eje {
  a: P3;
  d: P3;
  largo: number;
}
const eje = (a: P3, b: P3): Eje => {
  const d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const largo = Math.hypot(...d);
  return { a, d: [d[0] / largo, d[1] / largo, d[2] / largo], largo };
};
const EJES = [
  { ...eje([CODO.x, CODO.y, CODO.z], [MANO.x, MANO.y, MANO.z]), en: 0.24, medio: 0.105, r: 0.198 },
  { ...eje([0.32, 0.28, 0.12], [0.44, 0.25, -0.62]), en: 0.56, medio: 0.1, r: 0.243 },
];
function enEje(e: Eje, x: number, y: number, z: number): { t: number; r: number; giro: number } {
  const p: P3 = [x - e.a[0], y - e.a[1], z - e.a[2]];
  const t = p[0] * e.d[0] + p[1] * e.d[1] + p[2] * e.d[2];
  const q: P3 = [p[0] - e.d[0] * t, p[1] - e.d[1] * t, p[2] - e.d[2] * t];
  return { t, r: Math.hypot(...q), giro: Math.atan2(q[0], q[1]) };
}
const vendas: Volumen = (x, y, z) => {
  const m = Math.abs(x);
  let d = 9;
  for (const e of EJES) {
    const { t, r, giro } = enEje(e, m, y, z);
    // Cada vuelta de tela monta un poco sobre la anterior
    const monta = 0.006 * Math.sin((t - e.en) * 62 + giro);
    d = Math.min(d, Math.max(r - e.r - monta, Math.abs(t - e.en) - e.medio));
  }
  return d;
};

// ------------------------------------------------------------------ Pintura

const PELO = '#35313f';
const PELO_HONDO = '#24212c';
const CREMA = '#dcc7a0';
const CREMA_LUZ = '#efdfbd';
const CREMA_SOMBRA = '#b99d78';
const ALMOHADILLA = '#7d6066';
const TINTA = '#17111a';

const LADO = 2048;
/** Píxeles por metro y esquina superior izquierda del dibujo del frente. */
const FRENTE = { escala: 1024, x: -0.78, y: 2.08 };
const DETALLE = { escala: 780, x0: 1620, ancho: 420 };
const LISO: [number, number] = [1850, 1900];

function lienzo(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const l = document.createElement('canvas');
  l.width = w;
  l.height = h;
  const c = l.getContext('2d')!;
  c.lineCap = c.lineJoin = 'round';
  return [l, c];
}
function textura(l: HTMLCanvasElement, repite = false): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(l);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repite) t.wrapS = THREE.RepeatWrapping;
  return t;
}
/** Azar repetible, para que el oso sea siempre el mismo. */
function dados(semilla: number): () => number {
  return () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
}

type P2 = [number, number];
/** Suaviza una lista de puntos y la recorre en n pasos. */
function recorrer(p: P2[], n: number): P2[] {
  const c = new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  return c.getPoints(n).map((v) => [v.x, v.y]);
}

function pintarOso(): THREE.CanvasTexture {
  const [l, c] = lienzo(LADO, LADO);
  const azar = dados(77);
  c.fillStyle = PELO;
  c.fillRect(0, 0, LADO, LADO);

  const ovalo = (x: number, y: number, rx: number, ry: number, color: string, giro = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, giro, 0, Math.PI * 2);
    c.fill();
  };
  /** Mancha de pelo: borde interior limpio y borde exterior en mechones. */
  const mancha = (limpio: P2[], peludo: P2[], color: string, pua: number) => {
    const n = 26;
    const a = recorrer(limpio, n);
    const b = recorrer(peludo, n * 2);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(...a[0]);
    for (const q of a) c.lineTo(...q);
    for (let i = b.length - 1; i >= 0; i--) {
      const [x, y] = b[i];
      const [x2, y2] = b[Math.max(0, i - 1)];
      const nx = y2 - y;
      const ny = -(x2 - x);
      const k = Math.hypot(nx, ny) || 1;
      const sale = i % 2 ? pua * (0.5 + azar()) : 0;
      // El pelo cae: las puntas se van hacia abajo
      c.lineTo(x + (nx / k) * sale, y + (ny / k) * sale - sale * 0.7);
    }
    c.closePath();
    c.fill();
  };

  c.save();
  c.beginPath();
  c.rect(0, 0, 1600, LADO);
  c.clip();
  c.scale(FRENTE.escala, -FRENTE.escala);
  c.translate(-FRENTE.x, -FRENTE.y);

  const espejo = (m: number, p: P2[]): P2[] => p.map(([x, y]) => [x * m, y]);
  for (const m of [-1, 1]) {
    ovalo(m * 0.56, 1.8, 0.09, 0.105, PELO_HONDO);
    // Anteojos: arco que nace en el entrecejo, rodea el ojo y baja a la mejilla
    const dentro: P2[] = [
      [0.06, 1.76],
      [0.13, 1.8],
      [0.24, 1.812],
      [0.33, 1.75],
      [0.352, 1.65],
      [0.315, 1.56],
      [0.225, 1.52],
    ];
    const fuera: P2[] = [
      [0.03, 1.83],
      [0.13, 1.885],
      [0.28, 1.895],
      [0.41, 1.81],
      [0.45, 1.67],
      [0.41, 1.53],
      [0.28, 1.45],
    ];
    mancha(espejo(m, dentro), espejo(m, fuera), CREMA, 0.028);
  }
  // Hocico: baja del entrecejo, se abre y termina en la barbilla
  c.fillStyle = CREMA;
  c.beginPath();
  c.moveTo(-0.08, 1.83);
  c.quadraticCurveTo(-0.06, 1.7, -0.12, 1.59);
  c.quadraticCurveTo(-0.26, 1.53, -0.26, 1.41);
  c.quadraticCurveTo(-0.25, 1.28, -0.1, 1.235);
  for (const [x, y] of [
    [-0.07, 1.2],
    [-0.045, 1.23],
    [0, 1.19],
    [0.04, 1.228],
    [0.07, 1.2],
    [0.1, 1.235],
  ])
    c.lineTo(x, y);
  c.quadraticCurveTo(0.25, 1.28, 0.26, 1.41);
  c.quadraticCurveTo(0.26, 1.53, 0.12, 1.59);
  c.quadraticCurveTo(0.06, 1.7, 0.08, 1.83);
  c.quadraticCurveTo(0, 1.87, -0.08, 1.83);
  c.fill();
  ovalo(0, 1.68, 0.034, 0.1, CREMA_LUZ);
  ovalo(0, 1.3, 0.13, 0.05, CREMA_SOMBRA);
  ovalo(0, 1.317, 0.12, 0.045, CREMA);

  for (const m of [-1, 1]) {
    const x = m * 0.205;
    const y = 1.685;
    // Cuenca oscura y ojo ámbar, redondo y atento
    ovalo(x, y - 0.006, 0.128, 0.12, PELO_HONDO, m * 0.25);
    ovalo(x, y, 0.077, 0.077, TINTA);
    ovalo(x, y, 0.067, 0.066, '#fbf4e8');
    const ix = x - m * 0.004;
    ovalo(ix, y - 0.002, 0.055, 0.059, '#4a2310');
    ovalo(ix, y - 0.008, 0.046, 0.048, '#a5602a');
    ovalo(ix, y - 0.026, 0.03, 0.022, '#cf8a45');
    ovalo(ix, y + 0.002, 0.034, 0.038, '#100909');
    ovalo(x + 0.017, y + 0.024, 0.018, 0.019, '#ffffff');
    ovalo(x - 0.018, y - 0.024, 0.008, 0.008, 'rgba(255,255,255,.8)');
    // Párpado: un solo trazo parejo, para que la mirada sea amable
    c.strokeStyle = TINTA;
    c.lineWidth = 0.019;
    c.beginPath();
    c.moveTo(x - 0.079, y + 0.012);
    c.quadraticCurveTo(x - 0.07, y + 0.079, x, y + 0.079);
    c.quadraticCurveTo(x + 0.07, y + 0.079, x + 0.079, y + 0.012);
    c.stroke();
    // Reflejo de la ceja, claro y levantado
    c.strokeStyle = '#575063';
    c.lineWidth = 0.013;
    c.beginPath();
    c.moveTo(x - m * 0.045, y + 0.112);
    c.quadraticCurveTo(x + m * 0.012, y + 0.128, x + m * 0.066, y + 0.1);
    c.stroke();
  }

  ovalo(0, 1.522, 0.13, 0.09, '#2a2228');
  ovalo(-0.01, 1.563, 0.066, 0.019, '#7d7078');
  ovalo(-0.05, 1.51, 0.027, 0.02, '#0e090c', -0.4);
  ovalo(0.05, 1.51, 0.027, 0.02, '#0e090c', 0.4);
  c.strokeStyle = TINTA;
  c.lineWidth = 0.015;
  c.beginPath();
  c.moveTo(0, 1.435);
  c.lineTo(0, 1.385);
  c.moveTo(-0.185, 1.42);
  c.quadraticCurveTo(-0.1, 1.355, 0, 1.385);
  c.quadraticCurveTo(0.11, 1.352, 0.2, 1.435);
  c.moveTo(0.18, 1.452);
  c.quadraticCurveTo(0.211, 1.444, 0.216, 1.416);
  c.stroke();

  // Pecho claro, en punta y despeinado
  mancha(
    [
      [-0.3, 1.1],
      [-0.1, 1.12],
      [0.1, 1.12],
      [0.3, 1.1],
    ],
    [
      [-0.3, 1.06],
      [-0.2, 0.86],
      [0, 0.7],
      [0.2, 0.86],
      [0.3, 1.06],
    ],
    CREMA,
    0.05,
  );
  // Correa del bolso
  c.strokeStyle = TINTA;
  c.lineWidth = 0.125;
  c.beginPath();
  c.moveTo(0.34, 1.12);
  c.lineTo(-0.66, 0.36);
  c.stroke();
  c.strokeStyle = '#94532c';
  c.lineWidth = 0.1;
  c.stroke();
  c.strokeStyle = 'rgba(60,28,12,.7)';
  c.lineWidth = 0.007;
  c.setLineDash([0.02, 0.016]);
  for (const d of [-0.036, 0.036]) {
    c.beginPath();
    c.moveTo(0.34, 1.12 + d);
    c.lineTo(-0.66, 0.36 + d);
    c.stroke();
  }
  c.setLineDash([]);
  c.save();
  c.translate(0.02, 0.877);
  c.rotate(0.65);
  c.strokeStyle = TINTA;
  c.lineWidth = 0.042;
  c.strokeRect(-0.045, -0.062, 0.09, 0.124);
  c.strokeStyle = '#d9b45a';
  c.lineWidth = 0.025;
  c.strokeRect(-0.045, -0.062, 0.09, 0.124);
  c.restore();
  c.restore();

  // Planta del pie
  const cx = DETALLE.x0 + DETALLE.ancho / 2;
  const k = DETALLE.escala;
  const cy = DETALLE.ancho * 0.6;
  const cojin = (x: number, y: number, rx: number, ry: number, giro = 0) => {
    ovalo(cx + x * k, cy + y * k, (rx + 0.012) * k, (ry + 0.012) * k, TINTA, giro);
    ovalo(cx + x * k, cy + y * k, rx * k, ry * k, ALMOHADILLA, giro);
    ovalo(
      cx + (x - rx * 0.2) * k,
      cy + (y - ry * 0.35) * k,
      rx * 0.5 * k,
      ry * 0.3 * k,
      '#977a7e',
      giro,
    );
  };
  cojin(0, 0.08, 0.115, 0.088);
  for (const [x, y] of [
    [-0.12, -0.065],
    [-0.043, -0.115],
    [0.043, -0.115],
    [0.12, -0.065],
  ])
    cojin(x, y, 0.029, 0.037, x * 3);
  return textura(l);
}

function pintarManta(): THREE.CanvasTexture {
  const W = 2048;
  const H = 512;
  const [l, c] = lienzo(W, H);
  const azar = dados(5);
  const y = (v: number) => (1 - v) * H;
  const banda = (a: number, b: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(0, y(b), W, y(a) - y(b));
  };
  const ROJO = '#cf5230';
  const OCRE = '#eba94a';
  const VERDE = '#3f7f7d';
  banda(0, 1, ROJO);
  // Cuadros del tejido
  for (let i = 0; i < 16; i++) {
    const x = (i / 16) * W;
    c.fillStyle = 'rgba(235,169,74,.75)';
    c.fillRect(x + 20, 0, 9, y(0.5));
    c.fillRect(x + 38, 0, 4, y(0.5));
    c.fillStyle = 'rgba(63,127,125,.8)';
    c.fillRect(x + 84, 0, 7, y(0.5));
  }
  for (const v of [0.62, 0.66, 0.82]) banda(v, v + 0.014, 'rgba(235,169,74,.75)');
  banda(0.73, 0.75, 'rgba(63,127,125,.8)');
  // Greca principal
  banda(0.21, 0.5, OCRE);
  banda(0.228, 0.482, VERDE);
  const paso = W / 32;
  for (let i = 0; i < 32; i++) {
    const x = i * paso;
    c.fillStyle = OCRE;
    c.beginPath();
    c.moveTo(x + paso * 0.16, y(0.25));
    c.lineTo(x + paso * 0.5, y(0.45));
    c.lineTo(x + paso * 0.84, y(0.25));
    c.fill();
    c.fillStyle = i % 2 ? ROJO : '#2c5f60';
    c.beginPath();
    c.moveTo(x + paso * 0.34, y(0.272));
    c.lineTo(x + paso * 0.5, y(0.37));
    c.lineTo(x + paso * 0.66, y(0.272));
    c.fill();
  }
  // Zigzag del ruedo
  c.strokeStyle = OCRE;
  c.lineWidth = 9;
  c.beginPath();
  for (let i = 0; i <= 64; i++) c.lineTo((i / 64) * W, y(i % 2 ? 0.18 : 0.095));
  c.stroke();
  banda(0.05, 0.068, OCRE);
  banda(0, 0.03, '#8f3320');
  // Sombra de los pliegues, a pincel
  for (let i = 0; i < 150; i++) {
    const x = azar() * W;
    const v = azar();
    c.fillStyle = azar() > 0.4 ? 'rgba(92,24,20,.13)' : 'rgba(255,205,140,.12)';
    c.beginPath();
    c.ellipse(x, y(v), 5 + azar() * 14, 50 + azar() * 90, (azar() - 0.5) * 0.3, 0, 7);
    c.fill();
  }
  return textura(l, true);
}

function pintarVendas(): THREE.CanvasTexture {
  const [l, c] = lienzo(512, 256);
  const azar = dados(9);
  c.fillStyle = '#b39d7d';
  c.fillRect(0, 0, 512, 256);
  for (let i = -3; i < 7; i++) {
    const y = i * 52;
    c.fillStyle = i % 2 ? '#a28b6b' : '#c4b08f';
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(512, y + 52);
    c.lineTo(512, y + 90);
    c.lineTo(0, y + 38);
    c.fill();
    c.strokeStyle = 'rgba(58,38,26,.85)';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(512, y + 52);
    c.stroke();
  }
  for (let i = 0; i < 60; i++) {
    c.fillStyle = 'rgba(80,58,40,.16)';
    c.fillRect(azar() * 512, azar() * 256, 20 + azar() * 50, 2);
  }
  return textura(l, true);
}

// ------------------------------------------------------------------ Mallas

const suave = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Cuánto sigue cada punto a los brazos y a la cabeza. */
function pesos(x: number, y: number, z: number): [cabeza: number, brazos: number] {
  const m = Math.abs(x);
  const b = suave(-0.05, 0.13, Math.min(tronco(m, y, z), pata(m, y, z)) - brazo(m, y, z));
  return [suave(CUELLO.y - 0.08, CUELLO.y + 0.14, y) * (1 - b), b];
}

interface Triangulo {
  /** Posición y normal de las tres esquinas. */
  p: P3[];
  n: P3[];
}

/**
 * Pasa la escultura a una malla pintable y con huesos (0 cuerpo, 1 cabeza,
 * 2 brazos). "pintar" dice qué parte del lienzo le toca a cada triángulo.
 */
function armar(
  s: Superficie,
  pintar: (t: Triangulo) => P2[],
  luz: ((x: number, y: number, z: number, n: P3) => number) | null,
): THREE.BufferGeometry {
  const total = s.posicion.length / 3;
  const de = (a: Float32Array, i: number): P3 => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
  const w = Array.from({ length: total }, (_, i) => pesos(...de(s.posicion, i)));
  const claro = luz
    ? Array.from({ length: total }, (_, i) => luz(...de(s.posicion, i), de(s.normal, i)))
    : null;

  const n = s.indice.length;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const hueso = new Uint16Array(n * 4);
  const peso = new Float32Array(n * 4);
  const col = new Float32Array(n * 3).fill(1);
  for (let t = 0; t < n; t += 3) {
    const v = [s.indice[t], s.indice[t + 1], s.indice[t + 2]];
    const tri = { p: v.map((i) => de(s.posicion, i)), n: v.map((i) => de(s.normal, i)) };
    const q = pintar(tri);
    for (let e = 0; e < 3; e++) {
      const o = t + e;
      pos.set(tri.p[e], o * 3);
      nor.set(tri.n[e], o * 3);
      uv.set(q[e], o * 2);
      const [cabeza, brazos] = w[v[e]];
      hueso.set([0, 1, 2, 0], o * 4);
      peso.set([1 - cabeza - brazos, cabeza, brazos, 0], o * 4);
      if (claro) col.fill(claro[v[e]], o * 3, o * 3 + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(hueso, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(peso, 4));
  return geo;
}

/** Cose la costura: si un triángulo la cruza, lo deja completo de un solo lado. */
function coser(q: P2[]): P2[] {
  const us = q.map(([u]) => u);
  if (Math.max(...us) - Math.min(...us) < 0.5) return q;
  return q.map(([u, v]) => [u < 0.5 ? u + 1 : u, v]);
}

function pintarTriangulo({ p, n }: Triangulo): P2[] {
  const medio = (q: number) => (p[0][q] + p[1][q] + p[2][q]) / 3;
  const m = Math.abs(medio(0));
  const y = medio(1);
  const z = medio(2);
  const nz = (n[0][2] + n[1][2] + n[2][2]) / 3;
  const dT = tronco(m, y, z);
  const dB = brazo(m, y, z);
  const dP = pata(m, y, z);
  const enHocico = hocico(m, y, z) < 0.05 && z < -0.18;
  let q: (x: number, y: number) => P2 = () => LISO;
  if (enHocico || (nz < 0.05 && dT <= dB && dT <= dP && z < 0.35))
    q = (x, y) => [(x - FRENTE.x) * FRENTE.escala, (FRENTE.y - y) * FRENTE.escala];
  else if (nz < -0.12 && dP < dB && dP < dT && z < PIE.z + 0.02)
    q = (x, y) => [
      DETALLE.x0 + DETALLE.ancho / 2 + (Math.abs(x) - PIE.x) * DETALLE.escala,
      DETALLE.ancho * 0.6 - (y - PIE.y) * DETALLE.escala,
    ];
  return p.map(([x, y]) => {
    const [a, b] = q(x, y);
    return [a / LADO, 1 - b / LADO];
  });
}

/** Más oscuro donde la figura se encierra: bajo la manta, las axilas, entre las patas. */
function encierro(x: number, y: number, z: number, [a, b, c]: P3): number {
  let tapa = 0;
  for (const [d, f] of [
    [0.06, 1.2],
    [0.14, 0.9],
    [0.26, 0.55],
  ]) {
    const [px, py, pz] = [x + a * d, y + b * d, z + c * d];
    tapa += Math.max(0, d - Math.min(figura(px, py, pz), manta(px, py, pz) + 0.03)) * f;
  }
  return 1 - Math.min(0.5, tapa * 1.3);
}

export interface Pieza {
  geo: THREE.BufferGeometry;
  pintura: THREE.CanvasTexture;
}
export const crearFigura = (): Pieza => ({
  geo: armar(esculpirOso(), pintarTriangulo, encierro),
  pintura: pintarOso(),
});
export const crearManta = (): Pieza => ({
  geo: armar(
    esculpir(manta, [-1, 0.5, -0.55], [1, 1.36, 1.06], 0.037),
    ({ p }) =>
      coser(
        p.map(([x, y, z]) => {
          const a = vuelta(x, z);
          return [a / (Math.PI * 2) + 0.5, Math.max(0.004, (y - ruedo(a)) / (1.24 - ruedo(a)))];
        }),
      ),
    null,
  ),
  pintura: pintarManta(),
});
export const crearVendas = (): Pieza => ({
  geo: armar(
    esculpir(vendas, [-0.96, -0.06, -0.62], [0.96, 1.12, -0.12], 0.034),
    ({ p }) => {
      const y = (p[0][1] + p[1][1] + p[2][1]) / 3;
      const e = EJES[y > 0.58 ? 0 : 1];
      return coser(
        p.map(([x, y, z]) => {
          const { t, giro } = enEje(e, Math.abs(x), y, z);
          return [giro / (Math.PI * 2) + 0.5, (t - e.en) / (e.medio * 2) + 0.5];
        }),
      );
    },
    null,
  ),
  pintura: pintarVendas(),
});
