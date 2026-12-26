import { crearPartitura, type Nota } from '../logica/partitura';

/**
 * Toca la partitura y la deja mezclada en una sola pista. Se hace una vez, por
 * partes pequeñas para no trabar el juego; después sonar no cuesta nada.
 */
export const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

interface Cuerda {
  muestra: Float32Array;
  /** Cuánto hay que estirar la muestra para que quede afinada. */
  ajuste: number;
}

/**
 * Cuerda pulsada (Karplus-Strong): un ruido corto que da vueltas y se va
 * apagando, como una cuerda de verdad. "brillo" va de nailon (0) a acero (1).
 */
export function cuerda(midi: number, brillo: number, sr: number, segundos: number): Cuerda {
  const f = hertz(midi);
  const mezcla = 0.5 - brillo * 0.32;
  const N = Math.max(2, Math.round(sr / f - mezcla));
  const largo = Math.floor(sr * segundos);
  const y = new Float32Array(largo);
  let semilla = midi * 7919 + 17;
  let previo = 0;
  const golpe = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    semilla = (semilla * 16807) % 2147483647;
    previo += ((semilla / 2147483647) * 2 - 1 - previo) * (0.25 + brillo * 0.7);
    golpe[i] = previo;
  }
  const media = golpe.reduce((a, b) => a + b, 0) / N;
  // Tocar cerca del puente quita unos armónicos y le da carácter
  const corte = Math.max(1, Math.floor(N * 0.18));
  for (let i = 0; i < N; i++) y[i] = golpe[i] - media - (golpe[(i + corte) % N] - media) * 0.7;
  const queda = 0.9975 - (1 - brillo) * 0.002;
  let energia = 0;
  for (let i = N; i < largo; i++) {
    y[i] = queda * ((1 - mezcla) * y[i - N] + mezcla * (i > N ? y[i - N - 1] : 0));
    if (i < N + sr * 0.12) energia += y[i] * y[i];
  }
  // Todas las notas quedan igual de fuertes
  const volumen = 0.25 / Math.sqrt(energia / (sr * 0.12) || 1);
  for (let i = 0; i < largo; i++) y[i] *= volumen;
  return { muestra: y, ajuste: f / (sr / (N + mezcla)) };
}

/** Suma una cuerda a la pista. Lo que pasa del final vuelve al comienzo. */
function pulsar(
  pista: Float32Array,
  sr: number,
  { muestra, ajuste }: Cuerda,
  t: number,
  dura: number,
  vol: number,
  desafine: number,
): void {
  const paso = ajuste * 2 ** (desafine / 1200);
  const suelta = sr * 0.07;
  const sostiene = dura * sr;
  const total = Math.min(sostiene + suelta, (muestra.length - 2) / paso);
  let k = Math.round(t * sr) % pista.length;
  let p = 0;
  for (let i = 0; i < total; i++) {
    const e = p | 0;
    const s = muestra[e] + (muestra[e + 1] - muestra[e]) * (p - e);
    const g = i < 24 ? i / 24 : i > sostiene ? 1 - (i - sostiene) / suelta : 1;
    pista[k] += s * vol * g;
    if (++k === pista.length) k = 0;
    p += paso;
  }
}

function cucharas(pista: Float32Array, sr: number, t: number, vol: number): void {
  const n = Math.floor(sr * 0.035);
  let k = Math.round(t * sr) % pista.length;
  let semilla = 4211;
  let a = 0;
  for (let i = 0; i < n; i++) {
    semilla = (semilla * 16807) % 2147483647;
    const r = (semilla / 2147483647) * 2 - 1;
    const alto = r - a;
    a = r;
    const madera =
      Math.sin((i / sr) * 2 * Math.PI * 1830) + 0.6 * Math.sin((i / sr) * 2 * Math.PI * 2710);
    pista[k] += (alto * 0.25 + madera * 0.5) * vol * Math.exp((-i / n) * 6);
    if (++k === pista.length) k = 0;
  }
}

/** Genera la pista por tandas; cada "yield" es un momento para soltar el hilo. */
export function* mezclar(sr: number): Generator<void, Float32Array> {
  const { notas, dura } = crearPartitura();
  const pista = new Float32Array(Math.round(dura * sr));
  const taller = new Map<string, Cuerda>();
  const tomar = (midi: number, brillo: number) => {
    const clave = `${midi}/${brillo}`;
    let c = taller.get(clave);
    if (!c) taller.set(clave, (c = cuerda(midi, brillo, sr, brillo > 0.6 ? 1.1 : 1.3)));
    return c;
  };
  for (const n of notas) {
    tocar(pista, sr, n, tomar);
    yield;
  }
  // Un poco de sala: tres rebotes cortos
  const seca = pista.slice();
  yield;
  for (const [ms, g] of [
    [23, 0.16],
    [41, 0.12],
    [67, 0.08],
  ]) {
    const d = Math.round((ms / 1000) * sr);
    for (let i = 0; i < pista.length; i++) {
      pista[i] += seca[i >= d ? i - d : i - d + pista.length] * g;
      if (i % 60000 === 0) yield;
    }
  }
  let mayor = 0;
  for (const v of pista) mayor = Math.max(mayor, Math.abs(v));
  yield;
  for (let i = 0; i < pista.length; i++) pista[i] *= 0.85 / mayor;
  return pista;
}

function tocar(
  pista: Float32Array,
  sr: number,
  n: Nota,
  tomar: (midi: number, brillo: number) => Cuerda,
): void {
  const v = n.fuerza;
  switch (n.quien) {
    case 'bandola':
    case 'segunda': {
      const vol = v * (n.quien === 'bandola' ? 0.62 : 0.4);
      // Las notas largas se sostienen con trémolo, repitiendo el plectro
      const golpes = n.dura > 0.42 ? Math.round(n.dura / 0.083) : 1;
      const paso = n.dura / golpes;
      for (let i = 0; i < golpes; i++) {
        const fuerza = i === 0 ? 1 : 0.55 + 0.15 * Math.sin((i / golpes) * Math.PI);
        const largo = i === golpes - 1 ? paso * 0.92 : paso;
        // Cada orden de la bandola son dos cuerdas gemelas apenas desafinadas
        pulsar(pista, sr, tomar(n.tono, 0.9), n.t + i * paso, largo, vol * fuerza * 0.55, -3);
        pulsar(pista, sr, tomar(n.tono, 0.7), n.t + i * paso + 0.002, largo, vol * fuerza * 0.5, 3);
      }
      break;
    }
    case 'tiple':
      pulsar(pista, sr, tomar(n.tono, 0.8), n.t, n.dura, 0.15 * v, 2);
      // La octava aguda que hace brillar al tiple
      pulsar(pista, sr, tomar(n.tono + 12, 0.9), n.t + 0.001, n.dura, 0.07 * v, -2);
      break;
    case 'guitarra':
      pulsar(pista, sr, tomar(n.tono, 0.35), n.t, n.dura, 0.52 * v, 0);
      break;
    case 'cucharas':
      cucharas(pista, sr, n.t, 0.12 * v);
      break;
  }
}
