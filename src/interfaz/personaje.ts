import * as THREE from 'three';
import {
  conSombra,
  entintar,
  matJuguete,
  matMate,
  matMetal,
  matOso,
  matTela,
  pieza,
  unir,
} from './material';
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
import { CUELLO, HOMBRO, MANO, PIE, SOMBRERO, crearFigura, crearManta, crearVendas } from './oso';
import { geoSombrero, pinturaSombrero } from './sombrero';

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
  return entintar(m, 'fina');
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

  const conHuesos = (geo: THREE.BufferGeometry, mat: THREE.Material, padre = oso) => {
    const m = conSombra(new THREE.SkinnedMesh(geo, mat));
    m.frustumCulled = false;
    padre.add(entintar(m));
    return m;
  };
  const piel = crearFigura();
  matOso.map = piel.pintura;
  const manta = crearManta();
  const vendas = crearVendas();
  const mallas = [
    conHuesos(piel.geo, matOso),
    conHuesos(manta.geo, matTela(manta.pintura)),
    conHuesos(vendas.geo, matTela(vendas.pintura)),
    conHuesos(garras(), matJuguete),
    conHuesos(cuerdas(), matMate, raiz),
  ];
  oso.add(malla(bolso()));
  raiz.updateMatrixWorld(true);
  const esqueleto = new THREE.Skeleton([base, cabeza, brazos]);
  for (const m of mallas) {
    m.bind(esqueleto);
    (m.children[0] as THREE.SkinnedMesh).bind(esqueleto);
  }

  // El sombrero es otra figura, encajada en la cabeza y pegada a su hueso
  const sombrero = conSombra(new THREE.Mesh(geoSombrero(), matTela(pinturaSombrero())));
  sombrero.frustumCulled = false;
  sombrero.position.set(0, SOMBRERO.y - CUELLO.y, SOMBRERO.z - CUELLO.z);
  sombrero.rotation.x = SOMBRERO.inclina;
  cabeza.add(entintar(sombrero));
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

/** Garras: van con la mano o con el pie que les toca. */
function garras(): THREE.BufferGeometry {
  const COLOR = 0x6d574c;
  const g: THREE.BufferGeometry[] = [];
  const poner = (x: number, y: number, z: number, r: [number, number, number], hueso: number) => {
    const c = pieza(new THREE.ConeGeometry(0.03, 0.125, 9), COLOR, { p: [x, y, z], r });
    const n = c.attributes.position.count;
    const indices = new Uint16Array(n * 4);
    const peso = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      indices[i * 4] = hueso;
      peso[i * 4] = 1;
    }
    c.setAttribute('skinIndex', new THREE.BufferAttribute(indices, 4));
    c.setAttribute('skinWeight', new THREE.BufferAttribute(peso, 4));
    g.push(c);
  };
  for (const m of [-1, 1]) {
    for (const d of [-0.096, -0.032, 0.032, 0.096])
      poner(
        m * MANO.x + d,
        MANO.y - 0.035 - d * d * 3,
        MANO.z - 0.235 + d * d * 6,
        [-PI / 2 - 0.75, 0, 0],
        2,
      );
    for (const d of [-0.14, -0.07, 0, 0.07, 0.14])
      poner(m * PIE.x + d, PIE.y + 0.3 - d * d * 4.5, PIE.z - 0.07, [-0.5, 0, -d * 2.2], 0);
  }
  return unir(g);
}

/** Bolso de cuero al costado. */
function bolso(): THREE.BufferGeometry[] {
  const CUERO = 0x94532c;
  const [x, y, z] = [-0.75, 0.36, 0.3];
  return [
    pieza(redonda(0.23, 0.42, 0.52, 0.08), CUERO, { p: [x, y, z], r: [0, 0, 0.06] }),
    pieza(redonda(0.06, 0.27, 0.54, 0.028), 0xa9683a, {
      p: [x - 0.115, y + 0.085, z],
      r: [0, 0, 0.03],
    }),
    pieza(redonda(0.05, 0.2, 0.09, 0.02), 0x74401f, {
      p: [x - 0.14, y - 0.06, z],
      r: [0, 0, 0.03],
    }),
    pieza(redonda(0.03, 0.07, 0.12, 0.012), 0xe0b95c, { p: [x - 0.166, y - 0.05, z] }),
    pieza(redonda(0.2, 0.09, 0.1, 0.03), 0x74401f, { p: [x + 0.03, y + 0.24, z] }),
  ];
}
