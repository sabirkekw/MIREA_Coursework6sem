"""Build the planetarium marker and ARToolKit pattern (Pillow, no network).

The inner square occupies half of the black square; retain the white margin.
Pattern layout: four counterclockwise rotations, B/G/R planes of 16 × 16.
Format reference: AR.js three.js/examples/marker-training/threex-arpatternfile.js.
"""
from pathlib import Path
from math import sin, cos, pi
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
inner = Image.new('RGB', (800, 800), 'white')
d = ImageDraw.Draw(inner)
# A planet with a tilted ring and an offset star: no text, no rotational symmetry.
d.ellipse((220, 270, 580, 630), fill='black')
def ring_mask(width):
    mask = Image.new('L', inner.size)
    brush = ImageDraw.Draw(mask)
    for delta, fill in ((width/2, 255), (-width/2, 0)):
        points = []
        for i in range(360):
            t = i*pi/180
            x, y = (335+delta)*cos(t), (95+delta)*sin(t)
            a = -.38
            points.append((400+x*cos(a)-y*sin(a), 450+x*sin(a)+y*cos(a)))
        brush.polygon(points, fill=fill)
    return mask
inner.paste('white', (0, 0, 800, 800), ring_mask(82))
inner.paste('black', (0, 0, 800, 800), ring_mask(42))
d = ImageDraw.Draw(inner)
d.polygon([(625,65),(648,132),(715,155),(648,178),
           (625,245),(602,178),(535,155),(602,132)], fill='black')
marker = Image.new('RGB', (1000, 1000), 'white')
ImageDraw.Draw(marker).rectangle((100, 100, 899, 899), fill='black')
marker.paste(inner.resize((400, 400), Image.Resampling.LANCZOS), (300, 300))
marker.save(ROOT / 'assets/asterion-marker.png')
orientations = []
for angle in (0, 90, 180, 270):
    pixels = inner.rotate(angle).resize((16, 16), Image.Resampling.BOX)
    lines = []
    for channel in (2, 1, 0):
        for y in range(16):
            lines.append(' '.join(f'{pixels.getpixel((x, y))[channel]:3d}' for x in range(16)))
    orientations.append('\n'.join(lines) + '\n')
(ROOT / 'assets/asterion.patt').write_text('\n'.join(orientations))
print('Created assets/asterion-marker.png and assets/asterion.patt')
