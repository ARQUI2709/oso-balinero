import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Bajada de la loma: pendiente y cuánto se dobla hacia abajo con la distancia. */
export const PENDIENTE = 0.2;
export const DOBLEZ = 0.0006;
export const uCurva = { value: 0 };

/** Luz de borde que separa las figuras del fondo; cambia con la hora del día. */
export const uBorde = { value: new THREE.Color(0xffffff) };

const DECLARAR = 'uniform float uCurva;\n';
const UBICAR = `vec4 mundo = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    mundo = instanceMatrix * mundo;
  #endif
  mundo = modelMatrix * mundo;
  float hondo = -mundo.z;
  float lejos = max(hondo, 0.0);
  mundo.y -= hondo * ${PENDIENTE.toFixed(4)} + lejos * lejos * ${DOBLEZ.toFixed(6)};
  mundo.x += uCurva * lejos * lejos;
  vec4 mvPosition = viewMatrix * mundo;
  gl_Position = projectionMatrix * mvPosition;`;

/**
 * Inclina y curva el mundo en la tarjeta gráfica. Así la lógica trabaja en un
 * camino recto y plano, y los árboles siguen verticales. Las sombras usan la
 * misma deformación para caer donde deben.
 */
export function doblar<T extends THREE.Material>(material: T, borde = 0): T {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uCurva = uCurva;
    sh.vertexShader =
      DECLARAR +
      sh.vertexShader
        .replace('#include <project_vertex>', UBICAR)
        .replace('#include <worldpos_vertex>', 'vec4 worldPosition = mundo;');
    if (borde > 0) {
      sh.uniforms.uBorde = uBorde;
      sh.fragmentShader =
        'uniform vec3 uBorde;\n' +
        sh.fragmentShader.replace(
          '#include <opaque_fragment>',
          `float filo = 1.0 - max(dot(normalize(vViewPosition), normal), 0.0);
          outgoingLight += uBorde * pow(filo, 3.0) * ${borde.toFixed(3)} * smoothstep(-0.3, 0.7, normal.y);
          #include <opaque_fragment>`,
        );
    }
  };
  material.customProgramCacheKey = () => `doblar${borde}`;
  return material;
}

const matProfundidad = doblar(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }));

/** Hace que una figura dé sombra, y también la reciba. */
export function conSombra<T extends THREE.Mesh>(m: T): T {
  m.castShadow = true;
  m.receiveShadow = true;
  m.customDepthMaterial = matProfundidad;
  return m;
}

export const matMate = doblar(
  new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
);
export const matBrillo = doblar(
  new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: 0x333333 }),
  0.35,
);
/** Acabado de juguete para el oso y el carro: refleja un poco el ambiente. */
export const matJuguete = doblar(
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.3 }),
  0.3,
);
/** La pintura del oso (map) la pone personaje.ts al esculpirlo. */
export const matOso = doblar(
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, envMapIntensity: 0.3 }),
  0.28,
);
export const matMetal = doblar(
  new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.28,
    metalness: 0.8,
    envMapIntensity: 1.7,
  }),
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
