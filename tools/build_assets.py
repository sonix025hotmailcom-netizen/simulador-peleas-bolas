# Arma las hojas (atlas) que usa la página a partir de los paquetes que subió Kendall.
import os, re, json, glob, hashlib, colorsys
import numpy as np
from PIL import Image
# Los paquetes originales (zips/rar de itch.io, OpenGameArt, game-icons) NO van en el repo:
# descomprimilos en raw/ (o poné la ruta en KBS_RAW). Este script arma assets/ a partir de ellos.
_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.environ.get('KBS_RAW', os.path.join(_ROOT, 'raw')); UP = os.environ.get('KBS_UPLOADS', os.path.join(RAW, 'uploads')); OUT = os.path.join(_ROOT, 'assets')
man = {}
def save(im, name, colors=None):
    p = os.path.join(OUT, name)
    if colors: im = im.quantize(colors=colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    im.save(p, optimize=True); return os.path.getsize(p)

# ---------- armas (hojas de 32px) ----------
src = [('Espadas', '94b84b3a'), ('Dagas', '7ceae593'), ('Hachas', 'd1bcd17b'), ('Mazas y martillos', '1ce130fd'), ('Lanzas', '647c1a92'),
       ('Bastones mágicos', 'c02c0422'), ('Legendarias', 'bf291204'), ('Más armas', '9b592497'), ('Espadas de colores', '2ae6dd32')]
seen = set(); cells = []; cats = []
for cat, h in src:
    im = Image.open(f'{UP}/{h}-image.png').convert('RGBA'); W, H = im.size; start = len(cells)
    for y in range(0, H, 32):
        for x in range(0, W, 32):
            c = im.crop((x, y, x + 32, y + 32)); a = np.array(c)
            if (a[:, :, 3] > 0).sum() < 20: continue
            k = hashlib.md5(a.tobytes()).hexdigest()
            if k in seen: continue
            seen.add(k); cells.append(c)
    cats.append({'name': cat, 'start': start, 'count': len(cells) - start, 'atlas': 'w'})
cols = 40; rows = (len(cells) + cols - 1) // cols
at = Image.new('RGBA', (cols * 32, rows * 32), (0, 0, 0, 0))
for i, c in enumerate(cells): at.paste(c, ((i % cols) * 32, (i // cols) * 32))
print('weapons', len(cells), save(at, 'weapons.png'))
# ---------- objetos 16px (paquete items) ----------
fs = sorted(glob.glob(f'{RAW}/items/*.png'), key=lambda f: int(re.findall(r'(\d+)\.png', f)[0]))
fs += sorted(glob.glob(f'{RAW}/items_outdated/*.png'), key=lambda f: int(re.findall(r'(\d+)\.png', f)[0]))
cols2 = 50; rows2 = (len(fs) + cols2 - 1) // cols2
at2 = Image.new('RGBA', (cols2 * 16, rows2 * 16), (0, 0, 0, 0))
for i, f in enumerate(fs): at2.paste(Image.open(f).convert('RGBA'), ((i % cols2) * 16, (i // cols2) * 16))
print('items', len(fs), save(at2, 'items.png'))
man['weapons'] = {'w': {'file': 'weapons.png', 'cell': 32, 'cols': cols, 'n': len(cells)}, 'i': {'file': 'items.png', 'cell': 16, 'cols': cols2, 'n': len(fs)},
                  'cats': cats + [{'name': 'Armas pixel chicas', 'start': 0, 'count': 200, 'atlas': 'i'}, {'name': 'Objetos locos', 'start': 200, 'count': len(fs) - 200, 'atlas': 'i'}]}

# ---------- íconos game-icons.net (siluetas, CC BY 3.0) ----------
gi = sorted(glob.glob(f'{RAW}/game-icons.net.png/icons/000000/transparent/1x1/*/*.png'))
C = 48; cols3 = 64; rows3 = (len(gi) + cols3 - 1) // cols3
at3 = Image.new('L', (cols3 * C, rows3 * C), 0); names = []; authors = []; amap = {}
for i, f in enumerate(gi):
    im = Image.open(f).convert('RGBA').resize((C, C), Image.LANCZOS)
    a = im.getchannel('A').point(lambda v: (v // 16) * 17)  # 16 niveles: pesa mucho menos
    at3.paste(a, ((i % cols3) * C, (i // cols3) * C))
    au = f.split('/')[-2]; amap.setdefault(au, len(amap))
    names.append(os.path.basename(f)[:-4]); authors.append(amap[au])
print('game-icons', len(gi), save(at3, 'icons_gi.png'))
man['gi'] = {'file': 'icons_gi.png', 'cell': C, 'cols': cols3, 'names': names, 'authors': list(amap.keys()), 'a': authors}
# ---------- íconos pixel: Raven Fantasy (16px) y VerArc ----------
rv = Image.open(f'{RAW}/Free_-_Raven_Fantasy_Icons/Free - Raven Fantasy Icons/Full Spritesheet/16x16.png').convert('RGBA')
arr = np.array(rv); n = 0; keep = []
for r in range(rv.height // 16):
    for c in range(rv.width // 16):
        if (arr[r * 16:(r + 1) * 16, c * 16:(c + 1) * 16, 3] > 0).sum() > 6: keep.append((c, r))
at4 = Image.new('RGBA', (32 * 16, ((len(keep) + 31) // 32) * 16), (0, 0, 0, 0))
for i, (c, r) in enumerate(keep): at4.paste(rv.crop((c * 16, r * 16, c * 16 + 16, r * 16 + 16)), ((i % 32) * 16, (i // 32) * 16))
print('raven', len(keep), save(at4, 'icons_raven.png'))
va = sorted(glob.glob(f'{RAW}/VerArc_Stash_Basic_Skills_and_Buffs/*/*.png'))
at5 = Image.new('RGBA', (16 * 16, ((len(va) + 15) // 16) * 16), (0, 0, 0, 0))
for i, f in enumerate(va): at5.paste(Image.open(f).convert('RGBA'), ((i % 16) * 16, (i // 16) * 16))
print('verarc', len(va), save(at5, 'icons_verarc.png'))
man['raven'] = {'file': 'icons_raven.png', 'cell': 16, 'cols': 32, 'n': len(keep)}
man['verarc'] = {'file': 'icons_verarc.png', 'cell': 16, 'cols': 16, 'n': len(va), 'names': [os.path.basename(f)[:-4].replace('_', ' ') for f in va]}

# ---------- efectos animados (64px por cuadro, 9 colores por hoja) ----------
FX = {  # nombre: (archivo, tamaño en el video, cuadros por segundo)
  'spark': (230, 150, 30), 'slash': (437, 190, 30), 'burst': (485, 230, 28), 'star': (324, 230, 26), 'boom': (286, 330, 24), 'boom2': (476, 360, 22),
  'ring': (187, 300, 26), 'bolt': (196, 360, 26), 'sun': (293, 260, 24), 'magic': (3, 420, 22), 'rays': (652, 520, 22), 'atom': (720, 360, 22),
  'heal': (71, 240, 20), 'swirl': (13, 220, 24), 'shield': (475, 300, 22), 'ko': (662, 460, 22), 'spike': (529, 260, 24), 'rune': (703, 380, 20),
}
allfx = {int(re.findall(r'(\d+)\.png', f)[0]): f for f in glob.glob(f'{RAW}/Effect_and_FX_Pixel_All_Free/Free/*/*.png')}
man['fx'] = {}
tot = 0
for nm, (fid, size, fps) in FX.items():
    im = Image.open(allfx[fid]).convert('RGBA'); nf, nr = im.width // 64, im.height // 64
    a = np.array(im).astype(np.float32) / 255
    hues = []
    for r in range(nr):
        blk = a[r * 64:(r + 1) * 64]; m = blk[:, :, 3] > 0.3
        rgb = blk[:, :, :3][m].mean(0) if m.any() else np.array([1, 1, 1])
        hh, ss, vv = colorsys.rgb_to_hsv(*rgb); hues.append([round(float(hh), 3), round(float(ss), 3)])
    sz = save(im, f'fx_{nm}.png', colors=255); tot += sz
    man['fx'][nm] = {'file': f'fx_{nm}.png', 'frames': nf, 'rows': nr, 'size': size, 'fps': fps, 'hues': hues}
print('fx total', tot)
# humo blanco (filas de 64px)
sm = Image.open(f'{RAW}/Free_Smoke_Fx_Pixel_2/Free Smoke Fx  Pixel 07.png').convert('RGBA'); print('smoke07', sm.size)
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), separators=(',', ':'))
print('manifest', os.path.getsize(os.path.join(OUT, 'manifest.json')))

# ---------- más efectos: paquete RPG (9 colores) y sagrados (1 color) ----------
RPG = {'wind': (1251, 300, 22), 'spiral': (1575, 320, 22), 'cloud': (975, 300, 18), 'flower': (1584, 340, 22), 'bigboom': (837, 420, 20),
       'shuri': (1166, 170, 30), 'claw': (946, 230, 28), 'vortex': (1712, 380, 20), 'crit': (1227, 260, 26), 'branch': (1518, 330, 24), 'impact': (766, 220, 26)}
allr = {int(re.findall(r'(\d+)\.png', f)[0]): f for f in glob.glob(f'{RAW}/rpgfx/Free/*/*.png')}
for nm, (fid, size, fps) in RPG.items():
    im = Image.open(allr[fid]).convert('RGBA'); nf, nr = im.width // 64, im.height // 64
    a = np.array(im).astype(np.float32) / 255; hues = []
    for r in range(nr):
        blk = a[r * 64:(r + 1) * 64]; m = blk[:, :, 3] > 0.3
        rgb = blk[:, :, :3][m].mean(0) if m.any() else np.array([1, 1, 1])
        hh, ss, vv = colorsys.rgb_to_hsv(*rgb); hues.append([round(float(hh), 3), round(float(ss), 3)])
    save(im, f'fx_{nm}.png', colors=255)
    man['fx'][nm] = {'file': f'fx_{nm}.png', 'frames': nf, 'rows': nr, 'size': size, 'fps': fps, 'hues': hues}
HOLY = [('holy00', '00.png', 0, 260), ('holy01', '00.png', 1, 260), ('holy02', '00.png', 2, 300)] + [(f'holy1{r}', '01.png', r, 300) for r in range(9)]
for nm, fn, row, size in HOLY:
    im = Image.open(f'{RAW}/holy/{fn}').convert('RGBA').crop((0, row * 64, Image.open(f'{RAW}/holy/{fn}').width, row * 64 + 64))
    a = np.array(im)[:, :, 3].reshape(64, -1, 64).sum(axis=(0, 2)); nf = int(np.nonzero(a)[0].max()) + 1
    im = im.crop((0, 0, nf * 64, 64)); save(im, f'fx_{nm}.png')
    man['fx'][nm] = {'file': f'fx_{nm}.png', 'frames': nf, 'rows': 1, 'size': size, 'fps': 22, 'hues': [[0, 0]]}
# ---------- balas animadas 24x24 (8 cuadros cada una) ----------
anims = []
for f in sorted(glob.glob(f'{RAW}/bullets500/*/*.png')):
    im = Image.open(f).convert('RGBA'); a = np.array(im)[:, :, 3]
    for r in range(im.height // 24):
        for g in range(im.width // 192):
            if (a[r * 24:(r + 1) * 24, g * 192:(g + 1) * 192] > 0).sum() > 20: anims.append(im.crop((g * 192, r * 24, g * 192 + 192, r * 24 + 24)))
per = 8; bat = Image.new('RGBA', (per * 192, ((len(anims) + per - 1) // per) * 24), (0, 0, 0, 0))
for i, s_ in enumerate(anims): bat.paste(s_, ((i % per) * 192, (i // per) * 24))
print('bullets', len(anims), save(bat, 'bullets.png', colors=255))
# mini atlas con el primer cuadro de cada bala (para el selector)
thumbs = Image.new('RGBA', (40 * 24, ((len(anims) + 39) // 40) * 24), (0, 0, 0, 0))
for i, s_ in enumerate(anims): thumbs.paste(s_.crop((72, 0, 96, 24)), ((i % 40) * 24, (i // 40) * 24))
save(thumbs, 'bullets_thumbs.png', colors=255)
man['bullets'] = {'file': 'bullets.png', 'thumbs': 'bullets_thumbs.png', 'n': len(anims), 'per': per, 'cell': 24, 'frames': 8, 'tcols': 40}
# ---------- barras de vida pixel (Pixel UI pack) ----------
ui = Image.open(f'{RAW}/Pixel_UI_pack_3/06.png').convert('RGBA')
bars = Image.new('RGBA', (42, 6 * 7), (0, 0, 0, 0)); names = ['cyan', 'green', 'gray', 'red', 'purple', 'maroon']
for k, y in enumerate([21, 37, 53, 69, 85, 101]): bars.paste(ui.crop((3, y, 45, y + 7)), (0, k * 7))
save(bars, 'ui_bars.png')
man['uibars'] = {'file': 'ui_bars.png', 'w': 42, 'h': 7, 'names': names, 'hues': [[0.53, 0.8], [0.3, 0.7], [0.62, 0.15], [0.98, 0.6], [0.83, 0.5], [0.96, 0.45]], 'cap': 7}
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), separators=(',', ':'))
print('manifest2', os.path.getsize(os.path.join(OUT, 'manifest.json')))
