/**
 * Música original del juego: un pasillo fiestero en la menor, para trío andino
 * de bandola, tiple y guitarra. Tres partes, como los tradicionales: la segunda
 * pasa a do mayor y la tercera a la mayor.
 * Aquí solo están las notas; quien las toca es interfaz/sonido.ts.
 */
export type Instrumento = 'bandola' | 'segunda' | 'tiple' | 'guitarra' | 'cucharas';

export interface Nota {
  /** Segundos desde el comienzo de la vuelta. */
  t: number;
  quien: Instrumento;
  /** Número MIDI; 0 en la percusión. */
  tono: number;
  dura: number;
  fuerza: number;
}

/** Compás de 3/4: seis corcheas. */
export const CORCHEAS = 6;
export const NEGRAS_POR_MINUTO = 182;
const CORCHEA = 60 / NEGRAS_POR_MINUTO / 2;
const COMPAS = CORCHEA * CORCHEAS;

const SEMITONO: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "F#5" → 78 */
export function aMidi(nombre: string): number {
  const alterada = nombre[1] === '#' ? 1 : 0;
  return 12 * (Number(nombre.at(-1)) + 1) + SEMITONO[nombre[0]] + alterada;
}

/** Bajos de la guitarra (primero y segundo) y voces del tiple. */
const ACORDES = {
  Am: { bajos: ['A2', 'E2'], voces: ['E4', 'A4', 'C5'] },
  E7: { bajos: ['E2', 'B2'], voces: ['D4', 'G#4', 'B4'] },
  A7: { bajos: ['A2', 'E2'], voces: ['E4', 'G4', 'C#5'] },
  Dm: { bajos: ['D3', 'A2'], voces: ['F4', 'A4', 'D5'] },
  G7: { bajos: ['G2', 'D3'], voces: ['F4', 'G4', 'B4'] },
  C: { bajos: ['C3', 'G2'], voces: ['E4', 'G4', 'C5'] },
  A: { bajos: ['A2', 'E2'], voces: ['E4', 'A4', 'C#5'] },
  D: { bajos: ['D3', 'A2'], voces: ['F#4', 'A4', 'D5'] },
  Bm: { bajos: ['B2', 'F#2'], voces: ['F#4', 'B4', 'D5'] },
} as const;
export type Acorde = keyof typeof ACORDES;

/** Cada renglón es un compás: nota y duración en corcheas ("-" es silencio). */
export const PARTES: Record<'A' | 'B' | 'C', [Acorde, string][]> = {
  A: [
    ['Am', '- 1 E5 1 A5 1 G#5 1 A5 1 C6 1'],
    ['Am', 'B5 1 A5 1 E5 2 C5 2'],
    ['E7', '- 1 E5 1 G#5 1 F#5 1 G#5 1 B5 1'],
    ['E7', 'D6 1 B5 1 G#5 2 E5 2'],
    ['E7', '- 1 E5 1 B5 1 A5 1 G#5 1 B5 1'],
    ['E7', 'D6 2 C6 1 B5 1 G#5 2'],
    ['Am', 'A5 1 C6 1 B5 1 A5 1 E5 1 C5 1'],
    ['Am', 'A4 4 - 2'],
    ['A7', '- 1 A5 1 C#6 1 B5 1 C#6 1 E6 1'],
    ['Dm', 'D6 2 A5 1 F5 1 D5 2'],
    ['G7', '- 1 G5 1 B5 1 A5 1 B5 1 D6 1'],
    ['C', 'C6 2 G5 1 E5 1 C5 2'],
    ['Dm', '- 1 F5 1 A5 1 D6 1 C6 1 A5 1'],
    ['Am', 'C6 2 A5 1 E5 1 C5 2'],
    ['E7', 'B4 1 D5 1 G#5 1 F5 1 E5 1 D5 1'],
    ['Am', 'C5 1 E5 1 A5 2 - 2'],
  ],
  B: [
    ['C', 'G5 3 E5 1 G5 1 C6 1'],
    ['C', 'E6 3 D6 1 C6 2'],
    ['G7', 'B5 3 G5 1 B5 1 D6 1'],
    ['G7', 'F6 3 E6 1 D6 2'],
    ['G7', '- 1 D6 1 C#6 1 D6 1 F6 1 D6 1'],
    ['G7', 'B5 2 A5 1 G5 1 F5 2'],
    ['C', 'E5 1 G5 1 C6 1 B5 1 C6 1 D6 1'],
    ['C', 'E6 4 - 2'],
    ['A7', 'E6 3 C#6 1 A5 1 C#6 1'],
    ['Dm', 'F6 3 E6 1 D6 2'],
    ['G7', 'D6 3 B5 1 G5 1 B5 1'],
    ['C', 'E6 3 D6 1 C6 2'],
    ['Dm', '- 1 A5 1 D6 1 C#6 1 D6 1 F6 1'],
    ['Am', 'E6 2 C6 1 A5 1 E5 2'],
    ['E7', 'G#5 1 B5 1 D6 1 C6 1 B5 1 G#5 1'],
    ['Am', 'A5 2 E5 1 C5 1 A4 2'],
  ],
  C: [
    ['A', 'E5 2 A5 2 C#6 2'],
    ['A', 'B5 1 A5 1 - 1 C#6 1 E6 2'],
    ['E7', 'D6 3 C#6 1 B5 2'],
    ['E7', 'G#5 4 - 2'],
    ['E7', 'E5 2 G#5 2 B5 2'],
    ['E7', 'C#6 1 B5 1 - 1 D6 1 F#6 2'],
    ['A', 'E6 3 D6 1 C#6 2'],
    ['A', 'A5 4 - 2'],
    ['A7', 'C#6 2 E6 2 G6 2'],
    ['D', 'F#6 3 E6 1 D6 2'],
    ['Bm', 'D6 1 C#6 1 D6 1 F#6 1 E6 1 D6 1'],
    ['A', 'C#6 3 B5 1 A5 2'],
    ['D', '- 1 A5 1 D6 1 C#6 1 D6 1 F#6 1'],
    ['A', 'E6 2 C#6 1 A5 1 E5 2'],
    ['E7', 'G#5 1 B5 1 D6 1 C#6 1 B5 1 G#5 1'],
    ['A', 'A5 3 - 3'],
  ],
};
/** Orden de la vuelta; "duo" suma la segunda bandola. */
export const FORMA: { parte: keyof typeof PARTES; duo: boolean }[] = [
  { parte: 'A', duo: false },
  { parte: 'A', duo: true },
  { parte: 'B', duo: true },
  { parte: 'C', duo: true },
  { parte: 'A', duo: true },
];

export function leerCompas(texto: string): { nombre: string | null; corcheas: number }[] {
  const p = texto.split(' ');
  return Array.from({ length: p.length / 2 }, (_, i) => ({
    nombre: p[i * 2] === '-' ? null : p[i * 2],
    corcheas: Number(p[i * 2 + 1]),
  }));
}

/** La nota del acorde más cercana por debajo, a una tercera o más. */
export function segundaVoz(midi: number, acorde: Acorde): number {
  const clases = ACORDES[acorde].voces.map((v) => aMidi(v) % 12);
  let m = midi - 3;
  while (!clases.includes(m % 12)) m--;
  return m;
}

export function crearPartitura(): { notas: Nota[]; dura: number } {
  const notas: Nota[] = [];
  const poner = (quien: Instrumento, t: number, tono: number, corcheas: number, fuerza: number) =>
    notas.push({ quien, t, tono, dura: corcheas * CORCHEA, fuerza });

  let inicio = 0;
  for (const { parte, duo } of FORMA)
    for (const [acorde, melodia] of PARTES[parte]) {
      const en = (corchea: number) => inicio + corchea * CORCHEA;
      let c = 0;
      for (const { nombre, corcheas } of leerCompas(melodia)) {
        if (nombre) {
          const tono = aMidi(nombre);
          poner('bandola', en(c), tono, corcheas, c % 2 === 0 ? 1 : 0.86);
          if (duo) poner('segunda', en(c) + 0.006, segundaVoz(tono, acorde), corcheas, 0.6);
        }
        c += corcheas;
      }
      acompañar(poner, en, acorde);
      inicio += COMPAS;
    }
  notas.sort((a, b) => a.t - b.t);
  return { notas, dura: inicio };
}

/** El golpe del pasillo: bajo en el primer tiempo y respuesta corta del tiple. */
function acompañar(
  poner: (q: Instrumento, t: number, tono: number, corcheas: number, fuerza: number) => void,
  en: (corchea: number) => number,
  acorde: Acorde,
): void {
  const { bajos, voces } = ACORDES[acorde];
  poner('guitarra', en(0), aMidi(bajos[0]), 2.6, 1);
  poner('guitarra', en(4), aMidi(bajos[1]), 1.7, 0.75);
  for (const [corchea, dura, fuerza] of [
    [1, 0.8, 0.55],
    [3, 0.9, 1],
    [4, 1.5, 0.75],
  ])
    voces.forEach((v, i) =>
      // Rasga hacia abajo y hacia arriba, no todo de golpe
      poner('tiple', en(corchea) + (corchea === 4 ? 2 - i : i) * 0.009, aMidi(v), dura, fuerza),
    );
  poner('cucharas', en(0), 0, 0.3, 0.45);
  poner('cucharas', en(3), 0, 0.3, 1);
  poner('cucharas', en(4), 0, 0.3, 0.7);
}
