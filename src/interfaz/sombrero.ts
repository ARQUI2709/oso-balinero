import * as THREE from 'three';

/**
 * Sombrero aguadeño: una sola figura, aparte del oso, hecha a la medida de su
 * cabeza. El tejido de iraca y la cinta negra son pintura.
 * Origen en el centro de la boca del sombrero; el ala queda sobre y = 0.
 */
export const BOCA = { x: 0.485, z: 0.44 };

/** Perfil de adentro hacia afuera y de vuelta por encima: [radio, altura, v de la pintura]. */
const PERFIL: [number, number, number][] = [
  [0.96, 0.05, 0.0],
  [1.0, -0.012, 0.02],
  [1.18, -0.02, 0.1],
  [1.4, 0.0, 0.2],
  [1.56, 0.03, 0.28],
  [1.64, 0.058, 0.32],
  [1.66, 0.078, 0.335],
  [1.635, 0.086, 0.35],
  [1.54, 0.062, 0.39],
  [1.36, 0.036, 0.47],
  [1.17, 0.026, 0.56],
  [1.05, 0.034, 0.6],
  [1.015, 0.07, 0.62],
  [1.0, 0.14, 0.66],
  [0.975, 0.24, 0.71],
  [0.935, 0.37, 0.78],
  [0.88, 0.475, 0.83],
  [0.79, 0.54, 0.87],
  [0.64, 0.562, 0.91],
  [0.42, 0.556, 0.95],
  [0.2, 0.55, 0.98],
  [0, 0.548, 1],
];
/** Entre estas alturas de la pintura va la cinta. */
const CINTA = [0.622, 0.728];

export function geoSombrero(): THREE.BufferGeometry {
  const curva = new THREE.CatmullRomCurve3(
    PERFIL.map(([r, y, v]) => new THREE.Vector3(r, y, v)),
    false,
    'centripetal',
  );
  const nv = 42;
  const nu = 44;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) {
    curva.getPoint(j / nv, p);
    for (let i = 0; i <= nu; i++) {
      const a = (i / nu) * Math.PI * 2;
      const x = Math.sin(a) * p.x * BOCA.x;
      const z = -Math.cos(a) * p.x * BOCA.z;
      let y = p.y;
      // Ala ondulada: los lados se levantan y el frente cae sobre la mirada
      if (p.z < 0.6) {
        const lejos = Math.max(0, p.x - 1) / 0.68;
        y += lejos * (0.17 * Math.sin(a) ** 2 - 0.045 - 0.03 * Math.sin(a * 3 + 0.6));
      }
      // Copa: hendidura a lo largo y dos pellizcos adelante
      let ancho = x;
      if (p.z > 0.7) {
        const alto = (p.z - 0.7) / 0.3;
        y -= 0.13 * alto ** 2 * Math.exp(-((x / 0.12) ** 2)) * Math.max(0, 1 - (z / 0.46) ** 2);
        ancho *= 1 - 0.24 * Math.min(1, alto * 1.6) * Math.exp(-(((z + 0.26) / 0.17) ** 2));
        y += alto * -z * 0.1;
      }
      pos.push(ancho, y, z);
      uv.push(i / nu, p.z);
      if (j < nv && i < nu) {
        const q = j * (nu + 1) + i;
        idx.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Une la luz en la costura de atrás para que no se vea una línea
  const n = g.attributes.normal;
  for (let j = 0; j <= nv; j++) {
    const a = j * (nu + 1);
    const b = a + nu;
    const m = new THREE.Vector3(
      n.getX(a) + n.getX(b),
      n.getY(a) + n.getY(b),
      n.getZ(a) + n.getZ(b),
    );
    m.normalize();
    n.setXYZ(a, m.x, m.y, m.z);
    n.setXYZ(b, m.x, m.y, m.z);
  }
  return g;
}

export function pinturaSombrero(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const l = document.createElement('canvas');
  l.width = W;
  l.height = H;
  const c = l.getContext('2d')!;
  c.fillStyle = '#ecd59b';
  c.fillRect(0, 0, W, H);
  // Hileras del trenzado, cosidas una sobre otra, con su puntada en zigzag
  for (let k = 0; k < 34; k++) {
    const fila = (k / 34) * H;
    c.fillStyle = k % 2 ? 'rgba(255,240,196,.55)' : 'rgba(205,168,102,.28)';
    c.fillRect(0, fila, W, H / 34);
    c.strokeStyle = 'rgba(132,96,48,.6)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(0, fila);
    c.lineTo(W, fila);
    c.stroke();
    if (k % 4 !== 1) continue;
    c.strokeStyle = 'rgba(150,110,58,.55)';
    c.beginPath();
    for (let i = 0; i <= 128; i++) c.lineTo((i / 128) * W, fila + (i % 2 ? 3 : H / 34 - 3));
    c.stroke();
  }
  const y = (v: number) => (1 - v) * H;
  // Sombra donde la copa nace del ala
  const g = c.createLinearGradient(0, y(0.52), 0, y(0.62));
  g.addColorStop(0, 'rgba(150,112,60,0)');
  g.addColorStop(1, 'rgba(150,112,60,.5)');
  c.fillStyle = g;
  c.fillRect(0, y(0.62), W, y(0.52) - y(0.62));
  // Borde del ala rematado
  c.fillStyle = 'rgba(190,150,86,.55)';
  c.fillRect(0, y(0.345), W, y(0.325) - y(0.345));
  // Cinta negra con su doblez al lado
  c.fillStyle = '#2b2629';
  c.fillRect(0, y(CINTA[1]), W, y(CINTA[0]) - y(CINTA[1]));
  c.fillStyle = 'rgba(255,255,255,.1)';
  c.fillRect(0, y(CINTA[1]) + 5, W, 3);
  c.fillRect(0, y(CINTA[0]) - 8, W, 3);
  c.fillStyle = '#453d40';
  c.fillRect(W * 0.735, y(CINTA[1]), 30, y(CINTA[0]) - y(CINTA[1]));
  const t = new THREE.CanvasTexture(l);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
