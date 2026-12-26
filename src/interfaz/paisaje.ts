import * as THREE from 'three';
import { METROS, clima, kilometro, numeroKm, transicion, type Luz } from '../logica/kilometros';
import { Letrero } from './efectos';
import {
  conSombra,
  doblar,
  entintar,
  entintarCopias,
  matBrillo,
  matMate,
  matMetal,
  matTela,
  uBorde,
} from './material';
import {
  geoArco,
  geoBanderines,
  geoCafeto,
  geoCasa,
  geoCerca,
  geoJeep,
  geoMata,
  geoPalma,
  geoPlatano,
} from './modelos';

const VISIBLE = 185;
/** Lo menudo se siembra solo hasta donde la loma y la niebla lo dejan ver. */
const MENUDO = 122;
const ATRAS = 14;
const ORILLA = 6.4;

/** La montaña sube a la izquierda y cae al valle por la derecha. */
export function alturaLado(x: number): number {
  const d = Math.max(0, Math.abs(x) - 7.2);
  return x < 0 ? d * 0.2 : -d * 0.17;
}

/** Número fijo entre 0 y 1 para cada puesto del paisaje. */
function fijo(a: number, b: number): number {
  const t = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return t - Math.floor(t);
}

interface Momento {
  cielo: number;
  horizonte: number;
  sol: number;
  fuerza: number;
  ambiente: number;
  suelo: number;
  fuerzaAmbiente: number;
  montes: [number, number, number];
  noche: number;
}
const MOMENTOS: Record<Luz, Momento> = {
  manana: {
    cielo: 0x2f9be0,
    horizonte: 0xcdeef5,
    sol: 0xfff3d6,
    fuerza: 2.7,
    ambiente: 0xeef8ff,
    suelo: 0xc4c49a,
    fuerzaAmbiente: 2.3,
    montes: [0x4f9f78, 0x6db4a4, 0x9fd0d6],
    noche: 0,
  },
  tarde: {
    cielo: 0x5a6fc0,
    horizonte: 0xffc98a,
    sol: 0xffb765,
    fuerza: 2.7,
    ambiente: 0xffd9c4,
    suelo: 0xb08f6c,
    fuerzaAmbiente: 2,
    montes: [0x7a6a6e, 0xb07f78, 0xe3a283],
    noche: 0,
  },
  noche: {
    cielo: 0x121b4a,
    horizonte: 0x4a5fa0,
    sol: 0xb9ccff,
    fuerza: 1.9,
    ambiente: 0xa9baf5,
    suelo: 0x4d5a80,
    fuerzaAmbiente: 1.9,
    montes: [0x27376a, 0x33467f, 0x40558f],
    noche: 1,
  },
  neblina: {
    cielo: 0xa9c4cb,
    horizonte: 0xdde9e8,
    sol: 0xfff6e2,
    fuerza: 1.7,
    ambiente: 0xeef6f8,
    suelo: 0xb8bfa6,
    fuerzaAmbiente: 2.5,
    montes: [0x9fbdb8, 0xb6cfcd, 0xcbdedd],
    noche: 0,
  },
  lluvia: {
    cielo: 0x4c6b84,
    horizonte: 0x9fb4bf,
    sol: 0xd5e2ee,
    fuerza: 1.5,
    ambiente: 0xcadbe8,
    suelo: 0x6f7f78,
    fuerzaAmbiente: 2.1,
    montes: [0x466a6c, 0x5f8187, 0x7f9ca6],
    noche: 0.25,
  },
};

function lienzo(ancho: number, alto: number, pintar: (c: CanvasRenderingContext2D) => void) {
  const l = document.createElement('canvas');
  l.width = ancho;
  l.height = alto;
  pintar(l.getContext('2d')!);
  const t = new THREE.CanvasTexture(l);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Camino de placa huella: franjas de concreto sobre tierra amarilla. */
const texturaCamino = () =>
  lienzo(512, 512, (c) => {
    c.fillStyle = '#d99a55';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      const r = 1 + fijo(i, 3) * 4;
      c.fillStyle = ['#c98845', '#e6ae6b', '#b97a3d', '#f0bf82'][i % 4];
      c.globalAlpha = 0.55;
      c.beginPath();
      c.ellipse(fijo(i, 1) * 512, fijo(i, 2) * 512, r * 1.4, r, 0, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    const medio = 512 / (ORILLA * 2);
    for (const x of [-4.1, -1.37, 1.37, 4.1]) {
      const px = (x + ORILLA) * medio;
      const w = 1.7 * medio;
      for (let k = 0; k < 4; k++) {
        c.fillStyle = k % 2 ? '#e2d8c6' : '#d8cdb9';
        c.beginPath();
        c.roundRect(px - w / 2, k * 128 + 3, w, 122, 7);
        c.fill();
        c.fillStyle = 'rgba(120,100,80,.13)';
        for (let i = 0; i < 9; i++) c.fillRect(px - w / 2 + 5, k * 128 + 14 + i * 12, w - 10, 3);
      }
    }
    c.fillStyle = 'rgba(120,75,35,.35)';
    c.fillRect(0, 0, 10, 512);
    c.fillRect(502, 0, 10, 512);
  });

const texturaPasto = () =>
  lienzo(256, 256, (c) => {
    c.fillStyle = '#7cc04f';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 500; i++) {
      c.fillStyle = ['#8dcc5b', '#6cb145', '#9bd666', '#74ba4b'][i % 4];
      c.globalAlpha = 0.5;
      const r = 3 + fijo(i, 6) * 11;
      const x = fijo(i, 4) * 256;
      const y = fijo(i, 5) * 256;
      for (const dx of [-256, 0, 256])
        for (const dy of [-256, 0, 256]) {
          c.beginPath();
          c.ellipse(x + dx, y + dy, r, r * 0.7, 0, 0, 7);
          c.fill();
        }
    }
  });

function franja(columnas: number[], subir: number, largoTextura: number, anchoTextura: number) {
  const filas = 80;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let f = 0; f <= filas; f++) {
    const z = ATRAS + 4 - (f / filas) * (VISIBLE + ATRAS + 14);
    for (const x of columnas) {
      pos.push(x, alturaLado(x) + subir, z);
      uv.push((x - columnas[0]) / anchoTextura, -z / largoTextura);
    }
  }
  const n = columnas.length;
  for (let f = 0; f < filas; f++)
    for (let c = 0; c < n - 1; c++) {
      const a = f * n + c;
      idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Copias de un mismo modelo dibujadas de una sola vez. */
export class Copias {
  malla: THREE.InstancedMesh;
  private linea: THREE.InstancedMesh | null = null;
  private n = 0;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private r = new THREE.Euler();
  private p = new THREE.Vector3();
  private e = new THREE.Vector3();

  constructor(
    geo: THREE.BufferGeometry,
    material: THREE.Material,
    private capacidad: number,
    sombra = false,
    tinta = false,
  ) {
    this.malla = new THREE.InstancedMesh(geo, material, capacidad);
    this.malla.frustumCulled = false;
    this.malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (sombra) conSombra(this.malla);
    if (tinta) this.linea = entintarCopias(this.malla, capacidad);
  }
  empezar(): void {
    this.n = 0;
  }
  poner(x: number, y: number, z: number, giro = 0, escala = 1, rx = 0, rz = 0): void {
    this.ponerLibre(x, y, z, rx, giro, rz, escala, escala, escala);
  }
  ponerLibre(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    ex: number,
    ey: number,
    ez: number,
    color?: THREE.Color,
  ): void {
    if (this.n >= this.capacidad) return;
    this.m.compose(
      this.p.set(x, y, z),
      this.q.setFromEuler(this.r.set(rx, ry, rz)),
      this.e.set(ex, ey, ez),
    );
    this.malla.setMatrixAt(this.n, this.m);
    if (color) this.malla.setColorAt(this.n, color);
    this.n++;
  }
  terminar(): void {
    this.malla.count = this.n;
    if (this.linea) this.linea.count = this.n;
    this.malla.instanceMatrix.needsUpdate = true;
    if (this.malla.instanceColor) this.malla.instanceColor.needsUpdate = true;
  }
}

export class Paisaje {
  private mojado = new THREE.Color();
  private camino = texturaCamino();
  private matVia = doblar(new THREE.MeshLambertMaterial({ map: this.camino }));
  private arco = new THREE.Mesh(geoArco(), matMate);
  private letrero = new Letrero(matTela);
  private pasto = texturaPasto();
  private sol = new THREE.DirectionalLight(0xffffff, 2.5);
  private ambiente = new THREE.HemisphereLight(0xffffff, 0x88aa66, 1.6);
  private niebla = new THREE.Fog(0xcdeef5, 75, 178);
  private cieloU = {
    uAlto: { value: new THREE.Color() },
    uBajo: { value: new THREE.Color() },
    uSol: { value: new THREE.Color() },
    uNoche: { value: 0 },
  };
  private montes: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [];
  private nubes: THREE.InstancedMesh;
  private matNube = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.94, fog: false });
  private cafetos = new Copias(geoCafeto(), matMate, 420);
  private palmas = new Copias(geoPalma(), matMate, 40, true);
  private platanos = new Copias(geoPlatano(), matMate, 60, true);
  private casas = [
    new Copias(geoCasa(0xd8322a, 0xf7b32b), matMate, 6, true),
    new Copias(geoCasa(0x1f6fb8, 0xf28c1e), matMate, 6, true),
    new Copias(geoCasa(0x2f8f5b, 0xe2392f), matMate, 6, true),
  ];
  private jeeps = new Copias(geoJeep(), matBrillo, 4, true);
  private banderines = new Copias(geoBanderines(), matMate, 3);
  private matas = [0xe8588a, 0xf7b32b, 0xffffff].map((c) => new Copias(geoMata(c), matMate, 60));
  private cercas = new Copias(geoCerca(), matMate, 140, true);

  constructor(escena: THREE.Scene) {
    escena.fog = this.niebla;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.normalBias = 0.035;
    this.sol.shadow.bias = -0.0006;
    this.sol.shadow.intensity = 0.62;
    // Solo el tramo cercano: ahí es donde se notan
    Object.assign(this.sol.shadow.camera, {
      left: -20,
      right: 20,
      top: 24,
      bottom: -30,
      near: 1,
      far: 95,
    });
    this.sol.position.set(-15, 27, 9);
    this.sol.target.position.set(0, -2, -10);
    escena.add(this.sol, this.sol.target, this.ambiente);

    const suelo = new THREE.Mesh(
      franja([-90, -45, -24, -13, -7.2, 7.2, 13, 24, 45, 90], 0, 11, 11),
      doblar(new THREE.MeshLambertMaterial({ map: this.pasto })),
    );
    const via = new THREE.Mesh(franja([-ORILLA, 0, ORILLA], 0.015, 12, ORILLA * 2), this.matVia);
    for (const m of [suelo, via]) {
      m.frustumCulled = false;
      m.receiveShadow = true;
      escena.add(m);
    }
    this.cafetos.malla.receiveShadow = true;

    this.arco.frustumCulled = false;
    this.letrero.malla.position.set(0, 10.9, 0.2);
    this.arco.add(this.letrero.malla);
    escena.add(entintar(this.arco, 'fina'));

    this.crearCielo(escena);
    this.nubes = this.crearNubes(escena);
    for (const c of [
      this.cafetos,
      this.palmas,
      this.platanos,
      ...this.casas,
      this.jeeps,
      this.cercas,
      this.banderines,
      ...this.matas,
    ])
      escena.add(c.malla);
  }

  private crearCielo(escena: THREE.Scene): void {
    const cielo = new THREE.Mesh(
      new THREE.SphereGeometry(700, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: this.cieloU,
        vertexShader:
          'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform vec3 uAlto,uBajo,uSol; uniform float uNoche; varying vec3 vD;
          float azar(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); }
          void main(){
            vec3 d=normalize(vD);
            vec3 c=mix(uBajo,uAlto,smoothstep(0.,.5,d.y));
            float s=dot(d,normalize(vec3(.1,.185,-1.)));
            c=mix(c,uSol,smoothstep(.9982,.9986,s));
            c+=uSol*pow(max(s,0.),60.)*.28;
            vec2 g=d.xy/max(-d.z,.05)*42.;
            vec2 k=floor(g);
            float e=step(.955,azar(k))*smoothstep(.16,.04,length(fract(g)-.5));
            c+=e*uNoche*smoothstep(.02,.2,d.y);
            gl_FragColor=vec4(c,1.);
            #include <colorspace_fragment>
          }`,
      }),
    );
    cielo.renderOrder = -10;
    escena.add(cielo);

    const capas = [
      { z: -430, base: 40, alto: 46, f: 2.6 },
      { z: -340, base: 8, alto: 42, f: 3.7 },
      { z: -260, base: -22, alto: 32, f: 5.1 },
    ];
    capas.forEach(({ z, base, alto, f }, i) => {
      const n = 260;
      const pos: number[] = [];
      const idx: number[] = [];
      for (let k = 0; k <= n; k++) {
        const u = k / n;
        const x = (u - 0.5) * 900;
        const h =
          base +
          alto *
            (0.5 +
              0.3 * Math.sin(u * f * 6.28 + i * 2) +
              0.16 * Math.sin(u * f * 15.1 + i) +
              0.045 * Math.sin(u * f * 41 + i * 3) +
              0.018 * Math.sin(u * f * 97));
        pos.push(x, h, z, x, -160, z);
        if (k < n) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          side: THREE.DoubleSide,
          depthWrite: false,
          uniforms: {
            uColor: { value: new THREE.Color() },
            uBajo: this.cieloU.uBajo,
            uPiso: { value: base - 45 },
          },
          vertexShader:
            'varying float vY; void main(){ vY=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: `uniform vec3 uColor,uBajo; uniform float uPiso; varying float vY;
            void main(){ gl_FragColor=vec4(mix(uBajo,uColor,smoothstep(uPiso,uPiso+75.,vY)),1.);
            #include <colorspace_fragment>
            }`,
        }),
      );
      m.renderOrder = -8 + i;
      m.frustumCulled = false;
      this.montes[2 - i] = m;
      escena.add(m);
    });
  }

  private crearNubes(escena: THREE.Scene): THREE.InstancedMesh {
    const grupos: [number, number, number][] = [
      [-120, 128, 0.95],
      [95, 172, 1.25],
      [235, 120, 0.9],
      [-55, 232, 1.2],
      [-290, 185, 1.4],
      [20, 300, 1.3],
    ];
    const bolas: [number, number, number][] = [
      [0, 0, 15],
      [17, -3, 11],
      [-17, -4, 10],
      [31, -7, 7],
      [-30, -7, 6],
    ];
    const nubes = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 14, 10),
      this.matNube,
      grupos.length * bolas.length,
    );
    const m = new THREE.Matrix4();
    let i = 0;
    for (const [x, y, e] of grupos)
      for (const [dx, dy, r] of bolas)
        nubes.setMatrixAt(
          i++,
          m.makeScale(r * e * 1.35, r * e * 0.8, 1).setPosition(x + dx * e, y + dy * e, -560),
        );
    nubes.frustumCulled = false;
    nubes.renderOrder = -9;
    this.matNube.depthWrite = false;
    escena.add(nubes);
    return nubes;
  }

  sombras(activas: boolean): void {
    this.sol.castShadow = activas;
  }

  actualizar(s: number, curva: number, tiempo: number): void {
    this.camino.offset.y = (s / 12) % 1;
    this.pasto.offset.y = (s / 11) % 1;
    this.montes.forEach((m, i) => (m.position.x = -curva * (26000 - i * 7000)));
    this.nubes.position.x = Math.sin(tiempo * 0.02) * 40 - curva * 9000;
    this.ponerLuz(s);
    this.ponerArco(s);
    this.sembrar(s);
  }

  /** Un solo arco que se muda al siguiente kilómetro cuando ya pasó. */
  private ponerArco(s: number): void {
    const n = numeroKm(s - 14) + 1;
    const z = -((n - 1) * METROS - s);
    this.arco.visible = z > -VISIBLE;
    this.arco.position.z = z;
    this.letrero.escribir(n, kilometro(n).nombre);
  }

  private ponerLuz(s: number): void {
    const { antes, ahora, mezcla } = transicion(s);
    const { neblina, lluvia } = clima(s);
    const a = MOMENTOS[antes.luz];
    const b = MOMENTOS[ahora.luz];
    const color = (c: THREE.Color, x: number, y: number) => c.set(x).lerp(auxiliar.set(y), mezcla);
    const num = (x: number, y: number) => x + (y - x) * mezcla;
    color(this.cieloU.uAlto.value, a.cielo, b.cielo);
    color(this.cieloU.uBajo.value, a.horizonte, b.horizonte);
    color(this.cieloU.uSol.value, a.sol, b.sol);
    this.cieloU.uSol.value.lerp(this.cieloU.uBajo.value, Math.max(neblina * 0.7, lluvia * 0.95));
    this.cieloU.uNoche.value = num(a.noche, b.noche);
    // Con neblina se ve lo justo para reaccionar
    this.niebla.near = 75 - 57 * neblina - 25 * lluvia * (1 - neblina);
    this.niebla.far = 178 - 100 * neblina - 38 * lluvia * (1 - neblina);
    this.mojado.setScalar(1 - 0.3 * lluvia);
    this.matVia.color.copy(this.mojado);
    this.niebla.color.copy(this.cieloU.uBajo.value);
    color(this.sol.color, a.sol, b.sol);
    this.sol.intensity = num(a.fuerza, b.fuerza);
    color(this.ambiente.color, a.ambiente, b.ambiente);
    color(this.ambiente.groundColor, a.suelo, b.suelo);
    this.ambiente.intensity = num(a.fuerzaAmbiente, b.fuerzaAmbiente);
    const reflejo = 1 - this.cieloU.uNoche.value * 0.5;
    matMetal.envMapIntensity = 0.8 * reflejo;
    uBorde.value.copy(this.cieloU.uBajo.value).lerp(this.cieloU.uSol.value, 0.5);
    this.matNube.color
      .set(0xffffff)
      .lerp(this.cieloU.uBajo.value, 0.35 + this.cieloU.uNoche.value * 0.5);
    this.montes.forEach((m, k) => {
      const c = m.material.uniforms.uColor.value as THREE.Color;
      color(c, a.montes[k], b.montes[k]);
      c.lerp(this.cieloU.uBajo.value, neblina * 0.8);
    });
  }

  private sembrar(s: number): void {
    const todas = [
      this.cafetos,
      this.palmas,
      this.platanos,
      ...this.casas,
      this.jeeps,
      this.cercas,
      this.banderines,
      ...this.matas,
    ];
    for (const c of todas) c.empezar();

    // Cada tramo de 24 m por lado es cafetal, casas o platanera
    const TRAMO = 24;
    for (let t = Math.floor((s - ATRAS) / TRAMO); t * TRAMO < s + VISIBLE; t++)
      for (const lado of [-1, 1]) {
        const tipo = fijo(t, lado * 7);
        const z0 = -(t * TRAMO - s);
        if (tipo > 0.78) this.ponerCasa(t, lado, z0);
        else if (tipo > 0.62) this.ponerPlatanera(t, lado, z0);
        else this.ponerCafetal(t, lado, z0);

        const x = lado * (24 + fijo(t, lado) * 20);
        this.palmas.poner(
          x,
          alturaLado(x) - 0.2,
          z0 - fijo(t, lado + 3) * 20,
          t,
          0.85 + fijo(t, lado + 5) * 0.4,
        );
        if (fijo(t, lado * 3) > 0.62) {
          const cerca = lado * (9 + fijo(t, 8) * 2);
          this.palmas.poner(cerca, alturaLado(cerca) - 0.2, z0 - 12, t * 2, 0.75);
        }
      }
    for (let k = Math.floor((s - ATRAS) / 3); k * 3 < s + MENUDO; k++)
      for (const lado of [-1, 1]) {
        if (fijo(Math.floor((k * 3) / TRAMO), lado * 7) > 0.78) continue;
        this.cercas.poner(lado * 7, 0, -(k * 3 - s));
      }
    // Matas floridas en la orilla, donde el concreto se junta con el pasto
    for (let k = Math.floor((s - ATRAS) / 2.1); k * 2.1 < s + 70; k++)
      for (const lado of [-1, 1]) {
        if (fijo(k, lado * 19) < 0.35) continue;
        const x = lado * (6.35 + fijo(k, lado * 23) * 0.45);
        const flor = Math.floor(fijo(k, lado * 29) * 3);
        this.matas[flor].poner(x, 0, -(k * 2.1 - s), k * 1.3, 0.8 + fijo(k, 31) * 0.6);
      }
    for (let k = Math.max(0, Math.floor((s - ATRAS) / 160)); k * 160 + 36 < s + VISIBLE; k++)
      // Sin banderines encima del arco del kilómetro
      if (Math.abs(((k * 160 + 36 + 500) % METROS) - 500) > 20)
        this.banderines.poner(0, 0, -(k * 160 + 36 - s));
    for (const c of todas) c.terminar();
  }

  private ponerCafetal(t: number, lado: number, z0: number): void {
    for (let f = 0; f < 6; f++)
      for (let c = 0; c < 4; c++) {
        const z = z0 - f * 4 - (c % 2) * 2;
        if (z < -MENUDO) continue;
        const x = lado * (8.9 + c * 2.5);
        const e = 1.05 + fijo(t * 6 + f, c + lado) * 0.35;
        this.cafetos.poner(x, alturaLado(x) - 0.12, z, f + c * 2, e);
      }
  }
  private ponerPlatanera(t: number, lado: number, z0: number): void {
    for (let i = 0; i < 6; i++) {
      const x = lado * (9.2 + (i % 2) * 3.6 + fijo(t, i) * 1.2);
      this.platanos.poner(x, alturaLado(x) - 0.1, z0 - i * 4, i * 1.7, 1.25 + fijo(t + 9, i) * 0.6);
    }
  }
  private ponerCasa(t: number, lado: number, z0: number): void {
    const x = lado * 12.2;
    const color = Math.floor(fijo(t, lado * 11) * 3);
    this.casas[color].poner(x, alturaLado(x) - 0.4, z0 - 8, lado < 0 ? 0 : Math.PI, 1.05);
    if (fijo(t, lado * 13) > 0.4)
      this.jeeps.poner(lado * 8, alturaLado(lado * 8), z0 - 17, lado * 0.15, 1.05);
    else {
      const px = lado * 10;
      this.platanos.poner(px, alturaLado(px), z0 - 18, t, 1.5);
    }
  }
}
const auxiliar = new THREE.Color();
