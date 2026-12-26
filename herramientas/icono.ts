/**
 * Dibuja el ícono con el mismo oso del juego. Solo se usa en desarrollo:
 * abrir herramientas/icono.html?corte=1.0 y guardar el lienzo (1024 × 1024).
 * corte > 1 acerca la cara (favicon); corte < 1 deja aire (ícono adaptable).
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { matJuguete, matMetal, matOso, uBorde } from '../src/interfaz/material';
import { crearPersonaje } from '../src/interfaz/personaje';

const opcion = (n: string, d: number) => Number(new URLSearchParams(location.search).get(n) ?? d);
const corte = opcion('corte', 1);
const lado = 1024;
const render = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
render.setPixelRatio(2);
render.setSize(lado, lado);
document.body.append(render.domElement);
render.shadowMap.enabled = true;

const escena = new THREE.Scene();
matJuguete.envMap =
  matOso.envMap =
  matMetal.envMap =
    new THREE.PMREMGenerator(render).fromScene(new RoomEnvironment(), 0.04).texture;
uBorde.value.set(0xfff0c8);

// Fondo: sol mostaza con rayos sobre cielo azul
const l = document.createElement('canvas');
l.width = l.height = lado;
const c = l.getContext('2d')!;
const cielo = c.createLinearGradient(0, 0, 0, lado);
cielo.addColorStop(0, '#1779c9');
cielo.addColorStop(1, '#6fd0ee');
c.fillStyle = cielo;
c.fillRect(0, 0, lado, lado);
c.translate(lado / 2, lado * 0.5);
c.fillStyle = 'rgba(255,255,255,.2)';
for (let i = 0; i < 14; i++) {
  c.rotate((Math.PI * 2) / 14);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(-110, -900);
  c.lineTo(110, -900);
  c.fill();
}
c.fillStyle = '#ffc93d';
c.beginPath();
c.arc(0, 0, lado * 0.405 * Math.min(1.12, corte), 0, 7);
c.fill();
const fondo = new THREE.CanvasTexture(l);
fondo.colorSpace = THREE.SRGBColorSpace;
escena.background = fondo;

const sol = new THREE.DirectionalLight(0xfff3d6, 2.6);
sol.position.set(-3, 5, 6);
sol.castShadow = true;
sol.shadow.intensity = 0.5;
sol.shadow.normalBias = 0.03;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
escena.add(sol, new THREE.HemisphereLight(0xffffff, 0xffc890, 1.9));

const t0 = performance.now();
const { raiz, cabeza, brazos } = crearPersonaje();
Object.assign(window, { demora: performance.now() - t0 });
raiz.rotation.y = Math.PI + opcion('giro', 0.35);
brazos.rotation.x = opcion('brazos', 0);
cabeza.rotation.set(-0.02, 0.05, 0.08);
escena.add(raiz);

const camara = new THREE.PerspectiveCamera(20 / corte, 1, 0.1, 50);
// El mundo se inclina con la distancia; la cámara compensa mirando un poco abajo
camara.position.set(0, 2.05, 6.4);
if (opcion('bajo', 0)) camara.lookAt(0, 0.5, 0);
else camara.lookAt(-0.03, corte > 1.1 ? 2.1 : corte < 0.7 ? 1.35 : 1.95, 0);
render.render(escena, camara);
document.title = 'listo';
