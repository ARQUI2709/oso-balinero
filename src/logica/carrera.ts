import {
  ACELERACION,
  AGARRE,
  PANES_POR_KM,
  PANES_POR_VUELTA,
  DURACION_VUELTA,
  GRAVEDAD,
  IMAN,
  MEDIO_ANCHO,
  PROTECCION,
  RAMPA,
  TINTO_ARRANQUE,
  TINTO_GRACIA,
  TINTO_VELOCIDAD,
  TOLERANCIA_CAIDA,
  TURBO_POR_VUELTA,
  TURBO_VELOCIDAD,
  VIDAS,
} from './constantes';
import { clima, dificultadEn, numeroKm } from './kilometros';
import { Loma, impulsoSalto, ubicarEnArco, velocidadObjetivo, xEn, type Objeto } from './loma';
import { duracionTinto, velocidadExtra, velocidadGiro, type Niveles } from './mejoras';

export type Suceso =
  | { tipo: 'pan' | 'tinto' | 'choque' | 'rompe'; objeto: Objeto }
  | { tipo: 'salto' | 'caida' | 'malaCaida' | 'fin' }
  | { tipo: 'voltereta'; vueltas: number }
  /** Entró a un kilómetro nuevo. El premio es una balinera o, si están completas, panes. */
  | { tipo: 'kilometro'; km: number; premio: 'balinera' | 'panes' };

const VUELTA = Math.PI * 2;

/** Qué tan lejos está un ángulo de la vuelta completa más cercana. */
export function desviacion(angulo: number): number {
  return Math.abs(angulo - Math.round(angulo / VUELTA) * VUELTA);
}
export const caeDerecho = (angulo: number) => desviacion(angulo) <= TOLERANCIA_CAIDA;

/** Medidas de choque: lateral, a lo largo y altura que hay que superar. */
export const CAJAS = {
  hueco: { x: 1.4, s: 0.9, alto: 0.25 },
  vaca: { x: 1.55, s: 0.85, alto: 1.6 },
  puesto: { x: 1.6, s: 0.9, alto: 2.1 },
  piedra: { x: 1.5, s: 0.95, alto: 1.5 },
  valla: { x: 2.75, s: 0.7, alto: 1.05 },
} as const;

export class Carrera {
  loma: Loma;
  tiempo = 0;
  s = 0;
  x = 0;
  y = 0;
  vy = 0;
  velocidad = 4;
  velocidadLateral = 0;
  enSuelo = true;
  enRampa = false;
  /** Ángulo de la voltereta y hacia dónde va. */
  angulo = 0;
  anguloMeta = 0;
  /** Segundos que quedan del empujón de la voltereta y del tinto. */
  turbo = 0;
  tinto = 0;
  proteccion = 0;
  vidas = VIDAS;
  panes = 0;
  volteretas = 0;
  terminada = false;
  km = 1;
  /** Posición lateral que pide el dedo. */
  objetivoX = 0;
  private sucesos: Suceso[] = [];

  constructor(
    semilla: number,
    private mejoras: Niveles,
  ) {
    this.loma = new Loma(semilla, velocidadExtra(mejoras));
    this.loma.actualizar(0);
  }

  mover(dx: number): void {
    this.objetivoX = limitar(this.objetivoX + dx);
  }

  /** Pide una vuelta más. Solo sirve en el aire. */
  voltereta(sentido: 1 | -1): boolean {
    if (this.enSuelo || this.terminada) return false;
    const pendiente = this.anguloMeta - this.angulo;
    if (Math.abs(pendiente) > Math.PI) return false;
    if (pendiente !== 0 && Math.sign(pendiente) !== sentido) return false;
    this.anguloMeta += sentido * VUELTA;
    return true;
  }

  /** Avanza la simulación y devuelve lo que pasó. */
  paso(dt: number): Suceso[] {
    this.sucesos = [];
    if (this.terminada) return this.sucesos;
    this.tiempo += dt;
    this.turbo = Math.max(0, this.turbo - dt);
    this.proteccion = Math.max(0, this.proteccion - dt);
    if (this.tinto > 0) {
      this.tinto = Math.max(0, this.tinto - dt);
      // Al acabarse queda un momento a salvo, mientras baja la velocidad
      if (this.tinto === 0) this.proteccion = Math.max(this.proteccion, TINTO_GRACIA);
    }

    this.avanzar(dt);
    this.revisarKilometro();
    this.loma.actualizar(this.s);
    this.acomodarSaltos();
    this.moverVertical(dt);
    this.atraerPanes(dt);
    this.revisarObjetos();
    return this.sucesos;
  }

  private avanzar(dt: number): void {
    const empuje = this.tinto > 0 ? TINTO_VELOCIDAD : this.turbo > 0 ? TURBO_VELOCIDAD : 0;
    const meta = velocidadObjetivo(this.s, velocidadExtra(this.mejoras)) + empuje;
    const cambio = (empuje > 0 ? 3 : meta < this.velocidad ? 2 : 1) * this.segun(ACELERACION) * dt;
    this.velocidad += Math.max(-cambio, Math.min(cambio, meta - this.velocidad));
    this.s += this.velocidad * dt;

    const maximo = velocidadGiro(this.mejoras) * (this.enSuelo ? 1 : 0.7);
    const deseada = Math.max(-maximo, Math.min(maximo, (this.objetivoX - this.x) * 12));
    this.velocidadLateral += (deseada - this.velocidadLateral) * Math.min(1, dt * this.agarre());
    this.x = limitar(this.x + this.velocidadLateral * dt);
  }

  /** Valor entre el del primer kilómetro y el de los más bravos. */
  private segun({ inicio, final }: { inicio: number; final: number }): number {
    return inicio + (final - inicio) * dificultadEn(this.km);
  }

  /** Con el piso mojado el carro patina: gira y frena de lado más tarde. */
  private agarre(): number {
    return AGARRE.seco + (AGARRE.mojado - AGARRE.seco) * clima(this.s).lluvia;
  }

  private revisarKilometro(): void {
    const km = numeroKm(this.s);
    if (km <= this.km) return;
    this.km = km;
    const premio = this.vidas < VIDAS ? 'balinera' : 'panes';
    if (premio === 'balinera') this.vidas++;
    else this.panes += PANES_POR_KM;
    this.sucesos.push({ tipo: 'kilometro', km, premio });
  }

  private rampaDebajo(): number | null {
    for (const o of this.loma.objetos) {
      if (o.s > this.s) break;
      if (o.clase !== 'rampa' || this.s > o.s + RAMPA.largo) continue;
      if (Math.abs(this.x - o.x) <= RAMPA.medioAncho) {
        return ((this.s - o.s) / RAMPA.largo) * RAMPA.alto;
      }
    }
    return null;
  }

  private moverVertical(dt: number): void {
    const piso = this.rampaDebajo();
    if (this.enSuelo) {
      if (piso !== null) {
        this.y = piso;
        this.enRampa = true;
      } else if (this.enRampa) {
        this.enRampa = false;
        this.enSuelo = false;
        // Solo impulsa si salió por la punta; por el costado simplemente cae.
        this.vy = this.y > RAMPA.alto * 0.75 ? impulsoSalto(this.velocidad) : 0;
        this.angulo = 0;
        this.anguloMeta = 0;
        this.sucesos.push({ tipo: 'salto' });
      } else this.y = 0;
      return;
    }

    const giro = (VUELTA / DURACION_VUELTA) * dt;
    const falta = this.anguloMeta - this.angulo;
    this.angulo += Math.max(-giro, Math.min(giro, falta));

    this.vy -= GRAVEDAD * dt;
    this.y += this.vy * dt;
    const suelo = piso ?? 0;
    if (this.y <= suelo && this.vy <= 0) this.aterrizar(suelo, piso !== null);
  }

  private aterrizar(suelo: number, enRampa: boolean): void {
    this.y = suelo;
    this.vy = 0;
    this.enSuelo = true;
    this.enRampa = enRampa;
    const angulo = this.angulo;
    this.angulo = 0;
    this.anguloMeta = 0;
    if (!caeDerecho(angulo)) {
      this.sucesos.push({ tipo: 'malaCaida' });
      this.golpe();
      return;
    }
    this.sucesos.push({ tipo: 'caida' });
    const vueltas = Math.abs(Math.round(angulo / VUELTA));
    if (vueltas > 0) {
      this.volteretas += vueltas;
      this.panes += vueltas * PANES_POR_VUELTA;
      this.turbo += vueltas * TURBO_POR_VUELTA;
      this.sucesos.push({ tipo: 'voltereta', vueltas });
    }
  }

  /** El arco de panes se estira o se encoge según la velocidad con que se llega a la rampa. */
  private acomodarSaltos(): void {
    if (!this.enSuelo) return;
    for (const o of this.loma.objetos) {
      if (o.clase !== 'pan' || !o.rampa || o.atraido || o.usado) continue;
      const falta = o.rampa.s + RAMPA.largo - this.s;
      if (falta > 0 && falta < 60) ubicarEnArco(o, this.velocidad);
    }
  }

  /** Sin esto, a mucha velocidad los panes pasan de largo. */
  private atraerPanes(dt: number): void {
    const conTinto = this.tinto > 0;
    const adelante = 1.5 + this.velocidad * IMAN.tiempo;
    for (const o of this.loma.objetos) {
      if (o.usado || (o.clase !== 'pan' && o.clase !== 'tinto')) continue;
      const ds = o.s - this.s;
      const dx = o.x - this.x;
      const dy = o.y - (this.y + 0.7);
      if (!o.atraido) {
        if (ds > adelante || ds < -1.5 - this.velocidad * 0.04) continue;
        // El tinto casi hay que tocarlo; los panes llegan solos
        const lado = o.clase === 'tinto' ? 1.5 : conTinto ? IMAN.tinto : IMAN.normal;
        if (Math.abs(dx) > lado || Math.abs(dy) > (conTinto ? 8 : 3.4)) continue;
        o.atraido = true;
      }
      const lejos = Math.hypot(ds, dx, dy) || 1;
      const avance = Math.min(1, ((this.velocidad + IMAN.rapidez) * dt) / lejos);
      // Mientras viene de frente solo se acomoda de lado: se ve como un imán, no como un salto
      if (ds < 0) o.s -= ds * avance;
      o.x -= dx * avance;
      o.y -= dy * avance;
    }
  }

  private revisarObjetos(): void {
    for (const o of this.loma.objetos) {
      if (this.terminada) break;
      if (o.s > this.s + 2) {
        // Los panes se mueven y pueden estar fuera de orden; los obstáculos no
        if (o.clase === 'pan') continue;
        break;
      }
      if (o.usado || o.clase === 'rampa') continue;
      const ds = Math.abs(o.s - this.s);
      const dx = Math.abs(xEn(o, this.tiempo, this.s) - this.x);

      if (o.clase === 'pan' || o.clase === 'tinto') {
        if (ds < 1 && dx < 1.05 && Math.abs(o.y - (this.y + 0.7)) < 1.5) {
          o.usado = true;
          if (o.clase === 'pan') this.panes++;
          else this.tomarTinto();
          this.sucesos.push({ tipo: o.clase, objeto: o });
        }
        continue;
      }

      const caja = CAJAS[o.clase];
      if (ds >= caja.s || dx >= caja.x || this.y >= caja.alto) continue;
      if (this.tinto > 0 || (o.clase === 'puesto' && this.turbo > 0)) {
        o.usado = true;
        if (o.clase !== 'hueco') this.sucesos.push({ tipo: 'rompe', objeto: o });
        continue;
      }
      if (this.proteccion > 0) continue;
      if (o.clase !== 'hueco') o.usado = true;
      this.sucesos.push({ tipo: 'choque', objeto: o });
      this.golpe();
    }
  }

  private tomarTinto(): void {
    this.tinto += duracionTinto(this.mejoras);
    this.velocidad += TINTO_ARRANQUE;
  }

  private golpe(): void {
    if (this.proteccion > 0 || this.tinto > 0) return;
    this.vidas--;
    this.turbo = 0;
    this.velocidad *= 0.45;
    this.proteccion = this.segun(PROTECCION);
    if (this.vidas <= 0) {
      this.terminada = true;
      this.sucesos.push({ tipo: 'fin' });
    }
  }
}

const limitar = (x: number) => Math.max(-MEDIO_ANCHO, Math.min(MEDIO_ANCHO, x));
