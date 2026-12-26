import type { Carrera } from '../logica/carrera';
import type { Partida } from '../datos/partida';
import { alPulsar, pantallaCambio } from './botones';
import { PANES_POR_KM } from '../logica/constantes';
import { kilometro } from '../logica/kilometros';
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
  { clave: 'termo', nombre: 'Termo de tinto', efecto: 'El efecto del tinto dura más' },
];

export function verPantalla(p: Pantalla): void {
  document.body.dataset.pantalla = p;
  pantallaCambio();
}
export const alTocar = (id: string, hacer: () => void) => alPulsar(el(id), hacer);

export function pintarInicio(p: Partida): void {
  texto('i-record', metros(p.record));
  texto('i-panes', numero.format(p.panes));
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

let turboMayor = 0;
let eraTinto = false;
export function pintarHud(c: Carrera): void {
  texto('h-distancia', metros(c.s));
  texto('h-panes', numero.format(c.panes));
  const vidas = el('h-vidas');
  const rotulo = `${c.vidas} balineras`;
  if (vidas.getAttribute('aria-label') !== rotulo) {
    vidas.setAttribute('aria-label', rotulo);
    [...vidas.children].forEach((v, i) => v.classList.toggle('perdida', i < 3 - c.vidas));
  }
  const conTinto = c.tinto > 0;
  const queda = conTinto ? c.tinto : c.turbo;
  if (conTinto !== eraTinto) turboMayor = 0;
  eraTinto = conTinto;
  turboMayor = queda > 0 ? Math.max(turboMayor, queda) : 0;
  const barra = el('h-turbo');
  barra.classList.toggle('ver', queda > 0);
  barra.classList.toggle('tinto', conTinto);
  el('velocidad').classList.toggle('ver', queda > 0);
  el('velocidad').classList.toggle('tinto', conTinto);
  if (queda > 0) barra.querySelector('i')!.style.transform = `scaleX(${queda / turboMayor})`;
}

export function avisar(mensaje: string): void {
  // El anuncio de un kilómetro no se deja tapar por avisos menores
  if (performance.now() < anuncioHasta) return;
  el('aviso').classList.remove('anuncio');
  el('aviso').textContent = mensaje;
  repetirAnimacion(el('aviso'));
}
let anuncioHasta = 0;
export function anunciarKm(km: number, premio: 'balinera' | 'panes'): void {
  const a = el('aviso');
  a.innerHTML = `<small>Kilómetro ${km}</small>${kilometro(km).nombre}<em>${
    premio === 'balinera' ? '+1 balinera' : `+${PANES_POR_KM} panes`
  }</em>`;
  a.classList.add('anuncio');
  anuncioHasta = performance.now() + 2300;
  repetirAnimacion(a);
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
    `Llegaste al kilómetro ${c.km}: ${kilometro(c.km).nombre}.` +
      (nuevoRecord ? '' : ` Tu récord es ${metros(p.record)}.`),
  );
  texto(
    'r-panes',
    `Ganaste ${numero.format(c.panes)} ${c.panes === 1 ? 'pan' : 'panes'}` +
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
  texto('t-panes', numero.format(p.panes));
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
      b.className = precio === null ? '' : 'pan';
      b.textContent = precio === null ? 'Máximo' : String(precio);
      b.disabled = precio === null || p.panes < precio;
      b.setAttribute(
        'aria-label',
        precio === null ? `${nombre}: nivel máximo` : `Mejorar ${nombre} por ${precio} panes`,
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
