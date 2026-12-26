# The app icon, drawn on a 16-unit grid so every edge lands on a whole pixel at 16, 32, 48, 64 ... px.
from parts import G,B,Y
import math
def icon(bg=G,ring=B,knob=B,strip=Y,tile=True,r=3.6,gap=.7,cx=8,W=10,H=14,t=1,g=1,top=1):
    x0=cx-W/2; R=W/2; ri=R-t; k=ri-g            # outer radius, inner radius, knob radius
    ky=top+R; by=top+H-R                          # knob centre, bottom arc centre
    s=''
    if tile: s+=f'<rect id="tile" width="16" height="16" rx="{r}" fill="{bg}"/>'
    s+=f'<path id="case" fill="{ring}" fill-rule="evenodd" d="M{x0} {ky}A{R} {R} 0 0 1 {x0+W} {ky}V{by}A{R} {R} 0 0 1 {x0} {by}ZM{x0+t} {ky}V{by}A{ri} {ri} 0 0 0 {x0+W-t} {by}V{ky}A{ri} {ri} 0 0 0 {x0+t} {ky}Z"/>'
    s+=f'<circle id="disc" cx="{cx}" cy="{ky}" r="{k}" fill="{knob}"/>'
    # brass: full width of the knob, its top cut by a circle around the knob, so the two always sit at one distance
    c=k+gap; h=math.sqrt(max(c*c-k*k,0)); yt=ky+h
    s+=f'<path id="strip" fill="{strip}" d="M{cx-k} {yt:.4f}A{c:.4f} {c:.4f} 0 0 0 {cx+k} {yt:.4f}V{by}A{k} {k} 0 0 1 {cx-k} {by}Z"/>'
    return s
def svg(inner,title='WillContact'): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><title>{title}</title>{inner}</svg>'
