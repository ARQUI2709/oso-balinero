import { crearPartitura, type Nota } from '../logica/partitura';

type Onda = OscillatorType;
const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** Segundos de música que se dejan programados por adelantado. */
const ADELANTO = 0.45;

/** Volumen general, efectos y música, cada uno con su control. */
interface Mesa {
  efectos: GainNode;
  musica: GainNode;
  /** Apaga los agudos de la música en los menús. */
  tapa: BiquadFilterNode;
}

/** Todo el sonido se fabrica en el momento; no hay archivos de audio. */
export class Sonido {
  private ctx: AudioContext | null = null;
  private mesa: Mesa | null = null;
  private rodar: {
    ganancia: GainNode;
    filtro: BiquadFilterNode;
    tono: OscillatorNode;
    tonoG: GainNode;
  } | null = null;
  private ruido: AudioBuffer | null = null;
  private racha = 0;
  private ultimo = 0;

  private partitura = crearPartitura();
  private inicioVuelta = 0;
  private siguiente = 0;

  constructor(
    private conEfectos: boolean,
    private conMusica: boolean,
  ) {
    window.setInterval(() => this.adelantarMusica(), 90);
    // Nada debe seguir sonando con el teléfono guardado
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend();
      else void this.ctx.resume();
    });
  }

  /** iPhone solo permite sonido después de un toque. */
  despertar(): void {
    try {
      if (!this.ctx) this.armar();
      if (this.ctx!.state !== 'running') void this.ctx!.resume();
    } catch {
      this.ctx = null;
    }
  }

  private armar(): void {
    const ctx = new AudioContext();
    this.ctx = ctx;
    const freno = ctx.createDynamicsCompressor();
    freno.threshold.value = -14;
    freno.ratio.value = 5;
    freno.connect(ctx.destination);
    const canal = (volumen: number, destino: AudioNode) => {
      const g = ctx.createGain();
      g.gain.value = volumen;
      g.connect(destino);
      return g;
    };
    const tapa = ctx.createBiquadFilter();
    tapa.type = 'lowpass';
    tapa.frequency.value = 16000;
    tapa.connect(freno);
    this.mesa = {
      efectos: canal(this.conEfectos ? 0.7 : 0, freno),
      musica: canal(this.conMusica ? 0.55 : 0, tapa),
      tapa,
    };

    this.ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    const fuente = ctx.createBufferSource();
    fuente.buffer = this.ruido;
    fuente.loop = true;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.Q.value = 0.8;
    const ganancia = canal(0, this.mesa.efectos);
    fuente.connect(filtro).connect(ganancia);
    fuente.start();
    const tono = ctx.createOscillator();
    tono.type = 'triangle';
    const tonoG = canal(0, this.mesa.efectos);
    tono.connect(tonoG);
    tono.start();
    this.rodar = { ganancia, filtro, tono, tonoG };
    this.inicioVuelta = ctx.currentTime + 0.12;
    this.siguiente = 0;
  }

  efectos(activos: boolean): void {
    this.conEfectos = activos;
    this.mover(this.mesa?.efectos.gain, activos ? 0.7 : 0);
  }
  musica(activa: boolean): void {
    this.conMusica = activa;
    this.mover(this.mesa?.musica.gain, activa ? 0.55 : 0);
  }
  /** En los menús la música suena de fondo, como desde la casa de al lado. */
  lejana(si: boolean): void {
    this.mover(this.mesa?.tapa.frequency, si ? 750 : 16000, 0.15);
  }
  private mover(p: AudioParam | undefined, valor: number, demora = 0.04): void {
    if (p && this.ctx) p.setTargetAtTime(valor, this.ctx.currentTime, demora);
  }

  // ------------------------------------------------------------------ Música

  private adelantarMusica(): void {
    if (!this.ctx || this.ctx.state !== 'running' || !this.mesa) return;
    const ahora = this.ctx.currentTime;
    const { notas, dura } = this.partitura;
    for (;;) {
      const n = notas[this.siguiente];
      const t = this.inicioVuelta + n.t;
      if (t > ahora + ADELANTO) return;
      // Si el teléfono se quedó atrás, salta lo que ya pasó en vez de amontonarlo
      if (this.conMusica && t > ahora - 0.02)
        tocar(this.ctx, this.mesa.musica, this.ruido!, n, Math.max(ahora, t));
      if (++this.siguiente === notas.length) {
        this.siguiente = 0;
        this.inicioVuelta += dura;
      }
    }
  }

  // ------------------------------------------------------------------ Efectos

  /** El chirrido de las balineras contra el concreto. */
  rodadura(velocidad: number, enSuelo: boolean): void {
    if (!this.rodar) return;
    const fuerza = enSuelo ? Math.min(1, velocidad / 30) : 0;
    this.mover(this.rodar.ganancia.gain, fuerza * 0.11);
    this.mover(this.rodar.filtro.frequency, 500 + velocidad * 70, 0.08);
    this.mover(this.rodar.tono.frequency, 150 + velocidad * 17, 0.08);
    this.mover(this.rodar.tonoG.gain, fuerza * 0.012);
  }

  private nota(
    f0: number,
    f1: number,
    dura: number,
    vol: number,
    onda: Onda = 'sine',
    espera = 0,
  ): void {
    if (!this.ctx || !this.conEfectos) return;
    const t = this.ctx.currentTime + espera;
    voz(this.ctx, this.mesa!.efectos, onda, f0, f1, t, dura, vol, 0.008);
  }
  private soplo(
    tipo: BiquadFilterType,
    f0: number,
    f1: number,
    dura: number,
    vol: number,
    espera = 0,
  ): void {
    if (!this.ctx || !this.conEfectos) return;
    raspar(
      this.ctx,
      this.mesa!.efectos,
      this.ruido!,
      tipo,
      f0,
      f1,
      this.ctx.currentTime + espera,
      dura,
      vol,
    );
  }

  /** Un "plop" redondo de madera, con un mordisco crocante encima. */
  bunuelo(): void {
    const ahora = performance.now();
    this.racha = ahora - this.ultimo < 700 ? (this.racha + 1) % 5 : 0;
    this.ultimo = ahora;
    const f = hertz([67, 71, 74, 71, 76][this.racha]);
    this.nota(f * 0.55, f, 0.07, 0.34);
    this.nota(f, f * 0.995, 0.24, 0.3, 'sine', 0.03);
    this.nota(f * 3.98, f * 3.9, 0.05, 0.09, 'sine', 0.03);
    this.soplo('highpass', 3200, 5200, 0.045, 0.16, 0.035);
  }
  /** Sorbo y arranque. */
  tinto(): void {
    this.soplo('bandpass', 500, 3200, 0.26, 0.6);
    [67, 71, 74, 79].forEach((m, i) =>
      this.nota(hertz(m), hertz(m), 0.3, 0.2, 'triangle', 0.2 + i * 0.055),
    );
    this.nota(90, 420, 0.7, 0.16, 'sawtooth', 0.24);
    this.soplo('lowpass', 600, 3800, 0.7, 0.3, 0.24);
  }
  salto(): void {
    this.nota(230, 560, 0.28, 0.14);
    this.soplo('lowpass', 900, 2600, 0.3, 0.16);
  }
  caida(): void {
    this.nota(150, 52, 0.18, 0.42);
    this.soplo('lowpass', 900, 300, 0.16, 0.34);
  }
  voltereta(): void {
    [74, 79, 83, 86].forEach((m, i) =>
      this.nota(hertz(m), hertz(m), 0.24, 0.15, 'triangle', i * 0.06),
    );
  }
  choque(): void {
    this.soplo('lowpass', 1500, 300, 0.32, 0.7);
    this.nota(180, 46, 0.3, 0.5, 'triangle');
    this.nota(1250, 1180, 0.4, 0.06, 'sine', 0.02);
    this.nota(1870, 1790, 0.3, 0.045, 'sine', 0.05);
  }
  mugido(): void {
    this.nota(150, 205, 0.3, 0.2, 'sawtooth', 0.1);
    this.nota(205, 112, 0.6, 0.19, 'sawtooth', 0.36);
  }
  fin(): void {
    [67, 66, 64, 62, 55].forEach((m, i) =>
      this.nota(hertz(m), hertz(m) * 0.985, i === 4 ? 0.7 : 0.26, 0.2, 'triangle', 0.25 + i * 0.16),
    );
  }
  compra(): void {
    this.nota(hertz(74), hertz(74), 0.12, 0.2, 'triangle');
    this.nota(hertz(79), hertz(79), 0.3, 0.2, 'triangle', 0.1);
  }
  toque(): void {
    this.nota(320, 440, 0.06, 0.13);
  }
}

// -------------------------------------------------------------------- Instrumentos

function voz(
  ctx: BaseAudioContext,
  salida: AudioNode,
  onda: Onda,
  f0: number,
  f1: number,
  t: number,
  dura: number,
  vol: number,
  ataque: number,
): OscillatorNode {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = onda;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dura);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dura, ataque + 0.02));
  o.connect(g).connect(salida);
  o.start(t);
  o.stop(t + dura + 0.05);
  return o;
}

function raspar(
  ctx: BaseAudioContext,
  salida: AudioNode,
  ruido: AudioBuffer,
  tipo: BiquadFilterType,
  f0: number,
  f1: number,
  t: number,
  dura: number,
  vol: number,
): void {
  const f = ctx.createBufferSource();
  f.buffer = ruido;
  f.loop = true;
  const filtro = ctx.createBiquadFilter();
  filtro.type = tipo;
  filtro.Q.value = tipo === 'bandpass' ? 2 : 0.7;
  filtro.frequency.setValueAtTime(f0, t);
  filtro.frequency.exponentialRampToValueAtTime(f1, t + dura);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  f.connect(filtro).connect(g).connect(salida);
  f.start(t, Math.random() * 1.5);
  f.stop(t + dura + 0.02);
}

/** Toca una nota de la partitura con el timbre de su instrumento. */
export function tocar(
  ctx: BaseAudioContext,
  salida: AudioNode,
  ruido: AudioBuffer,
  n: Nota,
  t: number,
): void {
  const f = n.tono ? hertz(n.tono) : 0;
  const v = n.fuerza;
  switch (n.quien) {
    case 'acordeon': {
      // Dos lengüetas apenas desafinadas, con el sostenido del fuelle
      const g = ctx.createGain();
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = 2300;
      const fin = t + n.dura;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.115 * v, t + 0.03);
      g.gain.setValueAtTime(0.095 * v, Math.max(t + 0.031, fin - 0.05));
      g.gain.linearRampToValueAtTime(0.0001, fin);
      filtro.connect(g).connect(salida);
      for (const [onda, desafine] of [
        ['sawtooth', -6],
        ['square', 6],
      ] as [Onda, number][]) {
        const o = ctx.createOscillator();
        o.type = onda;
        o.frequency.value = f;
        o.detune.value = desafine;
        o.connect(filtro);
        o.start(t);
        o.stop(fin + 0.02);
      }
      break;
    }
    case 'marimba':
      voz(ctx, salida, 'sine', f, f, t, 0.55, 0.34 * v, 0.004);
      voz(ctx, salida, 'sine', f * 3.98, f * 3.98, t, 0.1, 0.1 * v, 0.003);
      voz(ctx, salida, 'triangle', f / 2, f / 2, t, 0.3, 0.07 * v, 0.004);
      break;
    case 'tiple':
      voz(ctx, salida, 'triangle', f, f, t, n.dura, 0.13 * v, 0.003);
      voz(ctx, salida, 'sawtooth', f * 2, f * 2, t, n.dura * 0.5, 0.026 * v, 0.003);
      break;
    case 'bajo':
      voz(ctx, salida, 'triangle', f, f, t, n.dura, 0.42 * v, 0.012);
      voz(ctx, salida, 'sine', f * 2, f * 2, t, n.dura * 0.6, 0.14 * v, 0.008);
      break;
    case 'tambora':
      voz(ctx, salida, 'sine', 128, 62, t, n.dura, 0.5 * v, 0.004);
      raspar(ctx, salida, ruido, 'lowpass', 700, 240, t, 0.05, 0.16 * v);
      break;
    case 'llamador':
      voz(ctx, salida, 'sine', 370, 285, t, n.dura, 0.17 * v, 0.003);
      raspar(ctx, salida, ruido, 'bandpass', 1500, 1100, t, 0.03, 0.13 * v);
      break;
    case 'guacharaca':
      raspar(ctx, salida, ruido, 'bandpass', 4200, 6200, t, n.dura, 0.3 * v);
      break;
  }
}
