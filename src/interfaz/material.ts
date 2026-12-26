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
export function doblar<T extends THREE.Material>(
  material: T,
  borde = 0,
  retoque?: { nombre: string; aplicar: (sh: THREE.WebGLProgramParametersWithUniforms) => void },
): T {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uCurva = uCurva;
    sh.vertexShader =
      DECLARAR +
      sh.vertexShader
        .replace('#include <project_vertex>', UBICAR)
        .replace('#include <worldpos_vertex>', 'vec4 worldPosition = mundo;');
    retoque?.aplicar(sh);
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
  material.customProgramCacheKey = () => `doblar${borde}${retoque?.nombre ?? ''}`;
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
/** Tres tonos de sombra, como en una ilustración. */
const tonos = (() => {
  const n = 64;
  const d = new Uint8Array(n);
  const paso = (x: number, en: number) => Math.min(1, Math.max(0, (x - en) / 0.045 + 0.5));
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    d[i] = 255 * (0.3 + 0.34 * paso(x, 0.47) + 0.36 * paso(x, 0.7));
  }
  const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
})();

/** Pinceladas cortas de pelo, en gris: claro ilumina, oscuro hunde. Se repite sin costura. */
function pinceladas(): THREE.CanvasTexture {
  const L = 512;
  const l = document.createElement('canvas');
  l.width = l.height = L;
  const c = l.getContext('2d')!;
  c.fillStyle = '#808080';
  c.fillRect(0, 0, L, L);
  let semilla = 11;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 430; i++) {
    const x = azar() * L;
    const y = azar() * L;
    const largo = 22 + azar() * 40;
    const ancho = 2.5 + azar() * 4.5;
    const giro = (azar() - 0.5) * 0.7;
    const claro = azar() > 0.45;
    c.fillStyle = claro
      ? `rgba(215,215,215,${0.25 + azar() * 0.5})`
      : `rgba(38,38,38,${0.25 + azar() * 0.4})`;
    for (const dx of [-L, 0, L])
      for (const dy of [-L, 0, L]) {
        c.save();
        c.translate(x + dx, y + dy);
        c.rotate(giro);
        c.beginPath();
        c.moveTo(-ancho / 2, 0);
        c.quadraticCurveTo(-ancho * 0.5, largo * 0.6, 0, largo);
        c.quadraticCurveTo(ancho * 0.7, largo * 0.5, ancho / 2, 0);
        c.fill();
        c.restore();
      }
  }
  const t = new THREE.CanvasTexture(l);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const uPincel: { value: THREE.Texture | null } = { value: null };

const conPelo = {
  nombre: 'pelo',
  aplicar(sh: THREE.WebGLProgramParametersWithUniforms) {
    uPincel.value ??= pinceladas();
    sh.uniforms.uPincel = uPincel;
    sh.vertexShader =
      'varying vec3 vQuieto; varying vec3 vCara;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vQuieto = position; vCara = normal;',
      );
    // Se proyecta por los tres lados, así no se estira en ninguna parte del cuerpo
    sh.fragmentShader =
      'uniform sampler2D uPincel; varying vec3 vQuieto; varying vec3 vCara;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 lado = pow(abs(normalize(vCara)), vec3(5.0));
        lado /= lado.x + lado.y + lado.z;
        vec3 q = vQuieto * 1.15;
        float pelo = texture2D(uPincel, q.zy).r * lado.x
          + texture2D(uPincel, q.xz).r * lado.y
          + texture2D(uPincel, q.xy).r * lado.z - 0.5;
        diffuseColor.rgb = diffuseColor.rgb * (1.0 + pelo * 0.75)
          + max(pelo, 0.0) * vec3(0.05, 0.043, 0.052);`,
      );
  },
};

const dibujado = { gradientMap: tonos } as const;
/** Pelaje pintado. La pintura de base (map) la pone oso.ts. */
export const matOso = doblar(
  new THREE.MeshToonMaterial({ ...dibujado, vertexColors: true }),
  0.16,
  conPelo,
);
/** Manta, vendas y sombrero: cada uno con su propia pintura. */
export const matTela = (map: THREE.Texture) =>
  doblar(new THREE.MeshToonMaterial({ ...dibujado, map, side: THREE.DoubleSide }), 0.08);
export const matJuguete = doblar(
  new THREE.MeshToonMaterial({ ...dibujado, vertexColors: true }),
  0.12,
);

/** Línea de tinta: la misma figura, apenas más grande, vista por dentro. */
const tinta = (grosor: number) =>
  doblar(new THREE.MeshBasicMaterial({ color: 0x1a1218, side: THREE.BackSide }), 0, {
    nombre: `tinta${grosor}`,
    aplicar(sh) {
      sh.vertexShader = sh.vertexShader.replace(
        '#include <begin_vertex>',
        `vec3 transformed = position + normalize(normal) * ${grosor.toFixed(4)};`,
      );
    },
  });
const TINTAS = { gruesa: tinta(0.015), fina: tinta(0.009), copias: tinta(0.021) };

/** Contorno para objetos repetidos: comparte las posiciones con el original. */
export function entintarCopias(m: THREE.InstancedMesh, capacidad: number): THREE.InstancedMesh {
  const linea = new THREE.InstancedMesh(m.geometry, TINTAS.copias, capacidad);
  linea.instanceMatrix = m.instanceMatrix;
  linea.frustumCulled = false;
  m.add(linea);
  return linea;
}

export function entintar<T extends THREE.Mesh>(m: T, cual: keyof typeof TINTAS = 'gruesa'): T {
  const linea =
    m instanceof THREE.SkinnedMesh
      ? new THREE.SkinnedMesh(m.geometry, TINTAS[cual])
      : new THREE.Mesh(m.geometry, TINTAS[cual]);
  linea.frustumCulled = false;
  linea.name = 'tinta';
  m.add(linea);
  return m;
}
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
