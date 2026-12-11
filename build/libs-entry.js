// Librerías que usa el simulador (se incrustan en el HTML final):
// PixiJS v8 + pixi-filters (WebGL: brillo, ondas de choque, zoom blur, RGB split),
// Anime.js v5 (animaciones de textos, HUD e interfaz) y Howler.js (sonido).
// sin eval(): la página de Claude no permite 'unsafe-eval', así que Pixi usa su versión segura
import 'pixi.js/unsafe-eval';
import { autoDetectRenderer, Container, Sprite, Texture, CanvasSource, Rectangle, Filter, GlProgram, defaultFilterVert, ColorMatrixFilter } from 'pixi.js';
import { KawaseBlurFilter } from 'pixi-filters/kawase-blur';
import { ShockwaveFilter } from 'pixi-filters/shockwave';
import { ZoomBlurFilter } from 'pixi-filters/zoom-blur';
import { RGBSplitFilter } from 'pixi-filters/rgb-split';
import { AdjustmentFilter } from 'pixi-filters/adjustment';
import { createTimeline, animate, stagger, eases, spring, utils, engine } from 'animejs';
import { Howl, Howler } from 'howler';
window.LIBS = {
  PIXI: { autoDetectRenderer, Container, Sprite, Texture, CanvasSource, Rectangle, Filter, GlProgram, defaultFilterVert, ColorMatrixFilter },
  F: { KawaseBlurFilter, ShockwaveFilter, ZoomBlurFilter, RGBSplitFilter, AdjustmentFilter },
  A: { createTimeline, animate, stagger, eases, spring, utils, engine },
  Howl, Howler,
};
