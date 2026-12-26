/** Medidas en metros y segundos. */
export const MEDIO_ANCHO = 5.2;
export const CARRILES = [-4.1, -1.37, 1.37, 4.1] as const;

export const VIDAS = 3;
export const GRAVEDAD = 18;
export const RAMPA = { largo: 4, alto: 1.5, medioAncho: 1.5 };

/** Arranca suave, toma impulso en el primer kilómetro y sube un escalón en cada uno. */
export const VELOCIDAD = { salida: 14, primerKm: 6, porKm: 2.4, tope: 38 };
/** Qué tan pronto obedece el timón en seco y con el piso mojado. */
export const AGARRE = { seco: 18, mojado: 5 };
export const PANES_POR_KM = 10;
/** Más abajo el carro recupera velocidad más pronto después de un golpe... */
export const ACELERACION = { inicio: 7, final: 13 };
/** Voltereta: un empujón corto. */
export const TURBO_VELOCIDAD = 7;
export const TURBO_POR_VUELTA = 1;
/** Tinto: arranque inmediato, mucha más velocidad y nada lo detiene mientras dura. */
export const TINTO_VELOCIDAD = 19;
export const TINTO_ARRANQUE = 11;
export const TINTO_GRACIA = 1;
/** Los panes cercanos se van hacia el oso; con tinto, los de todo el camino. */
export const IMAN = { normal: 1.7, tinto: 12, tiempo: 0.3, rapidez: 26 };
/** ...y el momento a salvo es más corto. */
export const PROTECCION = { inicio: 1.7, final: 1 };

export const DURACION_VUELTA = 0.62;
/** Desviación máxima (radianes) para que una caída cuente como derecha. */
export const TOLERANCIA_CAIDA = Math.PI / 3;
export const PANES_POR_VUELTA = 3;
