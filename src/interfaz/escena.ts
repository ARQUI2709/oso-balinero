import * as THREE from 'three';
import { Carrera, type Suceso } from '../logica/carrera';
import { RAMPA } from '../logica/constantes';
import { xEn } from '../logica/loma';
import { doblar, matBrillo, matMate, uCurva } from './material';
import {
  crearPersonaje,
  geoBunuelo,
  geoHueco,
  geoPuesto,
  geoRampa,
  geoTinto,
  geoVaca,
} from './modelos';
import { Copias, Paisaje } from './paisaje';

const COLORES = {
  polvo: [0xe7c08c, 0xd9a765, 0xf3dcb6],
  chispa: [0xfff3b0, 0xffd23f, 0xff9a2e],
  fruta: [0xf28c1e, 0xe2392f, 0x8bbf3f, 0xf7c92f, 0xc98a4b],
  oro: [0xffd98a, 0xf7b32b, 0xffffff],
  fuego: [0xffd23f, 0xff8c1a, 0xff4b1f],
};

interface Particula {
  x: number;
  y: number;
  s: number;
  vx: number;
  vy: number;
  vs: number;
  vida: number;
  total: number;
  tam: number;
  peso: number;
  color: THREE.Color;
}

const suave = (desde: number, hasta: number, rapidez: number, dt: number) =>
  desde + (hasta - desde) * (1 - Math.exp(-rapidez * dt));

export class Escena {
  private render: THREE.WebGLRenderer;
  private escena = new THREE.Scene();
  private camara = new THREE.PerspectiveCamera(70, 1, 0.1, 1500);
  private paisaje: Paisaje;
  private oso = crearPersonaje();
  /** jugador (posición) → pivote (voltereta) → modelo */
  private jugador = new THREE.Group();
  private pivote = new THREE.Group();
  private copias = {
    hueco: new Copias(geoHueco(), matMate, 30),
    vaca: new Copias(geoVaca(), matBrillo, 30),
    puesto: new Copias(geoPuesto(), matMate, 30),
    rampa: new Copias(geoRampa(), matMate, 10),
    bunuelo: new Copias(geoBunuelo(), matBrillo, 120),
    tinto: new Copias(geoTinto(), matBrillo, 6),
  };
  private sombras: Copias;
  private sombraOso: THREE.Mesh;
  private chispas: Copias;
  private particulas: Particula[] = [];
  private choqueVaca = new Map<number, number>();

  private camX = 0;
  private camY = 0;
  private lado = 0;
  private menu = 1;
  private temblor = 0;
  private aplaste = 0;
  private trompo = 0;
  private polvo = 0;
  private reloj = 0;

  private lentos = 0;
  private cuadros = 0;
  private densidad = Math.min(window.devicePixelRatio || 1, 2);

  constructor(lienzo: HTMLCanvasElement) {
    this.render = new THREE.WebGLRenderer({
      canvas: lienzo,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.paisaje = new Paisaje(this.escena);

    this.pivote.position.y = 0.95;
    this.oso.raiz.position.y = -0.95;
    this.pivote.add(this.oso.raiz);
    this.jugador.add(this.pivote);
    this.escena.add(this.jugador);

    const matSombra = doblar(
      new THREE.MeshBasicMaterial({
        map: texturaSombra(),
        transparent: true,
        depthWrite: false,
        color: 0x1c2a18,
      }),
    );
    const plano = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.sombras = new Copias(plano, matSombra, 170);
    this.sombras.malla.renderOrder = 1;
    this.sombraOso = new THREE.Mesh(plano, matSombra.clone());
    doblar(this.sombraOso.material as THREE.Material);
    this.sombraOso.frustumCulled = false;
    this.sombraOso.renderOrder = 1;
    this.escena.add(this.sombras.malla, this.sombraOso);

    this.chispas = new Copias(
      new THREE.IcosahedronGeometry(1, 0),
      doblar(new THREE.MeshLambertMaterial({ emissive: 0x333333 })),
      170,
    );
    this.escena.add(this.chispas.malla);
    for (const c of Object.values(this.copias)) this.escena.add(c.malla);

    window.addEventListener('resize', () => this.ajustar());
    this.ajustar();
  }

  private ajustar(): void {
    // El tamaño real del lienzo: en iPhone innerHeight falla con la app instalada
    const w = this.render.domElement.clientWidth || window.innerWidth;
    const h = this.render.domElement.clientHeight || window.innerHeight;
    this.render.setPixelRatio(this.densidad);
    this.render.setSize(w, h, false);
    this.camara.aspect = w / h;
    this.camara.updateProjectionMatrix();
  }

  /** Vuelve todo a su sitio para una bajada nueva. */
  reiniciar(enMenu: boolean): void {
    this.particulas = [];
    this.choqueVaca.clear();
    this.camX = this.camY = this.temblor = this.trompo = this.aplaste = 0;
    if (enMenu) this.menu = 1;
  }

  mostrarSucesos(sucesos: Suceso[], c: Carrera): void {
    for (const e of sucesos) {
      if (e.tipo === 'bunuelo') this.soltar('oro', 5, e.objeto.x, e.objeto.y, e.objeto.s, 3, 0.13);
      else if (e.tipo === 'tinto') this.soltar('fuego', 14, c.x, c.y + 1, c.s, 5, 0.18);
      else if (e.tipo === 'rompe') this.soltar('fruta', 26, e.objeto.x, 1.2, e.objeto.s, 9, 0.22);
      else if (e.tipo === 'caida') {
        this.aplaste = 1;
        this.soltar('polvo', 12, c.x, c.y + 0.1, c.s, 4, 0.26);
      } else if (e.tipo === 'voltereta') this.soltar('chispa', 20, c.x, c.y + 0.4, c.s, 7, 0.14);
      else if (e.tipo === 'malaCaida') this.golpear(c);
      else if (e.tipo === 'choque') {
        this.golpear(c);
        if (e.objeto.clase === 'puesto')
          this.soltar('fruta', 26, e.objeto.x, 1.2, e.objeto.s, 7, 0.22);
        if (e.objeto.clase === 'vaca') this.choqueVaca.set(e.objeto.id, this.reloj);
      } else if (e.tipo === 'fin') this.trompo = 1;
    }
  }

  private golpear(c: Carrera): void {
    this.temblor = 1;
    this.soltar('polvo', 18, c.x, c.y + 0.3, c.s, 6, 0.3);
  }

  private soltar(
    clase: keyof typeof COLORES,
    n: number,
    x: number,
    y: number,
    s: number,
    fuerza: number,
    tam: number,
  ): void {
    const colores = COLORES[clase];
    for (let i = 0; i < n && this.particulas.length < 165; i++) {
      const a = Math.random() * Math.PI * 2;
      const total = 0.35 + Math.random() * 0.45;
      this.particulas.push({
        x,
        y,
        s,
        vx: Math.cos(a) * fuerza * Math.random(),
        vy: fuerza * (0.25 + Math.random() * 0.75),
        vs: Math.sin(a) * fuerza * Math.random() + (clase === 'polvo' ? 0 : fuerza),
        vida: total,
        total,
        tam: tam * (0.6 + Math.random() * 0.8),
        peso: clase === 'polvo' ? 3 : clase === 'fuego' ? 0 : 14,
        color: new THREE.Color(colores[Math.floor(Math.random() * colores.length)]),
      });
    }
  }

  /** Dibuja un cuadro. dt en 0 congela todo (pausa). */
  dibujar(c: Carrera, enMenu: boolean, dt: number): void {
    this.reloj += dt;
    this.menu = suave(this.menu, enMenu ? 1 : 0, 3.2, dt);
    // En el menú el paisaje sigue de largo desde el arranque
    uCurva.value = Math.sin(c.s * 0.006) * 0.0011 * Math.min(1, c.s / 120);
    this.paisaje.actualizar(c.s, uCurva.value, this.reloj);
    this.dibujarObjetos(c);
    this.animarOso(c, enMenu, dt);
    this.animarParticulas(c, enMenu, dt);
    this.moverCamara(c, dt);
    this.render.render(this.escena, this.camara);
  }

  private dibujarObjetos(c: Carrera): void {
    const todas = Object.values(this.copias);
    for (const k of todas) k.empezar();
    this.sombras.empezar();
    for (const o of c.loma.objetos) {
      const z = -(o.s - c.s);
      if (z > 12) continue;
      if (z < -185) break;
      const x = xEn(o, c.tiempo);
      const copia = this.copias[o.clase];
      switch (o.clase) {
        case 'bunuelo':
          if (o.usado) break;
          copia.poner(
            x,
            o.y + Math.sin(this.reloj * 4 + o.s) * 0.07,
            z,
            this.reloj * 2.5 + o.s,
            1.12,
          );
          if (o.y < 1) this.sombras.poner(x, 0.05, z, 0, 0.42);
          break;
        case 'tinto':
          if (o.usado) break;
          copia.poner(
            x,
            o.y + 0.25 + Math.sin(this.reloj * 3) * 0.12,
            z,
            Math.sin(this.reloj * 2) * 0.5,
            1.25,
          );
          this.sombras.poner(x, 0.05, z, 0, 0.8);
          break;
        case 'vaca': {
          const golpe = this.choqueVaca.get(o.id);
          const t = golpe === undefined ? 1 : Math.min(1, (this.reloj - golpe) / 0.6);
          const salto = Math.sin(t * Math.PI) * 1.4;
          const paso = o.amplitud ? Math.abs(Math.sin(this.reloj * 5)) * 0.06 : 0;
          const derecha = o.amplitud ? Math.cos(c.tiempo * 0.9 + o.fase) > 0 : o.fase > Math.PI;
          copia.poner(
            x,
            salto + paso,
            z,
            derecha ? Math.PI : 0,
            1.05,
            0,
            Math.sin(this.reloj * 2 + o.fase) * 0.02,
          );
          this.sombras.ponerLibre(x, 0.05, z, 0, 0, 0, 1.6, 1, 0.8);
          break;
        }
        case 'puesto':
          if (o.usado) break;
          copia.poner(x, 0, z);
          this.sombras.ponerLibre(x, 0.05, z, 0, 0, 0, 1.75, 1, 1.15);
          break;
        case 'rampa':
          copia.poner(x, 0, z);
          this.sombras.ponerLibre(x, 0.05, z - RAMPA.largo / 2, 0, 0, 0, 2.1, 1, 2.7);
          break;
        default:
          copia.poner(x, 0, z, o.fase);
      }
    }
    for (const k of todas) k.terminar();
    this.sombras.terminar();
  }

  private animarOso(c: Carrera, enMenu: boolean, dt: number): void {
    const { raiz, cabeza, brazos, ruana, eje, ruedas, oso } = this.oso;
    const t = this.reloj;
    const giro = c.velocidadLateral / 11;
    this.lado = suave(this.lado, giro, 14, dt);
    this.aplaste = suave(this.aplaste, 0, 7, dt);
    const rodando = !enMenu && !c.terminada;
    if (c.terminada) this.trompo += dt;

    const vibra = rodando && c.enSuelo ? Math.sin(t * 47) * 0.012 * (c.velocidad / 20) : 0;
    this.jugador.position.set(c.x, c.y + vibra, 0);

    const aire = c.enSuelo ? 0 : Math.max(-0.25, Math.min(0.3, c.vy * 0.025));
    const rampa = c.enRampa ? Math.atan2(RAMPA.alto, RAMPA.largo) : 0;
    this.pivote.rotation.x = c.enSuelo
      ? suave(this.pivote.rotation.x % (Math.PI * 2), rampa, 20, dt)
      : c.angulo + aire;
    const fin = c.terminada ? Math.min(1, (this.trompo - 1) / 0.9) : 0;
    const vueltasFin = (1 - Math.pow(1 - fin, 3)) * Math.PI * 4;
    this.pivote.rotation.y = -this.lado * 0.4 - this.menu * 2.55 + vueltasFin;
    this.pivote.rotation.z = -this.lado * (c.enSuelo ? 0.1 : 0.28);

    raiz.scale.set(1 + this.aplaste * 0.14, 1 - this.aplaste * 0.2, 1 + this.aplaste * 0.1);
    oso.rotation.z = -this.lado * 0.2;
    eje.rotation.y = -this.lado * 0.55 + this.menu * Math.sin(t * 1.3) * 0.12;
    if (rodando) for (const r of ruedas) r.rotation.x -= (c.velocidad * dt) / 0.29;

    const volando = c.enSuelo ? 0 : 1;
    brazos.rotation.x = suave(brazos.rotation.x, volando * 0.9 + (c.turbo > 0 ? 0.35 : 0), 10, dt);
    brazos.position.y = 0.88 + volando * 0.08;
    cabeza.rotation.set(
      -0.05 + Math.sin(t * 2.2) * 0.03 + (c.turbo > 0 ? 0.12 : 0),
      -this.lado * 0.5 + this.menu * Math.sin(t * 0.8) * 0.22,
      -this.lado * 0.12 + this.menu * Math.sin(t * 1.1) * 0.07,
    );
    const viento = rodando ? 0.02 + c.velocidad * 0.0014 : 0.012;
    ruana.scale.set(
      1 + Math.sin(t * 13) * viento,
      1 + volando * 0.1,
      1 + Math.cos(t * 17) * viento,
    );
    ruana.rotation.x = rodando ? -0.04 - c.velocidad * 0.002 : 0;

    // Parpadea mientras está protegido
    this.jugador.visible =
      c.terminada || c.proteccion <= 0 || Math.floor(c.proteccion * 11) % 2 === 0;

    const alto = c.enRampa ? c.y : 0;
    this.sombraOso.position.set(c.x, alto + 0.06, 0.1);
    this.sombraOso.rotation.set(rampa, this.pivote.rotation.y, 0);
    const lejos = 1 / (1 + (c.y - alto) * 0.22);
    this.sombraOso.scale.set(1.35 * lejos, 1, 1.75 * lejos);
    (this.sombraOso.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.65 * lejos;
  }

  private animarParticulas(c: Carrera, enMenu: boolean, dt: number): void {
    if (!enMenu && dt > 0 && !c.terminada) {
      this.polvo += dt * (c.enSuelo ? 26 : 0) + dt * (c.turbo > 0 ? 40 : 0);
      while (this.polvo > 1) {
        this.polvo -= 1;
        const x = c.x + (Math.random() < 0.5 ? -0.8 : 0.8);
        const fuego = c.turbo > 0 && Math.random() < 0.65;
        this.soltar(
          fuego ? 'fuego' : Math.random() < 0.3 ? 'chispa' : 'polvo',
          1,
          x,
          c.y + 0.12,
          c.s - 1,
          fuego ? 2.4 : 1.5,
          fuego ? 0.27 : 0.16,
        );
      }
    } else if (c.terminada && this.trompo < 1.8 && Math.random() < dt * 40) {
      this.soltar('polvo', 1, c.x, 0.2, c.s, 3, 0.3);
    }
    this.chispas.empezar();
    this.particulas = this.particulas.filter((p) => (p.vida -= dt) > 0);
    for (const p of this.particulas) {
      p.vy -= p.peso * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.s += p.vs * dt;
      const e = p.tam * Math.sqrt(p.vida / p.total);
      this.chispas.ponerLibre(p.x, p.y, -(p.s - c.s), p.vida * 9, p.vida * 7, 0, e, e, e, p.color);
    }
    this.chispas.terminar();
  }

  private moverCamara(c: Carrera, dt: number): void {
    this.camX = suave(this.camX, c.x * 0.78, 9, dt);
    this.camY = suave(this.camY, c.y * 0.6, 7, dt);
    this.temblor = suave(this.temblor, 0, 6, dt);
    const vertical = this.camara.aspect < 0.8;
    const turbo = c.turbo > 0 ? 1 : 0;
    const base = vertical ? 66 : 50;
    const meta = base + turbo * 9 + Math.min(6, c.velocidad * 0.15) * (1 - this.menu);
    this.camara.fov = suave(
      this.camara.fov,
      meta - this.menu * (vertical ? 16 : 14),
      5,
      dt || 0.001,
    );
    this.camara.updateProjectionMatrix();

    const m = this.menu * this.menu * (3 - 2 * this.menu);
    const mezcla = (a: number, b: number) => a + (b - a) * m;
    const sacude = this.temblor * 0.35;
    this.camara.position.set(
      mezcla(this.camX, 1.1) + Math.sin(this.reloj * 71) * sacude,
      mezcla(6.7 + this.camY, 3.5) + Math.sin(this.reloj * 93) * sacude,
      mezcla(8.6, vertical ? 7.4 : 6.4),
    );
    this.camara.lookAt(
      mezcla(this.camX * 0.94 + c.x * 0.06, 0),
      mezcla(-0.9 + this.camY * 0.8, vertical ? 1.75 : 1.3),
      mezcla(-9, 0),
    );
  }

  /** Si el teléfono no alcanza, baja la nitidez antes que la fluidez. */
  medir(dt: number): void {
    this.cuadros++;
    if (dt > 1 / 48) this.lentos++;
    if (this.cuadros < 120) return;
    if (this.lentos > 40 && this.densidad > 1) {
      this.densidad = Math.max(1, this.densidad - 0.25);
      this.ajustar();
    }
    this.cuadros = this.lentos = 0;
  }
}

function texturaSombra(): THREE.CanvasTexture {
  const l = document.createElement('canvas');
  l.width = l.height = 64;
  const c = l.getContext('2d')!;
  const g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,.55)');
  g.addColorStop(0.6, 'rgba(255,255,255,.36)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(l);
}
