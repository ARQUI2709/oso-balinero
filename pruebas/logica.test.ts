import { describe, expect, it } from 'vitest';
import { Carrera, caeDerecho, type Suceso } from '../src/logica/carrera';
import { CARRILES, MEDIO_ANCHO, RAMPA, VIDAS } from '../src/logica/constantes';
import { Loma, xEn, type Clase, type Objeto } from '../src/logica/loma';
import { NIVEL_MAXIMO, PRECIOS, comprar, precioSiguiente } from '../src/logica/mejoras';
import {
  CORCHEAS,
  PARTES,
  aMidi,
  crearPartitura,
  leerCompas,
  segundaVoz,
} from '../src/logica/partitura';
import { cuerda, hertz } from '../src/interfaz/cancion';
import { esculpirOso } from '../src/interfaz/oso';
import { guardarPartida, leerPartida, partidaNueva } from '../src/datos/partida';

const CERO = { balineras: 0, timon: 0, termo: 0 };
const DT = 1 / 120;

function objeto(clase: Clase, s: number, x = 0, y = 0): Objeto {
  return { id: 0, clase, s, x, y, amplitud: 0, fase: 0, usado: false };
}
/** Carrera con una loma hecha a mano. */
function con(...objetos: Objeto[]): Carrera {
  const c = new Carrera(1, CERO);
  c.loma = { objetos, actualizar() {} } as unknown as Loma;
  c.velocidad = 15;
  return c;
}
function correr(c: Carrera, segundos: number, cada?: () => void): Suceso[] {
  const todo: Suceso[] = [];
  for (let t = 0; t < segundos; t += DT) {
    cada?.();
    todo.push(...c.paso(DT));
  }
  return todo;
}
const tipos = (s: Suceso[]) => s.map((e) => e.tipo);

describe('choques y vidas', () => {
  it('una vaca de frente quita una balinera y frena', () => {
    const c = con(objeto('vaca', 10));
    const antes = c.velocidad;
    while (c.vidas === VIDAS && c.s < 20) c.paso(DT);
    expect(c.vidas).toBe(VIDAS - 1);
    expect(c.velocidad).toBeLessThan(antes * 0.5);
  });
  it('pasar por el carril de al lado no choca', () => {
    for (const clase of ['hueco', 'vaca', 'puesto'] as const) {
      const c = con(objeto(clase, 10, CARRILES[2] - CARRILES[1]));
      correr(c, 2);
      expect(c.vidas).toBe(VIDAS);
    }
  });
  it('la protección evita un segundo golpe seguido', () => {
    const c = con(objeto('vaca', 10), objeto('vaca', 13));
    correr(c, 1.2);
    expect(c.vidas).toBe(VIDAS - 1);
  });
  it('con la última balinera se acaba y ya no avanza', () => {
    const c = con(objeto('vaca', 10));
    c.vidas = 1;
    expect(tipos(correr(c, 2))).toContain('fin');
    const s = c.s;
    correr(c, 1);
    expect(c.s).toBe(s);
  });
  it('el turbo rompe puestos, pero no salva de una vaca', () => {
    const a = con(objeto('puesto', 10));
    a.turbo = 5;
    expect(tipos(correr(a, 1))).toContain('rompe');
    expect(a.vidas).toBe(VIDAS);
    const b = con(objeto('vaca', 10));
    b.turbo = 5;
    correr(b, 1);
    expect(b.vidas).toBe(VIDAS - 1);
  });
});

describe('tinto contra voltereta', () => {
  const recorrido = (preparar: (c: Carrera) => void) => {
    const c = con();
    c.s = 300;
    correr(c, 2);
    preparar(c);
    const desde = c.s;
    correr(c, 5);
    return c.s - desde;
  };
  it('el tinto impulsa claramente más que una voltereta, y ambas más que nada', () => {
    const nada = recorrido(() => {});
    const vuelta = recorrido((c) => (c.turbo = 1));
    const tinto = recorrido((c) => c.loma.objetos.push(objeto('tinto', c.s + 1, c.x, 0.7)));
    expect(vuelta - nada).toBeGreaterThan(4);
    expect(tinto - nada).toBeGreaterThan((vuelta - nada) * 4);
  });
  it('con tinto nada lo detiene, y al acabarse queda un momento a salvo', () => {
    const c = con(objeto('vaca', 12), objeto('hueco', 25), objeto('puesto', 40));
    c.tinto = 2;
    expect(tipos(correr(c, 1.9)).filter((t) => t === 'rompe').length).toBe(2);
    expect(c.vidas).toBe(VIDAS);
    correr(c, 0.2);
    expect(c.tinto).toBe(0);
    expect(c.proteccion).toBeGreaterThan(0.5);
  });
});

describe('panes a cualquier velocidad', () => {
  it('se recogen todos los del salto, vaya despacio o con tinto', () => {
    for (const v of [9, 14, 20, 28, 36, 45, 52]) {
      const c = new Carrera(4, CERO);
      const l = new Loma(4);
      l.actualizar(0, 400);
      const rampa = l.objetos.find((o) => o.clase === 'rampa')!;
      const arco = l.objetos.filter((o) => o.rampa === rampa);
      c.loma = { objetos: [rampa, ...arco], actualizar() {} } as unknown as Loma;
      c.s = rampa.s - 30;
      c.x = c.objetivoX = rampa.x;
      while (c.s < rampa.s + 160) {
        if (c.s < rampa.s + 1) c.velocidad = v;
        c.paso(DT);
      }
      expect(c.panes, `a ${v} m/s`).toBe(arco.length);
    }
  });
  it('con tinto se atraen los de todo el camino; sin tinto, solo los cercanos', () => {
    const fila = () => [-4, -2, 0, 1.5, 4].map((x) => objeto('pan', 30, x, 0.7));
    const a = con(...fila());
    correr(a, 3);
    expect(a.panes).toBe(2);
    const b = con(...fila());
    b.tinto = 3;
    correr(b, 2.5);
    expect(b.panes).toBe(5);
  });
});

describe('saltos y volteretas', () => {
  it('la tolerancia de caída incluye el borde exacto', () => {
    expect(caeDerecho(0)).toBe(true);
    expect(caeDerecho(Math.PI / 3)).toBe(true);
    expect(caeDerecho(Math.PI / 3 + 0.01)).toBe(false);
    expect(caeDerecho(Math.PI)).toBe(false);
    expect(caeDerecho(-Math.PI * 2)).toBe(true);
  });
  it('la rampa lanza y se vuela sobre un puesto', () => {
    const c = con(objeto('rampa', 10), objeto('puesto', 10 + RAMPA.largo + 4));
    expect(tipos(correr(c, 3))).toEqual(['salto', 'caida']);
    expect(c.vidas).toBe(VIDAS);
  });
  it('se vuela sobre el puesto incluso muy despacio', () => {
    const c = con(objeto('rampa', 5), objeto('puesto', 5 + RAMPA.largo + 4));
    c.velocidad = 6;
    correr(c, 3);
    expect(c.vidas).toBe(VIDAS);
  });
  it('una vuelta completa da turbo y panes', () => {
    const c = con(objeto('rampa', 10));
    let pedida = false;
    const s = correr(c, 3, () => {
      if (!pedida && !c.enSuelo) pedida = c.voltereta(1);
    });
    expect(s).toContainEqual({ tipo: 'voltereta', vueltas: 1 });
    expect(c.panes).toBe(3);
    expect(c.vidas).toBe(VIDAS);
  });
  it('voltear tarde es mala caída', () => {
    const c = con(objeto('rampa', 10));
    let pedida = false;
    const s = correr(c, 3, () => {
      if (!pedida && !c.enSuelo && c.vy < 0 && c.y < 1.6) pedida = c.voltereta(1);
    });
    expect(tipos(s)).toContain('malaCaida');
    expect(c.vidas).toBe(VIDAS - 1);
  });
  it('en el suelo no hay voltereta', () => {
    expect(con().voltereta(1)).toBe(false);
  });
});

describe('recoger y girar', () => {
  it('recoge cada pan una sola vez', () => {
    const c = con(objeto('pan', 10, 0, 0.7));
    correr(c, 2);
    expect(c.panes).toBe(1);
  });
  it('no se sale del camino', () => {
    const c = con();
    c.mover(500);
    correr(c, 3);
    expect(c.x).toBeLessThanOrEqual(MEDIO_ANCHO);
  });
});

describe('loma', () => {
  it('la misma semilla da la misma loma', () => {
    const a = new Loma(7);
    const b = new Loma(7);
    a.actualizar(500);
    b.actualizar(500);
    expect(a.objetos).toEqual(b.objetos);
  });
  it('los objetos quedan en orden, aunque se generen por partes', () => {
    const l = new Loma(3);
    for (let s = 0; s < 3000; s += 5) {
      l.actualizar(s);
      for (let i = 1; i < l.objetos.length; i++)
        expect(l.objetos[i].s).toBeGreaterThanOrEqual(l.objetos[i - 1].s);
    }
  });
  it('no hay una línea segura: sin girar se pierde pronto', () => {
    for (let x = -MEDIO_ANCHO; x <= MEDIO_ANCHO; x += 0.4) {
      const metros = Array.from({ length: 15 }, (_, i) => {
        const c = new Carrera(i + 1, CERO);
        c.x = c.objetivoX = x;
        while (!c.terminada && c.s < 3000) c.paso(DT);
        return c.s;
      }).sort((a, b) => a - b);
      expect(metros[7], `x=${x.toFixed(1)}`).toBeLessThan(700);
    }
  });
  it('siempre se puede pasar: un piloto automático llega a 3000 m sin perder', () => {
    const resultados = Array.from({ length: 40 }, (_, i) => pilotear(i + 1, 3000));
    const golpes = resultados.map((c) => VIDAS - c.vidas);
    expect(golpes.filter((g) => g === 0).length).toBeGreaterThanOrEqual(36);
    expect(resultados.every((c) => c.s >= 3000)).toBe(true);
  });
});

/** Busca el punto libre más cercano en la próxima fila de obstáculos. */
function pilotear(semilla: number, meta: number): Carrera {
  const c = new Carrera(semilla, CERO);
  while (!c.terminada && c.s < meta) {
    const duros = c.loma.objetos.filter(
      (o) => ['vaca', 'puesto', 'hueco'].includes(o.clase) && o.s > c.s - 1 && !o.usado,
    );
    if (duros.length) {
      const fila = duros.filter((o) => Math.abs(o.s - duros[0].s) < 1);
      const t = c.tiempo + (duros[0].s - c.s) / c.velocidad;
      let mejor = c.x;
      let costo = Infinity;
      for (let x = -MEDIO_ANCHO; x <= MEDIO_ANCHO; x += 0.2) {
        if (fila.some((o) => Math.abs(xEn(o, t) - x) < 1.85)) continue;
        if (Math.abs(x - c.x) < costo) {
          costo = Math.abs(x - c.x);
          mejor = x;
        }
      }
      c.objetivoX = mejor;
    }
    c.paso(DT);
  }
  return c;
}

describe('taller', () => {
  it('compra con los panes exactos, no con uno menos', () => {
    expect(comprar({ panes: PRECIOS[0], mejoras: CERO }, 'timon')).toEqual({
      panes: 0,
      mejoras: { ...CERO, timon: 1 },
    });
    expect(comprar({ panes: PRECIOS[0] - 1, mejoras: CERO }, 'timon')).toBeNull();
  });
  it('en el nivel máximo no vende más', () => {
    expect(precioSiguiente(NIVEL_MAXIMO)).toBeNull();
    const mejoras = { ...CERO, termo: NIVEL_MAXIMO };
    expect(comprar({ panes: 9999, mejoras }, 'termo')).toBeNull();
  });
});

describe('partida guardada', () => {
  const memoria = (inicial: string | null = null) => {
    let v = inicial;
    return { getItem: () => v, setItem: (_: string, n: string) => void (v = n) };
  };
  it('los buñuelos de la versión anterior pasan a ser panes', () => {
    expect(leerPartida(memoria('{"version":1,"bunuelos":77,"record":500}')).panes).toBe(77);
  });
  it('guarda y recupera lo mismo', () => {
    const a = memoria();
    const p = { ...partidaNueva(), panes: 52, record: 830 };
    expect(guardarPartida(a, p)).toBe(true);
    expect(leerPartida(a)).toEqual(p);
  });
  it('sin datos, con datos dañados o sin almacén empieza de cero', () => {
    for (const a of [memoria(), memoria('{roto'), memoria('5'), null])
      expect(leerPartida(a)).toEqual(partidaNueva());
  });
  it('corrige valores imposibles', () => {
    const p = leerPartida(memoria('{"panes":-5,"record":"x","mejoras":{"timon":99}}'));
    expect([p.panes, p.record, p.mejoras.timon]).toEqual([0, 0, NIVEL_MAXIMO]);
  });
  it('avisa si el teléfono no deja guardar', () => {
    const lleno = {
      getItem: () => null,
      setItem: () => {
        throw new Error('lleno');
      },
    };
    expect(guardarPartida(lleno, partidaNueva())).toBe(false);
  });
});

describe('música', () => {
  const compases = Object.values(PARTES).flat();
  it('cada compás de 3/4 suma exactamente seis corcheas', () => {
    for (const [, m] of compases)
      expect(
        leerCompas(m).reduce((t, n) => t + n.corcheas, 0),
        m,
      ).toBe(CORCHEAS);
  });
  it('la melodía se apoya en el acorde y la segunda voz siempre cae en él', () => {
    for (const [acorde, m] of compases) {
      const propias = leerCompas(m).filter(
        // Es nota del acorde si, vista una tercera arriba, su segunda voz es ella misma
        ({ nombre }) => nombre && segundaVoz(aMidi(nombre) + 3, acorde) === aMidi(nombre),
      );
      expect(propias.length, `${acorde}: ${m}`).toBeGreaterThan(0);
    }
  });
  it('las cuerdas suenan afinadas (menos de 8 centésimas de semitono)', () => {
    const sr = 32000;
    for (const [midi, brillo] of [
      [40, 0.35],
      [45, 0.35],
      [62, 0.8],
      [69, 0.9],
      [76, 0.7],
      [81, 0.9],
      [91, 0.9],
    ]) {
      const { muestra, ajuste } = cuerda(midi, brillo, sr, 1);
      // Busca la frecuencia real comparando la energía alrededor de la esperada
      const energia = (cents: number) => {
        const w = (2 * Math.PI * hertz(midi) * 2 ** (cents / 1200)) / ajuste / sr;
        let a = 0;
        let b = 0;
        for (let i = 0; i < 20000; i++) {
          const v = muestra[i + 1500] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 20000));
          a += v * Math.cos(w * i);
          b += v * Math.sin(w * i);
        }
        return a * a + b * b;
      };
      let mejor = 0;
      for (let c = -40; c <= 40; c++) if (energia(c) > energia(mejor)) mejor = c;
      expect(Math.abs(mejor), `nota ${midi}`).toBeLessThan(8);
    }
  });
  it('las notas van en orden y dentro de la vuelta', () => {
    const { notas, dura } = crearPartitura();
    notas.forEach((n, i) => {
      if (i) expect(n.t).toBeGreaterThanOrEqual(notas[i - 1].t);
      expect(n.t).toBeLessThan(dura);
      expect(n.dura).toBeGreaterThan(0);
    });
    expect(dura).toBeGreaterThan(60);
  });
});

describe('tinto', () => {
  it('siempre lleva un caminito de panes y no queda dentro de un obstáculo', () => {
    for (let semilla = 1; semilla <= 20; semilla++) {
      const l = new Loma(semilla);
      l.actualizar(0, 3000);
      const tintos = l.objetos.filter((o) => o.clase === 'tinto');
      expect(tintos.length).toBeGreaterThan(5);
      for (const t of tintos) {
        const cerca = l.objetos.filter((o) => Math.abs(o.s - t.s) < 7);
        expect(cerca.filter((o) => o.clase === 'pan' && o.x === t.x).length).toBeGreaterThanOrEqual(
          3,
        );
        const duros = cerca.filter((o) => ['vaca', 'puesto', 'hueco'].includes(o.clase));
        expect(duros.some((o) => Math.abs(o.x - t.x) < 1.7)).toBe(false);
      }
    }
  });
});

describe('figura del oso', () => {
  it('es una sola pieza cerrada, sin huecos ni partes sueltas', () => {
    const { posicion, indice } = esculpirOso();
    const total = posicion.length / 3;
    const padre = Array.from({ length: total }, (_, i) => i);
    const raiz = (i: number): number => {
      while (padre[i] !== i) i = padre[i] = padre[padre[i]];
      return i;
    };
    const aristas = new Map<string, number>();
    for (let t = 0; t < indice.length; t += 3)
      for (let e = 0; e < 3; e++) {
        const a = indice[t + e];
        const b = indice[t + ((e + 1) % 3)];
        padre[raiz(a)] = raiz(b);
        const k = a < b ? `${a}-${b}` : `${b}-${a}`;
        aristas.set(k, (aristas.get(k) ?? 0) + 1);
      }
    expect(new Set(padre.map((_, i) => raiz(i))).size).toBe(1);
    expect([...aristas.values()].every((n) => n % 2 === 0)).toBe(true);
    expect(indice.length / 3).toBeLessThan(32000);
  });
});
