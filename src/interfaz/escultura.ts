/**
 * Esculpe una sola superficie continua a partir de volúmenes que se funden
 * entre sí, como plastilina. Devuelve la malla ya alisada.
 */
export type Volumen = (x: number, y: number, z: number) => number;

export const elipse =
  (cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): Volumen =>
  (x, y, z) => {
    const a = (x - cx) / rx;
    const b = (y - cy) / ry;
    const c = (z - cz) / rz;
    const k0 = Math.sqrt(a * a + b * b + c * c);
    const k1 = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2);
    return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };

type P3 = [number, number, number];
/** Tubo de puntas redondas que cambia de grosor de un extremo al otro. */
export const tubo =
  (a: P3, b: P3, ra: number, rb: number): Volumen =>
  (x, y, z) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const p = [x - a[0], y - a[1], z - a[2]];
    const t = Math.max(
      0,
      Math.min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)),
    );
    return Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - (ra + (rb - ra) * t);
  };

/** Une dos volúmenes; "suavidad" es qué tan ancha queda la transición. */
export function fundir(a: number, b: number, suavidad: number): number {
  const h = Math.max(suavidad - Math.abs(a - b), 0) / suavidad;
  return Math.min(a, b) - h * h * h * suavidad * (1 / 6);
}

export interface Superficie {
  posicion: Float32Array;
  normal: Float32Array;
  indice: Uint32Array;
}

export function gradiente(v: Volumen, x: number, y: number, z: number): P3 {
  const e = 0.004;
  const g: P3 = [
    v(x + e, y, z) - v(x - e, y, z),
    v(x, y + e, z) - v(x, y - e, z),
    v(x, y, z + e) - v(x, y, z - e),
  ];
  const l = Math.hypot(...g) || 1;
  return [g[0] / l, g[1] / l, g[2] / l];
}

export function esculpir(v: Volumen, min: P3, max: P3, celda: number): Superficie {
  const n = min.map((m, i) => Math.ceil((max[i] - m) / celda) + 1);
  const [nx, ny, nz] = n;
  const en = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const valor = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const d = v(min[0] + i * celda, min[1] + j * celda, min[2] + k * celda);
        valor[en(i, j, k)] = d;
        // Lejos de la superficie no hace falta medir cada punto
        for (let salto = Math.floor((Math.abs(d) * 0.45) / celda); salto > 0 && i < nx - 1; salto--)
          valor[en(++i, j, k)] = d;
      }

  // Un punto por cada cubo que la superficie atraviesa
  const punto = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let cruces = 0;
        const s = [0, 0, 0];
        for (let eje = 0; eje < 3; eje++)
          for (let l = 0; l < 4; l++) {
            const a = [i, j, k];
            a[(eje + 1) % 3] += l & 1;
            a[(eje + 2) % 3] += l >> 1;
            const b = [...a];
            b[eje]++;
            const va = valor[en(a[0], a[1], a[2])];
            const vb = valor[en(b[0], b[1], b[2])];
            if (va < 0 === vb < 0) continue;
            a[eje] += va / (va - vb);
            for (let q = 0; q < 3; q++) s[q] += a[q];
            cruces++;
          }
        if (!cruces) continue;
        punto[en(i, j, k)] = pos.length / 3;
        for (let q = 0; q < 3; q++) pos.push(min[q] + (s[q] / cruces) * celda);
      }

  // Une los cuatro cubos que rodean cada arista atravesada
  const idx: number[] = [];
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++)
        for (let eje = 0; eje < 3; eje++) {
          const c = [i, j, k];
          const b = [...c];
          b[eje]++;
          const dentro = valor[en(i, j, k)] < 0;
          if (dentro === valor[en(b[0], b[1], b[2])] < 0) continue;
          const u = (eje + 1) % 3;
          const w = (eje + 2) % 3;
          const p = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ].map(([du, dw]) => {
            const q = [...c];
            q[u] -= du;
            q[w] -= dw;
            return punto[en(q[0], q[1], q[2])];
          });
          if (!dentro) p.reverse();
          idx.push(p[0], p[1], p[2], p[0], p[2], p[3]);
        }

  // Pega cada punto a la superficie exacta: quita el escalonado de la cuadrícula
  const posicion = new Float32Array(pos);
  const normal = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    let g: P3 = [0, 1, 0];
    for (let r = 0; r < 3; r++) {
      const [x, y, z] = [posicion[i], posicion[i + 1], posicion[i + 2]];
      g = gradiente(v, x, y, z);
      const d = r < 2 ? v(x, y, z) : 0;
      for (let q = 0; q < 3; q++) posicion[i + q] -= g[q] * d;
    }
    normal.set(g, i);
  }
  return { posicion, normal, indice: new Uint32Array(idx) };
}
