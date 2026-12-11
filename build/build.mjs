import fs from 'fs';
const root = new URL('..', import.meta.url).pathname;
const r = (p) => fs.readFileSync(root + p, 'utf8');
const b64 = (p) => fs.readFileSync(root + p).toString('base64');
const fonts = `
@font-face{font-family:KNoto;font-weight:600;font-style:normal;src:url(data:font/woff2;base64,${b64('node_modules/@fontsource/noto-sans/files/noto-sans-latin-600-normal.woff2')}) format('woff2');}
@font-face{font-family:KNoto;font-weight:700;font-style:normal;src:url(data:font/woff2;base64,${b64('node_modules/@fontsource/noto-sans/files/noto-sans-latin-700-normal.woff2')}) format('woff2');}
@font-face{font-family:KNoto;font-weight:800;font-style:normal;src:url(data:font/woff2;base64,${b64('node_modules/@fontsource/noto-sans/files/noto-sans-latin-800-normal.woff2')}) format('woff2');}
@font-face{font-family:KBangers;font-weight:400;font-style:normal;src:url(data:font/woff2;base64,${b64('node_modules/@fontsource/bangers/files/bangers-latin-400-normal.woff2')}) format('woff2');}
`;
// orden en que se juntan los archivos dentro de una sola función (importa: cada uno usa lo de arriba)
const core = [
  'util.js', 'data.js',
  'render/assets.js', 'render/weapons-art.js', 'render/library.js', 'audio.js',
  'sim/core.js', 'sim/abilities-basic.js', 'sim/abilities-epic.js', 'sim/abilities-speed.js', 'sim/abilities-chaos.js', 'sim/abilities-tricks.js', 'sim/abilities-blade.js', 'sim/sim.js',
  'render/anim.js', 'render/render.js', 'render/postfx.js', 'prepare.js',
];
const mode = process.argv[2] || 'app';
const appFiles = mode === 'test' ? [...core, '../test/test.js'] : [...core, 'ui/saved.js', 'ui/ui.js', 'ui/export.js', 'ui/main.js'];
// personajes propios (carpeta personajes/): entran al juego como plantillas fijas
const mine = fs.readdirSync(root + 'personajes').filter((f) => f.endsWith('.json')).sort()
  .map((f) => { const d = JSON.parse(r('personajes/' + f)); return Object.assign({}, d.kbsFighter, { reemplaza: d.reemplaza || null, file: f }); });
// cada compilación tiene su número: la página lo compara con version.json para no quedarse con una copia vieja
const BUILD_ID = String(process.env.GITHUB_SHA || Date.now()).slice(0, 12);
let js = `const BUILD_ID = ${JSON.stringify(BUILD_ID)};\nconst MY_CHARACTERS = ${JSON.stringify(mine)};\n` + appFiles.map((f) => `// ---- ${f} ----\n` + r('src/' + f)).join('\n');
if (mode === 'prod') js = js.split('\n').filter((l) => !l.includes('window.__kbs') && !l.includes('window.__lastExport')).join('\n');
const mb = mode === 'test' ? '' : `<script>/*! Mediabunny (MPL-2.0) https://github.com/Vanilagy/mediabunny */\n${r('build/mb.min.js')}</script>`;
const libs = `<script>/*! PixiJS v8 (MIT) https://pixijs.com · pixi-filters v6 (MIT) · Anime.js v5 (MIT) https://animejs.com · Howler.js v2 (MIT) https://howlerjs.com */\n${r('build/libs.min.js')}</script>`;
const css = mode === 'test' ? '' : r('src/ui/style.css');
const body = mode === 'test' ? '<canvas id="stage" width="1080" height="1920"></canvas>' : r('src/ui/body.html');
const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Simulador de peleas de bolas</title>
<meta name="claude:search" content="Simulador de peleas de bolas para hacer videos verticales tipo reel: personajes en círculos se pelean solos en una arena cuadrada con barras de vida, armas que giran y habilidades con estelas, rayos y explosiones. Tiene editor de personajes con imágenes propias, quitar fondo de caras y armas, efectos de brillo, ondas de choque y animaciones de texto, y exportación a MP4 9:16. Parecido a los videos de weapon balls o ball battle.">
<style>${fonts}
${css}</style>
</head>
<body>
${body}
<script>window.KBS_MANIFEST = ${r('assets/manifest.json')};</script>
${libs}
${mb}
<script>
/* Fuentes: Noto Sans y Bangers (SIL Open Font License). */
(function(){'use strict';
${js}
})();
</script>
</body>
</html>`;
fs.mkdirSync(root + 'dist', { recursive: true });
const out = mode === 'test' ? 'dist/test.html' : 'dist/index.html';
fs.writeFileSync(root + out, html);
// las imágenes van como archivos aparte (assets/), al lado de la página
fs.mkdirSync(root + 'dist/assets', { recursive: true });
for (const f of fs.readdirSync(root + 'assets')) if (f.endsWith('.png')) fs.copyFileSync(root + 'assets/' + f, root + 'dist/assets/' + f);
if (mode !== 'test') fs.writeFileSync(root + 'dist/version.json', JSON.stringify({ build: BUILD_ID }));
console.log('wrote', out, (html.length / 1024).toFixed(1) + ' KB');
