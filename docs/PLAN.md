# En Balines — Plan de desarrollo

Estado: Nivel 10/11 — versión 0.4.0 publicada, en ajustes con lo que David prueba en su iPhone · Última actualización: 2026-12-26

## 1. Misión (aprobado)
- Problema: los juegos de bajar lomas cansan por la publicidad, la repetición y el progreso que se pierde. Este es uno con identidad colombiana y sin esos problemas.
- Para quién: público general.
- Dónde lo usa: iPhone, como PWA instalada en la pantalla de inicio; un jugador; sin conexión después de la primera carga.
- Cómo debe funcionar: un oso de anteojos baja una loma infinita en 3D en un carro de balineras. Esquiva, salta, hace volteretas, recoge panes y compra mejoras permanentes.
- Primera versión: 1 personaje, 1 loma, 3 obstáculos, saltos con voltereta, panes y 3 mejoras.
- Fuera de alcance por ahora: publicidad, compras, cuentas de usuario, multijugador, tiendas de apps.
- Terminado cuando:
  - corre fluido en el iPhone de David (meta: 60 cuadros por segundo);
  - alguien que no lo conoce lo juega sin instrucciones;
  - abre sin conexión;
  - al cerrarlo y volverlo a abrir conserva panes, mejoras y récord.

## 2. Diseño (aprobado)

```mermaid
flowchart TD
  A[Inicio] --> B[Tocar para bajar]
  B --> C[Carrera]
  C --> D{¿Choca?}
  D -- No --> E{¿Está en el aire?}
  E -- No --> C
  E -- Sí --> F{¿Cae derecho?}
  F -- Sí --> G[Turbo por cada voltereta] --> C
  F -- No --> H[Pierde una balinera]
  D -- Sí --> H
  H --> I{¿Le quedan balineras?}
  I -- Sí --> J[Frena, breve protección] --> C
  I -- No --> K[Resultado: distancia y panes]
  K --> L{¿Va al taller?}
  L -- Sí --> M[Taller] --> B
  L -- No --> B
```

### Pantallas y estados
1. **Inicio**: título, cinta de la etapa, el oso en la cima, récord, panes y botón al taller. Tocar la loma arranca.
2. **Carrera**: distancia, panes y balineras restantes. Botón de pausa.
3. **Pausa**: seguir, reiniciar, sonido. También entra sola si se sale de la app.
4. **Resultado**: distancia, récord y panes ganados. "Otra vez" es el botón principal.
5. **Taller**: tres mejoras con nivel y precio.

### Control
- En el suelo: arrastrar el dedo a izquierda o derecha gira el carro.
- En el aire: deslizar hacia arriba o abajo hace la voltereta; arrastrar a los lados corrige la caída.
- Los saltos salen de las rampas, sin botón de salto.

### Reglas del juego
- Se empieza con 3 balineras (vidas). Cada choque o mala caída quita una.
- Cada kilómetro sube la velocidad, junta más los obstáculos y estrena algo. Un arco lo anuncia y premia con una balinera, o con 10 panes si están completas.

| Km | Nombre | Qué cambia |
|---|---|---|
| 1 | A rodar | tranquilo, para calentar |
| 2 | Vacas sueltas | muchas más vacas, y caminan de lado a lado |
| 3 | Derrumbe | piedras que bajan rodando de la montaña |
| 4 | Vía en obra | vallas que cierran dos carriles, de noche |
| 5 | Neblina | se ve menos de la mitad del camino |
| 6 | Aguacero | el carro patina al girar |
| 7 | Todo junto | lluvia, neblina y todos los obstáculos |
| 8 en adelante | se turnan cuatro | noche de vacas, derrumbe con neblina, obra bajo la lluvia, sin tregua |

- Obstáculos: huecos, vacas y puestos de fruta.
- El tinto dura 3,6 s o más: arranque inmediato, nada detiene al oso y atrae los panes de todo el camino.
- La voltereta da un empujón corto (1 s) y 3 panes; solo rompe puestos de fruta.
- Los panes de cada salto se acomodan a la velocidad con que llega el oso.

### Mejoras (permanentes)
| Mejora | Efecto |
|---|---|
| Balineras engrasadas | Más velocidad inicial |
| Timón | Giro más rápido |
| Termo de tinto | Turbo más largo |

### Aspecto
- 3D de formas simples y colores vivos, cámara detrás del oso.
- Primera loma: Eje Cafetero, con cafetales, palmas de cera y casas de colores.
- Oso de anteojos según la ilustración de David: línea de tinta, pelaje negro azulado, ojos ámbar, sombrero de ala ondulada, manta tejida, vendas y bolso de cuero.

## 3. Arquitectura (aprobado)

```mermaid
flowchart LR
  UI[Interfaz: escena 3D, HUD, pantallas, gestos] --> L[Lógica: física, choques, generación de loma, reglas]
  L --> D[Datos: partida guardada en el iPhone]
```

- Stack: Three.js + TypeScript + Vite. Es web puro, así que corre en Safari y se instala como PWA sin pasar por una tienda.
- PWA: `vite-plugin-pwa` genera el manifiesto y guarda los archivos para jugar sin conexión.
- Despliegue: GitHub Pages, publicado con GitHub Actions en cada cambio a `main`.
- Datos: `localStorage`, con número de versión para no perder progreso al actualizar. Sin servidor, sin cuentas, sin datos personales y sin credenciales.
- Límites:
  - En el plan gratuito de GitHub, Pages exige que el repo sea público.
  - La PWA instalada y Safari guardan el progreso por separado: hay que jugar desde el ícono.
  - Si se borra la app, se borra el progreso.
  - En iPhone el sonido solo arranca después del primer toque.
- Modelos 3D: hechos por código con formas simples, sin archivos de terceros ni licencias.
- Entornos: pruebas en local; producción en Pages.

```
oso-balinero/
  docs/PLAN.md
  public/            íconos
  src/
    interfaz/        escena, cámara, modelos, HUD, pantallas, gestos
    logica/          física, choques, loma, mejoras (sin Three.js, probable con Vitest)
    datos/           guardar y leer partida
    main.ts
  pruebas/
```

## 4. Esqueleto
Vite + TypeScript + Three.js, git, Prettier y publicación automática (`.github/workflows/publicar.yml`).

## 5. Modelo de datos
| Entidad | Campo | Tipo | Notas |
|---|---|---|---|
| Partida (se guarda) | panes, record | entero ≥ 0 | |
| | mejoras: balineras, timon, termo | entero 0–5 | |
| | sonido, musica | booleano | efectos y música por separado |
| | sabeGirar, sabeVoltear, sabeTinto | booleano | controlan las pistas |
| | version | 1 | para migrar en el futuro |
| Objeto de la loma | clase, s, x, y, amplitud, usado | | s = metros loma abajo |
| Carrera | s, x, y, velocidad, angulo, turbo, vidas | número | no se guarda |

## 6. Reglas y validaciones
| Regla | Caso límite | Resultado esperado |
|---|---|---|
| Caer derecho | exactamente 60° de desviación | cuenta como derecho |
| Choque con protección activa | dos vacas seguidas | solo quita una balinera |
| Empujón de voltereta | puesto / vaca | rompe el puesto / la vaca sí golpea |
| Tinto | vaca, hueco o puesto | nada quita balineras; al acabarse queda 1 s a salvo |
| Tinto contra voltereta | distancia ganada | el tinto da más de 4 veces lo de una voltereta |
| Panes del salto | de 9 a 52 m/s | se recogen los 7 |
| Ahorros de la versión anterior | guardados como buñuelos | pasan a ser panes |
| Compra | panes exactos / uno menos | compra / no compra |
| Nivel máximo | nivel 5 | no vende más |
| Loma pasable | piloto automático, 12 lomas, 12 km | siempre llega |
| Kilómetro | 999 m / 1.000 m | es el 1 / ya es el 2, y avisa una sola vez |
| Dificultad (medida una vez, no está en las pruebas automáticas) | jugador simulado que reacciona tarde y falla un poco | de unos 5 golpes por minuto en el km 1 a unos 10 o más desde el km 6 |
| Sin línea segura | no girar nunca | se pierde antes de 900 m (mediana) |
| Partida dañada | JSON roto, valores negativos | rescata lo válido, no falla |

## 7. Procesos repetitivos
Simulación a paso fijo de 1/120 s; la loma se genera por filas y descarta lo que queda atrás.

## 8. Funciones principales
`Carrera.paso`, `Loma.actualizar`, `comprar`, `leerPartida`, `guardarPartida`, `Escena.dibujar`.

## 9. Integración
Recorrido en navegador con toques simulados: inicio → girar → pausa → seguir → resultado → recargar sin conexión.

## 10. Pruebas — 43/43 superadas
Primera versión revisada por David en su iPhone. Pendiente: que escuche la mezcla de la música y confirme la fluidez con sombras.

## 11. Entrega y mantenimiento
- URL: https://arqui2709.github.io/oso-balinero/
- Versión: 0.4.0
- Íconos: se redibujan con `herramientas/icono.html` si cambia el oso.
- Calidad: si el teléfono no alcanza, baja nitidez y luego sombras; si eso no ayuda, la devuelve.
- Respaldos: el código en GitHub; el progreso vive solo en cada teléfono.
- Revisión periódica: dependencias (`npm outdated`) y versiones de GitHub Actions.

## Registro de decisiones
- 2026-12-26 — Oso de anteojos en carro de balineras — elección de David
- 2026-12-26 — Público general — elección de David
- 2026-12-26 — PWA para iPhone — elección de David
- 2026-12-26 — Control con un dedo, sin botones — David lo dejó a criterio de Claude
- 2026-12-26 — 3 balineras como vidas, primera loma en el Eje Cafetero, nombre provisional Oso Balinero — aprobado por David
- 2026-12-26 — Repositorio en GitHub, privado al crearlo — pedido por David; visibilidad por confirmar en el nivel 3
- 2026-12-26 — Arquitectura aprobada; repo público y Pages activo — David
- 2026-12-26 — La hora del día cambia cada 650 m (mañana, tarde, noche) — para que no se sienta repetitivo
- 2026-12-26 — Sin ruana, carro más ancho y bajito, cámara más cerca — pedido de David
- 2026-12-26 — Música original (parranda en sol mayor, 71 s) hecha por código, sin archivos ni licencias — pedido de David
- 2026-12-26 — El tinto lleva columna de luz, rayo, camino de buñuelos y una pista la primera vez — no se entendía que se recogía
- 2026-12-26 — Nombre por definir — David duda de "Oso Balinero"
- 2026-12-26 — El oso pasa a ser una sola figura esculpida (`oso.ts`) con cara, pechera y patas pintadas; antes eran piezas sueltas y se veía extraño — pedido de David
- 2026-12-26 — Balineras rehechas como rodamientos: aro macizo, canal oscura y nueve bolas — parecían ruedas de radios
- 2026-12-26 — Pausa no respondía con otro dedo en pantalla, y Volver y Salir morían con una versión nueva en espera: corregido (0.2.2) — reportado por David
- 2026-12-26 — Panes en vez de buñuelos — "nada más colombiano que el pan con tinto", David
- 2026-12-26 — Tinto y voltereta dejan de dar lo mismo; panes con imán — David notó que el tinto no se sentía y que a mucha velocidad se perdían panes
- 2026-12-26 — Pasillo fiestero original (la menor, 79 s) para bandola, tiple, guitarra y cucharas, en lugar de la parranda — música tradicional del Eje Cafetero, pedida por David
- 2026-12-26 — Oso rehecho con la estética de la ilustración que envió David. Vuelve a llevar una prenda (manta corta) porque la ilustración la trae; antes había pedido quitar la ruana
- 2026-12-26 — Nombre definitivo: **En Balines** — elegido por David
- 2026-12-26 — El juego crecerá por etapas (regiones) y personajes; la primera es Eje Cafetero — idea de David
- 2026-12-26 — Repo, enlace y clave de guardado siguen como `oso-balinero` para no perder el progreso
- 2026-12-26 — La dificultad sube por kilómetros y cada uno cambia algo — idea de David. Al medirlo, antes había menos golpes por kilómetro al avanzar, porque las filas se separaban con la velocidad: corregido
