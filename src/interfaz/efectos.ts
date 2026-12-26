import * as THREE from 'three';
import { DOBLEZ, PENDIENTE, uCurva } from './material';

/** Manchas suaves que siempre miran a la cámara: polvo, vapor y llamas. */
export class Humo {
  malla: THREE.Mesh;
  private pos: THREE.InstancedBufferAttribute;
  private color: THREE.InstancedBufferAttribute;
  private geo = new THREE.InstancedBufferGeometry();
  private n = 0;

  constructor(private capacidad: number) {
    const base = new THREE.PlaneGeometry(2, 2);
    this.geo.index = base.index;
    this.geo.setAttribute('position', base.attributes.position);
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(capacidad * 4), 4);
    this.color = new THREE.InstancedBufferAttribute(new Float32Array(capacidad * 4), 4);
    this.pos.setUsage(THREE.DynamicDrawUsage);
    this.color.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('aPos', this.pos);
    this.geo.setAttribute('aColor', this.color);
    this.malla = new THREE.Mesh(
      this.geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        // Color ya multiplicado por su opacidad: así conviven polvo (tapa) y fuego (ilumina)
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { uCurva },
        vertexShader: `uniform float uCurva; attribute vec4 aPos, aColor; varying vec2 vP; varying vec4 vC;
          void main(){
            vec4 m=vec4(aPos.xyz,1.); float h=-m.z; float l=max(h,0.);
            m.y-=h*${PENDIENTE.toFixed(4)}+l*l*${DOBLEZ.toFixed(6)}; m.x+=uCurva*l*l;
            vec4 v=viewMatrix*m; v.xy+=position.xy*aPos.w; vP=position.xy; vC=aColor;
            gl_Position=projectionMatrix*v;
            // Se compara como si estuviera más cerca: así el piso no la corta
            vec4 c=projectionMatrix*vec4(v.xy,v.z+aPos.w*1.3,1.); gl_Position.z=c.z/c.w*gl_Position.w;
          }`,
        // aColor.a positivo tapa; negativo solo suma luz
        fragmentShader: `varying vec2 vP; varying vec4 vC;
          void main(){
            float f=1.-smoothstep(0.,1.,length(vP)); float a=f*abs(vC.a);
            gl_FragColor=vec4(vC.rgb,1.);
            #include <colorspace_fragment>
            gl_FragColor=vec4(gl_FragColor.rgb*a, vC.a>0.?a:a*.55);
          }`,
      }),
    );
    this.malla.frustumCulled = false;
    this.malla.renderOrder = 5;
  }
  empezar(): void {
    this.n = 0;
  }
  poner(
    x: number,
    y: number,
    z: number,
    tam: number,
    c: THREE.Color,
    alfa: number,
    luz: boolean,
  ): void {
    if (this.n >= this.capacidad) return;
    this.pos.setXYZW(this.n, x, y, z, tam);
    this.color.setXYZW(this.n, c.r, c.g, c.b, luz ? -alfa : alfa);
    this.n++;
  }
  terminar(): void {
    this.geo.instanceCount = this.n;
    this.pos.needsUpdate = true;
    this.color.needsUpdate = true;
  }
}

function lienzo(
  w: number,
  h: number,
  pintar: (c: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const l = document.createElement('canvas');
  l.width = w;
  l.height = h;
  pintar(l.getContext('2d')!);
  const t = new THREE.CanvasTexture(l);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const texturaSombra = () =>
  lienzo(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,.55)');
    g.addColorStop(0.6, 'rgba(255,255,255,.36)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });

/** Aro de luz en el piso: "esto se recoge". */
export const texturaAro = () =>
  lienzo(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,225,120,.55)');
    g.addColorStop(0.62, 'rgba(255,215,90,.3)');
    g.addColorStop(0.72, 'rgba(255,240,170,1)');
    g.addColorStop(0.84, 'rgba(255,205,60,1)');
    g.addColorStop(0.92, 'rgba(255,190,40,.25)');
    g.addColorStop(1, 'rgba(255,190,40,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });

/** Columna de luz que se desvanece hacia arriba. */
export const texturaRayoLuz = () =>
  lienzo(4, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,220,110,0)');
    g.addColorStop(0.55, 'rgba(255,215,95,.22)');
    g.addColorStop(1, 'rgba(255,205,70,.75)');
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 128);
  });

/** Aguacero: trazos que caen alrededor de la cámara. Los mueve la tarjeta gráfica. */
export class Lluvia {
  malla: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  constructor(gotas = 420) {
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.attributes.position);
    const semilla = new Float32Array(gotas * 3);
    for (let i = 0; i < semilla.length; i++) semilla[i] = Math.random();
    g.setAttribute('aSemilla', new THREE.InstancedBufferAttribute(semilla, 3));
    g.instanceCount = gotas;
    this.malla = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTiempo: { value: 0 },
          uAvance: { value: 0 },
          uFuerza: { value: 0 },
          uVelocidad: { value: 0 },
        },
        vertexShader: `uniform float uTiempo,uAvance,uVelocidad; attribute vec3 aSemilla; varying float vA;
          void main(){
            float caida=26.+aSemilla.x*8.;
            vec3 p=vec3((aSemilla.x-.5)*24., mod(aSemilla.y*17.-uTiempo*caida,17.)-3.5,
              mod(aSemilla.z*46.+uAvance,46.)-38.);
            // El trazo se inclina hacia la cámara según la velocidad del carro
            vec3 dir=vec3(.04,1.,-uVelocidad/caida)*.045*caida*.62;
            vec4 v=viewMatrix*vec4(p+dir*position.y,1.);
            v.x+=position.x*.028; vA=.5+position.y;
            gl_Position=projectionMatrix*v;
          }`,
        fragmentShader: `uniform float uFuerza; varying float vA;
          void main(){ gl_FragColor=vec4(.88,.94,1.,(1.-vA*.7)*.8*uFuerza); }`,
      }),
    );
    this.malla.frustumCulled = false;
    this.malla.renderOrder = 6;
    this.malla.visible = false;
  }
  actualizar(fuerza: number, dt: number, s: number, velocidad: number): void {
    const u = this.malla.material.uniforms;
    this.malla.visible = fuerza > 0.01;
    u.uFuerza.value = fuerza;
    u.uTiempo.value += dt;
    u.uAvance.value = s % 46;
    u.uVelocidad.value = velocidad;
  }
}

/** Tabla pintada del arco: número del kilómetro y lo que se viene. */
export class Letrero {
  malla: THREE.Mesh;
  private lienzo = document.createElement('canvas');
  private textura: THREE.CanvasTexture;
  private escrito = '';
  constructor(material: (t: THREE.Texture) => THREE.Material) {
    this.lienzo.width = 1024;
    this.lienzo.height = 256;
    this.textura = new THREE.CanvasTexture(this.lienzo);
    this.textura.colorSpace = THREE.SRGBColorSpace;
    this.textura.anisotropy = 8;
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 3.15), material(this.textura));
    this.malla.frustumCulled = false;
    // Si la tipografía llega después, se vuelve a pintar con ella
    void document.fonts?.load("82px 'Bowlby One'").then(() => (this.escrito = ''));
  }
  escribir(km: number, nombre: string): void {
    const clave = `${km}${nombre}`;
    if (clave === this.escrito) return;
    this.escrito = clave;
    const c = this.lienzo.getContext('2d')!;
    c.fillStyle = '#fff4dc';
    c.fillRect(0, 0, 1024, 256);
    c.fillStyle = '#d8322a';
    c.fillRect(10, 10, 1004, 236);
    c.fillStyle = '#f7b32b';
    for (let i = 0; i < 26; i++)
      for (const y of [30, 226]) {
        c.save();
        c.translate(32 + i * 38.4, y);
        c.rotate(Math.PI / 4);
        c.fillRect(-9, -9, 18, 18);
        c.restore();
      }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#17457f';
    c.beginPath();
    c.roundRect(34, 56, 250, 144, 20);
    c.fill();
    c.fillStyle = '#fff4dc';
    c.font = "400 82px 'Bowlby One', Impact, sans-serif";
    c.fillText(`KM ${km}`, 159, 132, 226);
    c.font = "400 78px 'Bowlby One', Impact, sans-serif";
    c.fillText(nombre, 652, 132, 680);
    this.textura.needsUpdate = true;
  }
}
