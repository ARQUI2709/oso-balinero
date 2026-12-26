import { CARRILES, GRAVEDAD, RAMPA, VELOCIDAD } from './constantes';
import { crearAzar } from './azar';
import { METROS, dificultadEn, kilometro, numeroKm, transicion, yaEstreno } from './kilometros';

export type Clase = 'hueco' | 'vaca' | 'puesto' | 'piedra' | 'valla' | 'rampa' | 'pan' | 'tinto';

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
  /** Los panes de un salto recuerdan su rampa y su puesto en el arco. */
  rampa?: Objeto;
  orden?: number;
  /** Va camino al oso. */
  atraido?: boolean;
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
  const n = numeroKm(s);
  const impulso = VELOCIDAD.primerKm * Math.min(1, s / 700);
  const escalones = VELOCIDAD.porKm * (n === 1 ? 0 : n - 2 + transicion(s).mezcla);
  return Math.min(VELOCIDAD.tope, VELOCIDAD.salida + impulso + escalones) + extra;
}

const PANES_POR_SALTO = 7;

/** Pone un pan sobre la curva que haría el oso si saltara a esta velocidad. */
export function ubicarEnArco(pan: Objeto, velocidad: number): void {
  const t = (tiempoVuelo(velocidad) * pan.orden!) / (PANES_POR_SALTO + 1);
  pan.s = pan.rampa!.s + RAMPA.largo + velocidad * t;
  pan.y = RAMPA.alto + impulsoSalto(velocidad) * t - (GRAVEDAD * t * t) / 2 + 0.7;
}

/** Cuánto se corre una piedra de lado por cada metro que falta para llegar a ella. */
const RUEDA_PIEDRA = 0.27;

/**
 * Posición lateral de un objeto. Las vacas caminan con el tiempo; las piedras
 * bajan de la montaña a medida que el oso se acerca, y al cruzarse están justo
 * en su carril: así se puede prever por dónde van a pasar.
 */
export function xEn(o: Objeto, tiempo: number, s: number): number {
  if (o.clase === 'piedra') return o.usado ? o.x : o.x - (o.s - s) * RUEDA_PIEDRA;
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

  private poner(clase: Clase, s: number, x: number, y = 0, amplitud = 0): Objeto {
    const nuevo: Objeto = {
      id: this.id++,
      clase,
      s,
      x,
      y,
      amplitud,
      fase: this.azar() * Math.PI * 2,
      usado: false,
    };
    this.objetos.push(nuevo);
    return nuevo;
  }

  private crearFila(): void {
    const s = this.siguiente;
    const v = velocidadObjetivo(s, this.extra);
    const n = numeroKm(s);
    const k = kilometro(n);
    const dificultad = dificultadEn(n);

    // Un respiro alrededor de cada arco de kilómetro
    const enKm = s % METROS;
    if (enKm > METROS - 8 || (n > 1 && enKm < 34)) {
      this.siguiente = (enKm < 34 ? n - 1 : n) * METROS + 34;
      return;
    }

    // Tras cada salto hay un trecho limpio; más abajo hay menos descansos de esos
    if (this.filasSinRampa >= 2 + dificultad * 3 && this.azar() < 0.42 - dificultad * 0.12) {
      this.crearRampa(s, v);
      return;
    }
    this.filasSinRampa++;

    // Con el piso mojado el cambio de carril es más corto, porque el carro patina
    const libre = this.elegirLibre(k.lluvia > 0 ? 1 : 2);
    // La fila va un poco corrida, para que no exista una línea segura entre carriles
    const corrida = (this.azar() - 0.5) * 0.7;
    if (yaEstreno('valla', n) && this.azar() < (k.estrena === 'valla' ? 0.5 : 0.16))
      this.ponerValla(s, libre, corrida, dificultad);
    else this.ponerObstaculos(s, n, libre, corrida, dificultad);

    if (this.azar() < 0.65) {
      for (let i = -2; i <= 2; i++) this.poner('pan', s + i * 2.3, CARRILES[libre], 0.7);
    }
    this.libreAnterior = libre;

    // Segundos entre filas: de 1,7 al comienzo a 0,78 cuando ya va lanzado
    const hueco = Math.max(16, v * (1.7 - dificultad * 0.92));
    if (s > this.proximoTinto) {
      // Va en el carril libre y con un caminito de panes que lleva hasta él
      const donde = s + hueco / 2 + 7;
      for (const d of [6.6, 4.4, 2.2]) this.poner('pan', donde - d, CARRILES[libre], 0.7);
      this.poner('tinto', donde, CARRILES[libre], 0.75);
      this.proximoTinto = s + 240 + this.azar() * 140;
      this.siguiente = s + hueco + 14;
      return;
    }
    this.siguiente = s + hueco;
  }

  private ponerObstaculos(
    s: number,
    n: number,
    libre: number,
    corrida: number,
    dificultad: number,
  ): void {
    const { estrena } = kilometro(n);
    let ocupados = 1;
    if (this.azar() < 0.05 + dificultad * 0.95) ocupados++;
    if (n >= 3 && this.azar() < dificultad * 0.85) ocupados++;

    const otros = [0, 1, 2, 3].filter((c) => c !== libre);
    for (let i = otros.length - 1; i > 0; i--) {
      const j = Math.floor(this.azar() * (i + 1));
      [otros[i], otros[j]] = [otros[j], otros[i]];
    }
    const pesos: [Clase, number][] = [
      ['hueco', 0.38],
      ['vaca', estrena === 'vaca' ? 1.3 : 0.32],
      ['puesto', 0.3],
      ['piedra', !yaEstreno('piedra', n) ? 0 : estrena === 'piedra' ? 1.5 : 0.3],
    ];
    const total = pesos.reduce((t, [, p]) => t + p, 0);
    for (const carril of otros.slice(0, ocupados)) {
      let r = this.azar() * total;
      const clase = pesos.find(([, p]) => (r -= p) < 0)?.[0] ?? 'hueco';
      // Solo camina la vaca que no alcanza a taparle el paso al carril libre
      const camina =
        clase === 'vaca' &&
        ocupados === 1 &&
        Math.abs(carril - libre) > 1 &&
        this.azar() < (yaEstreno('vaca', n) ? 0.95 : 0.4);
      this.poner(clase, s, CARRILES[carril] + corrida, 0, camina ? (n > 1 ? 2.1 : 1) : 0);
    }
  }

  /** Cierra dos carriles seguidos; a veces hay otro obstáculo en un tercero. */
  private ponerValla(s: number, libre: number, corrida: number, dificultad: number): void {
    const pares = [0, 1, 2].filter((c) => c !== libre && c + 1 !== libre);
    const c = pares[Math.floor(this.azar() * pares.length)];
    this.poner('valla', s, (CARRILES[c] + CARRILES[c + 1]) / 2 + corrida);
    const sobra = [0, 1, 2, 3].find((x) => x !== libre && x !== c && x !== c + 1)!;
    if (this.azar() < dificultad * 0.7) this.poner('hueco', s, CARRILES[sobra] + corrida);
  }

  /** El carril libre queda cerca del anterior: siempre se alcanza. */
  private elegirLibre(salto = 2): number {
    const opciones = [0, 1, 2, 3].filter((c) => Math.abs(c - this.libreAnterior) <= salto);
    return opciones[Math.floor(this.azar() * opciones.length)];
  }

  private crearRampa(s: number, v: number): void {
    this.filasSinRampa = 0;
    const carril = this.elegirLibre();
    const x = CARRILES[carril];
    const fin = s + RAMPA.largo;
    const rampa = this.poner('rampa', s, x);
    if (this.azar() < 0.6) this.poner('puesto', fin + 4, x);
    for (let orden = 1; orden <= PANES_POR_SALTO; orden++) {
      const pan = this.poner('pan', fin, x);
      pan.rampa = rampa;
      pan.orden = orden;
      ubicarEnArco(pan, v);
    }
    this.libreAnterior = carril;
    this.siguiente = fin + (v + 9) * tiempoVuelo(v + 9) + 10;
  }
}
