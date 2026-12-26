import * as THREE from 'three';
import { conSombra, matJuguete, matMate, matMetal, matOso, pieza, unir } from './material';
import {
  AZUL,
  CREMA,
  MADERA,
  MADERA_OSCURA,
  MOSTAZA,
  PI,
  ROJO,
  caja,
  cil,
  esfera,
  redonda,
} from './modelos';
import { CUELLO, HOMBRO, crearFigura } from './oso';

/** Radio de las balineras: el carro va bajito, como los de verdad. */
export const RADIO_RUEDA = 0.23;

export interface Personaje {
  raiz: THREE.Group;
  oso: THREE.Group;
  cabeza: THREE.Bone;
  brazos: THREE.Bone;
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
      pieza(cil(0.09, 0.09, 0.2, 14), 0x98a2aa, { p: [0, 0.13, 0] }),
    ]),
  );
  for (const x of [-0.93, 0.93]) {
    poner(eje, x, 0, 0);
    poner(raiz, x, RADIO_RUEDA, 0.95);
  }
  raiz.add(eje);

  // Una sola figura con tres huesos por dentro: se dobla sin separarse
  const oso = new THREE.Group();
  oso.position.y = 0.4;
  raiz.add(oso);
  const base = new THREE.Bone();
  const cabeza = new THREE.Bone();
  const brazos = new THREE.Bone();
  cabeza.position.set(0, CUELLO.y, CUELLO.z);
  brazos.position.set(0, HOMBRO.y, HOMBRO.z);
  base.add(cabeza, brazos);
  oso.add(base);

  const { geo, pintura } = crearFigura();
  matOso.map = pintura;
  const piel = conSombra(new THREE.SkinnedMesh(geo, matOso));
  piel.frustumCulled = false;
  oso.add(piel);
  const riendas = conSombra(new THREE.SkinnedMesh(cuerdas(), matMate));
  riendas.frustumCulled = false;
  raiz.add(riendas);
  raiz.updateMatrixWorld(true);
  const esqueleto = new THREE.Skeleton([base, cabeza, brazos]);
  piel.bind(esqueleto);
  riendas.bind(esqueleto);

  const copa = malla(sombrero(), matMate);
  copa.position.set(0, 1.98 - CUELLO.y, 0.19 - CUELLO.z);
  copa.rotation.x = -0.1;
  copa.scale.setScalar(1.1);
  cabeza.add(copa);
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

/** Aro macizo de acero, con cantos biselados. El eje de giro es x. */
function aro(interior: number, exterior: number, ancho: number, color: number) {
  const b = 0.014;
  const m = ancho / 2;
  const r: [number, number, number] = [0, 0, -PI / 2];
  const N = 40;
  const g = [
    pieza(new THREE.CylinderGeometry(exterior, exterior, ancho - b * 2, N, 1, true), color, { r }),
    pieza(new THREE.CylinderGeometry(interior, interior, ancho, N, 1, true), color, { r }),
  ];
  for (const l of [-1, 1]) {
    const [arriba, abajo] = l > 0 ? [exterior - b, exterior] : [exterior, exterior - b];
    g.push(
      pieza(new THREE.CylinderGeometry(arriba, abajo, b, N, 1, true), color, {
        p: [l * (m - b / 2), 0, 0],
        r,
      }),
      pieza(new THREE.RingGeometry(interior, exterior - b, N), color, {
        p: [l * m, 0, 0],
        r: [0, (l * PI) / 2, 0],
      }),
    );
  }
  return g;
}

/** Rodamiento de bolas: aro macizo afuera, aro al centro y las bolas apretadas entre los dos. */
function balinera(): THREE.BufferGeometry[] {
  const ACERO = 0x8b97a2;
  const ancho = 0.16;
  const paso = 0.132;
  const g = [
    ...aro(0.176, RADIO_RUEDA, ancho, ACERO),
    ...aro(0.05, 0.088, ancho, ACERO),
    // Fondo oscuro de la canal, punta del eje de madera y su tornillo
    pieza(cil(0.176, 0.176, 0.1, 32), 0x0c0e10, { r: [0, 0, PI / 2] }),
    pieza(cil(0.05, 0.05, 0.21, 16), MADERA_OSCURA, { r: [0, 0, PI / 2] }),
    pieza(cil(0.022, 0.022, 0.24, 6), 0x5d656c, { r: [0, 0, PI / 2] }),
  ];
  const bolas = 9;
  for (let i = 0; i < bolas; i++) {
    const a = (i / bolas) * PI * 2;
    g.push(
      pieza(esfera(18), 0xd3dbe1, {
        p: [0, Math.sin(a) * paso, Math.cos(a) * paso],
        e: [0.082, 0.042, 0.042],
      }),
    );
  }
  return g;
}

/** Sombrero aguadeño: ala ancha apenas levantada, copa hundida y cinta negra. */
function sombrero(): THREE.BufferGeometry[] {
  const PAJA = 0xfff5dd;
  const puntos = (xs: number[][]) => xs.map(([x, y]) => new THREE.Vector2(x, y));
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
    ),
  ];
}

/** Las riendas siguen a las manos por un extremo y al eje por el otro. */
function cuerdas(): THREE.BufferGeometry {
  const largo = 14;
  const partes = [-1, 1].map((x) => {
    const curva = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x * 0.5, 1.16, -0.68),
      new THREE.Vector3(x * 0.82, 0.62, -0.84),
      new THREE.Vector3(x * 0.78, 0.28, -1.08),
    );
    const tubo = new THREE.TubeGeometry(curva, largo, 0.026, 7);
    const u = tubo.toNonIndexed().attributes.uv;
    const g = pieza(tubo, 0xead9ac);
    const n = g.attributes.position.count;
    const hueso = new Uint16Array(n * 4);
    const peso = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const w = (1 - u.getX(i)) ** 1.5;
      hueso.set([0, 2, 0, 0], i * 4);
      peso.set([1 - w, w, 0, 0], i * 4);
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(hueso, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(peso, 4));
    return g;
  });
  return unir(partes);
}
