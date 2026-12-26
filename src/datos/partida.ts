import { NIVEL_MAXIMO, type Niveles } from '../logica/mejoras';

export interface Partida {
  version: 1;
  bunuelos: number;
  record: number;
  mejoras: Niveles;
  sonido: boolean;
  /** Ya aprendió a girar y a dar volteretas. */
  sabeGirar: boolean;
  sabeVoltear: boolean;
}

const CLAVE = 'oso-balinero';
type Almacen = Pick<Storage, 'getItem' | 'setItem'>;

export const partidaNueva = (): Partida => ({
  version: 1,
  bunuelos: 0,
  record: 0,
  mejoras: { balineras: 0, timon: 0, termo: 0 },
  sonido: true,
  sabeGirar: false,
  sabeVoltear: false,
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
      bunuelos: entero(crudo.bunuelos),
      record: entero(crudo.record),
      mejoras: {
        balineras: entero(m.balineras, NIVEL_MAXIMO),
        timon: entero(m.timon, NIVEL_MAXIMO),
        termo: entero(m.termo, NIVEL_MAXIMO),
      },
      sonido: crudo.sonido !== false,
      sabeGirar: crudo.sabeGirar === true,
      sabeVoltear: crudo.sabeVoltear === true,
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
