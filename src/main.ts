import '@fontsource/bowlby-one/latin-400.css';
import '@fontsource-variable/baloo-2/index.css';
import './interfaz/estilo.css';
import { abrirAlmacen, guardarPartida, leerPartida } from './datos/partida';
import { Escena } from './interfaz/escena';
import { escucharGestos } from './interfaz/gestos';
import * as ui from './interfaz/pantallas';
import { Sonido } from './interfaz/sonido';
import { Carrera, type Suceso } from './logica/carrera';
import { clima } from './logica/kilometros';
import type { Clase } from './logica/loma';
import { comprar } from './logica/mejoras';

const PASO = 1 / 120;
/** Metros de camino que cubre arrastrar el dedo por todo el ancho. */
const SENSIBILIDAD = 15;

const almacen = abrirAlmacen();
let partida = leerPartida(almacen);
const guardar = () => guardarPartida(almacen, partida);

const lienzo = document.getElementById('lienzo') as HTMLCanvasElement;
const escena = new Escena(lienzo);
const sonido = new Sonido(partida.sonido, partida.musica);

let pantalla: ui.Pantalla = 'inicio';
let carrera = nuevaCarrera();
let pendiente = 0;
let tiempoFin = 0;
let girado = 0;

function nuevaCarrera(): Carrera {
  return new Carrera(Math.floor(Math.random() * 2 ** 31), partida.mejoras);
}

function ir(p: ui.Pantalla): void {
  pantalla = p;
  ui.verPantalla(p);
  if (p !== 'carrera') {
    sonido.rodadura(0, false);
    sonido.acelerar(false);
    sonido.lluvia(0);
  }
  sonido.lejana(p === 'pausa' || p === 'taller' || p === 'resultado');
}

function irInicio(): void {
  carrera = nuevaCarrera();
  escena.reiniciar(true);
  ui.pintarInicio(partida);
  ir('inicio');
}

function bajar(): void {
  sonido.despertar();
  carrera = nuevaCarrera();
  escena.reiniciar(false);
  pendiente = tiempoFin = girado = 0;
  avisoTinto = false;
  ui.pintarHud(carrera);
  ui.pista(partida.sabeGirar ? null : 'Arrastra el dedo para girar');
  ir('carrera');
}

function pausar(): void {
  if (pantalla === 'carrera' && !carrera.terminada) ir('pausa');
}

function terminar(): void {
  const distancia = Math.floor(carrera.s);
  const nuevoRecord = distancia > partida.record;
  partida = {
    ...partida,
    panes: partida.panes + carrera.panes,
    record: Math.max(partida.record, distancia),
  };
  ui.pintarResultado(carrera, partida, nuevoRecord, guardar());
  ir('resultado');
}

function abrirTaller(): void {
  ui.pintarTaller(partida, (clave) => {
    const compra = comprar(partida, clave);
    if (!compra) return;
    partida = { ...partida, ...compra };
    guardar();
    sonido.compra();
    abrirTaller();
  });
  ir('taller');
}

function alternar(cual: 'sonido' | 'musica'): void {
  partida = { ...partida, [cual]: !partida[cual] };
  sonido.efectos(partida.sonido);
  sonido.musica(partida.musica);
  ui.pintarSonido(partida.sonido, partida.musica);
  guardar();
}

const AL_ROMPER: Partial<Record<Clase, string>> = {
  vaca: '¡Permiso, vaca!',
  puesto: '¡Jugo de frutas!',
  piedra: '¡Piedra molida!',
  valla: '¡Obra terminada!',
};

function atender(sucesos: Suceso[]): void {
  if (!sucesos.length) return;
  escena.mostrarSucesos(sucesos, carrera);
  for (const e of sucesos) {
    switch (e.tipo) {
      case 'pan':
        sonido.pan();
        break;
      case 'tinto':
        sonido.tinto();
        ui.avisar('¡Tinto! Imparable');
        if (!partida.sabeTinto) {
          partida = { ...partida, sabeTinto: true };
          guardar();
          ui.pista(null);
        }
        break;
      case 'salto':
        sonido.salto();
        if (!partida.sabeVoltear) ui.pista('Desliza hacia arriba para la voltereta');
        break;
      case 'caida':
        sonido.caida();
        if (partida.sabeGirar) ui.pista(null);
        break;
      case 'voltereta':
        sonido.voltereta();
        ui.avisar(e.vueltas === 1 ? '¡Voltereta!' : `¡Voltereta x${e.vueltas}!`);
        if (!partida.sabeVoltear) {
          partida = { ...partida, sabeVoltear: true };
          guardar();
        }
        break;
      case 'malaCaida':
        sonido.choque();
        ui.golpe();
        ui.avisar('¡Cayó torcido!');
        ui.pista(null);
        break;
      case 'choque':
        sonido.choque();
        ui.golpe();
        if (e.objeto.clase === 'vaca') sonido.mugido();
        break;
      case 'rompe':
        sonido.choque();
        if (e.objeto.clase === 'vaca') sonido.mugido();
        ui.avisar(AL_ROMPER[e.objeto.clase] ?? '¡Paso!');
        break;
      case 'kilometro':
        sonido.kilometro();
        ui.anunciarKm(e.km, e.premio);
        break;
      case 'fin':
        sonido.fin();
        break;
    }
  }
}

const teclado = escucharGestos(lienzo, {
  girar(fraccion) {
    if (pantalla !== 'carrera') return;
    carrera.mover(fraccion * SENSIBILIDAD);
    girado += Math.abs(fraccion);
    if (!partida.sabeGirar && girado > 0.5) {
      partida = { ...partida, sabeGirar: true };
      guardar();
      if (carrera.enSuelo) ui.pista(null);
    }
  },
  voltear(sentido) {
    if (pantalla === 'carrera') carrera.voltereta(sentido);
  },
  enAire: () => !carrera.enSuelo,
});
// El arranque va al soltar: Safari solo habilita el sonido ahí
lienzo.addEventListener('click', () => {
  if (pantalla === 'inicio') bajar();
});

const boton = (id: string, hacer: () => void) =>
  ui.alTocar(id, () => {
    sonido.despertar();
    sonido.toque();
    hacer();
  });
boton('b-taller', abrirTaller);
boton('b-taller2', abrirTaller);
boton('b-volver', irInicio);
boton('b-bajar', bajar);
boton('b-otra', bajar);
boton('b-reiniciar', bajar);
boton('b-salir', irInicio);
boton('b-pausa', pausar);
boton('b-seguir', () => ir('carrera'));
for (const id of ['b-sonido', 'b-sonido2']) boton(id, () => alternar('sonido'));
for (const id of ['b-musica', 'b-musica2']) boton(id, () => alternar('musica'));
document.addEventListener('visibilitychange', () => document.hidden && pausar());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

/** La primera vez explica el tinto justo cuando aparece adelante. */
let avisoTinto = false;
function explicarTinto(): void {
  if (partida.sabeTinto) return;
  const cerca = carrera.loma.objetos.some(
    (o) => o.clase === 'tinto' && !o.usado && o.s > carrera.s && o.s < carrera.s + 70,
  );
  if (cerca !== avisoTinto && carrera.enSuelo) {
    avisoTinto = cerca;
    ui.pista(cerca ? 'Toma el tinto: nada te detiene' : null);
  }
}

function avanzar(dt: number): void {
  if (pantalla === 'carrera') {
    teclado();
    pendiente += dt;
    while (pendiente >= PASO) {
      pendiente -= PASO;
      atender(carrera.paso(PASO));
    }
    explicarTinto();
    ui.pintarHud(carrera);
    sonido.acelerar(carrera.tinto > 0);
    sonido.lluvia(clima(carrera.s).lluvia);
    sonido.rodadura(carrera.velocidad, carrera.enSuelo && !carrera.terminada);
    if (carrera.terminada && (tiempoFin += dt) > 1.25) terminar();
  }
  escena.dibujar(
    carrera,
    pantalla === 'inicio' || pantalla === 'taller',
    pantalla === 'pausa' ? 0 : dt,
  );
}

let anterior = performance.now();
function cuadro(ahora: number): void {
  const dt = Math.min(0.1, (ahora - anterior) / 1000);
  anterior = ahora;
  avanzar(dt);
  if (pantalla === 'carrera') escena.medir(dt);
  requestAnimationFrame(cuadro);
}

ui.pintarInicio(partida);
ui.pintarSonido(partida.sonido, partida.musica);
ui.sugerirInstalar();
ir('inicio');

// Cualquier toque despierta el sonido: iPhone lo duerme al salir de la app
document.addEventListener('touchend', () => sonido.despertar(), { passive: true });

/**
 * La versión nueva se descarga sola y queda lista para la próxima vez que se
 * abra. Nunca interrumpe: solo recarga con la app en segundo plano y sin partida.
 */
async function mantenerAlDia(): Promise<void> {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  const yaInstalada = navigator.serviceWorker.controller !== null;
  let lista = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => (lista = yaInstalada));
  try {
    const registro = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) void registro.update().catch(() => {});
      else if (lista && pantalla !== 'carrera' && pantalla !== 'pausa') location.reload();
    });
  } catch {
    // Sin instalación el juego funciona igual, solo que necesita internet
  }
}
void mantenerAlDia();

if (import.meta.env.DEV && location.hash === '#prueba') {
  Object.assign(window, {
    juego: {
      peso: () => escena.peso,
      avanzar,
      bajar,
      terminar,
      ver: () => carrera,
      partida: (p: object) => (partida = { ...partida, ...p }),
      abrirTaller,
      irInicio,
    },
  });
} else requestAnimationFrame(cuadro);
