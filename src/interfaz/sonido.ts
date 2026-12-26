import { hertz, mezclar } from './cancion';

type Onda = OscillatorType;
/** Suficiente para cuerdas pulsadas, y ocupa menos memoria que 44.100. */
const MUESTREO = 32000;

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
  private aguacero: GainNode | null = null;
  private racha = 0;
  private ultimo = 0;

  private pista: Float32Array | null = null;
  private musicaFuente: AudioBufferSourceNode | null = null;
  private apurada = false;

  constructor(
    private conEfectos: boolean,
    private conMusica: boolean,
  ) {
    this.preparar(mezclar(MUESTREO));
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

    const agua = ctx.createBufferSource();
    agua.buffer = this.ruido;
    agua.loop = true;
    agua.playbackRate.value = 0.8;
    const teja = ctx.createBiquadFilter();
    teja.type = 'highpass';
    teja.frequency.value = 1700;
    this.aguacero = canal(0, this.mesa.efectos);
    agua.connect(teja).connect(this.aguacero);
    agua.start();
    this.ponerMusica();
  }

  efectos(activos: boolean): void {
    this.conEfectos = activos;
    this.mover(this.mesa?.efectos.gain, activos ? 0.7 : 0);
  }
  musica(activa: boolean): void {
    this.conMusica = activa;
    this.mover(this.mesa?.musica.gain, activa ? 0.55 : 0);
  }
  /** Con el tinto, el trío también se acelera. */
  acelerar(si: boolean): void {
    if (si === this.apurada) return;
    this.apurada = si;
    this.mover(this.musicaFuente?.playbackRate, si ? 1.12 : 1, 0.25);
  }
  /** En los menús la música suena de fondo, como desde la casa de al lado. */
  lejana(si: boolean): void {
    this.mover(this.mesa?.tapa.frequency, si ? 750 : 16000, 0.15);
  }
  private mover(p: AudioParam | undefined, valor: number, demora = 0.04): void {
    if (p && this.ctx) p.setTargetAtTime(valor, this.ctx.currentTime, demora);
  }

  // ------------------------------------------------------------------ Música

  /** Trabaja unos milisegundos por vez para no trabar la pantalla. */
  private preparar(obra: Generator<void, Float32Array>): void {
    const hasta = performance.now() + 7;
    while (performance.now() < hasta) {
      const r = obra.next();
      if (r.done) {
        this.pista = r.value;
        this.ponerMusica();
        return;
      }
    }
    window.setTimeout(() => this.preparar(obra), 9);
  }

  /** Suena en cuanto coinciden las dos cosas: pista lista y permiso del teléfono. */
  private ponerMusica(): void {
    if (!this.ctx || !this.mesa || !this.pista || this.musicaFuente) return;
    const b = this.ctx.createBuffer(1, this.pista.length, MUESTREO);
    b.getChannelData(0).set(this.pista);
    const f = this.ctx.createBufferSource();
    f.buffer = b;
    f.loop = true;
    f.connect(this.mesa.musica);
    f.start(this.ctx.currentTime + 0.1);
    this.musicaFuente = f;
    this.pista = null;
  }

  // ------------------------------------------------------------------ Efectos

  lluvia(fuerza: number): void {
    this.mover(this.aguacero?.gain, fuerza * 0.12, 0.3);
  }
  /** Llegada a un kilómetro: tres notas que suben y una que se queda. */
  kilometro(): void {
    [69, 73, 76, 81].forEach((m, i) =>
      this.nota(hertz(m), hertz(m), i === 3 ? 0.55 : 0.18, 0.2, 'triangle', i * 0.1),
    );
    this.nota(hertz(88), hertz(88), 0.5, 0.08, 'sine', 0.3);
  }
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
  pan(): void {
    const ahora = performance.now();
    this.racha = ahora - this.ultimo < 700 ? (this.racha + 1) % 5 : 0;
    this.ultimo = ahora;
    const f = hertz([69, 76, 81, 76, 83][this.racha]);
    this.nota(f * 0.55, f, 0.07, 0.34);
    this.nota(f, f * 0.995, 0.24, 0.3, 'sine', 0.03);
    this.nota(f * 3.98, f * 3.9, 0.05, 0.09, 'sine', 0.03);
    this.soplo('highpass', 3200, 5200, 0.045, 0.16, 0.035);
  }
  /** Sorbo y arranque. */
  tinto(): void {
    this.soplo('bandpass', 500, 3200, 0.26, 0.6);
    [69, 76, 81, 88].forEach((m, i) =>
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
    [76, 81, 88, 93].forEach((m, i) =>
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
    [76, 74, 71, 69, 57].forEach((m, i) =>
      this.nota(hertz(m), hertz(m) * 0.985, i === 4 ? 0.7 : 0.26, 0.2, 'triangle', 0.25 + i * 0.16),
    );
  }
  compra(): void {
    this.nota(hertz(76), hertz(76), 0.12, 0.2, 'triangle');
    this.nota(hertz(81), hertz(81), 0.3, 0.2, 'triangle', 0.1);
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
