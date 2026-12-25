"""Text to editable vector outlines in Plus Jakarta Sans (kerned).
usage: python -I outline.py "WillContact" --wght 700 --size 400 --track -8 [--out word.svg]
Prints one JSON object: total width, and per letter: char, x (pen position), adv, d (path, y down, baseline at y=0) and bbox.
As a module: from outline import letters, path_from_svg, to_svg  (add this folder to sys.path)"""
import argparse, json, os, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
HERE=os.path.dirname(os.path.abspath(__file__)); FONT=os.path.join(HERE,'font','PlusJakartaSans_wght.ttf'); _c={}
def _font(w):
    if w not in _c:
        f=instancer.instantiateVariableFont(TTFont(FONT),{'wght':w}); p=f'/tmp/_pjs_{os.getpid()}_{w}.ttf'; f.save(p)
        face=hb.Face(hb.Blob.from_file_path(p)); _c[w]=(f,hb.Font(face)); os.unlink(p)
    return _c[w]
def letters(text,wght=700,size=400,track=0):
    f,hf=_font(wght); upm=f['head'].unitsPerEm; s=size/upm; buf=hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(hf,buf,{'kern':True,'liga':False})
    gs=f.getGlyphSet(); order=f.getGlyphOrder(); x=0; out=[]
    for g,p in zip(buf.glyph_infos,buf.glyph_positions):
        n=order[g.codepoint]; pen=SVGPathPen(gs,ntos=lambda v:f'{v:.2f}'.rstrip('0').rstrip('.')); tx=x+p.x_offset*s
        gs[n].draw(TransformPen(pen,(s,0,0,-s,tx,0))); b=BoundsPen(gs); gs[n].draw(TransformPen(b,(s,0,0,-s,tx,0)))
        out.append(dict(char=text[g.cluster],x=round(tx,2),adv=round(p.x_advance*s,2),d=pen.getCommands(),bbox=[round(v,2) for v in b.bounds] if b.bounds else None)); x+=p.x_advance*s+track
    return dict(width=round(x-track,2),letters=out)
if __name__=='__main__':
    a=argparse.ArgumentParser(); a.add_argument('text'); a.add_argument('--wght',type=int,default=700); a.add_argument('--size',type=float,default=400); a.add_argument('--track',type=float,default=0); a.add_argument('--out'); o=a.parse_args()
    r=letters(o.text,o.wght,o.size,o.track)
    if o.out:
        bs=[l['bbox'] for l in r['letters'] if l['bbox']]; x0=min(b[0] for b in bs); y0=min(b[1] for b in bs); x1=max(b[2] for b in bs); y1=max(b[3] for b in bs)
        open(o.out,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.1f} {y0:.1f} {x1-x0:.1f} {y1-y0:.1f}">'+''.join(f'<path data-char="{l["char"]}" d="{l["d"]}"/>' for l in r['letters'] if l['bbox'])+'</svg>')
    print(json.dumps(r))
