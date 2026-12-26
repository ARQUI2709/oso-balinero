import { CARRILES, GRAVEDAD, RAMPA, VELOCIDAD_BASE, VELOCIDAD_EXTRA } from './constantes';
import { crearAzar } from './azar';

export type Clase = 'hueco' | 'vaca' | 'puesto' | 'rampa' | 'bunuelo' | 'tinto';

export interface Objeto {
  id: number;
  clase: Clase;
  /** Distancia loma abajo. */
  s: number;
  x: number;
  y: number;
  /** Cuánto camina hacia los lados (solo vacas). */
  amplitud: number;
  fase: number;
  /** Ya fue recogido o golpeado. */
  usado: boolean;
}

export const impulsoSalto = (velocidad: number) => 9 + velocidad * 0.12;

/** Segundos en el aire al salir de una rampa. */
export function tiempoVuelo(velocidad: number): number {
  const vy = impulsoSalto(velocidad);
  return (vy + Math.sqrt(vy * vy + 2 * GRAVEDAD * RAMPA.alto)) / GRAVEDAD;
}

export function velocidadObjetivo(s: number, extra: number): number {
  return VELOCIDAD_BASE + extra + VELOCIDAD_EXTRA * (1 - Math.exp(-s / 1600));
}

/** Posición lateral de un objeto en un instante. */
export function xEn(o: Objeto, tiempo: number): number {
  return o.amplitud === 0 ? o.x : o.x + Math.sin(tiempo * 0.9 + o.fase) * o.amplitud;
}

export class Loma {
  objetos: Objeto[] = [];
  private azar: () => number;
  private siguiente = 48;
  private proximoTinto = 110;
  private filasSinRampa = 0;
  private libreAnterior = 1;
  private id = 0;

  constructor(
    semilla: number,
    private extra = 0,
  ) {
    this.azar = crearAzar(semilla);
  }

  /** Crea filas hasta la distancia pedida y descarta lo que ya quedó atrás. */
  actualizar(s: number, alcance = 190): void {
    if (this.siguiente < s + alcance) {
      while (this.siguiente < s + alcance) this.crearFila();
      // Los choques recorren la lista en orden y se detienen al pasar al oso.
      this.objetos.sort((a, b) => a.s - b.s);
    }
    if (this.objetos.length && this.objetos[0].s < s - 40) {
      this.objetos = this.objetos.filter((o) => o.s > s - 14);
    }
  }

  private poner(clase: Clase, s: number, x: number, y = 0, amplitud = 0): void {
    this.objetos.push({
      id: this.id++,
      clase,
      s,
      x,
      y,
      amplitud,
      fase: this.azar() * Math.PI * 2,
      usado: false,
    });
  }

  private crearFila(): void {
    const s = this.siguiente;
    const v = velocidadObjetivo(s, this.extra);
    const dificultad = Math.min(1, s / 2600);

    if (this.filasSinRampa >= 2 && this.azar() < 0.42) {
      this.crearRampa(s, v);
      return;
    }
    this.filasSinRampa++;

    let ocupados = 1;
    if (this.azar() < 0.3 + dificultad * 0.45) ocupados++;
    if (dificultad > 0.35 && this.azar() < dificultad * 0.4) ocupados++;

    const libre = this.elegirLibre();
    const otros = [0, 1, 2, 3].filter((c) => c !== libre);
    for (let i = otros.length - 1; i > 0; i--) {
      const j = Math.floor(this.azar() * (i + 1));
      [otros[i], otros[j]] = [otros[j], otros[i]];
    }
    // La fila va un poco corrida, para que no exista una línea segura entre carriles
    const corrida = (this.azar() - 0.5) * 0.7;
    for (const carril of otros.slice(0, ocupados)) {
      const r = this.azar();
      const x = CARRILES[carril] + corrida;
      if (r < 0.38) this.poner('hueco', s, x);
      else if (r < 0.7) {
        const camina = ocupados === 1 && Math.abs(carril - libre) > 1 && this.azar() < 0.6;
        this.poner('vaca', s, x, 0, camina ? 1 : 0);
      } else this.poner('puesto', s, x);
    }

    if (this.azar() < 0.65) {
      for (let i = -2; i <= 2; i++) this.poner('bunuelo', s + i * 2.3, CARRILES[libre], 0.7);
    }
    this.libreAnterior = libre;

    const hueco = Math.max(16, v * (1.3 - dificultad * 0.35));
    if (s > this.proximoTinto) {
      // Va en el carril libre y con un caminito de buñuelos que lleva hasta él
      const donde = s + hueco / 2 + 7;
      for (const d of [6.6, 4.4, 2.2]) this.poner('bunuelo', donde - d, CARRILES[libre], 0.7);
      this.poner('tinto', donde, CARRILES[libre], 0.75);
      this.proximoTinto = s + 240 + this.azar() * 140;
      this.siguiente = s + hueco + 14;
      return;
    }
    this.siguiente = s + hueco;
  }

  /** El carril libre queda a lo sumo a dos carriles del anterior: siempre se alcanza. */
  private elegirLibre(): number {
    const opciones = [0, 1, 2, 3].filter((c) => Math.abs(c - this.libreAnterior) <= 2);
    return opciones[Math.floor(this.azar() * opciones.length)];
  }

  private crearRampa(s: number, v: number): void {
    this.filasSinRampa = 0;
    const carril = this.elegirLibre();
    const x = CARRILES[carril];
    const fin = s + RAMPA.largo;
    this.poner('rampa', s, x);
    if (this.azar() < 0.6) this.poner('puesto', fin + 4, x);

    const total = tiempoVuelo(v);
    const vy = impulsoSalto(v);
    for (let i = 1; i <= 7; i++) {
      const t = (total * i) / 8;
      const y = RAMPA.alto + vy * t - (GRAVEDAD * t * t) / 2;
      this.poner('bunuelo', fin + v * t, x, y + 0.7);
    }
    this.libreAnterior = carril;
    this.siguiente = fin + (v + 6) * total + 10;
  }
}
