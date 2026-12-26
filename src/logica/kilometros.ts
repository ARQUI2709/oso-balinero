/**
 * Qué trae cada kilómetro. Cada uno estrena algo; lo ya estrenado se queda y
 * sigue apareciendo después, más mezclado.
 */
export const METROS = 1000;

export interface Kilometro {
  nombre: string;
  /** Lo que estrena: sale mucho más seguido durante ese kilómetro. */
  estrena: 'vaca' | 'piedra' | 'valla' | null;
  /** De 0 a 1. */
  neblina: number;
  lluvia: number;
  luz: Luz;
}
export type Luz = 'manana' | 'tarde' | 'noche' | 'neblina' | 'lluvia';

const km = (
  nombre: string,
  luz: Luz,
  { estrena = null, neblina = 0, lluvia = 0 }: Partial<Kilometro> = {},
): Kilometro => ({ nombre, luz, estrena, neblina, lluvia });

export const KILOMETROS: Kilometro[] = [
  km('A rodar', 'manana'),
  km('Vacas sueltas', 'tarde', { estrena: 'vaca' }),
  km('Derrumbe', 'manana', { estrena: 'piedra' }),
  km('Vía en obra', 'noche', { estrena: 'valla' }),
  km('Neblina', 'neblina', { neblina: 1 }),
  km('Aguacero', 'lluvia', { lluvia: 1 }),
  km('Todo junto', 'lluvia', { neblina: 0.5, lluvia: 0.7 }),
];
/** Pasado el último, estos se turnan sin fin. */
const DE_AHI_EN_ADELANTE: Kilometro[] = [
  km('Noche de vacas', 'noche', { estrena: 'vaca' }),
  km('Derrumbe con neblina', 'neblina', { estrena: 'piedra', neblina: 0.75 }),
  km('Obra bajo la lluvia', 'lluvia', { estrena: 'valla', lluvia: 1 }),
  km('Sin tregua', 'noche', { neblina: 0.5, lluvia: 0.7 }),
];

/** De 0 en el primer kilómetro a 1 del séptimo en adelante. */
export const dificultadEn = (n: number) => Math.min(1, (n - 1) / 6);

/** Número del kilómetro en que va: de 0 a 999 m es el 1. */
export const numeroKm = (s: number) => Math.floor(Math.max(0, s) / METROS) + 1;

export function kilometro(n: number): Kilometro {
  const i = Math.max(1, n) - 1;
  if (i < KILOMETROS.length) return KILOMETROS[i];
  return DE_AHI_EN_ADELANTE[(i - KILOMETROS.length) % DE_AHI_EN_ADELANTE.length];
}

/** ¿Ya apareció este obstáculo por primera vez? */
export const yaEstreno = (que: Kilometro['estrena'], n: number) =>
  KILOMETROS.findIndex((k) => k.estrena === que) < n;

/** Los cambios entran de a poco al comenzar cada kilómetro. */
const ENTRADA = 170;
export interface Transicion {
  antes: Kilometro;
  ahora: Kilometro;
  /** De 0 (todavía es el anterior) a 1 (ya cambió). */
  mezcla: number;
}
export function transicion(s: number): Transicion {
  const n = numeroKm(s);
  return {
    antes: kilometro(n - 1),
    ahora: kilometro(n),
    mezcla: n === 1 ? 1 : Math.min(1, (s - (n - 1) * METROS) / ENTRADA),
  };
}
export function clima(s: number): { neblina: number; lluvia: number } {
  const { antes, ahora, mezcla } = transicion(s);
  return {
    neblina: antes.neblina + (ahora.neblina - antes.neblina) * mezcla,
    lluvia: antes.lluvia + (ahora.lluvia - antes.lluvia) * mezcla,
  };
}
