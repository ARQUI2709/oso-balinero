export type ClaveMejora = 'balineras' | 'timon' | 'termo';
export type Niveles = Record<ClaveMejora, number>;

export const PRECIOS = [40, 90, 160, 260, 400] as const;
export const NIVEL_MAXIMO = PRECIOS.length;

/** Precio del siguiente nivel, o null si ya está al máximo. */
export function precioSiguiente(nivel: number): number | null {
  return nivel >= NIVEL_MAXIMO ? null : PRECIOS[nivel];
}

export interface Compra {
  bunuelos: number;
  mejoras: Niveles;
}

/** Devuelve el nuevo estado, o null si no se puede comprar. */
export function comprar(estado: Compra, clave: ClaveMejora): Compra | null {
  const precio = precioSiguiente(estado.mejoras[clave]);
  if (precio === null || estado.bunuelos < precio) return null;
  return {
    bunuelos: estado.bunuelos - precio,
    mejoras: { ...estado.mejoras, [clave]: estado.mejoras[clave] + 1 },
  };
}

export const velocidadExtra = (n: Niveles) => n.balineras * 1.4;
export const velocidadGiro = (n: Niveles) => 10.5 + n.timon * 1.3;
export const duracionTinto = (n: Niveles) => 2.4 + n.termo * 0.7;
