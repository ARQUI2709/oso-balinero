# Oso Balinero (nombre provisional) — Plan de desarrollo

Estado: Nivel 2/11 aprobado · Nivel 3 propuesto, pendiente de aprobación · Última actualización: 2026-12-26

## 1. Misión (aprobado)
- Problema: los juegos de bajar lomas cansan por la publicidad, la repetición y el progreso que se pierde. Este es uno con identidad colombiana y sin esos problemas.
- Para quién: público general.
- Dónde lo usa: iPhone, como PWA instalada en la pantalla de inicio; un jugador; sin conexión después de la primera carga.
- Cómo debe funcionar: un oso de anteojos baja una loma infinita en 3D en un carro de balineras. Esquiva, salta, hace volteretas, recoge buñuelos y compra mejoras permanentes.
- Primera versión: 1 personaje, 1 loma, 3 obstáculos, saltos con voltereta, buñuelos y 3 mejoras.
- Fuera de alcance por ahora: publicidad, compras, cuentas de usuario, multijugador, tiendas de apps.
- Terminado cuando:
  - corre fluido en el iPhone de David (meta: 60 cuadros por segundo);
  - alguien que no lo conoce lo juega sin instrucciones;
  - abre sin conexión;
  - al cerrarlo y volverlo a abrir conserva buñuelos, mejoras y récord.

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
  I -- No --> K[Resultado: distancia y buñuelos]
  K --> L{¿Va al taller?}
  L -- Sí --> M[Taller] --> B
  L -- No --> B
```

### Pantallas y estados
1. **Inicio**: el oso en la cima, récord, buñuelos y botón al taller. Tocar la loma arranca.
2. **Carrera**: distancia, buñuelos y balineras restantes. Botón de pausa.
3. **Pausa**: seguir, reiniciar, sonido. También entra sola si se sale de la app.
4. **Resultado**: distancia, récord y buñuelos ganados. "Otra vez" es el botón principal.
5. **Taller**: tres mejoras con nivel y precio.

### Control
- En el suelo: arrastrar el dedo a izquierda o derecha gira el carro.
- En el aire: deslizar hacia arriba o abajo hace la voltereta; arrastrar a los lados corrige la caída.
- Los saltos salen de las rampas, sin botón de salto.

### Reglas del juego
- Se empieza con 3 balineras (vidas). Cada choque o mala caída quita una.
- La velocidad sube con la distancia.
- Obstáculos: huecos, vacas y puestos de fruta.
- El tinto da turbo; durante el turbo los puestos de fruta se atraviesan.

### Mejoras (permanentes)
| Mejora | Efecto |
|---|---|
| Balineras engrasadas | Más velocidad inicial |
| Timón | Giro más rápido |
| Termo de tinto | Turbo más largo |

### Aspecto
- 3D de formas simples y colores vivos, cámara detrás del oso.
- Primera loma: Eje Cafetero, con cafetales, palmas de cera y casas de colores.
- Oso con ruana y sombrero.

## 3. Arquitectura (propuesto)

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

## Registro de decisiones
- 2026-12-26 — Oso de anteojos en carro de balineras — elección de David
- 2026-12-26 — Público general — elección de David
- 2026-12-26 — PWA para iPhone — elección de David
- 2026-12-26 — Control con un dedo, sin botones — David lo dejó a criterio de Claude
- 2026-12-26 — 3 balineras como vidas, primera loma en el Eje Cafetero, nombre provisional Oso Balinero — aprobado por David
- 2026-12-26 — Repositorio en GitHub, privado al crearlo — pedido por David; visibilidad por confirmar en el nivel 3
