import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Bajada de la loma: pendiente y cuánto se dobla hacia abajo con la distancia. */
export const PENDIENTE = 0.2;
export const DOBLEZ = 0.0006;
export const uCurva = { value: 0 };

/**
 * Inclina y curva el mundo en la tarjeta gráfica. Así la lógica trabaja en un
 * camino recto y plano, y los árboles siguen verticales.
 */
export function doblar<T extends THREE.Material>(material: T): T {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uCurva = uCurva;
    sh.vertexShader =
      'uniform float uCurva;\n' +
      sh.vertexShader.replace(
        '#include <project_vertex>',
        `vec4 mundo = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mundo = instanceMatrix * mundo;
        #endif
        mundo = modelMatrix * mundo;
        float hondo = -mundo.z;
        float lejos = max(hondo, 0.0);
        mundo.y -= hondo * ${PENDIENTE.toFixed(4)} + lejos * lejos * ${DOBLEZ.toFixed(6)};
        mundo.x += uCurva * lejos * lejos;
        vec4 mvPosition = viewMatrix * mundo;
        gl_Position = projectionMatrix * mvPosition;`,
      );
  };
  return material;
}

export const matMate = doblar(
  new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
);
export const matBrillo = doblar(
  new THREE.MeshPhongMaterial({
    vertexColors: true,
    shininess: 45,
    specular: 0x3a3a3a,
    side: THREE.DoubleSide,
  }),
);
export const matMetal = doblar(
  new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 120, specular: 0xffffff }),
);

type Tres = [number, number, number];
interface Ajuste {
  p?: Tres;
  r?: Tres;
  e?: Tres | number;
}

/** Una forma simple, ya ubicada y pintada. */
export function pieza(
  geo: THREE.BufferGeometry,
  color: THREE.ColorRepresentation,
  { p = [0, 0, 0], r = [0, 0, 0], e = 1 }: Ajuste = {},
): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const escala = typeof e === 'number' ? new THREE.Vector3(e, e, e) : new THREE.Vector3(...e);
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...p),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      escala,
    ),
  );
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const colores = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colores.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  for (const nombre of Object.keys(g.attributes))
    if (!['position', 'normal', 'color'].includes(nombre)) g.deleteAttribute(nombre);
  return g;
}

export const unir = (piezas: THREE.BufferGeometry[]) => mergeGeometries(piezas)!;
