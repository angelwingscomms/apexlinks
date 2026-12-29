# Writes core/src/icons.rs: every lucide icon the site imports, as plain lines and curves.
# run: python3 tools/icons.py   (needs fonttools)
import re, json, pathlib
from fontTools.svgLib.path import parse_path
from fontTools.pens.recordingPen import RecordingPen

here = pathlib.Path(__file__).parent
src = here / '../../src'
lib = here / '../../node_modules/@lucide/svelte/dist/icons'
names = {'chevron-left', 'phone', 'video', 'camera', 'mic-off', 'video-off', 'phone-off', 'arrow-left', 'ellipsis-vertical'}
for f in [*src.rglob('*.svelte'), *src.rglob('*.ts')]:
    for m in re.findall(r"import \{([^}]*)\} from '@lucide/svelte'", f.read_text()):
        for n in m.split(','):
            n = n.split(' as ')[0].strip()
            if n: names.add(re.sub(r'(?<=[a-z0-9])(?=[A-Z])|(?<=[a-z])(?=[0-9])', '-', n).lower())

def d(tag, a):
    g = lambda k: float(a.get(k, 0))
    if tag == 'path': return a['d']
    if tag == 'line': return f"M{g('x1')} {g('y1')}L{g('x2')} {g('y2')}"
    if tag in ('polyline', 'polygon'): return 'M' + a['points'] + ('Z' if tag == 'polygon' else '')
    if tag in ('circle', 'ellipse'):
        x, y = g('cx'), g('cy'); rx = g('r') or g('rx'); ry = g('r') or g('ry')
        return f'M{x-rx} {y}A{rx} {ry} 0 1 1 {x+rx} {y}A{rx} {ry} 0 1 1 {x-rx} {y}Z'
    if tag == 'rect':
        x, y, w, h = g('x'), g('y'), g('width'), g('height'); r = g('rx') or g('ry')
        return (f'M{x+r} {y}H{x+w-r}A{r} {r} 0 0 1 {x+w} {y+r}V{y+h-r}A{r} {r} 0 0 1 {x+w-r} {y+h}'
                f'H{x+r}A{r} {r} 0 0 1 {x} {y+h-r}V{y+r}A{r} {r} 0 0 1 {x+r} {y}Z')
    raise SystemExit(tag)

out = ['// made by tools/icons.py from lucide (ISC licence). 0 move, 1 line, 2 curve, 3 close',
       'pub const ICONS: &[(&str, &[f32])] = &[',
       # static/logo.svg, on the same 24 grid. The painter fills number 0 and strokes the rest
       '    ("apexlinks", &[0.0, 12.0, 0.75, 1.0, 21.7425, 6.375, 1.0, 21.7425, 17.625, 1.0, 12.0, 23.25, 1.0, 2.2575, 17.625, 1.0, 2.2575, 6.375, 3.0]),']
for n in sorted(names):
    p = lib / f'{n}.svelte'
    if not p.exists(): print('no icon', n); continue
    t = p.read_text()
    m = re.search(r"import .* from '\./([a-z0-9-]+)\.svelte'", t)
    if 'iconNode = ' not in t and m: t = (lib / f'{m[1]}.svelte').read_text()
    pen = RecordingPen()
    for tag, a in json.loads(re.search(r'iconNode = (\[.*\]);', t)[1]): parse_path(d(tag, a), pen)
    v = []
    for op, pts in pen.value:
        if op == 'qCurveTo':
            raise SystemExit('quad ' + n)
        if op == 'endPath': continue
        v.append({'moveTo': 0, 'lineTo': 1, 'curveTo': 2, 'closePath': 3}[op])
        v += [round(c, 3) for pt in pts for c in pt]
    out.append(f'    ("{n}", &[{", ".join(f"{float(x):g}" + ("" if "." in f"{float(x):g}" else ".0") for x in v)}]),')
out.append('];')
# the built-in stickers: name, fill, line colour, line width, shape on a 120 grid
import xml.etree.ElementTree as ET
out.append('pub const STICKERS: &[(&str, u32, u32, f32, &[f32])] = &[')
col = lambda v, o: 0 if v in (None, 'none') else round(255 * o) << 24 | int(v[1:], 16)
def shapes(name, el, up):
    a = {**up, **el.attrib}
    if el.tag.endswith('}g') or el.tag.endswith('}svg'):
        for k in el: shapes(name, k, {k2: v for k2, v in a.items() if k2 in ('fill', 'stroke', 'stroke-width', 'opacity')})
        return
    pen = RecordingPen()
    parse_path(d(el.tag.split('}')[1], el.attrib), pen)
    v = []
    for op, pts in pen.value:
        if op == 'endPath': continue
        v.append({'moveTo': 0, 'lineTo': 1, 'curveTo': 2, 'closePath': 3}[op])
        v += [round(c, 2) for pt in pts for c in pt]
    o = float(a.get('opacity', 1))
    out.append(f'    ("{name}", {col(a.get("fill", "#000000"), o):#x}, {col(a.get("stroke"), o):#x}, {float(a.get("stroke-width", 1))}, &[{", ".join(repr(float(x)) for x in v)}]),')
for f in sorted((here / '../../static/stickers/basics').glob('*.svg')): shapes(f.stem, ET.parse(f).getroot(), {})
out.append('];\n')
(here / '../core/src/icons.rs').write_text('\n'.join(out))
print(len(out) - 3, 'icons')
