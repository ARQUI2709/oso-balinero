import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RAMPA } from '../logica/constantes';
import { matBrillo, matMate, matMetal, pieza, unir } from './material';

const PI = Math.PI;
const esfera = (d = 20) => new THREE.SphereGeometry(1, d, Math.round(d * 0.7));
const cil = (a: number, b: number, h: number, n = 14, abierto = false) =>
  new THREE.CylinderGeometry(a, b, h, n, 1, abierto);
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const redonda = (x: number, y: number, z: number, r = 0.05) =>
  new RoundedBoxGeometry(x, y, z, 2, r);
const malla = (piezas: THREE.BufferGeometry[], mat: THREE.Material = matBrillo) => {
  const m = new THREE.Mesh(unir(piezas), mat);
  m.frustumCulled = false;
  return m;
};

const PELO = 0x2e211d;
const PELO_CLARO = 0x46332b;
const CREMA = 0xf6e3bd;
const ROJO = 0xd8322a;
const MOSTAZA = 0xf7b32b;
const AZUL = 0x1f5fa8;
const MADERA = 0xc98a4b;
const MADERA_OSCURA = 0x96602f;
const GUADUA = 0xb9b04e;

export interface Personaje {
  raiz: THREE.Group;
  oso: THREE.Group;
  cabeza: THREE.Group;
  brazos: THREE.Group;
  ruana: THREE.Mesh;
  eje: THREE.Group;
  ruedas: THREE.Object3D[];
}

/** El oso sentado en su carro. Mira hacia -z. */
export function crearPersonaje(): Personaje {
  const raiz = new THREE.Group();

  // --- Carro
  const tablas: THREE.BufferGeometry[] = [];
  for (let i = -1; i <= 1; i++)
    tablas.push(
      pieza(redonda(0.42, 0.11, 2.1, 0.03), i ? MADERA : 0xdaa062, { p: [i * 0.44, 0.44, 0.1] }),
    );
  tablas.push(pieza(redonda(1.5, 0.12, 0.2, 0.03), MADERA_OSCURA, { p: [0, 0.34, 0.85] }));
  // Espaldar pintado como una chiva
  tablas.push(
    pieza(redonda(1.36, 0.5, 0.1, 0.04), ROJO, { p: [0, 0.72, 1.12], r: [0.16, 0, 0] }),
    pieza(caja(1.36, 0.07, 0.12), MOSTAZA, { p: [0, 0.93, 1.155], r: [0.16, 0, 0] }),
    pieza(caja(1.36, 0.07, 0.12), AZUL, { p: [0, 0.54, 1.09], r: [0.16, 0, 0] }),
  );
  for (let i = -2; i <= 2; i++)
    tablas.push(
      pieza(caja(0.17, 0.17, 0.03), i % 2 ? MOSTAZA : CREMA, {
        p: [i * 0.26, 0.735, 1.18],
        r: [0.16, 0, PI / 4],
      }),
    );
  raiz.add(malla(tablas));

  // --- Balineras
  const rueda = () => {
    const n: THREE.BufferGeometry[] = [
      pieza(new THREE.TorusGeometry(0.235, 0.055, 8, 24), 0xc9d2da, {
        r: [0, PI / 2, 0],
        e: [1.9, 1, 1],
      }),
      pieza(new THREE.TorusGeometry(0.115, 0.04, 8, 18), 0xa7b1bb, {
        r: [0, PI / 2, 0],
        e: [1.9, 1, 1],
      }),
      pieza(cil(0.08, 0.08, 0.24, 10), 0x5b4a3c, { r: [0, 0, PI / 2] }),
    ];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2;
      n.push(
        pieza(esfera(8), 0xffffff, { p: [0, Math.sin(a) * 0.175, Math.cos(a) * 0.175], e: 0.045 }),
      );
    }
    return malla(n, matMetal);
  };
  const ruedas: THREE.Object3D[] = [];
  const eje = new THREE.Group();
  eje.position.set(0, 0.3, -0.85);
  eje.add(malla([pieza(redonda(1.7, 0.14, 0.24, 0.04), ROJO)]));
  for (const x of [-0.88, 0.88]) {
    const a = rueda();
    a.position.set(x, 0, 0);
    eje.add(a);
    const b = rueda();
    b.position.set(x * 0.95, 0.3, 0.85);
    raiz.add(b);
    ruedas.push(a, b);
  }
  raiz.add(eje);

  // --- Oso
  const oso = new THREE.Group();
  oso.position.y = 0.5;
  raiz.add(oso);
  const cuerpo = [
    pieza(esfera(), PELO, { p: [0, 0.52, 0.32], e: [0.62, 0.62, 0.56] }),
    pieza(esfera(10), PELO_CLARO, { p: [0, 0.3, 0.88], e: 0.13 }),
  ];
  for (const x of [-1, 1]) {
    cuerpo.push(
      pieza(new THREE.CapsuleGeometry(0.2, 0.62, 5, 12), PELO, {
        p: [x * 0.36, 0.22, -0.42],
        r: [PI / 2 + 0.06, 0, x * 0.1],
      }),
      pieza(esfera(14), PELO, { p: [x * 0.4, 0.3, -0.92], e: [0.2, 0.27, 0.15] }),
      pieza(esfera(12), 0xb98d68, { p: [x * 0.4, 0.29, -1.02], e: [0.12, 0.16, 0.07] }),
    );
  }
  oso.add(malla(cuerpo));

  // Ruana: franjas que caen desde el cuello
  const franjas: [number, THREE.ColorRepresentation][] = [
    [0.1, ROJO],
    [0.42, ROJO],
    [0.52, MOSTAZA],
    [0.6, AZUL],
    [0.7, MOSTAZA],
    [0.92, ROJO],
    [1, CREMA],
  ];
  const radio = (t: number) => 0.27 + 0.53 * Math.pow(t, 0.62);
  const alto = (t: number) => 1.2 - 0.68 * Math.pow(t, 1.35);
  const paño: THREE.BufferGeometry[] = [];
  let t0 = 0;
  for (const [t1, color] of franjas) {
    const pasos = Math.max(1, Math.round((t1 - t0) / 0.1));
    for (let i = 0; i < pasos; i++) {
      const a = t0 + ((t1 - t0) * i) / pasos;
      const b = t0 + ((t1 - t0) * (i + 1)) / pasos;
      paño.push(
        pieza(cil(radio(a), radio(b), alto(a) - alto(b), 28, true), color, {
          p: [0, (alto(a) + alto(b)) / 2, 0],
        }),
      );
    }
    t0 = t1;
  }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * PI * 2;
    paño.push(
      pieza(cil(0.022, 0.012, 0.12, 5), CREMA, {
        p: [Math.sin(a) * 0.8, 0.47, Math.cos(a) * 0.8],
      }),
    );
  }
  const ruana = malla(paño, matMate);
  ruana.position.z = 0.28;
  oso.add(ruana);

  const brazos = new THREE.Group();
  brazos.position.set(0, 0.88, 0.1);
  const ramas: THREE.BufferGeometry[] = [];
  for (const x of [-1, 1])
    ramas.push(
      pieza(new THREE.CapsuleGeometry(0.15, 0.5, 5, 12), PELO, {
        p: [x * 0.52, -0.14, -0.36],
        r: [PI / 2 - 0.45, 0, x * 0.12],
      }),
      pieza(esfera(12), PELO_CLARO, { p: [x * 0.47, -0.27, -0.72], e: 0.17 }),
    );
  brazos.add(malla(ramas));
  oso.add(brazos);

  // Cabeza
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 1.5, 0.22);
  const c: THREE.BufferGeometry[] = [
    pieza(esfera(26), PELO, { e: [0.53, 0.48, 0.49] }),
    pieza(esfera(18), CREMA, { p: [0, -0.2, -0.36], e: [0.27, 0.2, 0.25] }),
    pieza(esfera(18), CREMA, { p: [0, -0.36, -0.12], e: [0.34, 0.16, 0.3] }),
    pieza(esfera(12), 0x17100e, { p: [0, -0.1, -0.6], e: [0.1, 0.07, 0.06] }),
    pieza(new THREE.TorusGeometry(0.11, 0.018, 6, 14, PI), 0x3a1712, {
      p: [0, -0.2, -0.595],
      r: [0.25, 0, PI],
    }),
    pieza(esfera(12), CREMA, { p: [0, 0.12, -0.43], e: [0.07, 0.16, 0.06] }),
  ];
  for (const x of [-1, 1]) {
    c.push(
      pieza(esfera(14), PELO, { p: [x * 0.47, 0.22, 0.06], e: [0.17, 0.18, 0.1] }),
      pieza(esfera(12), 0xb98d68, { p: [x * 0.48, 0.21, -0.02], e: [0.1, 0.11, 0.06] }),
      // Los anteojos que le dan el nombre
      pieza(new THREE.TorusGeometry(0.165, 0.052, 8, 22), CREMA, {
        p: [x * 0.21, 0.05, -0.425],
        r: [0, x * -0.42, 0],
      }),
      pieza(esfera(16), 0xffffff, { p: [x * 0.2, 0.05, -0.405], e: [0.125, 0.14, 0.07] }),
      pieza(esfera(12), 0x1c120e, { p: [x * 0.185, 0.04, -0.46], e: [0.072, 0.085, 0.035] }),
      pieza(esfera(8), 0xffffff, { p: [x * 0.185 + 0.025, 0.075, -0.492], e: 0.022 }),
    );
  }
  // Sombrero aguadeño
  const ala = new THREE.TorusGeometry(0.62, 0.035, 6, 32);
  c.push(
    pieza(cil(0.42, 0.63, 0.07, 32), 0xfff6e0, { p: [0, 0.36, 0.03], r: [-0.08, 0, 0] }),
    pieza(ala, 0xf1e4c4, { p: [0, 0.335, 0.03], r: [PI / 2 - 0.08, 0, 0] }),
    pieza(cil(0.33, 0.4, 0.32, 26), 0xfff6e0, { p: [0, 0.53, 0.02], r: [-0.08, 0, 0] }),
    pieza(cil(0.385, 0.41, 0.1, 26), 0x211a18, { p: [0, 0.43, 0.025], r: [-0.08, 0, 0] }),
    pieza(esfera(18), 0xfff6e0, { p: [0, 0.68, 0.01], e: [0.33, 0.07, 0.33] }),
  );
  cabeza.add(malla(c));
  oso.add(cabeza);

  // Cuerda para timonear
  const cuerdas: THREE.BufferGeometry[] = [];
  for (const x of [-1, 1]) {
    const curva = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x * 0.46, 1.1, -0.68),
      new THREE.Vector3(x * 0.72, 0.62, -0.75),
      new THREE.Vector3(x * 0.72, 0.38, -0.92),
    );
    cuerdas.push(pieza(new THREE.TubeGeometry(curva, 8, 0.024, 5), 0xead9ac));
  }
  raiz.add(malla(cuerdas, matMate));

  return { raiz, oso, cabeza, brazos, ruana, eje, ruedas };
}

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

/** Vaca blanco orejinegro, la raza criolla de la zona cafetera. */
export function geoVaca() {
  const B = 0xfffaf0;
  const N = 0x1f1b1a;
  const g = [
    pieza(new THREE.CapsuleGeometry(0.46, 0.95, 8, 18), B, {
      p: [0, 1.12, 0],
      r: [0, 0, PI / 2],
      e: [1, 1, 0.95],
    }),
    pieza(esfera(16), B, { p: [-0.98, 1.5, 0], e: [0.32, 0.29, 0.27] }),
    pieza(esfera(14), N, { p: [-1.24, 1.42, 0], e: [0.17, 0.17, 0.2] }),
    pieza(new THREE.CapsuleGeometry(0.2, 0.3, 5, 10), B, { p: [-0.75, 1.35, 0], r: [0, 0, 0.9] }),
    pieza(cil(0.03, 0.03, 0.7, 6), B, { p: [0.98, 1.05, 0], r: [0, 0, 0.12] }),
    pieza(esfera(8), N, { p: [1.02, 0.68, 0], e: [0.08, 0.14, 0.08] }),
    pieza(esfera(10), 0xf2a9a0, { p: [0.4, 0.7, 0], e: [0.2, 0.13, 0.18] }),
  ];
  for (const z of [-1, 1]) {
    g.push(
      pieza(esfera(10), N, { p: [-0.88, 1.6, z * 0.34], e: [0.09, 0.09, 0.2], r: [z * 0.3, 0, 0] }),
      pieza(new THREE.ConeGeometry(0.05, 0.24, 8), 0xd9c7a0, {
        p: [-0.95, 1.84, z * 0.17],
        r: [z * 0.4, 0, 0],
      }),
      pieza(esfera(8), N, { p: [-1.13, 1.58, z * 0.2], e: 0.05 }),
    );
    for (const x of [-0.5, 0.5])
      g.push(
        pieza(cil(0.11, 0.09, 0.6, 10), B, { p: [x, 0.42, z * 0.24] }),
        pieza(cil(0.1, 0.11, 0.14, 10), N, { p: [x, 0.07, z * 0.24] }),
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
        pieza(esfera(9), frutas[f], {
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

export function geoBunuelo() {
  const b = new THREE.IcosahedronGeometry(1, 3);
  const p = b.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(
      1 + 0.035 * Math.sin(v.x * 7 + 1) * Math.sin(v.y * 6) + 0.02 * Math.sin(v.z * 11),
    );
    p.setXYZ(i, v.x, v.y, v.z);
  }
  const g = pieza(b, 0xf0a030, { e: 0.36 });
  const luz = pieza(esfera(8), 0xffe09a, { p: [-0.13, 0.2, 0.23], e: [0.08, 0.06, 0.05] });
  return unir([g, luz]);
}

export function geoTinto() {
  return unir([
    pieza(cil(0.42, 0.31, 0.62, 20), 0xfffaf0, { p: [0, 0, 0] }),
    pieza(cil(0.395, 0.375, 0.13, 20), ROJO, { p: [0, 0.02, 0], e: [1, 1, 1] }),
    pieza(cil(0.36, 0.36, 0.03, 20), 0x3b1d10, { p: [0, 0.315, 0] }),
    pieza(new THREE.TorusGeometry(0.17, 0.055, 8, 16), 0xfffaf0, { p: [0.46, 0, 0] }),
    pieza(cil(0.6, 0.45, 0.07, 22), 0xfffaf0, { p: [0, -0.35, 0] }),
    pieza(new THREE.TorusGeometry(0.76, 0.045, 6, 30), 0xffd23f, { p: [0, 0, 0] }),
  ]);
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
