import '@fontsource/bowlby-one/latin-400.css';
import '@fontsource-variable/baloo-2/index.css';
import './interfaz/estilo.css';
import { registerSW } from 'virtual:pwa-register';
import { abrirAlmacen, guardarPartida, leerPartida } from './datos/partida';
import { Escena } from './interfaz/escena';
import { escucharGestos } from './interfaz/gestos';
import * as ui from './interfaz/pantallas';
import { Sonido } from './interfaz/sonido';
import { Carrera, type Suceso } from './logica/carrera';
import { comprar } from './logica/mejoras';

const PASO = 1 / 120;
/** Metros de camino que cubre arrastrar el dedo por todo el ancho. */
const SENSIBILIDAD = 15;

const almacen = abrirAlmacen();
let partida = leerPartida(almacen);
const guardar = () => guardarPartida(almacen, partida);

const lienzo = document.getElementById('lienzo') as HTMLCanvasElement;
const escena = new Escena(lienzo);
const sonido = new Sonido(partida.sonido);

let pantalla: ui.Pantalla = 'inicio';
let carrera = nuevaCarrera();
let pendiente = 0;
let tiempoFin = 0;
let girado = 0;
let versionNueva: (() => void) | null = null;

function nuevaCarrera(): Carrera {
  return new Carrera(Math.floor(Math.random() * 2 ** 31), partida.mejoras);
}

function ir(p: ui.Pantalla): void {
  pantalla = p;
  ui.verPantalla(p);
  if (p !== 'carrera') sonido.rodadura(0, false);
}

function irInicio(): void {
  if (versionNueva) return versionNueva();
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
    bunuelos: partida.bunuelos + carrera.bunuelos,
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

function cambiarSonido(): void {
  partida = { ...partida, sonido: !partida.sonido };
  sonido.despertar();
  sonido.silenciar(partida.sonido);
  ui.pintarSonido(partida.sonido);
  guardar();
}

function atender(sucesos: Suceso[]): void {
  if (!sucesos.length) return;
  escena.mostrarSucesos(sucesos, carrera);
  for (const e of sucesos) {
    switch (e.tipo) {
      case 'bunuelo':
        sonido.bunuelo();
        break;
      case 'tinto':
        sonido.tinto();
        ui.avisar('¡Turbo de tinto!');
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
        ui.avisar('¡Cayó torcido!');
        ui.pista(null);
        break;
      case 'choque':
        sonido.choque();
        if (e.objeto.clase === 'vaca') sonido.mugido();
        break;
      case 'rompe':
        sonido.choque();
        ui.avisar('¡Jugo de frutas!');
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
boton('b-sonido', cambiarSonido);
boton('b-sonido2', cambiarSonido);
document.addEventListener('visibilitychange', () => document.hidden && pausar());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

function avanzar(dt: number): void {
  if (pantalla === 'carrera') {
    teclado();
    pendiente += dt;
    while (pendiente >= PASO) {
      pendiente -= PASO;
      atender(carrera.paso(PASO));
    }
    ui.pintarHud(carrera);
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
ui.pintarSonido(partida.sonido);
ui.sugerirInstalar();
ir('inicio');

// Las versiones nuevas se aplican al volver al inicio, nunca en plena bajada
const actualizar = registerSW({
  onNeedRefresh() {
    versionNueva = () => void actualizar(true);
  },
});

if (import.meta.env.DEV && location.hash === '#prueba') {
  Object.assign(window, {
    juego: {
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
