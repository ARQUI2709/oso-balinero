import * as THREE from 'three';

/**
 * Pan enrollado de panadería: una figura en forma de barril, con las capas de
 * masa en escalones. El dorado y las vetas claras son pintura.
 */
const ESCALONES = [0.3, 0.5, 0.67, 0.82];
const LARGO = 0.56;

export function geoPan(): THREE.BufferGeometry {
  // Cortes a lo largo: dos muy juntos en cada escalón, para que el borde se note
  const cortes = [0, 0.15];
  for (const e of ESCALONES) cortes.push(e - 0.012, e + 0.012);
  cortes.push(0.4, 0.59, 0.75, 0.91, 0.97, 1);
  const lado = [...new Set(cortes)].sort((a, b) => a - b);
  const ts = [
    ...lado
      .slice(1)
      .reverse()
      .map((t) => -t),
    ...lado,
  ];

  const nu = 15;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  ts.forEach((t, j) => {
    const m = Math.abs(t);
    const capa = ESCALONES.filter((e) => m > e).length;
    const r = 0.335 * Math.sqrt(Math.max(0.004, 1 - m ** 2.7)) * (1 - capa * 0.05);
    for (let i = 0; i <= nu; i++) {
      const a = (i / nu) * Math.PI * 2;
      // La masa va enrollada en diagonal y el pan se curva apenas
      const x = t * LARGO + Math.sin(a) * 0.03 * (1 - m);
      pos.push(x, Math.cos(a) * r * 0.93 - 0.09 * t * t, Math.sin(a) * r);
      uv.push(i / nu, t * 0.5 + 0.5);
      if (i < nu && j < ts.length - 1) {
        const q = j * (nu + 1) + i;
        idx.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function pinturaPan(): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const l = document.createElement('canvas');
  l.width = W;
  l.height = H;
  const c = l.getContext('2d')!;
  let semilla = 23;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const y = (t: number) => (0.5 - t * 0.5) * H;

  c.fillStyle = '#d98a34';
  c.fillRect(0, 0, W, H);
  // La franja del centro es la que más se dora
  const g = c.createLinearGradient(0, y(0.32), 0, y(-0.32));
  g.addColorStop(0, '#c06d22');
  g.addColorStop(0.5, '#b25a18');
  g.addColorStop(1, '#c06d22');
  c.fillStyle = g;
  c.fillRect(0, y(0.3), W, y(-0.3) - y(0.3));
  /** Veta que da la vuelta al pan, ondulando un poco. */
  const veta = (t: number, grueso: number, color: string, fase: number, onda: number) => {
    c.strokeStyle = color;
    c.lineWidth = grueso;
    c.beginPath();
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      c.lineTo(
        (i / 32) * W,
        y(t) + Math.sin(a * 2 + fase) * onda + Math.sin(a * 5 + fase * 2) * onda * 0.3,
      );
    }
    c.stroke();
  };
  for (const s of [-1, 1]) {
    ESCALONES.forEach((e, i) => {
      // Masa clara recién abierta, y el borde tostado de la capa de encima
      veta(s * (e + 0.055), 19 - i * 3, '#f8dfa6', i * 2 + s, 2.5);
      veta(s * (e + 0.085), 6, '#eab765', i + s * 2, 3);
      veta(s * (e + 0.005), 7, '#84400f', i * 3 + s, 1);
    });
    veta(s * 0.97, 22, '#a4541a', 1, 0);
  }
  for (let i = 0; i < 26; i++) {
    const t = (azar() - 0.5) * 0.52;
    veta(
      t,
      1.5 + azar() * 3,
      azar() > 0.5 ? 'rgba(243,196,116,.5)' : 'rgba(125,58,14,.35)',
      azar() * 6,
      6,
    );
  }
  // Brillo de huevo batido
  c.fillStyle = 'rgba(255,226,160,.35)';
  c.beginPath();
  c.ellipse(W * 0.06, y(0.03), 34, 58, 0, 0, 7);
  c.ellipse(W * 0.95, y(-0.05), 22, 40, 0, 0, 7);
  c.fill();
  const t = new THREE.CanvasTexture(l);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
