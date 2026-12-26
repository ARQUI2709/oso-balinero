import * as THREE from 'three';
import { Carrera, type Suceso } from '../logica/carrera';
import { RAMPA } from '../logica/constantes';
import { clima } from '../logica/kilometros';
import { xEn, type Objeto } from '../logica/loma';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Humo, Lluvia, texturaAro, texturaRayoLuz, texturaSombra } from './efectos';
import { doblar, matJuguete, matMate, matMetal, matTela, uCurva } from './material';
import {
  geoHueco,
  geoPiedra,
  geoPuesto,
  geoRampa,
  geoRayo,
  geoTinto,
  geoVaca,
  geoValla,
} from './modelos';
import { Copias, Paisaje, alturaLado } from './paisaje';
import { geoPan, pinturaPan } from './pan';
import { RADIO_RUEDA, crearPersonaje } from './personaje';

const COLORES = {
  polvo: [0xe7c08c, 0xd9a765, 0xf3dcb6],
  chispa: [0xfff3b0, 0xffd23f, 0xff9a2e],
  fruta: [0xf28c1e, 0xe2392f, 0x8bbf3f, 0xf7c92f, 0xc98a4b],
  piedra: [0x8f8378, 0x7a6a5c, 0xa89b8d],
  tabla: [0xf47b20, 0xfff6e6, 0xf47b20, 0x96602f],
  oro: [0xffd98a, 0xf7b32b, 0xffffff],
  fuego: [0xffb52a, 0xff7d1a, 0xff4d14],
  vapor: [0xffffff, 0xfff1d8],
};
type ClaseParticula = keyof typeof COLORES;
/** Estas se dibujan como manchas suaves; las demás, como trocitos sólidos. */
const SUAVES: ClaseParticula[] = ['polvo', 'fuego', 'vapor'];

interface Particula {
  clase: ClaseParticula;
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

/** El mismo ángulo entre -180° y 180°, para enderezarse sin dar otra vuelta. */
const porLoCorto = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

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
    hueco: new Copias(geoHueco(), matMate, 30, true, true),
    vaca: new Copias(geoVaca(), matJuguete, 30, true, true),
    puesto: new Copias(geoPuesto(), matMate, 30, true, true),
    piedra: new Copias(geoPiedra(), matJuguete, 40, true, true),
    valla: new Copias(geoValla(), matJuguete, 14, true, true),
    rampa: new Copias(geoRampa(), matMate, 10, true, true),
    pan: new Copias(geoPan(), matTela(pinturaPan()), 120, true, true),
    tinto: new Copias(geoTinto(), matJuguete, 6, true, true),
  };
  private sombras: Copias;
  private sombraOso: THREE.Mesh;
  private chispas: Copias;
  private humo = new Humo(190);
  private lluvia = new Lluvia();
  private rayos: Copias;
  private aros: Copias;
  private columnas: Copias;
  private particulas: Particula[] = [];
  /** Cuándo la golpearon y hacia qué lado y qué tan lejos salta. */
  private choqueVaca = new Map<number, { desde: number; salto: number }>();

  private vapor: { x: number; y: number; z: number }[] = [];
  private tierra: { x: number; y: number; z: number }[] = [];

  private camX = 0;
  private camY = 0;
  private lado = 0;
  private menu = 1;
  private temblor = 0;
  private aplaste = 0;
  private trompo = 0;
  private polvo = 0;
  private reloj = 0;

  private cuadros = 0;
  private suma = 0;
  private mediaAnterior = 0;
  private nivel = 0;
  private fijo = false;
  private densidad = 1;

  constructor(lienzo: HTMLCanvasElement) {
    this.render = new THREE.WebGLRenderer({
      canvas: lienzo,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.render.shadowMap.enabled = true;
    this.render.shadowMap.type = THREE.PCFShadowMap;
    const ambiente = new THREE.PMREMGenerator(this.render);
    matMetal.envMap = ambiente.fromScene(new RoomEnvironment(), 0.04).texture;
    ambiente.dispose();
    this.paisaje = new Paisaje(this.escena);

    this.pivote.position.y = 1;
    this.oso.raiz.position.y = -1;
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
      new THREE.SphereGeometry(1, 8, 6),
      doblar(new THREE.MeshLambertMaterial({ emissive: 0x3a3a3a })),
      170,
    );
    this.rayos = new Copias(
      geoRayo(),
      doblar(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x7a5200 })),
      6,
    );
    const luz = { transparent: true, depthWrite: false, fog: false } as const;
    this.aros = new Copias(
      plano,
      doblar(new THREE.MeshBasicMaterial({ ...luz, map: texturaAro() })),
      6,
    );
    this.columnas = new Copias(
      new THREE.CylinderGeometry(1.05, 0.95, 3.6, 28, 6, true).translate(0, 1.8, 0),
      doblar(
        new THREE.MeshBasicMaterial({ ...luz, map: texturaRayoLuz(), side: THREE.DoubleSide }),
      ),
      6,
    );
    this.aros.malla.renderOrder = 2;
    this.columnas.malla.renderOrder = 4;
    for (const c of [this.chispas, this.rayos, this.aros, this.columnas]) this.escena.add(c.malla);
    this.escena.add(this.humo.malla, this.lluvia.malla);
    for (const c of Object.values(this.copias)) this.escena.add(c.malla);

    window.addEventListener('resize', () => this.ajustar());
    this.ponerCalidad(0);
    this.camara.fov = this.camara.aspect < 0.8 ? 50 : 36;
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
      if (e.tipo === 'pan') this.soltar('oro', 7, e.objeto.x, e.objeto.y, e.objeto.s, 4, 0.09);
      else if (e.tipo === 'tinto') {
        this.soltar('fuego', 14, c.x, c.y + 1, c.s, 5, 0.4);
        this.soltar('oro', 14, c.x, c.y + 1.2, c.s, 6, 0.1);
      } else if (e.tipo === 'rompe') {
        this.temblor = Math.max(this.temblor, 0.45);
        if (e.objeto.clase === 'vaca') {
          this.espantar(e.objeto, c, 3.4);
          this.soltar('polvo', 12, e.objeto.x, 0.4, e.objeto.s, 5, 0.6);
        } else this.destrozar(e.objeto, 9);
      } else if (e.tipo === 'caida') {
        this.aplaste = 1;
        this.soltar('polvo', 14, c.x, c.y + 0.1, c.s, 4, 0.6);
      } else if (e.tipo === 'voltereta') this.soltar('chispa', 20, c.x, c.y + 0.4, c.s, 7, 0.09);
      else if (e.tipo === 'malaCaida') this.golpear(c);
      else if (e.tipo === 'choque') {
        this.golpear(c);
        if (e.objeto.clase !== 'hueco' && e.objeto.clase !== 'vaca') this.destrozar(e.objeto, 7);
        if (e.objeto.clase === 'vaca') this.espantar(e.objeto, c, 1.6);
      } else if (e.tipo === 'kilometro') this.soltar('oro', 26, c.x, c.y + 1.4, c.s, 8, 0.12);
      else if (e.tipo === 'fin') this.trompo = 1;
    }
  }

  /** Cada cosa se rompe en lo que es: fruta, piedras o tablas. */
  private destrozar(o: Objeto, fuerza: number): void {
    const clase = o.clase === 'piedra' ? 'piedra' : o.clase === 'valla' ? 'tabla' : 'fruta';
    this.soltar(clase, 26, o.x, 1.1, o.s, fuerza, clase === 'fruta' ? 0.22 : 0.28);
    if (clase === 'piedra') this.soltar('polvo', 12, o.x, 0.6, o.s, 4, 0.8);
  }

  /** La vaca brinca hacia el lado que tenga más cerca. */
  private espantar(vaca: Objeto, c: Carrera, metros: number): void {
    const lado = xEn(vaca, c.tiempo, c.s) >= c.x ? 1 : -1;
    this.choqueVaca.set(vaca.id, { desde: this.reloj, salto: lado * metros });
  }

  private golpear(c: Carrera): void {
    this.temblor = 1;
    this.soltar('polvo', 18, c.x, c.y + 0.3, c.s, 6, 0.75);
  }

  private soltar(
    clase: ClaseParticula,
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
        clase,
        x,
        y,
        s,
        vx: Math.cos(a) * fuerza * Math.random(),
        vy: fuerza * (0.25 + Math.random() * 0.75),
        vs: Math.sin(a) * fuerza * Math.random() + (SUAVES.includes(clase) ? 0 : fuerza),
        vida: total,
        total,
        tam: tam * (0.6 + Math.random() * 0.8),
        peso: clase === 'polvo' ? 2 : clase === 'fuego' ? -2 : clase === 'vapor' ? -0.6 : 14,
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
    this.lluvia.malla.position.set(0, 0, 0);
    this.lluvia.actualizar(enMenu ? 0 : clima(c.s).lluvia, dt, c.s, c.velocidad);
    this.render.render(this.escena, this.camara);
  }

  private dibujarObjetos(c: Carrera): void {
    const todas = Object.values(this.copias);
    for (const k of todas) k.empezar();
    const extra = [this.sombras, this.rayos, this.aros, this.columnas];
    for (const k of extra) k.empezar();
    for (const o of c.loma.objetos) {
      const z = -(o.s - c.s);
      if (z > 12) continue;
      if (z < -185) break;
      const x = xEn(o, c.tiempo, c.s);
      const copia = this.copias[o.clase];
      switch (o.clase) {
        case 'pan':
          if (o.usado) break;
          // Se mece mostrando siempre el lado largo, para que se lea como pan
          copia.poner(
            x,
            o.y + Math.sin(this.reloj * 4 + o.id) * 0.07,
            z,
            Math.sin(this.reloj * 2.2 + o.id * 0.6) * 0.65,
            o.atraido ? 0.85 : 1.05,
            0.25,
            0.3,
          );
          if (o.y < 1) this.sombras.poner(x, 0.05, z, 0, 0.42);
          break;
        case 'tinto':
          if (!o.usado) this.dibujarTinto(x, o.y, z);
          break;
        case 'vaca': {
          const golpe = this.choqueVaca.get(o.id);
          const t = golpe === undefined ? 1 : Math.min(1, (this.reloj - golpe.desde) / 0.6);
          const salto = Math.sin(t * Math.PI) * 1.9;
          const paso = o.amplitud ? Math.abs(Math.sin(this.reloj * 5)) * 0.06 : 0;
          const derecha = o.amplitud ? Math.cos(c.tiempo * 0.9 + o.fase) > 0 : o.fase > Math.PI;
          const aparte = golpe ? golpe.salto * (1 - (1 - t) ** 2) : 0;
          copia.poner(
            x + aparte,
            salto + paso,
            z,
            derecha ? Math.PI : 0,
            1.05,
            0,
            Math.sin(this.reloj * 2 + o.fase) * 0.02,
          );
          this.sombras.ponerLibre(x + aparte, 0.05, z, 0, 0, 0, 1.6, 1, 0.8);
          break;
        }
        case 'puesto':
          if (o.usado) break;
          copia.poner(x, 0, z);
          this.sombras.ponerLibre(x, 0.05, z, 0, 0, 0, 1.75, 1, 1.15);
          break;
        case 'piedra': {
          if (o.usado) break;
          // Baja rodando por la ladera izquierda y sigue de largo hacia el valle
          const radio = 0.95;
          const falta = o.s - c.s;
          const salta = Math.abs(Math.sin(falta * 0.22)) * 0.35;
          const y = alturaLado(x) + radio * 0.92 + (falta > 4 ? salta : 0);
          copia.poner(x, y, z, 0, radio, falta * 0.12 + o.fase, (falta * 0.27) / radio);
          if (Math.abs(x) < 7) this.sombras.ponerLibre(x, 0.05, z, 0, 0, 0, 1.25, 1, 1.15);
          if (falta > 0 && falta < 70 && Math.random() < 0.14)
            this.tierra.push({ x, y: alturaLado(x) + 0.2, z });
          break;
        }
        case 'valla':
          if (o.usado) break;
          copia.poner(x, 0, z);
          this.sombras.ponerLibre(x, 0.05, z, 0, 0, 0, 2.9, 1, 0.7);
          break;
        case 'rampa':
          copia.poner(x, 0, z);
          this.sombras.ponerLibre(x, 0.05, z - RAMPA.largo / 2, 0, 0, 0, 2.1, 1, 2.7);
          break;
        default:
          copia.poner(x, 0, z, Math.sin(o.fase) * 0.5);
      }
    }

    // Mientras dura el tinto el oso va dentro de un aro de luz: nada lo toca
    if (c.tinto > 0) {
      const pulso = 1 + Math.sin(this.reloj * 14) * 0.06;
      const queda = Math.min(1, c.tinto / 0.8);
      this.aros.poner(c.x, Math.max(0.08, c.y + 0.08), 0, this.reloj * 5, 2.5 * pulso * queda);
    }
    for (const k of [...todas, ...extra]) k.terminar();
  }

  /** Taza que flota en una columna de luz con el rayo del turbo encima. */
  private dibujarTinto(x: number, y: number, z: number): void {
    const t = this.reloj;
    const sube = Math.sin(t * 3) * 0.1;
    const pulso = 1 + Math.sin(t * 5) * 0.07;
    this.copias.tinto.poner(x, y + 0.35 + sube, z, -0.6 + Math.sin(t * 1.6) * 0.35, 1.3, 0.22);
    this.rayos.poner(x, y + 2.05 + sube, z, t * 2.6, 0.95 * pulso);
    this.aros.poner(x, 0.07, z, 0, 1.55 * pulso);
    this.columnas.poner(x, 0.05, z);
    if (z > -60 && Math.random() < 0.12) this.vapor.push({ x, y: y + 0.8, z });
  }

  private animarOso(c: Carrera, enMenu: boolean, dt: number): void {
    const { raiz, cabeza, brazos, eje, ruedas, oso } = this.oso;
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
      ? suave(porLoCorto(this.pivote.rotation.x), rampa, 20, dt)
      : c.angulo + aire;
    const fin = c.terminada ? Math.min(1, (this.trompo - 1) / 0.9) : 0;
    const vueltasFin = (1 - Math.pow(1 - fin, 3)) * Math.PI * 4;
    this.pivote.rotation.y = -this.lado * 0.4 - this.menu * 2.55 + vueltasFin;
    this.pivote.rotation.z = -this.lado * (c.enSuelo ? 0.1 : 0.28);

    raiz.scale.set(1 + this.aplaste * 0.14, 1 - this.aplaste * 0.2, 1 + this.aplaste * 0.1);
    oso.rotation.z = -this.lado * 0.2;
    eje.rotation.y = -this.lado * 0.55 + this.menu * (0.42 + Math.sin(t * 1.3) * 0.1);
    if (rodando) for (const r of ruedas) r.rotation.x -= (c.velocidad * dt) / RADIO_RUEDA;

    const volando = c.enSuelo ? 0 : 1;
    brazos.rotation.x = suave(
      brazos.rotation.x,
      volando * 0.55 + (c.turbo > 0 || c.tinto > 0 ? 0.2 : 0),
      10,
      dt,
    );

    const respira = Math.sin(t * 2.4) * 0.012 * this.menu;
    oso.scale.set(1 - respira, 1 + respira, 1 - respira);
    cabeza.rotation.set(
      -0.05 + Math.sin(t * 2.2) * 0.03 + (c.turbo > 0 || c.tinto > 0 ? 0.12 : 0),
      -this.lado * 0.5 + this.menu * Math.sin(t * 0.8) * 0.22,
      -this.lado * 0.12 + this.menu * Math.sin(t * 1.1) * 0.07,
    );
    // Parpadea mientras está protegido
    this.jugador.visible =
      c.terminada || c.proteccion <= 0 || Math.floor(c.proteccion * 11) % 2 === 0;

    const alto = c.enRampa ? c.y : 0;
    this.sombraOso.position.set(c.x, alto + 0.06, 0.1);
    this.sombraOso.rotation.set(rampa, this.pivote.rotation.y, 0);
    const lejos = 1 / (1 + (c.y - alto) * 0.22);
    this.sombraOso.scale.set(1.4 * lejos, 1, 1.9 * lejos);
    (this.sombraOso.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.5 * lejos;
  }

  private animarParticulas(c: Carrera, enMenu: boolean, dt: number): void {
    if (!enMenu && dt > 0 && !c.terminada) {
      this.polvo += dt * (c.enSuelo ? 26 : 0) + dt * (c.tinto > 0 ? 90 : c.turbo > 0 ? 40 : 0);
      while (this.polvo > 1) {
        this.polvo -= 1;
        const x = c.x + (Math.random() < 0.5 ? -0.93 : 0.93);
        const fuego = (c.turbo > 0 || c.tinto > 0) && Math.random() < 0.65;
        const clase = fuego ? 'fuego' : Math.random() < 0.4 ? 'chispa' : 'polvo';
        const tam = { fuego: c.tinto > 0 ? 0.62 : 0.5, chispa: 0.07, polvo: 0.42 }[clase];
        const fuerza = clase === 'chispa' ? 3 : 1.5;
        this.soltar(clase, 1, x, c.y + 0.12, c.s - (fuego ? 1.2 : 0.95), fuerza, tam);
      }
    } else if (c.terminada && this.trompo < 1.8 && Math.random() < dt * 40) {
      this.soltar('polvo', 1, c.x, 0.2, c.s, 3, 0.7);
    }
    for (const v of this.vapor) this.soltar('vapor', 1, v.x, v.y, c.s - v.z, 0.7, 0.3);
    this.vapor = [];
    for (const v of this.tierra) this.soltar('polvo', 1, v.x, v.y, c.s - v.z, 1.2, 0.7);
    this.tierra = [];
    this.chispas.empezar();
    this.humo.empezar();
    this.particulas = this.particulas.filter((p) => (p.vida -= dt) > 0);
    for (const p of this.particulas) {
      p.vy -= p.peso * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.s += p.vs * dt;
      const queda = p.vida / p.total;
      const z = -(p.s - c.s);
      if (SUAVES.includes(p.clase)) {
        const fuego = p.clase === 'fuego';
        const crece = fuego ? 0.5 + queda * 0.7 : 1.5 - queda * 0.8;
        const radio = p.tam * crece;
        // Nunca por debajo del piso, para que no se vea el corte
        const y = Math.max(p.y, radio * 0.75);
        this.humo.poner(p.x, y, z, radio, p.color, queda * (fuego ? 1 : 0.6), fuego);
        continue;
      }
      // La chispa es un trazo; la fruta y el oro, bolitas
      const e = p.tam * Math.sqrt(queda) * (p.clase === 'chispa' ? 0.7 : 1);
      this.chispas.ponerLibre(p.x, p.y, z, p.vida * 9, p.vida * 7, 0, e, e, e, p.color);
    }
    this.chispas.terminar();
    this.humo.terminar();
  }

  private moverCamara(c: Carrera, dt: number): void {
    this.camX = suave(this.camX, c.x * 0.82, 9, dt);
    this.camY = suave(this.camY, c.y * 0.6, 7, dt);
    this.temblor = suave(this.temblor, 0, 6, dt);
    const vertical = this.camara.aspect < 0.8;
    const turbo = c.tinto > 0 ? 2 : c.turbo > 0 ? 0.8 : 0;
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
      mezcla(5.9 + this.camY, 3.4) + Math.sin(this.reloj * 93) * sacude,
      mezcla(7.7, vertical ? 7.6 : 6.4),
    );
    this.camara.lookAt(
      mezcla(this.camX * 0.94 + c.x * 0.06, vertical ? 0 : -1.7),
      mezcla(-0.75 + this.camY * 0.8, vertical ? 1.35 : 1.3),
      mezcla(-9, 0),
    );
  }

  /** Para medir en desarrollo cuánto se dibuja. */
  get peso() {
    return { ...this.render.info.render };
  }

  /** 0: todo. 1: menos nítido. 2: sin sombras. 3: lo más liviano. */
  private ponerCalidad(nivel: number): void {
    this.nivel = nivel;
    const pantalla = window.devicePixelRatio || 1;
    this.densidad = Math.min(pantalla, [2, 1.5, 1.5, 1][nivel]);
    this.paisaje.sombras(nivel < 2);
    this.ajustar();
  }

  /**
   * Si el teléfono no alcanza, baja la calidad antes que la fluidez. Si bajar no
   * ayuda (por ejemplo, en modo de bajo consumo), la devuelve y no insiste.
   */
  medir(dt: number): void {
    if (this.fijo) return;
    this.cuadros++;
    this.suma += dt;
    if (this.cuadros < 120) return;
    const media = this.suma / this.cuadros;
    this.cuadros = this.suma = 0;
    if (this.mediaAnterior && media > this.mediaAnterior * 0.92) {
      this.fijo = true;
      this.ponerCalidad(this.nivel - 1);
    } else if (media > 1 / 50 && this.nivel < 3) {
      this.mediaAnterior = media;
      this.ponerCalidad(this.nivel + 1);
    } else this.fijo = media <= 1 / 50 && this.nivel > 0;
  }
}
