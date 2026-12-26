/**
 * Música original del juego: una parranda en sol mayor a dos secciones.
 * Aquí solo están las notas; quien las toca es interfaz/sonido.ts.
 */
export type Instrumento =
  'acordeon' | 'marimba' | 'tiple' | 'bajo' | 'tambora' | 'llamador' | 'guacharaca';

export interface Nota {
  /** Segundos desde el comienzo de la vuelta. */
  t: number;
  quien: Instrumento;
  /** Número MIDI; 0 en la percusión sin afinar. */
  tono: number;
  dura: number;
  fuerza: number;
}

export const PULSOS_POR_MINUTO = 108;
const CORCHEA = 60 / PULSOS_POR_MINUTO / 2;
const COMPAS = CORCHEA * 8;

const SEMITONO: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "F#5" → 78 */
export function aMidi(nombre: string): number {
  const alterada = nombre[1] === '#' ? 1 : 0;
  return 12 * (Number(nombre.at(-1)) + 1) + SEMITONO[nombre[0]] + alterada;
}

type Acorde = 'G' | 'C' | 'D';
const ACORDES: Record<Acorde, { bajo: string[]; voces: string[] }> = {
  G: { bajo: ['G2', 'D3', 'B2'], voces: ['G4', 'B4', 'D5'] },
  C: { bajo: ['C3', 'G2', 'E3'], voces: ['G4', 'C5', 'E5'] },
  D: { bajo: ['D3', 'A2', 'F#2'], voces: ['F#4', 'A4', 'D5'] },
};

/** Cada renglón es un compás: nota y duración en corcheas ("-" es silencio). */
export const SECCION_A: [Acorde, string][] = [
  ['G', '- 1 B4 1 D5 1 G5 1 E5 2 D5 1 B4 1'],
  ['G', 'D5 3 - 1 B4 1 D5 1 E5 1 D5 1'],
  ['D', '- 1 A4 1 D5 1 F#5 1 E5 2 D5 1 A4 1'],
  ['D', 'C5 3 - 1 A4 1 C5 1 D5 1 C5 1'],
  ['D', '- 1 A4 1 C5 1 F#5 1 A5 2 G5 1 F#5 1'],
  ['D', 'E5 2 D5 1 C5 2 B4 1 A4 2'],
  ['G', 'B4 1 D5 1 G5 2 F#5 1 E5 1 D5 1 B4 1'],
  ['G', 'G4 3 - 5'],
];
export const SECCION_B: [Acorde, string][] = [
  ['C', 'E5 2 G5 1 E5 2 C5 1 E5 2'],
  ['G', 'D5 3 B4 1 D5 4'],
  ['D', 'A4 1 B4 1 C5 1 D5 1 E5 1 F#5 1 A5 2'],
  ['G', 'G5 3 D5 1 B4 4'],
  ['C', 'E5 2 G5 1 E5 2 C5 1 E5 2'],
  ['G', 'D5 2 E5 1 D5 2 B4 1 G4 2'],
  ['D', 'A4 2 C5 1 B4 2 A4 1 F#4 2'],
  ['G', 'G4 2 - 1 D5 1 G5 2 - 2'],
];

export function leerCompas(texto: string): { nombre: string | null; corcheas: number }[] {
  const p = texto.split(' ');
  return Array.from({ length: p.length / 2 }, (_, i) => ({
    nombre: p[i * 2] === '-' ? null : p[i * 2],
    corcheas: Number(p[i * 2 + 1]),
  }));
}

/** Nota de la escala de sol mayor que queda n grados arriba o abajo. */
function vecina(midi: number, grados: number): number {
  const escala = [0, 2, 4, 6, 7, 9, 11];
  let m = midi;
  for (let k = Math.abs(grados); k > 0; k--)
    do m += Math.sign(grados);
    while (!escala.includes(((m % 12) + 12) % 12));
  return m;
}

/** Arma la vuelta completa: A, B, A a dos voces, B a dos voces. */
export function crearPartitura(): { notas: Nota[]; dura: number } {
  const notas: Nota[] = [];
  const poner = (quien: Instrumento, t: number, tono: number, dura: number, fuerza: number) =>
    notas.push({ quien, t, tono, dura, fuerza });

  const vueltas: {
    compases: [Acorde, string][];
    lider: Instrumento;
    segunda: Instrumento | null;
  }[] = [
    { compases: SECCION_A, lider: 'acordeon', segunda: null },
    { compases: SECCION_B, lider: 'marimba', segunda: null },
    { compases: SECCION_A, lider: 'marimba', segunda: 'acordeon' },
    { compases: SECCION_B, lider: 'acordeon', segunda: 'marimba' },
  ];

  let inicio = 0;
  for (const [v, { compases, lider, segunda }] of vueltas.entries())
    for (const [n, [acorde, melodia]] of compases.entries()) {
      let c = 0;
      for (const { nombre, corcheas } of leerCompas(melodia)) {
        if (nombre) {
          const t = inicio + c * CORCHEA;
          const acento = c % 4 === 0 ? 1 : 0.84;
          poner(lider, t, aMidi(nombre), corcheas * CORCHEA * 0.92, acento);
          if (segunda) poner(segunda, t, vecina(aMidi(nombre), -2), corcheas * CORCHEA * 0.9, 0.5);
        }
        c += corcheas;
      }
      acompañar(poner, inicio, acorde, n === compases.length - 1, v > 0 || n >= 2);
      inicio += COMPAS;
    }
  notas.sort((a, b) => a.t - b.t);
  return { notas, dura: inicio };
}

function acompañar(
  poner: (q: Instrumento, t: number, tono: number, dura: number, fuerza: number) => void,
  t0: number,
  acorde: Acorde,
  cierre: boolean,
  completo: boolean,
): void {
  const { bajo, voces } = ACORDES[acorde];
  const en = (corchea: number) => t0 + corchea * CORCHEA;
  poner('bajo', en(0), aMidi(bajo[0]), CORCHEA * 3, 1);
  poner('bajo', en(4), aMidi(bajo[1]), CORCHEA * 1.8, 0.85);
  poner('bajo', en(6), aMidi(bajo[2]), CORCHEA * 1.8, 0.8);

  for (let pulso = 0; pulso < 4; pulso++) {
    const b = pulso * 2;
    // El "cha, cha-cha" de la guacharaca
    poner('guacharaca', en(b), 0, 0.15, 0.9);
    poner('guacharaca', en(b + 1), 0, 0.05, 0.55);
    poner('guacharaca', en(b + 1.5), 0, 0.05, 0.6);
    poner('llamador', en(b + 1), 0, 0.12, 0.8);
    if (completo)
      voces.forEach((v, i) =>
        poner('tiple', en(b + 1) + i * 0.011, aMidi(v), 0.22, 0.75 - i * 0.1),
      );
  }
  poner('tambora', en(0), 0, 0.3, 0.75);
  poner('tambora', en(3), 0, 0.25, 0.5);
  poner('tambora', en(6), 0, 0.3, 1);
  if (cierre)
    for (const c of [4, 5, 5.5, 6.5, 7, 7.5]) poner('tambora', en(c), 0, 0.2, 0.55 + c * 0.05);
}
