import { NIVEL_MAXIMO, type Niveles } from '../logica/mejoras';

export interface Partida {
  version: 1;
  panes: number;
  record: number;
  mejoras: Niveles;
  /** Efectos y música se apagan por separado. */
  sonido: boolean;
  musica: boolean;
  /** Lo que ya aprendió, para no repetirle las pistas. */
  sabeGirar: boolean;
  sabeVoltear: boolean;
  sabeTinto: boolean;
}

// Es el primer nombre del juego. No cambiar: ahí está guardado el progreso.
const CLAVE = 'oso-balinero';
type Almacen = Pick<Storage, 'getItem' | 'setItem'>;

export const partidaNueva = (): Partida => ({
  version: 1,
  panes: 0,
  record: 0,
  mejoras: { balineras: 0, timon: 0, termo: 0 },
  sonido: true,
  musica: true,
  sabeGirar: false,
  sabeVoltear: false,
  sabeTinto: false,
});

const entero = (v: unknown, maximo = 1e9) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(maximo, Math.floor(v))) : 0;

/** Lee la partida. Si falta o está dañada, rescata lo válido y completa el resto. */
export function leerPartida(almacen: Almacen | null): Partida {
  const nueva = partidaNueva();
  try {
    const crudo = JSON.parse(almacen?.getItem(CLAVE) ?? 'null');
    if (!crudo || typeof crudo !== 'object') return nueva;
    const m = crudo.mejoras ?? {};
    return {
      version: 1,
      // Antes se llamaban buñuelos: quien ya tenía ahorros los conserva
      panes: entero(crudo.panes ?? crudo.bunuelos),
      record: entero(crudo.record),
      mejoras: {
        balineras: entero(m.balineras, NIVEL_MAXIMO),
        timon: entero(m.timon, NIVEL_MAXIMO),
        termo: entero(m.termo, NIVEL_MAXIMO),
      },
      sonido: crudo.sonido !== false,
      musica: crudo.musica !== false,
      sabeGirar: crudo.sabeGirar === true,
      sabeVoltear: crudo.sabeVoltear === true,
      sabeTinto: crudo.sabeTinto === true,
    };
  } catch {
    return nueva;
  }
}

/** Devuelve false si el teléfono no dejó guardar (modo privado o sin espacio). */
export function guardarPartida(almacen: Almacen | null, partida: Partida): boolean {
  try {
    if (!almacen) return false;
    almacen.setItem(CLAVE, JSON.stringify(partida));
    return true;
  } catch {
    return false;
  }
}

export function abrirAlmacen(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
