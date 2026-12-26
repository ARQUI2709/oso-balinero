import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RAMPA } from '../logica/constantes';
import { pieza, unir } from './material';

export const PI = Math.PI;
export const esfera = (d = 20) => new THREE.SphereGeometry(1, d, Math.round(d * 0.7));
export const cil = (a: number, b: number, h: number, n = 14, abierto = false) =>
  new THREE.CylinderGeometry(a, b, h, n, 1, abierto);
export const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
export const redonda = (x: number, y: number, z: number, r = 0.05) =>
  new RoundedBoxGeometry(x, y, z, 2, r);

export const PELO = 0x2f1f18;
export const PELO_CLARO = 0x4d3528;
export const CREMA = 0xf6e3bd;
export const ROJO = 0xd8322a;
export const MOSTAZA = 0xf7b32b;
export const AZUL = 0x1f5fa8;
export const MADERA = 0xc98a4b;
export const MADERA_OSCURA = 0x96602f;
const GUADUA = 0xb9b04e;

// ------------------------------------------------------------------ Objetos del camino

export function geoHueco() {
  const g: THREE.BufferGeometry[] = [];
  const disco = (r: number, color: number, y: number, giro: number) => {
    const d = new THREE.CircleGeometry(r, 11);
    const p = d.attributes.position;
    for (let i = 1; i < p.count - 1; i++) {
      const k = 0.86 + 0.26 * Math.abs(Math.sin(i * 2.7));
      p.setXY(i, p.getX(i) * k, p.getY(i) * k);
    }
    p.setXY(p.count - 1, p.getX(1), p.getY(1));
    g.push(pieza(d, color, { p: [0, y, 0], r: [-PI / 2, 0, giro] }));
  };
  disco(1.3, 0x8d8177, 0.03, 0);
  disco(1.08, 0x4b3f38, 0.045, 0.3);
  disco(0.8, 0x1d1614, 0.06, 0.8);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.93;
    g.push(
      pieza(new THREE.IcosahedronGeometry(1, 0), i % 2 ? 0xb3a698 : 0x8f8276, {
        p: [Math.sin(a) * 1.18, 0.07, Math.cos(a) * 1.1],
        e: [0.17, 0.11, 0.15],
        r: [i, i, 0],
      }),
    );
  }
  // El palo con trapo rojo que avisa del hueco
  g.push(
    pieza(cil(0.045, 0.055, 1.7, 6), MADERA_OSCURA, { p: [0.15, 0.8, 0.1], r: [0.05, 0, -0.14] }),
    pieza(caja(0.6, 0.4, 0.04), ROJO, { p: [0.56, 1.42, 0.12], r: [0.1, 0.2, -0.22] }),
  );
  return unir(g);
}

/** Vaca criolla: cuerpo largo, cachos, orejas negras y manchas. Mira hacia -x. */
export function geoVaca() {
  const B = 0xfffaf0;
  const N = 0x2a2422;
  const R = 0xf0a59c;
  const g = [
    pieza(new RoundedBoxGeometry(1.75, 0.84, 0.8, 3, 0.32), B, { p: [0.06, 1.08, 0] }),
    pieza(esfera(12), B, { p: [-0.62, 1.16, 0], e: [0.46, 0.44, 0.39] }),
    pieza(new THREE.CapsuleGeometry(0.21, 0.36, 3, 10), B, {
      p: [-0.92, 1.38, 0],
      r: [0, 0, 0.85],
    }),
    pieza(new RoundedBoxGeometry(0.5, 0.42, 0.42, 2, 0.17), B, {
      p: [-1.2, 1.62, 0],
      r: [0, 0, 0.18],
    }),
    pieza(new RoundedBoxGeometry(0.3, 0.3, 0.4, 2, 0.13), R, {
      p: [-1.45, 1.51, 0],
      r: [0, 0, 0.18],
    }),
    pieza(cil(0.035, 0.025, 0.72, 6), B, { p: [0.98, 1.02, 0], r: [0, 0, 0.14] }),
    pieza(esfera(8), N, { p: [1.04, 0.64, 0], e: [0.08, 0.15, 0.08] }),
    pieza(esfera(8), R, { p: [0.48, 0.68, 0], e: [0.22, 0.14, 0.2] }),
    // Manchas
    pieza(esfera(9), N, { p: [0.42, 1.2, 0.3], e: [0.34, 0.27, 0.13] }),
    pieza(esfera(9), N, { p: [-0.3, 1.02, 0.33], e: [0.2, 0.17, 0.09] }),
    pieza(esfera(9), N, { p: [0.15, 1.4, -0.12], e: [0.4, 0.13, 0.3] }),
    pieza(esfera(9), N, { p: [-0.36, 1.1, -0.33], e: [0.3, 0.24, 0.1] }),
    pieza(esfera(9), N, { p: [0.62, 1.05, -0.32], e: [0.24, 0.26, 0.11] }),
  ];
  for (const z of [-1, 1]) {
    g.push(
      pieza(esfera(8), N, {
        p: [-1.05, 1.72, z * 0.36],
        e: [0.09, 0.09, 0.2],
        r: [z * 0.35, 0, 0],
      }),
      pieza(new THREE.ConeGeometry(0.055, 0.3, 8), 0xe6d5ac, {
        p: [-1.1, 1.92, z * 0.17],
        r: [z * 0.35, 0, 0.2],
      }),
      pieza(esfera(8), 0xffffff, { p: [-1.33, 1.7, z * 0.19], e: [0.07, 0.08, 0.05] }),
      pieza(esfera(8), 0x17100e, { p: [-1.36, 1.7, z * 0.215], e: [0.045, 0.055, 0.035] }),
      pieza(esfera(6), 0xa85d58, { p: [-1.6, 1.53, z * 0.09], e: 0.032 }),
    );
    for (const x of [-0.56, 0.68])
      g.push(
        pieza(cil(0.13, 0.095, 0.6, 12), B, { p: [x, 0.46, z * 0.25] }),
        pieza(cil(0.1, 0.12, 0.17, 12), N, { p: [x, 0.085, z * 0.25] }),
      );
  }
  return unir(g);
}

export function geoPuesto() {
  const g = [
    pieza(caja(2.3, 0.75, 1), 0x2a7f86, { p: [0, 0.5, 0] }),
    pieza(caja(2.44, 0.1, 1.16), MADERA, { p: [0, 0.92, 0] }),
    pieza(caja(2.32, 0.12, 1.02), MOSTAZA, { p: [0, 0.32, 0] }),
  ];
  for (const x of [-1.08, 1.08])
    for (const z of [-0.45, 0.45])
      g.push(pieza(cil(0.05, 0.05, 2.2, 7), GUADUA, { p: [x, 1.1, z] }));
  // Toldo a rayas
  for (let i = 0; i < 8; i++) {
    const x = -1.225 + i * 0.35;
    const color = i % 2 ? 0xfff6e6 : ROJO;
    for (const l of [-1, 1])
      g.push(pieza(caja(0.35, 0.05, 0.86), color, { p: [x, 2.35, l * 0.38], r: [l * 0.42, 0, 0] }));
    g.push(pieza(cil(0.175, 0.175, 0.05, 12), color, { p: [x, 2.14, 0.79], r: [PI / 2, 0, 0] }));
  }
  // Frutas
  const frutas = [0xf28c1e, 0xe2392f, 0x8bbf3f, 0xf7c92f, 0x8a3b7a];
  for (let f = 0; f < 5; f++)
    for (let i = 0; i < 5; i++) {
      const arriba = i > 3;
      g.push(
        pieza(esfera(7), frutas[f], {
          p: [
            -0.92 + f * 0.46 + (arriba ? 0 : ((i % 2) - 0.5) * 0.21),
            arriba ? 1.24 : 1.07,
            arriba ? 0.24 : i < 2 ? 0.4 : 0.14,
          ],
          e: 0.125,
        }),
      );
    }
  return unir(g);
}

export function geoRampa() {
  const { largo, alto, medioAncho } = RAMPA;
  const angulo = Math.atan2(alto, largo);
  const l = Math.hypot(largo, alto);
  const g: THREE.BufferGeometry[] = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    g.push(
      pieza(caja(medioAncho * 2, 0.09, l / n - 0.03), i % 2 ? MADERA : 0xdca769, {
        p: [0, t * alto, -t * largo],
        r: [angulo, 0, 0],
      }),
    );
  }
  // Flechas amarillas
  for (let k = 0; k < 3; k++)
    for (const x of [-1, 1]) {
      const t = 0.27 + k * 0.25;
      const q = new THREE.Quaternion()
        .setFromEuler(new THREE.Euler(angulo, 0, 0))
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, x * 0.75, 0)));
      const e = new THREE.Euler().setFromQuaternion(q);
      g.push(
        pieza(caja(0.95, 0.04, 0.22), 0xffd23f, {
          p: [x * 0.33, t * alto + 0.07, -t * largo],
          r: [e.x, e.y, e.z],
        }),
      );
    }
  for (const x of [-medioAncho, medioAncho])
    g.push(
      pieza(cil(0.1, 0.1, l, 8), GUADUA, {
        p: [x, alto / 2, -largo / 2],
        r: [PI / 2 + angulo, 0, 0],
      }),
      pieza(cil(0.1, 0.1, alto, 8), GUADUA, { p: [x, alto / 2, -largo] }),
      pieza(cil(0.08, 0.08, alto / 2, 8), GUADUA, { p: [x, alto / 4, -largo / 2] }),
    );
  return unir(g);
}

/** Taza grande de tinto con su plato, vista desde atrás del oso. */
export function geoTinto() {
  const perfil = [
    [0.2, -0.36],
    [0.34, -0.3],
    [0.44, -0.08],
    [0.49, 0.3],
    [0.46, 0.33],
    [0.42, 0.28],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return unir([
    pieza(new THREE.LatheGeometry(perfil, 28), 0xfffaf0),
    pieza(cil(0.472, 0.435, 0.16, 28, true), ROJO, { p: [0, 0.03, 0], e: 1.012 }),
    pieza(cil(0.43, 0.43, 0.02, 28), 0x4a2413, { p: [0, 0.25, 0] }),
    pieza(new THREE.TorusGeometry(0.33, 0.03, 6, 24), 0xa9683a, {
      p: [0, 0.26, 0],
      r: [PI / 2, 0, 0],
      e: [1, 1, 0.4],
    }),
    pieza(new THREE.TorusGeometry(0.18, 0.06, 10, 20), 0xfffaf0, { p: [0.55, 0, 0] }),
    pieza(cil(0.72, 0.5, 0.07, 30), 0xfffaf0, { p: [0, -0.4, 0] }),
    pieza(new THREE.TorusGeometry(0.71, 0.03, 6, 30), ROJO, {
      p: [0, -0.37, 0],
      r: [PI / 2, 0, 0],
    }),
  ]);
}

/** Rayo amarillo que flota sobre el tinto: el mismo dibujo del turbo en pantalla. */
export function geoRayo() {
  const f = new THREE.Shape(
    [
      [0.1, 0.62],
      [-0.34, -0.06],
      [-0.04, -0.06],
      [-0.14, -0.62],
      [0.34, 0.12],
      [0.03, 0.12],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  const g = new THREE.ExtrudeGeometry(f, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSize: 0.045,
    bevelThickness: 0.045,
    bevelSegments: 2,
  });
  return unir([pieza(g, 0xffd02e, { p: [0, 0, -0.06] })]);
}

// ------------------------------------------------------------------ Paisaje

export function geoCafeto() {
  const g: THREE.BufferGeometry[] = [];
  const hojas: [number, number, number, number, number][] = [
    [0, 0.5, 0, 0.72, 0x2c7a3c],
    [0.2, 0.95, 0.1, 0.52, 0x379147],
    [-0.12, 1.3, -0.06, 0.34, 0x49a653],
  ];
  for (const [x, y, z, r, color] of hojas)
    g.push(
      pieza(new THREE.IcosahedronGeometry(1, 1), color, {
        p: [x, y, z],
        e: [r, r * 0.8, r],
        r: [x * 9, y * 5, 0],
      }),
    );
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    const y = 0.42 + (i % 4) * 0.24;
    const r = 0.7 - y * 0.22;
    g.push(
      pieza(new THREE.OctahedronGeometry(1, 0), 0xe0362c, {
        p: [Math.sin(a) * r, y, Math.cos(a) * r],
        e: 0.085,
      }),
    );
  }
  return unir(g);
}

export function geoPalma() {
  const g: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++)
    g.push(
      pieza(cil(0.17 - i * 0.008, 0.18 - i * 0.008, 2.1, 9), 0xd9d3c0, { p: [0, 1 + i * 2, 0] }),
      pieza(cil(0.19 - i * 0.008, 0.19 - i * 0.008, 0.1, 9), 0x8f8a78, { p: [0, 2 + i * 2, 0] }),
    );
  for (let i = 0; i < 12; i++) {
    const sube = i % 2 ? 1.5 : 0.5;
    g.push(hoja((i / 12) * PI * 2, 12.1, 2.9, sube, 0.34, i % 2 ? 0x4a9e55 : 0x35874a));
  }
  return unir(g);
}

/** Hoja larga que sale del centro, sube y se dobla por su peso. */
function hoja(giro: number, y: number, largo: number, sube: number, ancho: number, color: number) {
  const n = 7;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const w = ancho * Math.sin(PI * (0.08 + t * 0.92));
    const alto = sube * t * 1.6 - (sube + 0.9) * t * t;
    pos.push(-w, alto - w * 0.35, t * largo, 0, alto, t * largo, w, alto - w * 0.35, t * largo);
    if (k < n)
      for (const c of [0, 1]) {
        const a = k * 3 + c;
        idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return pieza(g, color, { p: [0, y, 0], r: [0, giro, 0] });
}

export function geoPlatano() {
  const g = [pieza(cil(0.13, 0.19, 1.7, 8), 0x9fae4f, { p: [0, 0.85, 0] })];
  for (let i = 0; i < 8; i++)
    g.push(
      hoja(
        i * 0.785 + (i % 2) * 0.2,
        1.65,
        1.7,
        i % 2 ? 1.1 : 1.9,
        0.32,
        i % 2 ? 0x5fb043 : 0x7ccb50,
      ),
    );
  g.push(
    pieza(new THREE.CapsuleGeometry(0.13, 0.28, 4, 8), 0xd9c83a, {
      p: [0.28, 1.55, 0.28],
      r: [0.3, 0, -0.3],
    }),
  );
  return unir(g);
}

/** Casa paisa: muros blancos, zócalo y balcón de color, teja de barro. Mira hacia +x. */
export function geoCasa(principal: number, segundo: number) {
  const g = [
    pieza(caja(5, 4.6, 7), 0xfff8ea, { p: [0, 2.3, 0] }),
    pieza(caja(5.06, 0.9, 7.06), principal, { p: [0, 0.45, 0] }),
    pieza(caja(1.3, 0.14, 7.2), segundo, { p: [3, 2.5, 0] }),
    pieza(caja(0.08, 0.1, 7.2), principal, { p: [3.6, 3.35, 0] }),
  ];
  for (let i = 0; i <= 14; i++)
    g.push(
      pieza(caja(0.06, 0.8, 0.09), i % 2 ? segundo : principal, { p: [3.6, 2.95, -3.5 + i * 0.5] }),
    );
  for (const z of [-3.5, -1.17, 1.17, 3.5])
    g.push(pieza(caja(0.15, 4.6, 0.15), segundo, { p: [3.6, 2.3, z] }));
  for (const z of [-2.3, 0, 2.3]) {
    for (const y of [1.15, 3.45])
      g.push(
        pieza(caja(0.1, 1.75, 1.15), segundo, { p: [2.5, y, z] }),
        pieza(caja(0.12, 1.5, 0.42), principal, { p: [2.53, y, z - 0.24] }),
        pieza(caja(0.12, 1.5, 0.42), principal, { p: [2.53, y, z + 0.24] }),
      );
    g.push(
      pieza(esfera(8), z ? 0xe64a7b : 0xf7b32b, { p: [3.72, 3.4, z + 0.5], e: [0.2, 0.18, 0.34] }),
    );
  }
  for (const z of [-3.53, 3.53])
    g.push(
      pieza(caja(1.1, 1.2, 0.1), segundo, { p: [0.4, 3.3, z] }),
      pieza(caja(0.9, 1, 0.12), principal, { p: [0.4, 3.3, z] }),
    );
  for (const l of [-1, 1])
    g.push(
      pieza(caja(4.4, 0.22, 8), 0xbf5a36, { p: [l * 2 + 0.35, 5.25, 0], r: [0, 0, l * -0.42] }),
      ...[-3, -2, -1, 0, 1, 2, 3].map((z) =>
        pieza(caja(4.4, 0.1, 0.35), 0xd57347, {
          p: [l * 2 + 0.35, 5.38, z * 1.15],
          r: [0, 0, l * -0.42],
        }),
      ),
    );
  // Triángulos de fachada
  for (const z of [-3.4, 3.4]) {
    const f = new THREE.Shape([
      new THREE.Vector2(-2.5, 0),
      new THREE.Vector2(2.5, 0),
      new THREE.Vector2(0.35, 1.35),
    ]);
    g.push(pieza(new THREE.ShapeGeometry(f), 0xfff8ea, { p: [0, 4.6, z] }));
  }
  return unir(g);
}

/** Jeep cargado de bultos y plátano, parqueado a la orilla. */
export function geoJeep() {
  const g = [
    pieza(redonda(1.6, 0.6, 3.1, 0.08), 0x2f8f6b, { p: [0, 0.85, 0] }),
    pieza(redonda(1.2, 0.42, 1.1, 0.08), 0x2f8f6b, { p: [0, 1.25, -1] }),
    pieza(caja(1.45, 0.6, 0.06), 0xbfe3ee, { p: [0, 1.7, -0.45], r: [0.15, 0, 0] }),
    pieza(caja(1.7, 0.1, 0.4), 0xdedede, { p: [0, 0.65, -1.62] }),
  ];
  for (const x of [-0.8, 0.8])
    for (const z of [-1, 1.05])
      g.push(
        pieza(cil(0.42, 0.42, 0.28, 16), 0x26211f, { p: [x, 0.42, z], r: [0, 0, PI / 2] }),
        pieza(cil(0.2, 0.2, 0.3, 12), 0xf7b32b, { p: [x, 0.42, z], r: [0, 0, PI / 2] }),
      );
  for (const x of [-0.45, 0.45])
    g.push(pieza(cil(0.15, 0.15, 0.1, 12), 0xfff3b0, { p: [x, 1.25, -1.56], r: [PI / 2, 0, 0] }));
  const bultos: [number, number, number][] = [
    [-0.4, 1.5, 0.3],
    [0.4, 1.5, 0.3],
    [-0.4, 1.5, 1.1],
    [0.4, 1.5, 1.1],
    [0, 2, 0.5],
    [0, 2, 1.1],
  ];
  for (const [i, p] of bultos.entries())
    g.push(pieza(esfera(12), i % 2 ? 0xd8b67a : 0xcaa566, { p, e: [0.46, 0.32, 0.42] }));
  g.push(
    pieza(new THREE.CapsuleGeometry(0.3, 0.6, 4, 10), 0x79b93f, {
      p: [0, 2.5, 0.8],
      r: [PI / 2, 0, 0.3],
    }),
  );
  return unir(g);
}

export function geoCerca() {
  return unir([
    pieza(cil(0.09, 0.09, 1.25, 7), GUADUA, { p: [0, 0.62, 0] }),
    pieza(cil(0.06, 0.06, 3, 6), 0xc9c062, { p: [0, 0.98, -1.5], r: [PI / 2, 0, 0] }),
    pieza(cil(0.06, 0.06, 3, 6), 0xc9c062, { p: [0, 0.52, -1.5], r: [PI / 2, 0, 0] }),
  ]);
}

/** Cuerda de banderines de lado a lado, como en las fiestas del pueblo. */
export function geoBanderines() {
  const colores = [ROJO, MOSTAZA, 0x2f8f5b, AZUL, 0xe8588a, CREMA];
  const g: THREE.BufferGeometry[] = [];
  const alto = (x: number) => 9.2 + (x / 7.6) ** 2 * 1.9;
  for (const x of [-7.6, 7.6])
    g.push(
      pieza(cil(0.1, 0.13, 11.4, 9), GUADUA, { p: [x, 5.6, 0] }),
      pieza(esfera(10), ROJO, { p: [x, 11.35, 0], e: 0.17 }),
    );
  const n = 22;
  for (let i = 0; i < n; i++) {
    const a = -7.6 + (15.2 * i) / n;
    const b = -7.6 + (15.2 * (i + 1)) / n;
    const m = (a + b) / 2;
    const inclina = Math.atan2(alto(b) - alto(a), b - a);
    g.push(
      pieza(cil(0.02, 0.02, Math.hypot(b - a, alto(b) - alto(a)), 5), 0xfff6e6, {
        p: [m, alto(m), 0],
        r: [0, 0, PI / 2 + inclina],
      }),
    );
    const f = new THREE.Shape([
      new THREE.Vector2(-0.28, 0),
      new THREE.Vector2(0.28, 0),
      new THREE.Vector2(0, -0.78),
    ]);
    g.push(
      pieza(new THREE.ShapeGeometry(f), colores[i % colores.length], {
        p: [m, alto(m), 0],
        r: [(i % 3) * 0.16 - 0.16, 0, inclina],
      }),
    );
  }
  return unir(g);
}

/** Mata de pasto con flores para la orilla del camino. */
export function geoMata(flor: number) {
  const g: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    const c = new THREE.ConeGeometry(0.055, 0.5 + (i % 3) * 0.13, 4);
    g.push(
      pieza(c, i % 2 ? 0x5fa83d : 0x86c955, {
        p: [Math.sin(a) * 0.17, 0.25, Math.cos(a) * 0.17],
        r: [Math.cos(a) * 0.42, 0, -Math.sin(a) * 0.42],
      }),
    );
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + 0.4;
    const x = Math.sin(a) * 0.26;
    const z = Math.cos(a) * 0.26;
    const y = 0.5 + (i % 2) * 0.13;
    g.push(
      pieza(new THREE.IcosahedronGeometry(1, 1), flor, { p: [x, y, z], e: [0.1, 0.07, 0.1] }),
      pieza(new THREE.IcosahedronGeometry(1, 0), 0xffe27a, { p: [x, y + 0.055, z], e: 0.045 }),
    );
  }
  return unir(g);
}

/** Piedra de derrumbe: redonda pero golpeada, con vetas de tierra. */
export function geoPiedra() {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const bulto =
      0.09 * Math.sin(v.x * 4 + 1) * Math.sin(v.y * 3.4) +
      0.07 * Math.sin(v.z * 5.2 + v.x * 2) +
      0.05 * Math.sin(v.y * 8 + v.z * 3);
    v.multiplyScalar(1 + bulto);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const piedra = pieza(g, 0x8f8378);
  // Manchas pintadas: tierra húmeda por un lado y musgo por el otro
  const c = piedra.attributes.color;
  const q = piedra.attributes.position;
  const tonos = [0x8f8378, 0x7a6a5c, 0xa89b8d, 0x9a6a3c].map((h) => new THREE.Color(h));
  for (let i = 0; i < q.count; i += 3) {
    const n = Math.sin(q.getX(i) * 5.1 + q.getY(i) * 3.3) + Math.sin(q.getZ(i) * 4.7);
    const t = tonos[n > 1 ? 2 : n < -1 ? 1 : n < -0.55 ? 3 : 0];
    for (let k = 0; k < 3; k++) c.setXYZ(i + k, t.r, t.g, t.b);
  }
  return piedra;
}

/** Valla de obra de lado a lado de dos carriles, con conos y luz. */
export function geoValla() {
  const NARANJA = 0xf47b20;
  const BLANCO = 0xfff6e6;
  const g: THREE.BufferGeometry[] = [];
  for (const y of [0.52, 0.94]) {
    g.push(pieza(caja(4.7, 0.27, 0.09), BLANCO, { p: [0, y, 0] }));
    for (let i = -5; i <= 5; i++)
      g.push(
        pieza(caja(0.2, 0.33, 0.1), NARANJA, {
          p: [i * 0.43, y, 0],
          r: [0, 0, -0.55],
          e: [1, 0.96, 1.04],
        }),
      );
  }
  for (const x of [-1.95, 1.95])
    for (const l of [-1, 1])
      g.push(
        pieza(caja(0.11, 1.22, 0.09), MADERA_OSCURA, {
          p: [x, 0.56, l * 0.24],
          r: [l * 0.4, 0, 0],
        }),
      );
  for (const x of [-1.95, 1.95])
    g.push(
      pieza(cil(0.12, 0.14, 0.12, 12), 0x3a3230, { p: [x, 1.17, 0] }),
      pieza(esfera(12), 0xffc22e, { p: [x, 1.31, 0], e: [0.15, 0.17, 0.15] }),
    );
  for (const x of [-2.62, 2.62])
    g.push(
      pieza(caja(0.52, 0.06, 0.52), 0xd9601a, { p: [x, 0.04, 0.1] }),
      pieza(cil(0.06, 0.2, 0.68, 16), NARANJA, { p: [x, 0.4, 0.1] }),
      pieza(cil(0.105, 0.15, 0.17, 16), BLANCO, { p: [x, 0.44, 0.1], e: 1.03 }),
    );
  return unir(g);
}

/** Arco de guadua que marca cada kilómetro. El letrero va aparte porque cambia. */
export function geoArco() {
  const g: THREE.BufferGeometry[] = [];
  for (const x of [-7.7, 7.7]) {
    for (const d of [-0.22, 0.22]) {
      g.push(pieza(cil(0.13, 0.15, 13.4, 9), GUADUA, { p: [x + d, 6.7, 0] }));
      for (let y = 1.4; y < 13; y += 1.9)
        g.push(pieza(cil(0.17, 0.17, 0.12, 9), 0x8d8636, { p: [x + d, y, 0] }));
    }
    g.push(pieza(esfera(12), ROJO, { p: [x, 13.6, 0], e: 0.32 }));
  }
  for (const y of [9.3, 12.5])
    g.push(pieza(cil(0.13, 0.13, 15.8, 9), GUADUA, { p: [0, y, 0], r: [0, 0, PI / 2] }));
  return unir(g);
}
