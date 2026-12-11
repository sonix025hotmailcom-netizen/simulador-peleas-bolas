// ===================== data.js =====================
const BASE_R = 54;
const BASE_SPEED = 360;
const W = 1080, H = 1920;

const WEAPONS = {
  none:    { label: 'Sin arma' },
  sword:   { label: 'Espada', len: 2.9, grip: 0.14, mode: 'auto', damage: 7, thick: 16, spin: 2.6 },
  katana:  { label: 'Katana', len: 3.1, grip: 0.13, mode: 'auto', damage: 6, thick: 12, spin: 3.0 },
  staff:   { label: 'Bastón mágico', len: 5.0, grip: 0.47, mode: 'aim', damage: 3, thick: 14, spin: 2.2 },
  hammer:  { label: 'Martillo', len: 3.0, grip: 0.16, mode: 'auto', damage: 11, thick: 34, spin: 1.7, knock: 2.2 },
  spear:   { label: 'Lanza', len: 3.6, grip: 0.33, mode: 'auto', damage: 7, thick: 12, spin: 2.3 },
  scythe:  { label: 'Guadaña', len: 3.2, grip: 0.22, mode: 'auto', damage: 8, thick: 30, spin: 2.2 },
  axe:     { label: 'Hacha', len: 2.6, grip: 0.16, mode: 'auto', damage: 8, thick: 28, spin: 2.2, knock: 1.5 },
  dagger:  { label: 'Dagas', len: 2.0, grip: 0.18, mode: 'auto', damage: 4, thick: 12, spin: 4.2 },
  trident: { label: 'Tridente', len: 3.4, grip: 0.35, mode: 'auto', damage: 7, thick: 22, spin: 2.3 },
  wand:    { label: 'Varita', len: 2.0, grip: 0.2, mode: 'aim', damage: 3, thick: 10, spin: 2.0 },
  bow:     { label: 'Arco (dispara flechas)', len: 2.0, grip: 0.04, mode: 'aim', damage: 8, thick: 0, shoot: 1.1, spin: 2.0 },
  shield:  { label: 'Escudo (bloquea)', len: 1.9, grip: 0.04, mode: 'aim', damage: 4, thick: 40, spin: 2.0, block: true },
  flamesword:   { label: 'Espada de fuego', len: 3.3, grip: 0.12, mode: 'auto', damage: 8, thick: 22, spin: 2.6 },
  icesword:     { label: 'Espada de hielo', len: 3.3, grip: 0.12, mode: 'auto', damage: 7, thick: 20, spin: 2.6 },
  thundersword: { label: 'Espada del trueno', len: 3.3, grip: 0.12, mode: 'auto', damage: 7, thick: 24, spin: 3.0 },
  greatsword:   { label: 'Espadón', len: 3.6, grip: 0.12, mode: 'auto', damage: 10, thick: 28, spin: 1.9, knock: 1.6 },
  energysword:  { label: 'Sable de energía (de tu color)', len: 3.4, grip: 0.12, mode: 'auto', damage: 7, thick: 16, spin: 3.2 },
  kunai:        { label: 'Kunai ninja', len: 2.1, grip: 0.16, mode: 'auto', damage: 5, thick: 14, spin: 4.4 },
  battleaxe:    { label: 'Hacha doble', len: 3.5, grip: 0.12, mode: 'auto', damage: 10, thick: 44, spin: 1.8, knock: 1.8 },
  mace:         { label: 'Maza de púas', len: 3.4, grip: 0.12, mode: 'auto', damage: 10, thick: 40, spin: 1.8, knock: 2.0 },
  rapier:       { label: 'Estoque', len: 3.3, grip: 0.12, mode: 'aim', damage: 6, thick: 10, spin: 3.4 },
  crystalstaff: { label: 'Báculo de cristal', len: 4.6, grip: 0.45, mode: 'aim', damage: 3, thick: 16, spin: 2.2 },
  rainbowsword: { label: 'Espada arcoíris', len: 3.3, grip: 0.12, mode: 'auto', damage: 7, thick: 20, spin: 2.8 },
  phoenix:      { label: '★ Espada fénix', len: 3.5, grip: 0.12, mode: 'auto', damage: 9, thick: 30, spin: 2.6, aura: 'fire' },
  glacial:      { label: '★ Hoja glacial', len: 3.5, grip: 0.12, mode: 'auto', damage: 8, thick: 26, spin: 2.6, aura: 'ice' },
  feather:      { label: '★ Espada pluma', len: 3.5, grip: 0.12, mode: 'auto', damage: 7, thick: 30, spin: 3.0, aura: 'wind' },
  voidblade:    { label: '★ Filo del vacío', len: 3.5, grip: 0.12, mode: 'auto', damage: 9, thick: 28, spin: 2.7, aura: 'void' },
  sunblade:     { label: '★ Espada del sol', len: 3.5, grip: 0.12, mode: 'auto', damage: 8, thick: 30, spin: 2.6, aura: 'holy' },
  starblade:    { label: '★ Espada estelar', len: 3.5, grip: 0.12, mode: 'auto', damage: 8, thick: 26, spin: 2.8, aura: 'star' },
  demonblade:   { label: '★ Espada demonio', len: 3.5, grip: 0.12, mode: 'auto', damage: 10, thick: 30, spin: 2.4, aura: 'blood' },
  angelblade:   { label: '★ Espada alada', len: 3.4, grip: 0.12, mode: 'auto', damage: 8, thick: 34, spin: 2.7, aura: 'holy' },
  roseblade:    { label: '★ Espada de rosas', len: 3.4, grip: 0.12, mode: 'auto', damage: 7, thick: 22, spin: 3.0, aura: 'petal' },
  magmaslab:    { label: '★ Cuchilla de magma', len: 3.6, grip: 0.12, mode: 'auto', damage: 11, thick: 44, spin: 1.8, knock: 1.8, aura: 'fire' },
  moonblade:    { label: '★ Cimitarra lunar', len: 3.4, grip: 0.12, mode: 'auto', damage: 8, thick: 32, spin: 2.8, aura: 'moon' },
  wingstaff:    { label: '★ Báculo alado', len: 4.8, grip: 0.45, mode: 'aim', damage: 3, thick: 18, spin: 2.2, aura: 'ice' },
  image:   { label: 'Imagen propia (PNG)', len: 2.8, grip: 0.2, mode: 'auto', damage: 7, thick: 18, spin: 2.4 },
};
const WEAPON_GROW = { none: 'No mejora', damage: '+1 de daño por golpe', spin: 'Gira más rápido con cada golpe', length: 'Se alarga con cada golpe', all: 'Un poco de todo' };
const WEAPON_MODES = { auto: 'Apunta y ataca (como el video)', spin: 'Gira solo', aim: 'Apunta al rival', move: 'Sigue el movimiento', fixed: 'Fijo' };

const ABILITY_TYPES = {
  dash:        { label: 'Embestida', desc: 'Se lanza a toda velocidad contra el rival.', cd: 5, dmg: 30, dmgLabel: 'Daño', melee: true },
  beam:        { label: 'Rayo láser', desc: 'Carga y dispara un rayo que sigue al rival hasta la pared.', cd: 8, dmg: 70, dmgLabel: 'Daño total', dur: 1.0 },
  projectiles: { label: 'Ráfaga', desc: 'Dispara varios proyectiles seguidos.', cd: 6, dmg: 8, dmgLabel: 'Daño por golpe', count: 5, style: 'orb' },
  arrows:      { label: 'Lluvia de flechas', desc: 'Llena la arena de flechas que la cruzan.', cd: 11, dmg: 9, dmgLabel: 'Daño por flecha', count: 22 },
  slash:       { label: 'Corte', desc: 'Se acerca y lanza un corte en media luna.', cd: 5, dmg: 32, dmgLabel: 'Daño', melee: true },
  spin:        { label: 'Torbellino', desc: 'Se vuelve un remolino que persigue y golpea.', cd: 9, dmg: 45, dmgLabel: 'Daño total', dur: 2, melee: true },
  shockwave:   { label: 'Onda expansiva', desc: 'Explota una onda que empuja y daña.', cd: 8, dmg: 28, dmgLabel: 'Daño', melee: true },
  meteor:      { label: 'Meteoro', desc: 'Marca al rival y le cae un meteoro.', cd: 9, dmg: 45, dmgLabel: 'Daño por meteoro', count: 1 },
  shield:      { label: 'Escudo', desc: 'Burbuja que reduce el daño y rebota proyectiles.', cd: 11, dmg: 75, dmgLabel: 'Reducción de daño (%)', dur: 3 },
  heal:        { label: 'Curación', desc: 'Recupera vida poco a poco.', cd: 13, dmg: 70, dmgLabel: 'Vida que cura' },
  freeze:      { label: 'Congelar', desc: 'Dispara hielo que congela al rival.', cd: 10, dmg: 18, dmgLabel: 'Daño', dur: 1.4 },
  blink:       { label: 'Teletransporte', desc: 'Desaparece y ataca por la espalda.', cd: 7, dmg: 28, dmgLabel: 'Daño', melee: true },
  lightning:   { label: 'Relámpago', desc: 'Caen rayos sobre el rival.', cd: 9, dmg: 20, dmgLabel: 'Daño por rayo', count: 3 },
  cone:        { label: 'Llamarada', desc: 'Aliento de fuego en forma de cono.', cd: 9, dmg: 55, dmgLabel: 'Daño total', dur: 1.3, melee: true },
  sniper:      { label: 'Disparo cargado', desc: 'Apunta con un láser rojo y dispara fuerte.', cd: 10, dmg: 60, dmgLabel: 'Daño' },
  orbit:       { label: 'Orbes', desc: 'Orbes que giran alrededor y golpean.', cd: 11, dmg: 10, dmgLabel: 'Daño por golpe', count: 3, dur: 5 },
  drain:       { label: 'Drenaje', desc: 'Le roba vida al rival con un lazo de energía.', cd: 11, dmg: 45, dmgLabel: 'Vida que roba', dur: 2.2, melee: true },
  clones:      { label: 'Ilusiones', desc: 'Copias suyas que se lanzan contra el rival.', cd: 10, dmg: 18, dmgLabel: 'Daño por copia', count: 2, melee: true },
  zone:        { label: 'Zona mágica', desc: 'Círculo que daña y frena a quien esté adentro.', cd: 11, dmg: 50, dmgLabel: 'Daño total', dur: 3 },
  tornado:     { label: 'Tornado', desc: 'Un tornado persigue al rival, lo arrastra y lo va golpeando.', cd: 11, dmg: 55, dmgLabel: 'Daño total', dur: 3.5 },
  blackhole:   { label: 'Agujero negro', desc: 'Abre un agujero negro que chupa al rival y después explota.', cd: 13, dmg: 70, dmgLabel: 'Daño de la explosión', dur: 2.2 },
  dragon:      { label: 'Dragón', desc: 'Lanza un dragón de energía que persigue al rival y explota al morderlo.', cd: 10, dmg: 50, dmgLabel: 'Daño', dur: 3.5 },
  shuriken:    { label: 'Shurikens rebotones', desc: 'Lanza estrellas ninja que rebotan en las paredes (estilo weapon balls).', cd: 6, dmg: 9, dmgLabel: 'Daño por estrella', count: 3, gi: 'shuriken' },
  poison:      { label: 'Nube de veneno', desc: 'Deja una nube tóxica donde está el rival: daño por segundo y lo frena.', cd: 10, dmg: 60, dmgLabel: 'Daño total', dur: 4, gi: 'poison-gas' },
  swordrain:   { label: 'Lluvia de espadas', desc: 'Caen espadas del cielo sobre el rival (usa las espadas pixel de la biblioteca).', cd: 11, dmg: 60, dmgLabel: 'Daño total', count: 8, gi: 'sword-array' },
  boomerang:   { label: 'Bumerán', desc: 'Lanza bumeranes que van, rebotan en las paredes y vuelven a su mano (pegan de ida y de vuelta).', cd: 5, dmg: 14, dmgLabel: 'Daño por golpe', count: 2, gi: 'boomerang' },
  hook:        { label: 'Gancho', desc: 'Lanza una cadena con gancho: si atrapa al rival lo jala hasta él y lo aturde.', cd: 7, dmg: 22, dmgLabel: 'Daño', gi: 'harpoon-chain' },
  mines:       { label: 'Minas', desc: 'Siembra minas en la arena; explotan cuando el rival pasa cerca.', cd: 9, dmg: 28, dmgLabel: 'Daño por mina', count: 4, gi: 'land-mine' },
  timestop:    { label: 'Tiempo detenido', desc: 'Detiene el tiempo: el mundo se pone gris, el rival queda congelado y solo él se mueve.', cd: 16, dmg: 0, dmgLabel: 'Daño extra', dur: 2.5, gi: 'stopwatch' },
  ricochet:    { label: 'Láser rebotón', desc: 'Apunta y dispara un láser que rebota en las paredes (la cantidad = rebotes).', cd: 7, dmg: 40, dmgLabel: 'Daño', count: 3, gi: 'ricochet' },
  swap:        { label: 'Intercambio', desc: 'Cambia de lugar con el rival en un instante y lo deja aturdido.', cd: 8, dmg: 20, dmgLabel: 'Daño', gi: 'body-swapping' },
  bubble:      { label: 'Burbuja trampa', desc: 'Lanza una burbuja: si atrapa al rival lo deja flotando sin poder atacar y luego explota.', cd: 9, dmg: 35, dmgLabel: 'Daño al reventar', dur: 2, gi: 'bubbles' },
  giant:       { label: 'Modo gigante', desc: 'Se hace enorme: pisotón al crecer, pega más fuerte y empuja más.', cd: 15, dmg: 40, dmgLabel: 'Daño del pisotón', dur: 5, gi: 'giant' },
  homing:      { label: 'Ataque teledirigido', desc: 'Se hace bolita, salta y se lanza directo al rival varias veces seguidas con estela de cometa.', cd: 5, dmg: 45, dmgLabel: 'Daño total', count: 3, gi: 'sprint' },
  spindash:    { label: 'Giro supersónico', desc: 'Carga el giro en el lugar y sale disparado como bola rebotando por toda la arena.', cd: 8, dmg: 30, dmgLabel: 'Daño por choque', dur: 1.6, gi: 'spinning-wheel' },
  loop:        { label: 'Vuelta veloz', desc: 'Corre en un círculo enorme alrededor del rival dejando una estela y lo golpea al cerrar la vuelta.', cd: 7, dmg: 40, dmgLabel: 'Daño', gi: 'clockwise-rotation' },
  rush:        { label: 'Golpes supersónicos', desc: 'Pega desde todos los lados a una velocidad que no se ve: una ráfaga de golpes con estelas.', cd: 12, dmg: 60, dmgLabel: 'Daño total', count: 6, gi: 'lightning-trio' },
  whirl:       { label: 'Círculo sónico', desc: 'Corre en un círculo alrededor del rival creando una zona de viento: si el rival queda adentro, lo levanta por el aire y cae con golpe.', cd: 7, dmg: 40, dmgLabel: 'Daño total', gi: 'whirlwind' },
  airkicks:    { label: 'Salto giratorio', desc: 'Se hace bola y salta directo al rival. Si el rival está en el aire (por ejemplo después del Círculo sónico), le hace un combo de golpes en el aire y lo estrella contra el piso.', cd: 9, dmg: 45, dmgLabel: 'Daño total', count: 5, gi: 'high-kick' },
  getsuga:     { label: 'Getsuga Tenshō', desc: 'Levanta el arma, carga y lanza una onda gigante en media luna que atraviesa todo. En Bankai sale negra con borde rojo y pega más.', cd: 6, dmg: 40, dmgLabel: 'Daño' },
  shunpo:      { label: 'Shunpo (paso instantáneo)', desc: 'Desaparece y aparece detrás del rival con un tajo, varias veces seguidas.', cd: 5, dmg: 24, dmgLabel: 'Daño total', count: 2, melee: true },
  mugetsu:     { label: 'Mugetsu (Getsuga final)', desc: 'La pantalla se oscurece y lanza una onda negra enorme. Ideal como definitiva.', cd: 20, dmg: 120, dmgLabel: 'Daño' },
  stormbeam:   { label: 'Zoltraak eléctrico', desc: 'Como el rayo láser, pero eléctrico y en multidisparo: desde el círculo mágico del bastón dispara varios rayos eléctricos seguidos hacia el rival.', cd: 8, dmg: 50, dmgLabel: 'Daño total', count: 5, gi: 'lightning-branches' },
  boltgun:     { label: 'Pistola de rayos', desc: 'Dispara una ráfaga de rayitos uno tras otro, como una pistola.', cd: 6, dmg: 6, dmgLabel: 'Daño por rayito', count: 6, gi: 'lightning-arc' },
  mimic:       { label: 'Cofre mimic', desc: 'Deja un cofre en la arena… si el rival se acerca, ¡es un mimic y lo muerde!', cd: 13, dmg: 32, dmgLabel: 'Daño de la mordida', gi: 'mimic-chest' },
  gravity:     { label: 'Gravedad', desc: 'Durante unos segundos la gravedad aplasta a los rivales contra el piso: cada golpe contra el suelo les quita vida.', cd: 13, dmg: 50, dmgLabel: 'Daño máx. por golpe', dur: 3, gi: 'falling' },
  throwweapon: { label: 'Arma voladora', desc: 'Lanza su propia arma girando: rebota en las paredes, pega fuerte y vuelve a su mano (mientras tanto pelea sin arma).', cd: 7, dmg: 0, dmgLabel: 'Daño (0 = el doble del arma)', gi: 'thrown-daggers' },
  crazy:       { label: 'Bola loca', desc: 'Se vuelve una bola loca: rebota rapidísimo por toda la arena y cada choque pega muy fuerte.', cd: 12, dmg: 0, dmgLabel: '—', dur: 4, gi: 'bouncing-sword' },
  spikewalls:  { label: 'Paredes de pinchos', desc: 'Llena las paredes de pinchos: si el rival las toca, le duele y sale rebotado.', cd: 14, dmg: 14, dmgLabel: 'Daño por pinchazo', dur: 5, gi: 'spiked-wall' },
  shrink:      { label: 'Rayo encogedor', desc: 'Encoge al rival: queda chiquito, con arma más corta y pegando menos por unos segundos.', cd: 12, dmg: 15, dmgLabel: 'Daño', dur: 4, gi: 'ray-gun' },
  stickybomb:  { label: 'Bomba pegajosa', desc: 'Le pega una bomba al rival que hace tic-tac y explota a los 2 segundos.', cd: 9, dmg: 55, dmgLabel: 'Daño de la explosión', gi: 'time-bomb' },
  holy:        { label: 'Pilar de luz', desc: 'Marca el piso del rival y cae un pilar de luz sagrada que daña y cura a quien lo lanza.', cd: 9, dmg: 55, dmgLabel: 'Daño', gi: 'sun-priest' },
};
// armas pixel listas (de la biblioteca) que aparecen directo en "Tipo de arma"
const PIXEL_WEAPONS = {
  316: ['Espada de fuego', 8], 317: ['Espada de hielo', 7], 318: ['Espada del bosque', 7], 319: ['Espada estelar', 8], 320: ['Espada solar', 9], 321: ['Media luna', 7],
  322: ['Espada arcoíris', 8], 323: ['Hoja de cristal', 7], 328: ['Espada del trueno', 8], 330: ['Pluma gigante', 6], 331: ['Daga sombría', 5], 332: ['Hoja carmesí', 8],
  72: ['Espadón de lava', 10], 92: ['Espada de hielo azul', 8], 112: ['Daga dorada', 7], 178: ['Hacha de fuego', 10, 90], 181: ['Hacha violeta', 10, 90], 216: ['Martillo dorado', 12],
  222: ['Maza de púas', 11], 239: ['Tridente dorado', 8], 257: ['Lanza esmeralda', 8], 270: ['Bastón arcano', 4], 273: ['Bastón serpiente', 4], 294: ['Báculo de oro', 4],
};
function pixelWeapon(idx, o = {}) {
  const d = PIXEL_WEAPONS[idx] || ['Arma pixel', 7], staff = idx >= 258 && idx < 316;
  return mkWeapon('image', Object.assign({ lib: d[2] != null ? ['w', +idx, d[2]] : ['w', +idx], name: d[0], damage: d[1], len: staff ? 4.2 : 3.2, grip: staff ? 0.4 : 0.12, mode: staff ? 'aim' : 'spin' }, o));
}
const ARENAS = {
  clasica: 'Clásica (como los videos)', neon: 'Neón (cuadrícula brillante)', lava: 'Volcán (lava)', hielo: 'Hielo (con nieve)',
  pasto: 'Cancha de pasto', espacio: 'Espacio (estrellas)', dojo: 'Dojo (madera)',
};
const PROJ_STYLES = {
  orb: 'Orbe de energía', arrow: 'Flecha', shuriken: 'Estrella ninja', fireball: 'Bola de fuego', knife: 'Cuchillo',
  crescent: 'Cuchilla de viento', windkick: 'Patada de viento (estela larga)', bubble: 'Burbuja', spear: 'Lanza mágica', ice: 'Cristal de hielo',
};
const PASSIVES = {
  none:    { label: 'Ninguna', desc: '' },
  gems:    { label: 'Gemas → transformación', desc: 'Aparecen gemas en la arena; al juntarlas todas se transforma un rato y no recibe daño.' },
  phase2:  { label: 'Segunda vida', desc: 'Al morir revive una vez con otro nombre, más poder y (si querés) el escenario oscuro.' },
  regen:   { label: 'Regeneración', desc: 'Recupera vida todo el tiempo.' },
  vampire: { label: 'Vampiro', desc: 'Se cura con una parte del daño que hace.' },
  thorns:  { label: 'Espinas', desc: 'Devuelve parte del daño de los golpes cuerpo a cuerpo.' },
  rage:    { label: 'Furia', desc: 'Pega más fuerte mientras menos vida le queda.' },
  grow:    { label: 'Crece con cada golpe', desc: 'Cada golpe que da lo hace un poco más grande (hasta 1.7 veces), como en los videos de "weapon balls".' },
  bankai:  { label: 'Bankai (con poca vida)', desc: 'Cuando le queda poca vida se transforma para siempre: el arma se vuelve negra, se mueve y ataca más rápido y pega más fuerte.' },
  speedup: { label: 'Más rápido con cada golpe', desc: 'Cada golpe que da lo acelera un poco (hasta el doble de velocidad).' },
};
const AI_STYLES = { auto: 'Automático', agresivo: 'Agresivo (persigue)', distancia: 'A distancia', aleatorio: 'Rebota libre' };
const EMBLEMS = {
  bolt: 'Rayo', snow: 'Copo', flame: 'Llama', drop: 'Gota', star: 'Estrella', moon: 'Luna', leaf: 'Hoja', skull: 'Calavera',
  crown: 'Corona', heart: 'Corazón', swords: 'Espadas', eye: 'Ojo', shield: 'Escudo', diamond: 'Diamante', paw: 'Huella', note: 'Nota',
};
const GEM_COLORS = ['#2fd36b', '#ff3b4f', '#3d7cff', '#31e0ff', '#b44dff', '#ffd21a', '#f2f2f2'];

function mkAbility(type, o = {}) {
  const d = ABILITY_TYPES[type] || ABILITY_TYPES.dash;
  return Object.assign({
    id: uid(), type, name: '', cd: d.cd, dmg: d.dmg,
    count: d.count || 1, style: d.style || 'orb', dur: d.dur || 1,
    color: '', ult: false, icon: null, bullet: null,
  }, o);
}
function mkPassive(type = 'none', o = {}) {
  return Object.assign({
    type, count: 7, every: 6, dur: 12, name: '', color: '#ffc21a', hp: 700, dark: true, face: null,
    amount: 4, pct: 25, bonus: 80,
  }, o);
}
function mkWeapon(kind = 'none', o = {}) {
  const d = WEAPONS[kind] || WEAPONS.none;
  return Object.assign({
    kind, mode: d.mode || 'spin', len: d.len || 2.8, grip: d.grip != null ? d.grip : 0.2, damage: d.damage || 12,
    spin: d.spin || 2.4, img: null, grow: 'none',
  }, o);
}
function mkFace(o = {}) {
  return Object.assign({ mode: 'emblem', emblem: 'star', emoji: '🔥', image: null, zoom: 1, ox: 0, oy: 0, bg: 'white', cut: false, tol: 40 }, o);
}

const TEMPLATES = [
  {
    key: 'velocista', label: 'Velocidad pura', name: 'Velocista', color: '#1f5fd6', face: { emblem: 'bolt' }, hp: 1080, speed: 1.35, size: 0.95, contact: 4,
    weapon: mkWeapon('none'),
    abilities: [mkAbility('homing', { count: 1, dmg: 30, cd: 4.5, name: 'Ataque giratorio' }), mkAbility('projectiles', { style: 'windkick', count: 6, cd: 7, dmg: 10, color: '#7cc4ff', name: 'Patadas de viento' }),
      mkAbility('whirl', { color: '#4aa3ff' }), mkAbility('airkicks', { color: '#4aa3ff', name: 'Salto giratorio', dmg: 60 })],
    passive: mkPassive('gems', { count: 7, every: 6, dur: 14, name: 'Super Velocista', color: '#ffd93b' }), ai: 'agresivo',
  },
  {
    key: 'infernus', label: 'Demonio', name: 'Infernus', color: '#c0262d', face: { emblem: 'skull' }, hp: 1000, speed: 1.05, size: 1.02, contact: 3,
    weapon: mkWeapon('demonblade', { grow: 'damage' }),
    abilities: [mkAbility('throwweapon'), mkAbility('drain', { color: '#ff4d4d' }), mkAbility('cone', { color: '#ff5a1a', dmg: 40, name: 'Aliento infernal' }), mkAbility('blackhole', { ult: true, name: 'Abismo', color: '#b91c1c' })],
    passive: mkPassive('vampire', { pct: 12 }), ai: 'agresivo',
  },
  {
    key: 'seraph', label: 'Ángel', name: 'Seraph', color: '#e9b949', face: { emblem: 'star' }, hp: 1000, speed: 1, size: 1, contact: 2,
    weapon: mkWeapon('angelblade', { grow: 'length' }),
    abilities: [mkAbility('holy'), mkAbility('shield', { color: '#fff3c4' }), mkAbility('throwweapon'), mkAbility('swordrain', { ult: true, name: 'Juicio Celestial', color: '#ffe27a', count: 10 })],
    passive: mkPassive('regen'), ai: 'auto',
  },
  {
    key: 'rebotin', label: 'Bola loca', name: 'Rebotín', color: '#ff7a1a', face: { emblem: 'bolt' }, hp: 1000, speed: 1.1, size: 0.96, contact: 4,
    weapon: mkWeapon('starblade', { grow: 'spin' }),
    abilities: [mkAbility('spikewalls'), mkAbility('dash', { cd: 4.5 }), mkAbility('throwweapon'), mkAbility('crazy', { ult: true, name: 'Bola Loca', dur: 5 })],
    passive: mkPassive('speedup'), ai: 'agresivo',
  },
  {
    key: 'graviton', label: 'Gravedad', name: 'Gravitón', color: '#6d5bd0', face: { emblem: 'moon' }, hp: 1000, speed: 1, size: 1, contact: 3,
    weapon: mkWeapon('moonblade', { grow: 'damage' }),
    abilities: [mkAbility('shrink'), mkAbility('blink'), mkAbility('projectiles', { style: 'crescent', count: 4, cd: 6, dmg: 8, color: '#b4a7ff' }), mkAbility('gravity', { ult: true, name: 'Colapso Gravitatorio', dur: 3.5 })],
    passive: mkPassive('none'), ai: 'auto',
  },
  {
    key: 'bombi', label: 'Bombas', name: 'Bombi', color: '#e2552b', face: { emblem: 'flame' }, hp: 1050, speed: 0.95, size: 1.04, contact: 3,
    weapon: mkWeapon('magmaslab', { grow: 'damage', damage: 9 }),
    abilities: [mkAbility('stickybomb', { dmg: 45 }), mkAbility('mines', { count: 3 }), mkAbility('throwweapon'), mkAbility('meteor', { ult: true, name: 'Bombardeo', count: 6 })],
    passive: mkPassive('rage', { bonus: 50 }), ai: 'agresivo',
  },
  {
    key: 'rosa', label: 'Rosas', name: 'Rosa', color: '#e11d48', face: { emblem: 'heart' }, hp: 1060, speed: 1.1, size: 0.98, contact: 2,
    weapon: mkWeapon('roseblade', { grow: 'spin' }),
    abilities: [mkAbility('poison', { color: '#22c55e', dmg: 75 }), mkAbility('shrink', { color: '#fb7185' }), mkAbility('boomerang', { count: 3, color: '#fb7185', dmg: 10 }), mkAbility('spikewalls', { ult: true, name: 'Jardín de Espinas', dur: 6, dmg: 18, color: '#16a34a' })],
    passive: mkPassive('regen'), ai: 'auto',
  },
  {
    key: 'chrono', label: 'Tiempo', name: 'Chrono', color: '#36b3c9', face: { emblem: 'eye' }, hp: 1050, speed: 1.1, size: 1, contact: 3,
    weapon: mkWeapon('voidblade', { grow: 'damage' }),
    abilities: [mkAbility('timestop', { ult: true, name: 'Mundo Detenido' }), mkAbility('swap'), mkAbility('projectiles', { style: 'knife', count: 7, cd: 5.5, dmg: 8 }), mkAbility('blink')],
    passive: mkPassive('none'), ai: 'agresivo',
  },
  {
    key: 'prisma', label: 'Láser', name: 'Prisma', color: '#ff3ea5', face: { emblem: 'diamond' }, hp: 980, speed: 1, size: 1, contact: 2,
    weapon: mkWeapon('rainbowsword'),
    abilities: [mkAbility('ricochet', { count: 2, dmg: 28, cd: 8 }), mkAbility('mines', { count: 3, color: '#ff7ac4' }), mkAbility('orbit'), mkAbility('ricochet', { ult: true, name: 'Prisma Infinito', count: 6, dmg: 55 })],
    passive: mkPassive('none'), ai: 'distancia',
  },
  {
    key: 'ancla', label: 'Gancho', name: 'Ancla', color: '#2f6fd6', face: { emblem: 'skull' }, hp: 1050, speed: 1.05, size: 1.02, contact: 3,
    weapon: mkWeapon('battleaxe'),
    abilities: [mkAbility('hook'), mkAbility('boomerang', { count: 2 }), mkAbility('mines'), mkAbility('spin')],
    passive: mkPassive('speedup'), ai: 'agresivo',
  },
  {
    key: 'burbuja', label: 'Burbujas', name: 'Burbuja', color: '#4fc3ff', face: { emblem: 'drop' }, hp: 1000, speed: 1, size: 0.98, contact: 2,
    weapon: mkWeapon('wand'),
    abilities: [mkAbility('bubble'), mkAbility('projectiles', { style: 'bubble', count: 6, cd: 6, dmg: 7 }), mkAbility('heal', { cd: 14 }), mkAbility('boomerang', { count: 3, color: '#9fe4ff', dmg: 10 })],
    passive: mkPassive('regen', { amount: 3 }), ai: 'distancia',
  },
  {
    key: 'titan', label: 'Gigante', name: 'Titán', color: '#8a5a3c', face: { emblem: 'crown' }, hp: 1100, speed: 0.95, size: 1.05, contact: 5,
    weapon: mkWeapon('mace', { grow: 'damage', damage: 8 }),
    abilities: [mkAbility('giant', { ult: true, name: 'Titán Colosal' }), mkAbility('shockwave'), mkAbility('hook', { color: '#c9a37a' }), mkAbility('dash', { cd: 5 })],
    passive: mkPassive('grow'), ai: 'agresivo',
  },
  {
    key: 'ninja', label: 'Ninja', name: 'Kage', color: '#3b3f58', face: { emblem: 'star' }, hp: 1000, speed: 1.25, size: 0.95, contact: 3,
    weapon: mkWeapon('kunai', { grow: 'spin', damage: 7, len: 2.4 }),
    abilities: [mkAbility('shuriken', { count: 5, dmg: 11, cd: 5, color: '#c9d2e3' }), mkAbility('blink'), mkAbility('slash', { cd: 5 }), mkAbility('clones', { count: 2, cd: 11, dmg: 16 })],
    passive: mkPassive('none'), ai: 'agresivo',
  },
  {
    key: 'toxina', label: 'Veneno', name: 'Toxina', color: '#62c22f', face: { emblem: 'skull' }, hp: 1000, speed: 0.95, size: 1, contact: 2,
    weapon: mkWeapon('crystalstaff'),
    abilities: [mkAbility('poison'), mkAbility('projectiles', { count: 5, cd: 6, dmg: 7, bullet: 15 }), mkAbility('cone', { color: '#7fe02f', dmg: 40, name: 'Aliento ácido' }), mkAbility('zone', { color: '#8be04a' })],
    passive: mkPassive('none'), ai: 'distancia',
  },
  {
    key: 'paladin', label: 'Paladín', name: 'Áurea', color: '#f2b52c', face: { emblem: 'shield' }, hp: 1080, speed: 0.9, size: 1.08, contact: 4,
    weapon: mkWeapon('sunblade', { grow: 'damage', damage: 7 }),
    abilities: [mkAbility('holy'), mkAbility('heal', { cd: 15 }), mkAbility('shield'), mkAbility('shockwave', { color: '#ffe27a' })],
    passive: mkPassive('none'), ai: 'agresivo',
  },
  {
    key: 'cefiro', label: 'Viento', name: 'Céfiro', color: '#38c9a2', face: { emblem: 'leaf' }, hp: 1050, speed: 1.2, size: 1, contact: 3,
    weapon: mkWeapon('feather', { grow: 'length' }),
    abilities: [mkAbility('tornado', { ult: true, name: 'Huracán', dmg: 80 }), mkAbility('dash', { cd: 5 }), mkAbility('projectiles', { style: 'crescent', count: 4, cd: 6, dmg: 8 }), mkAbility('blink')],
    passive: mkPassive('regen'), ai: 'auto',
  },
  {
    key: 'nova', label: 'Cósmica', name: 'Nova', color: '#7b4dff', face: { emblem: 'moon' }, hp: 1000, speed: 0.95, size: 1, contact: 2,
    weapon: mkWeapon('crystalstaff'),
    abilities: [mkAbility('blackhole', { ult: true, name: 'Colapso Estelar' }), mkAbility('beam', { color: '#b18cff', cd: 8, dmg: 45 }), mkAbility('orbit'), mkAbility('lightning', { color: '#d0a8ff' })],
    passive: mkPassive('phase2', { name: 'Nova Oscura', color: '#3a1d8f', dark: true }), ai: 'distancia',
  },
  {
    key: 'dragona', label: 'Dragón', name: 'Ignia', color: '#ff4d6d', face: { emblem: 'flame' }, hp: 1000, speed: 1.05, size: 1.02, contact: 3,
    weapon: mkWeapon('phoenix', { grow: 'damage' }),
    abilities: [mkAbility('dragon', { ult: true, name: 'Furia del Dragón' }), mkAbility('cone', { color: '#ff5a1a', dmg: 45 }), mkAbility('meteor'), mkAbility('dash', { cd: 5 })],
    passive: mkPassive('rage', { bonus: 60 }), ai: 'agresivo',
  },
  {
    key: 'cristal', label: 'Cristal', name: 'Glacia', color: '#6fd6ff', face: { emblem: 'diamond' }, hp: 1000, speed: 1, size: 1, contact: 3,
    weapon: mkWeapon('glacial', { grow: 'all' }),
    abilities: [mkAbility('swordrain', { ult: true, name: 'Lluvia de Cristal', color: '#9fe8ff' }), mkAbility('freeze'), mkAbility('shield', { color: '#bff3ff' }), mkAbility('spin')],
    passive: mkPassive('regen'), ai: 'auto',
  },
  {
    key: 'voltio', label: 'Trueno', name: 'Voltio', color: '#ffc21a', face: { emblem: 'bolt' }, hp: 980, speed: 1.15, size: 1, contact: 3,
    weapon: mkWeapon('thundersword', { grow: 'spin' }),
    abilities: [mkAbility('lightning', { color: '#ffe066', count: 4 }), mkAbility('shuriken', { count: 3, color: '#ffe066', bullet: 101 }), mkAbility('dash', { cd: 4.5 }), mkAbility('beam', { color: '#fff07a', ult: true, name: 'Rayo Final' })],
    passive: mkPassive('gems', { count: 6, every: 5, dur: 10, name: 'Voltio Supremo', color: '#ffffff' }), ai: 'agresivo',
  },
  {
    key: 'tirador', label: 'Pistolero', name: 'Bala', color: '#c98b4a', face: { emblem: 'eye' }, hp: 950, speed: 1, size: 0.98, contact: 2,
    weapon: mkWeapon('bow'),
    abilities: [mkAbility('projectiles', { count: 8, cd: 5, dmg: 5, bullet: 141 }), mkAbility('sniper'), mkAbility('arrows'), mkAbility('blink')],
    passive: mkPassive('none'), ai: 'distancia',
  },
  {
    key: 'rayo', label: 'Velocista', name: 'Rayo', color: '#2476f3', face: { emblem: 'bolt' }, hp: 1000, speed: 1.15, size: 1, contact: 3,
    weapon: mkWeapon('none'),
    abilities: [mkAbility('dash', { cd: 4.5, dmg: 32 }), mkAbility('spin', { cd: 9, dmg: 45 }),
      mkAbility('projectiles', { style: 'crescent', count: 4, cd: 6, dmg: 8 }), mkAbility('clones', { count: 2, cd: 10, dmg: 18 })],
    passive: mkPassive('gems', { count: 7, every: 4, dur: 12, name: 'Rayo Dorado', color: '#ffc21a' }), ai: 'auto',
  },
  {
    key: 'escarcha', label: 'Maga', name: 'Escarcha', color: '#d4d3e6', face: { emblem: 'snow' }, hp: 1000, speed: 0.95, size: 1, contact: 2,
    weapon: mkWeapon('staff'),
    abilities: [mkAbility('beam', { color: '#5fd2ff', cd: 8, dmg: 50, name: 'Zoltraak' }), mkAbility('stormbeam', { color: '#b07cff', dmg: 45, count: 5 }),
      mkAbility('freeze', { color: '#7fdcff', dmg: 18 }), mkAbility('cone', { color: '#ff4d1a', dmg: 50 }), mkAbility('mimic')],
    passive: mkPassive('none'), ai: 'distancia',
  },
  {
    key: 'kaito', label: 'Espadachín', name: 'Kaito', color: '#e0444f', face: { emblem: 'swords' }, hp: 1000, speed: 1.05, size: 1, contact: 3,
    weapon: mkWeapon('katana'),
    abilities: [mkAbility('slash', { cd: 4.5 }), mkAbility('blink'), mkAbility('shockwave')],
    passive: mkPassive('rage', { bonus: 70 }), ai: 'agresivo',
  },
  {
    key: 'brasa', label: 'Fuego', name: 'Brasa', color: '#ff7a1a', face: { emblem: 'flame' }, hp: 1000, speed: 1, size: 1, contact: 3,
    weapon: mkWeapon('wand'),
    abilities: [mkAbility('meteor', { count: 3, dmg: 24 }), mkAbility('cone', { color: '#ff5a1f' }),
      mkAbility('projectiles', { style: 'fireball', count: 3, dmg: 12 }), mkAbility('shield', { color: '#ffb02e' })],
    passive: mkPassive('regen', { amount: 2 }), ai: 'auto',
  },
  {
    key: 'ondina', label: 'Guerrera del agua', name: 'Ondina', color: '#22c7d6', face: { emblem: 'drop' }, hp: 850, speed: 1, size: 1, contact: 3,
    weapon: mkWeapon('spear'),
    abilities: [mkAbility('arrows', { count: 22, color: '#2fb8ff' }), mkAbility('projectiles', { style: 'spear', count: 3, dmg: 11 }), mkAbility('zone', { color: '#ff4fa3' })],
    passive: mkPassive('phase2', { name: 'Ondina Inmortal', hp: 500, dark: true, color: '#3ff0f6' }), ai: 'auto',
  },
  {
    key: 'titan', label: 'Tanque', name: 'Titán', color: '#6b7a46', face: { emblem: 'shield' }, hp: 1300, speed: 0.85, size: 1.22, contact: 5,
    weapon: mkWeapon('hammer'),
    abilities: [mkAbility('shockwave', { dmg: 32 }), mkAbility('shield', { color: '#9fd45a' }), mkAbility('dash', { dmg: 34 })],
    passive: mkPassive('thorns', { pct: 25 }), ai: 'agresivo',
  },
  {
    key: 'sombra', label: 'Ninja', name: 'Sombra', color: '#6b46c1', face: { emblem: 'moon' }, hp: 950, speed: 1.12, size: 0.95, contact: 3,
    weapon: mkWeapon('dagger'),
    abilities: [mkAbility('clones', { count: 3 }), mkAbility('blink'), mkAbility('projectiles', { style: 'shuriken', count: 4, dmg: 8 }), mkAbility('drain', { color: '#e0306a' })],
    passive: mkPassive('vampire', { pct: 15 }), ai: 'agresivo',
  },
  {
    key: 'lia', label: 'Arquera', name: 'Lía', color: '#2fb36b', face: { emblem: 'leaf' }, hp: 950, speed: 1.05, size: 1, contact: 2,
    weapon: mkWeapon('bow'),
    abilities: [mkAbility('sniper'), mkAbility('arrows', { count: 18, color: '#2fb36b' }), mkAbility('heal', { color: '#3ddc84' })],
    passive: mkPassive('none'), ai: 'distancia',
  },
];
// tus personajes (carpeta personajes/ del repo) reemplazan la plantilla indicada o se agregan al inicio
(typeof MY_CHARACTERS !== 'undefined' ? MY_CHARACTERS : []).forEach((c) => {
  const t = Object.assign({}, c, { key: c.reemplaza || ('mio-' + c.name), label: 'Tu personaje', mine: true });
  const k = TEMPLATES.findIndex((x) => x.key === c.reemplaza);
  if (k >= 0) TEMPLATES.splice(k, 1);
  TEMPLATES.splice(TEMPLATES.filter((x) => x.mine).length, 0, t); // van primero en la lista
});

function fighterFromTemplate(t) {
  const fc = {
    id: uid(), name: t.name, color: t.color, team: 0, ai: t.ai || 'auto',
    face: mkFace(t.face || {}), hp: t.hp || 1000, speed: t.speed || 1, size: t.size || 1, contact: t.contact != null ? t.contact : 6,
    weapon: deepClone(t.weapon || mkWeapon('none')),
    abilities: (t.abilities || []).map((a) => Object.assign(deepClone(a), { id: uid() })),
    passive: deepClone(t.passive || mkPassive('none')),
  };
  return fc;
}

function defaultSettings() {
  return {
    seed: '',
    countdown: true, fightText: 'FIGHT', winText: '{name} WIN!',
    pickups: true, pickupEvery: 16, pickupHeal: 60,
    suddenDeath: 110, damageNumbers: false, shake: true, hitStop: true,
    theme: 'light', iconShape: 'auto', ultBanner: true,
    watermark: 'CREATED BY KENDALL',
    quality: '1080', fps: 60, sfx: true, sfxVol: 0.8, musicVol: 0.7, musicStart: 0,
    previewSpeed: 1,
    webgl: true, bloom: true, bloomAmt: 1, screenFx: true, squash: true, arena: 'clasica', ultFx: true, pixelFx: true, hud: 'clasica', ultRate: 'normal',
  };
}
function defaultConfig() {
  return {
    version: 1,
    fighters: [fighterFromTemplate(TEMPLATES[0]), fighterFromTemplate(TEMPLATES[1])],
    settings: defaultSettings(),
  };
}

// Fill missing fields (configs imported from older versions / by hand)
function normalizeConfig(cfg) {
  const out = { version: 1, fighters: [], settings: Object.assign(defaultSettings(), (cfg && cfg.settings) || {}) };
  const list = (cfg && Array.isArray(cfg.fighters)) ? cfg.fighters : [];
  for (const f of list.slice(0, 8)) {
    const fc = {
      id: f.id || uid(), name: String(f.name || 'Peleador').slice(0, 24), color: f.color || '#888888', team: f.team | 0,
      ai: AI_STYLES[f.ai] ? f.ai : 'auto', face: mkFace(f.face || {}),
      hp: clamp(+f.hp || 1000, 50, 99999), speed: clamp(+f.speed || 1, 0.3, 2.5), size: clamp(+f.size || 1, 0.6, 1.6),
      contact: clamp(f.contact != null ? +f.contact : 6, 0, 500),
      weapon: Object.assign(mkWeapon((f.weapon && f.weapon.kind) || 'none'), f.weapon || {}),
      abilities: (Array.isArray(f.abilities) ? f.abilities : []).slice(0, 6).filter((a) => ABILITY_TYPES[a.type]).map((a) => Object.assign(mkAbility(a.type), a, { id: a.id || uid() })),
      passive: Object.assign(mkPassive((f.passive && f.passive.type) || 'none'), f.passive || {}),
    };
    if (f.keep) { fc.keep = true; if (f.keepName) fc.keepName = String(f.keepName).slice(0, 24); } // se guarda solo en Mis peleadores
    if (!WEAPONS[fc.weapon.kind]) fc.weapon = mkWeapon('none');
    if (!PASSIVES[fc.passive.type]) fc.passive = mkPassive('none');
    out.fighters.push(fc);
  }
  if (!out.fighters.length && !(cfg && Array.isArray(cfg.fighters))) return defaultConfig();
  return out;
}
