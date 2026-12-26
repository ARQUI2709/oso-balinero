type Onda = OscillatorType;

/** Todos los sonidos se fabrican en el momento; no hay archivos de audio. */
export class Sonido {
  private ctx: AudioContext | null = null;
  private salida: GainNode | null = null;
  private rodar: {
    ganancia: GainNode;
    filtro: BiquadFilterNode;
    tono: OscillatorNode;
    tonoG: GainNode;
  } | null = null;
  private ruido: AudioBuffer | null = null;
  private racha = 0;
  private ultimo = 0;

  constructor(public activo: boolean) {}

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
    this.salida = ctx.createGain();
    this.salida.gain.value = this.activo ? 0.6 : 0;
    this.salida.connect(ctx.destination);

    this.ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    const fuente = ctx.createBufferSource();
    fuente.buffer = this.ruido;
    fuente.loop = true;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.Q.value = 0.8;
    const ganancia = ctx.createGain();
    ganancia.gain.value = 0;
    fuente.connect(filtro).connect(ganancia).connect(this.salida);
    fuente.start();
    const tono = ctx.createOscillator();
    tono.type = 'triangle';
    const tonoG = ctx.createGain();
    tonoG.gain.value = 0;
    tono.connect(tonoG).connect(this.salida);
    tono.start();
    this.rodar = { ganancia, filtro, tono, tonoG };
  }

  silenciar(activo: boolean): void {
    this.activo = activo;
    if (this.ctx && this.salida)
      this.salida.gain.setTargetAtTime(activo ? 0.6 : 0, this.ctx.currentTime, 0.03);
  }

  /** El chirrido de las balineras contra el concreto. */
  rodadura(velocidad: number, enSuelo: boolean): void {
    if (!this.ctx || !this.rodar) return;
    const t = this.ctx.currentTime;
    const fuerza = enSuelo ? Math.min(1, velocidad / 30) : 0;
    this.rodar.ganancia.gain.setTargetAtTime(fuerza * 0.2, t, 0.04);
    this.rodar.filtro.frequency.setTargetAtTime(500 + velocidad * 70, t, 0.08);
    this.rodar.tono.frequency.setTargetAtTime(150 + velocidad * 17, t, 0.08);
    this.rodar.tonoG.gain.setTargetAtTime(fuerza * 0.022, t, 0.04);
  }

  private nota(
    f0: number,
    f1: number,
    dura: number,
    vol: number,
    onda: Onda = 'sine',
    espera = 0,
  ): void {
    if (!this.ctx || !this.activo) return;
    const t = this.ctx.currentTime + espera;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = onda;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dura);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    o.connect(g).connect(this.salida!);
    o.start(t);
    o.stop(t + dura + 0.03);
  }

  private soplo(frecuencia: number, dura: number, vol: number): void {
    if (!this.ctx || !this.activo) return;
    const t = this.ctx.currentTime;
    const f = this.ctx.createBufferSource();
    f.buffer = this.ruido;
    const filtro = this.ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = frecuencia;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    f.connect(filtro).connect(g).connect(this.salida!);
    f.start(t, Math.random());
    f.stop(t + dura);
  }

  bunuelo(): void {
    const ahora = performance.now();
    this.racha = ahora - this.ultimo < 700 ? Math.min(9, this.racha + 1) : 0;
    this.ultimo = ahora;
    const f = 620 * Math.pow(1.0595, [0, 2, 4, 5, 7, 9, 11, 12, 14, 16][this.racha]);
    this.nota(f, f * 1.01, 0.16, 0.2, 'triangle');
    this.nota(f * 2, f * 2.02, 0.12, 0.07, 'sine', 0.03);
  }
  salto(): void {
    this.nota(230, 620, 0.32, 0.16, 'triangle');
    this.soplo(1800, 0.3, 0.12);
  }
  caida(): void {
    this.nota(150, 55, 0.18, 0.4);
    this.soplo(700, 0.16, 0.3);
  }
  voltereta(): void {
    [523, 659, 784, 1046].forEach((f, i) => this.nota(f, f, 0.2, 0.15, 'triangle', i * 0.06));
  }
  tinto(): void {
    this.nota(300, 1250, 0.5, 0.15, 'sawtooth');
    this.soplo(3000, 0.5, 0.2);
  }
  choque(): void {
    this.soplo(1100, 0.35, 0.65);
    this.nota(190, 48, 0.32, 0.5, 'square');
  }
  mugido(): void {
    this.nota(150, 205, 0.3, 0.26, 'sawtooth', 0.1);
    this.nota(205, 112, 0.6, 0.24, 'sawtooth', 0.36);
  }
  fin(): void {
    [440, 392, 330, 262].forEach((f, i) =>
      this.nota(f, f * 0.98, 0.32, 0.16, 'triangle', 0.25 + i * 0.17),
    );
  }
  compra(): void {
    this.nota(520, 520, 0.12, 0.2, 'triangle');
    this.nota(780, 780, 0.28, 0.2, 'triangle', 0.1);
  }
  toque(): void {
    this.nota(420, 520, 0.07, 0.1, 'triangle');
  }
}
