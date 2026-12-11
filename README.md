# Simulador de peleas de bolas

Simulador de peleas estilo **weapon balls / ball battle** para hacer videos verticales (9:16) tipo reel.
Las bolas pelean solas en una arena con armas que giran, habilidades, ultis, transformaciones y efectos;
la pelea se puede exportar a **MP4**.

- Hecho por **Kendall Fernández Rojas**.
- Una sola página HTML (sin servidor): todo corre en el navegador.
- Misma semilla = misma pelea: el video exportado sale idéntico a la vista previa.

## Dónde se juega

| Dónde | Qué guarda |
|---|---|
| Dentro de Claude (artifact) | ⭐ Mis peleadores se guardan en tu cuenta de Claude (cualquier dispositivo) |
| [GitHub Pages](https://sonix025hotmailcom-netizen.github.io/simulador-peleas-bolas/) / abrir `dist/index.html` | ⭐ Mis peleadores se guardan en el navegador; para pasarlos usá "Descargar peleador" / "Guardar todo en un archivo" |

## Cómo correrlo en tu compu

Necesitás [Node.js](https://nodejs.org) 20 o más nuevo y Python 3 (solo para el servidor local y las pruebas).

```bash
npm install          # baja las librerías
npm run build        # arma dist/index.html y copia dist/assets/
npm run serve        # abre http://127.0.0.1:8765
```

> Hay que abrirlo con un servidor (no con doble clic al archivo): las imágenes de `assets/` se cargan aparte.

## Estructura

```
src/
├── util.js                 utilidades (colores, matemática, canvas)
├── data.js                 TABLAS: armas, habilidades, pasivas, arenas y personajes (plantillas)
├── audio.js                efectos de sonido sintetizados + música
├── prepare.js              arma las caras y armas de cada peleador antes de pelear
├── sim/                    el motor de la pelea (sin dibujar nada)
│   ├── core.js             partículas, peleador, base de las habilidades
│   ├── abilities-basic.js  dash, rayo, proyectiles, tajo, meteoro, escudo, curar, clones...
│   ├── abilities-epic.js   tornado, agujero negro, dragón, veneno, lluvia de espadas, pilar de luz
│   ├── abilities-speed.js  ataque teledirigido, giro supersónico, vuelta veloz, golpes supersónicos
│   ├── abilities-chaos.js  gravedad, arma voladora, bola loca, paredes de pinchos, rayo encogedor, bomba pegajosa
│   ├── abilities-tricks.js bumerán, gancho, minas, tiempo detenido, láser rebotón, intercambio, burbuja, gigante
│   └── sim.js              turnos, daño, IA, colisiones, ultis, transformaciones
├── render/                 todo lo que se ve
│   ├── assets.js           brillos, íconos de habilidades, caras
│   ├── weapons-art.js      las armas dibujadas a mano (espada fénix, hoja glacial...)
│   ├── library.js          hojas de imágenes pixel (armas, íconos, efectos, balas)
│   ├── render.js           dibuja la arena, peleadores, HUD y efectos
│   ├── postfx.js           WebGL (PixiJS): brillo, ondas de choque, zoom
│   └── anim.js             animaciones de textos y banners (Anime.js)
└── ui/                     la página
    ├── body.html, style.css
    ├── saved.js            Mis peleadores (cuenta de Claude / navegador / archivo)
    ├── ui.js               pestañas Peleadores, Pelea y Video
    ├── export.js           exportar a MP4
    └── main.js             arranque, vista previa, pantalla completa
assets/                     hojas de imágenes ya armadas (las genera tools/build_assets.py)
build/build.mjs             junta todo en un solo HTML
tools/build_assets.py       arma assets/ desde los paquetes originales (que van en raw/, fuera del repo)
test/                       pruebas con Playwright (ver abajo)
```

## Cómo agregar cosas

- **Un personaje:** agregalo a `TEMPLATES` en `src/data.js` (nombre, color, arma, 4 habilidades, pasiva).
- **Un arma dibujada:** dibujala en `src/render/weapons-art.js` (apuntando a la derecha, mango a la izquierda)
  y agregá sus números (largo, daño, giro, `aura`) en `WEAPONS` de `src/data.js`.
- **Una habilidad:** su texto y números en `ABILITY_TYPES` (`src/data.js`), su clase `...Act` en `src/sim/abilities-*.js`
  y el `case` en `cast()` de `src/sim/sim.js`.

## Pruebas

```bash
npm run build && npm run build:test && npm run serve   # en otra terminal:
pip install playwright && playwright install chromium
python3 test/run.py det '{"pair":["velocista","kaito"],"seed":3}'    # misma semilla = misma pelea
python3 test/run.py full '{"pair":["chrono","prisma"],"seeds":[1,2,3]}'  # duración y daño por habilidad
python3 test/prod_smoke.py                                            # la página abre sin errores
```

Las capturas quedan en `test/out/` (no se suben).

## Créditos y licencias

- Librerías: PixiJS y pixi-filters (MIT), Anime.js (MIT), Howler.js (MIT), Mediabunny (MPL-2.0), esbuild (MIT).
- Fuentes: Noto Sans y Bangers (SIL Open Font License).
- Íconos de siluetas: [game-icons.net](https://game-icons.net) (CC BY 3.0) — Lorc, Delapouite y más autores.
  Si subís videos con estos íconos, poné en la descripción: “Icons by game-icons.net (CC BY 3.0)”.
- Íconos pixel: Raven Fantasy Icons (Clockwork Raven Studios) y VerArc Stash.
- Armas, objetos, efectos (Pixel Holy Spell Effect, RPG Effect, 500 Bullets, Effect and FX Pixel) y barras de vida (Pixel UI pack):
  paquetes gratis de itch.io. Las hojas de `assets/` se generan a partir de ellos; los paquetes originales no van en el repo.
  Esas imágenes son de sus autores: se usan solo dentro de este juego y no se pueden sacar para usarlas aparte.

## Licencia

**Todos los derechos reservados** — ver [LICENSE](LICENSE). Podés ver el código y jugar la página,
pero no copiarlo ni usarlo en otros proyectos sin permiso.

## Tus personajes

Los personajes de la carpeta `personajes/` vienen dentro del juego, como las plantillas: aparecen de primeros en "Agregar peleador" en cualquier navegador.

Para meter uno nuevo: en el juego tocá "Descargar peleador" en su tarjeta, poné ese `.peleador.json` en `personajes/` y subilo al repo. Si el archivo tiene `"reemplaza": "clave"` (por ejemplo `"velocista"`), toma el lugar de esa plantilla.
