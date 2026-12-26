/** Medidas en metros y segundos. */
export const MEDIO_ANCHO = 5.2;
export const CARRILES = [-4.1, -1.37, 1.37, 4.1] as const;

export const VIDAS = 3;
export const GRAVEDAD = 18;
export const RAMPA = { largo: 4, alto: 1.5, medioAncho: 1.5 };

export const VELOCIDAD_BASE = 14;
export const VELOCIDAD_EXTRA = 18;
export const ACELERACION = 7;
/** Voltereta: un empujón corto. */
export const TURBO_VELOCIDAD = 7;
export const TURBO_POR_VUELTA = 1;
/** Tinto: arranque inmediato, mucha más velocidad y nada lo detiene mientras dura. */
export const TINTO_VELOCIDAD = 19;
export const TINTO_ARRANQUE = 11;
export const TINTO_GRACIA = 1;
/** Los panes cercanos se van hacia el oso; con tinto, los de todo el camino. */
export const IMAN = { normal: 1.7, tinto: 12, tiempo: 0.3, rapidez: 26 };
export const PROTECCION = 1.7;

export const DURACION_VUELTA = 0.62;
/** Desviación máxima (radianes) para que una caída cuente como derecha. */
export const TOLERANCIA_CAIDA = Math.PI / 3;
export const PANES_POR_VUELTA = 3;
