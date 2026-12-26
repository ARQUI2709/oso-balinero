import * as THREE from 'three';
import { conSombra, matJuguete, matMate, matMetal, pieza, unir } from './material';
import {
  AZUL,
  CREMA,
  MADERA,
  MADERA_OSCURA,
  MOSTAZA,
  PELO,
  PELO_CLARO,
  PI,
  ROJO,
  caja,
  cil,
  esfera,
  redonda,
} from './modelos';

const PIEL = 0xb98d68;
/** Radio de las balineras: el carro va bajito, como los de verdad. */
export const RADIO_RUEDA = 0.23;

export interface Personaje {
  raiz: THREE.Group;
  oso: THREE.Group;
  cabeza: THREE.Group;
  brazos: THREE.Group;
  eje: THREE.Group;
  ruedas: THREE.Object3D[];
}

const malla = (piezas: THREE.BufferGeometry[], mat: THREE.Material = matJuguete) => {
  const m = conSombra(new THREE.Mesh(unir(piezas), mat));
  m.frustumCulled = false;
  return m;
};

/** El oso sentado en su carro. Mira hacia -z. */
export function crearPersonaje(): Personaje {
  const raiz = new THREE.Group();
  raiz.add(malla(tablas()));

  const ruedas: THREE.Object3D[] = [];
  const poner = (padre: THREE.Object3D, x: number, y: number, z: number) => {
    const r = malla(balinera(), matMetal);
    r.position.set(x, y, z);
    padre.add(r);
    ruedas.push(r);
  };
  const eje = new THREE.Group();
  eje.position.set(0, RADIO_RUEDA, -1.02);
  eje.add(
    malla([
      pieza(redonda(1.72, 0.14, 0.24, 0.05), ROJO),
      pieza(cil(0.09, 0.09, 0.2, 14), 0xd5dbe0, { p: [0, 0.13, 0] }),
    ]),
  );
  for (const x of [-0.93, 0.93]) {
    poner(eje, x, 0, 0);
    poner(raiz, x, RADIO_RUEDA, 0.95);
  }
  raiz.add(eje);

  const oso = new THREE.Group();
  oso.position.y = 0.4;
  oso.add(malla(cuerpo()));
  raiz.add(oso);

  const brazos = new THREE.Group();
  brazos.position.set(0, 1.02, 0.2);
  brazos.add(malla(ramas()));
  oso.add(brazos);

  const cabeza = new THREE.Group();
  cabeza.position.set(0, 1.62, 0.2);
  cabeza.add(malla(cara()), malla(sombrero(), matMate));
  oso.add(cabeza);

  raiz.add(malla(cuerdas(), matMate));
  return { raiz, oso, cabeza, brazos, eje, ruedas };
}

function tablas(): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = [];
  for (let i = -1; i <= 1; i++)
    g.push(
      pieza(redonda(0.46, 0.1, 2.5, 0.035), i ? MADERA : 0xdba566, { p: [i * 0.48, 0.35, 0.02] }),
    );
  // Puntillas
  for (const x of [-0.48, 0, 0.48])
    for (const z of [-1.05, 0.95])
      for (const d of [-0.12, 0.12])
        g.push(pieza(cil(0.025, 0.025, 0.02, 8), 0x6f665e, { p: [x + d, 0.405, z] }));
  g.push(
    pieza(redonda(1.62, 0.12, 0.22, 0.04), MADERA_OSCURA, { p: [0, 0.25, 0.95] }),
    pieza(redonda(1.3, 0.08, 0.16, 0.03), MADERA_OSCURA, { p: [0, 0.28, -0.35] }),
  );
  // Espaldar pintado como una chiva
  const r: [number, number, number] = [0.18, 0, 0];
  g.push(
    pieza(redonda(1.46, 0.62, 0.1, 0.05), ROJO, { p: [0, 0.68, 1.14], r }),
    pieza(caja(1.36, 0.055, 0.12), MOSTAZA, { p: [0, 0.91, 1.18], r }),
    pieza(caja(1.36, 0.055, 0.12), MOSTAZA, { p: [0, 0.46, 1.1], r }),
  );
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.27;
    g.push(
      pieza(caja(0.21, 0.21, 0.02), i % 2 ? AZUL : CREMA, {
        p: [x, 0.69, 1.198],
        r: [0.18, 0, PI / 4],
      }),
      pieza(caja(0.1, 0.1, 0.03), i % 2 ? CREMA : ROJO, {
        p: [x, 0.69, 1.205],
        r: [0.18, 0, PI / 4],
      }),
    );
  }
  return g;
}

function balinera(): THREE.BufferGeometry[] {
  const g = [
    pieza(new THREE.TorusGeometry(RADIO_RUEDA - 0.045, 0.045, 10, 30), 0xaeb8c2, {
      r: [0, PI / 2, 0],
      e: [2.5, 1, 1],
    }),
    pieza(new THREE.TorusGeometry(0.09, 0.032, 10, 22), 0x97a2ad, {
      r: [0, PI / 2, 0],
      e: [2.5, 1, 1],
    }),
    pieza(cil(0.065, 0.065, 0.26, 12), 0x8d5a2f, { r: [0, 0, PI / 2] }),
    pieza(cil(0.155, 0.155, 0.1, 22), 0x4b525a, { r: [0, 0, PI / 2] }),
  ];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    g.push(
      pieza(esfera(10), 0xffffff, {
        p: [0, Math.sin(a) * 0.138, Math.cos(a) * 0.138],
        e: [0.075, 0.036, 0.036],
      }),
    );
  }
  return g;
}

function cuerpo(): THREE.BufferGeometry[] {
  const g = [
    pieza(esfera(28), PELO, { p: [0, 0.5, 0.34], e: [0.63, 0.56, 0.56] }),
    pieza(esfera(40), PELO, { p: [0, 0.88, 0.28], e: [0.57, 0.6, 0.47] }),
    pieza(esfera(20), PELO, { p: [0, 1.22, 0.23], e: [0.44, 0.34, 0.37] }),
    // Pechera clara, como la del oso de anteojos
    pieza(esfera(44), CREMA, { p: [0, 1.06, -0.03], e: [0.25, 0.3, 0.16], r: [-0.12, 0, 0] }),
    pieza(esfera(36), PELO_CLARO, { p: [0, 0.52, -0.06], e: [0.4, 0.36, 0.2] }),
    pieza(esfera(12), PELO_CLARO, { p: [0, 0.42, 0.9], e: 0.14 }),
  ];
  for (const x of [-1, 1]) {
    g.push(
      pieza(esfera(18), PELO, { p: [x * 0.4, 0.3, 0.02], e: [0.27, 0.27, 0.4] }),
      pieza(new THREE.CapsuleGeometry(0.2, 0.5, 6, 16), PELO, {
        p: [x * 0.42, 0.24, -0.45],
        r: [PI / 2 + 0.05, 0, x * 0.08],
      }),
      pieza(esfera(18), PELO, { p: [x * 0.45, 0.31, -0.95], e: [0.21, 0.29, 0.16] }),
      pieza(esfera(14), PIEL, { p: [x * 0.45, 0.26, -1.065], e: [0.125, 0.13, 0.06] }),
    );
    for (const d of [-0.1, 0, 0.1])
      g.push(
        pieza(esfera(8), PIEL, {
          p: [x * 0.45 + d, 0.46 - Math.abs(d) * 0.4, -1.05],
          e: [0.04, 0.048, 0.04],
        }),
      );
  }
  return g;
}

function ramas(): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = [];
  for (const x of [-1, 1]) {
    g.push(
      pieza(esfera(18), PELO, { p: [x * 0.44, -0.02, 0.03], e: [0.22, 0.25, 0.25] }),
      pieza(new THREE.CapsuleGeometry(0.17, 0.4, 6, 16), PELO, {
        p: [x * 0.57, -0.17, -0.22],
        r: [PI / 2 - 0.72, 0, x * 0.12],
      }),
      pieza(new THREE.CapsuleGeometry(0.155, 0.3, 6, 16), PELO, {
        p: [x * 0.54, -0.33, -0.55],
        r: [PI / 2 - 0.1, 0, x * -0.22],
      }),
      pieza(esfera(16), PELO_CLARO, { p: [x * 0.49, -0.34, -0.8], e: [0.18, 0.17, 0.18] }),
    );
    for (const d of [-0.08, 0, 0.08])
      g.push(
        pieza(new THREE.ConeGeometry(0.024, 0.1, 7), CREMA, {
          p: [x * 0.49 + d, -0.35, -0.98],
          r: [-PI / 2 - 0.35, 0, 0],
        }),
      );
  }
  return g;
}

function cara(): THREE.BufferGeometry[] {
  const g = [
    pieza(esfera(44), PELO, { e: [0.55, 0.49, 0.5] }),
    pieza(esfera(40), CREMA, { p: [0, -0.2, -0.36], e: [0.28, 0.21, 0.26] }),
    pieza(esfera(40), CREMA, { p: [0, -0.35, -0.13], e: [0.34, 0.17, 0.31] }),
    pieza(esfera(16), 0x17100e, { p: [0, -0.1, -0.605], e: [0.105, 0.075, 0.065] }),
    pieza(esfera(8), 0xffffff, { p: [0.03, -0.065, -0.655], e: [0.028, 0.016, 0.014] }),
    pieza(new THREE.TorusGeometry(0.115, 0.018, 8, 18, PI), 0x3a1712, {
      p: [0, -0.2, -0.6],
      r: [0.25, 0, PI],
    }),
    pieza(esfera(14), CREMA, { p: [0, 0.12, -0.445], e: [0.07, 0.17, 0.06] }),
  ];
  for (const x of [-1, 1])
    g.push(
      pieza(esfera(18), PELO, { p: [x * 0.5, 0.2, 0.06], e: [0.18, 0.19, 0.11] }),
      pieza(esfera(14), PIEL, { p: [x * 0.51, 0.19, -0.03], e: [0.105, 0.115, 0.06] }),
      // Los anteojos que le dan el nombre
      pieza(new THREE.TorusGeometry(0.168, 0.054, 10, 28), CREMA, {
        p: [x * 0.215, 0.05, -0.435],
        r: [0, x * -0.42, 0],
      }),
      pieza(esfera(20), 0xffffff, { p: [x * 0.205, 0.05, -0.415], e: [0.128, 0.143, 0.07] }),
      pieza(esfera(14), 0x1c120e, { p: [x * 0.19, 0.04, -0.47], e: [0.076, 0.09, 0.035] }),
      pieza(esfera(8), 0xffffff, { p: [x * 0.19 + 0.027, 0.078, -0.503], e: 0.024 }),
      pieza(esfera(10), 0xe98f7d, {
        p: [x * 0.32, -0.16, -0.4],
        e: [0.065, 0.04, 0.03],
        r: [0, x * -0.7, 0],
      }),
    );
  return g;
}

/** Sombrero aguadeño: ala ancha apenas levantada, copa hundida y cinta negra. */
function sombrero(): THREE.BufferGeometry[] {
  const PAJA = 0xfff5dd;
  const puntos = (xs: number[][]) => xs.map(([x, y]) => new THREE.Vector2(x, y));
  const ajuste = {
    p: [0, 0.35, 0.03] as [number, number, number],
    r: [-0.1, 0, 0] as [number, number, number],
  };
  return [
    pieza(
      new THREE.LatheGeometry(
        puntos([
          [0.36, 0],
          [0.5, -0.012],
          [0.62, 0.012],
          [0.71, 0.065],
          [0.725, 0.09],
          [0.7, 0.092],
          [0.6, 0.045],
          [0.42, 0.03],
        ]),
        40,
      ),
      PAJA,
      ajuste,
    ),
    pieza(
      new THREE.LatheGeometry(
        puntos([
          [0.425, 0.02],
          [0.41, 0.13],
          [0.375, 0.29],
          [0.345, 0.35],
          [0.29, 0.375],
          [0.2, 0.345],
          [0, 0.325],
        ]),
        36,
      ),
      PAJA,
      ajuste,
    ),
    pieza(
      new THREE.LatheGeometry(
        puntos([
          [0.432, 0.025],
          [0.434, 0.04],
          [0.414, 0.16],
          [0.403, 0.2],
          [0.39, 0.205],
        ]),
        36,
      ),
      0x241c1a,
      ajuste,
    ),
  ];
}

function cuerdas(): THREE.BufferGeometry[] {
  return [-1, 1].map((x) => {
    const curva = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x * 0.49, 1.08, -0.66),
      new THREE.Vector3(x * 0.78, 0.62, -0.8),
      new THREE.Vector3(x * 0.78, 0.28, -1.08),
    );
    return pieza(new THREE.TubeGeometry(curva, 12, 0.024, 6), 0xead9ac);
  });
}
