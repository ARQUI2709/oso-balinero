import type { Carrera } from '../logica/carrera';
import type { Partida } from '../datos/partida';
import { alPulsar, pantallaCambio } from './botones';
import { NIVEL_MAXIMO, precioSiguiente, type ClaveMejora } from '../logica/mejoras';

export type Pantalla = 'inicio' | 'carrera' | 'pausa' | 'resultado' | 'taller';

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const texto = (id: string, valor: string) => {
  const e = el(id);
  if (e.textContent !== valor) e.textContent = valor;
};
const numero = new Intl.NumberFormat('es-CO');
export const metros = (m: number) => `${numero.format(Math.floor(m))} m`;

const MEJORAS: { clave: ClaveMejora; nombre: string; efecto: string }[] = [
  { clave: 'balineras', nombre: 'Balineras engrasadas', efecto: 'Bajas más rápido' },
  { clave: 'timon', nombre: 'Timón', efecto: 'Giras más ágil' },
  { clave: 'termo', nombre: 'Termo de tinto', efecto: 'El turbo del tinto dura más' },
];

export function verPantalla(p: Pantalla): void {
  document.body.dataset.pantalla = p;
  pantallaCambio();
}
export const alTocar = (id: string, hacer: () => void) => alPulsar(el(id), hacer);

export function pintarInicio(p: Partida): void {
  texto('i-record', metros(p.record));
  texto('i-bunuelos', numero.format(p.bunuelos));
}

export function pintarSonido(efectos: boolean, musica: boolean): void {
  for (const id of ['b-sonido', 'b-sonido2']) el(id).setAttribute('aria-pressed', String(efectos));
  for (const id of ['b-musica', 'b-musica2']) el(id).setAttribute('aria-pressed', String(musica));
}

function repetirAnimacion(e: HTMLElement): void {
  e.classList.remove('ver');
  void e.offsetWidth; // obliga al navegador a empezarla de nuevo
  e.classList.add('ver');
}
export const golpe = () => repetirAnimacion(el('golpe'));

let turboMayor = 1;
export function pintarHud(c: Carrera): void {
  texto('h-distancia', metros(c.s));
  texto('h-bunuelos', numero.format(c.bunuelos));
  const vidas = el('h-vidas');
  const rotulo = `${c.vidas} balineras`;
  if (vidas.getAttribute('aria-label') !== rotulo) {
    vidas.setAttribute('aria-label', rotulo);
    [...vidas.children].forEach((v, i) => v.classList.toggle('perdida', i < 3 - c.vidas));
  }
  const conTurbo = c.turbo > 0;
  turboMayor = conTurbo ? Math.max(turboMayor, c.turbo) : 1;
  el('h-turbo').classList.toggle('ver', conTurbo);
  el('velocidad').classList.toggle('ver', conTurbo);
  if (conTurbo)
    el('h-turbo').querySelector('i')!.style.transform = `scaleX(${c.turbo / turboMayor})`;
}

export function avisar(mensaje: string): void {
  el('aviso').textContent = mensaje;
  repetirAnimacion(el('aviso'));
}

export function pista(mensaje: string | null): void {
  el('pista').classList.toggle('ver', mensaje !== null);
  if (mensaje) texto('pista', mensaje);
}

export function pintarResultado(
  c: Carrera,
  p: Partida,
  nuevoRecord: boolean,
  guardado: boolean,
): void {
  texto('r-titulo', nuevoRecord ? '¡Nuevo récord!' : 'Se acabaron las balineras');
  contarHasta('r-distancia', c.s);
  const v = c.volteretas;
  texto(
    'r-record',
    nuevoRecord ? 'Nunca habías llegado tan abajo.' : `Tu récord es ${metros(p.record)}.`,
  );
  texto(
    'r-bunuelos',
    `Ganaste ${numero.format(c.bunuelos)} ${c.bunuelos === 1 ? 'buñuelo' : 'buñuelos'}` +
      (v ? ` y diste ${v} ${v === 1 ? 'voltereta' : 'volteretas'}.` : '.') +
      (guardado ? '' : ' El teléfono no dejó guardar el progreso.'),
  );
}

/** Los metros suben contando, para que el resultado se saboree. */
function contarHasta(id: string, meta: number): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return texto(id, metros(meta));
  const desde = performance.now();
  const paso = (ahora: number) => {
    const t = Math.min(1, Math.max(0, (ahora - desde) / 700));
    texto(id, metros(meta * (1 - (1 - t) ** 3)));
    if (t < 1 && document.body.dataset.pantalla === 'resultado') requestAnimationFrame(paso);
  };
  texto(id, metros(0));
  requestAnimationFrame(paso);
}

export function pintarTaller(p: Partida, comprar: (c: ClaveMejora) => void): void {
  texto('t-bunuelos', numero.format(p.bunuelos));
  el('t-lista').replaceChildren(
    ...MEJORAS.map(({ clave, nombre, efecto }) => {
      const nivel = p.mejoras[clave];
      const precio = precioSiguiente(nivel);
      const caja = document.createElement('div');
      caja.className = 'mejora';
      caja.innerHTML = `<h3>${nombre}</h3><p>${efecto}</p><div class="nivel" role="img" aria-label="Nivel ${nivel} de ${NIVEL_MAXIMO}">${Array.from(
        { length: NIVEL_MAXIMO },
        (_, i) => `<i class="${i < nivel ? 'lleno' : ''}"></i>`,
      ).join('')}</div>`;
      const b = document.createElement('button');
      b.className = precio === null ? '' : 'bunuelo';
      b.textContent = precio === null ? 'Máximo' : String(precio);
      b.disabled = precio === null || p.bunuelos < precio;
      b.setAttribute(
        'aria-label',
        precio === null ? `${nombre}: nivel máximo` : `Mejorar ${nombre} por ${precio} buñuelos`,
      );
      alPulsar(b, () => comprar(clave));
      caja.append(b);
      return caja;
    }),
  );
}

/** En iPhone la instalación es manual; solo se explica si aún no está instalada. */
export function sugerirInstalar(): void {
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const instalada =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  el('instalar').hidden = !iphone || instalada;
}
