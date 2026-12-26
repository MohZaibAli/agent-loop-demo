import re,os
from parts import *
from stack import W1,W2,LEAD,g,stacked
from icon import icon,svg
K='kit/'
def w(p,s): open(K+p,'w').write(s+'\n')
ALL=W1+W2
def wide(src,box): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}"><title>willcontact</title>'+g(src,ALL)+'</svg>'
w('logo/willcontact.svg',wide(L,'0 0 2674.09 386.5')); w('logo/willcontact-on-dark.svg',wide(D,'0 0 2660.45 386.5'))
w('stacked/willcontact-stacked.svg',stacked(L)); w('stacked/willcontact-stacked-on-dark.svg',stacked(D))
# one colour: the brass becomes a hole in the case, so the switch still reads without colour
hole=dict(L); hole['case']=(L['case'][0],L['case'][1]+L['strip'][1]); hole.pop('strip')
def mono(s,col): return re.sub(r'fill="#\w+"',f'fill="{col}"',s).replace(f'<path id="case" fill="{col}"',f'<path id="case" fill="{col}" fill-rule="evenodd"')
import stack
def st(src):
    c0=849.15; W=2674.09-c0+6
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 0 {W:.2f} {386.5+LEAD:g}"><title>willcontact</title>'+g(src,W1)+g(src,W2,-c0-6,LEAD)+'</svg>'
for n,c in (('black','#000000'),('white','#FFFFFF')):
    w(f'logo/willcontact-{n}.svg',mono(wide(hole,'0 0 2674.09 386.5'),c)); w(f'stacked/willcontact-stacked-{n}.svg',mono(st(hole),c))
BIG=dict(W=8.4,H=13.4,t=.75,g=.75,gap=.62,top=1.3)
w('icon/icon.svg',svg(icon(**BIG))); w('icon/icon-small.svg',svg(icon())); w('icon/favicon.svg',svg(icon()))
# full-bleed square: phones and social sites cut their own corners, so the switch stays inside the middle circle
inner=icon(tile=False,**BIG)
def bleed(scale): return svg(f'<rect width="16" height="16" fill="{G}"/><g transform="translate(8 8) scale({scale}) translate(-8 -8)">{inner}</g>')
w('icon/icon-square.svg',bleed(.86)); w('icon/avatar.svg',bleed(.74))
w('icon/switch.svg',re.sub(r'viewBox="[^"]+"','viewBox="3.8 1.3 8.4 13.4"',svg(icon(tile=False,ring=G,knob=G,**BIG)),count=1)); w('icon/switch-on-dark.svg',re.sub(r'viewBox="[^"]+"','viewBox="3.8 1.3 8.4 13.4"',svg(inner),count=1))
