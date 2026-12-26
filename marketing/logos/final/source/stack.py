# Lockups built from the approved letters, moved but never redrawn. Units are the wordmark's own (baseline 380.5).
from parts import *
W1=['w1','case','strip','disc','l3','l4']; W2=['c5','o6','n7','t8','a9','c10','t11']; LEAD=330
def g(src,ids,dx=0,dy=0,over=None): return (f'<g transform="translate({dx:g} {dy:g})">' if dx or dy else '<g>')+''.join(f'<path id="{i}" fill="{(over or {}).get(i,src[i][0])}" d="{src[i][1]}"/>' for i in ids if i in src)+'</g>'
def stacked(src,over=None):
    c0={id(L):849.15,id(D):842.5}[id(src)]; w={id(L):2674.09,id(D):2660.45}[id(src)]-c0+6
    # the round c hangs 6 units past the edge of the w, so the two lines look flush
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 0 {w:.2f} {386.5+LEAD:g}"><title>willcontact</title>'+g(src,W1,0,0,over)+g(src,W2,-c0-6,LEAD,over)+'</svg>'
if __name__=='__main__':
    open('stacked.svg','w').write(stacked(L)); open('stacked-dark.svg','w').write(stacked(D))
