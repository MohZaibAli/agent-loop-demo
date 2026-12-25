"""Builds every WillContact 'two ticks' file. Run: .venv/bin/python build.py  (from this folder)"""
from brand import *
import json
OUT='../'; A=20              # pen angle shared by the tick entries, soles and the i/l/t tops
rad=math.radians
S=(0,33); V=(49/math.tan(rad(65)),82)      # short stroke runs at 65 degrees
def full(k=1,g=3.2):
    return mark(dx=45,S=S,V=V,E1=(49.6,19),E2=(67.6,-22),wS=18.5*k,wV=19.5*k,wE1=15*k,wE2=16*k,bend=.036,r=2.4,rb=3.6,rc=1.8,g=g,ang=A,angE=-15,r2=4,r3=4)
def small(g=5.5):
    return mark(dx=50,S=(0,28),V=(21,86),E1=(43,24),E2=(57,-20),wS=16,wV=14.5,wE1=15,wE2=17,bend=.02,r=1.5,rb=2.2,rc=.8,g=g,ang=15,angE=-15,r2=2,r3=2,ext=0)
def norm(P,Q,H=256):
    x0,y0,x1,y1=bounds(P,Q); s=H/(y1-y0); return tr(P,s,tx=-x0*s,ty=-y0*s),tr(Q,s,tx=-x0*s,ty=-y0*s)
def save(n,parts,title):
    b=bounds(*[p for _,p,_ in parts]); w=math.ceil(b[2]-b[0]-.02); o=(w-(b[2]-b[0]))/2-b[0]
    open(OUT+n,'w').write(svg([(i,tr(p,1,tx=o),c) for i,p,c in parts],vb=(0,0,w,256),title=title)+'\n')
def split(ch,i,P):
    """separate islands get their own id (the i dot); holes stay with their letter"""
    if ch!='i': return [(f'letter-{i+1}-{ch}',P)]
    out=[]
    for c in raw(P):
        q=Path(); pen=q.getPen(); pen.moveTo(c[0][0])
        for a,h,b in c: pen.lineTo(b) if h is None else pen.curveTo(h[0],h[1],b)
        pen.closePath(); out.append(q)
    out.sort(key=lambda q:-q.bounds[3]); return [(f'letter-{i+1}-i-stem',out[0]),(f'letter-{i+1}-i-dot',out[1])]
def lockup(P,Q,c,w,gap=15,s=1.36,base=1.8,H=256):
    L,_=word(w=w,cut=A,soft=1.6,track=-.9,kern=KERN)
    x0,y0,x1,y1=bounds(P,Q); p=tr(P,s,tx=-x0*s,ty=-y1*s+base); q=tr(Q,s,tx=-x0*s,ty=-y1*s+base)
    ox=(x1-x0)*s+gap-L[0][1].bounds[0]
    parts=[('tick-1',p,c[0]),('tick-2',q,c[1])]
    for i,(ch,l) in enumerate(L): parts+=[(n,pp,c[2]) for n,pp in split(ch,i,tr(l,1,tx=ox))]
    b=bounds(*[x[1] for x in parts]); k=H/(b[3]-b[1])
    return [(n,tr(pp,k,tx=-b[0]*k,ty=-b[1]*k),cc) for n,pp,cc in parts]
KERN={1:.9,8:.6,10:.8}  # W-i, n-t, c-t opened by eye
if __name__=='__main__':
    P,Q=norm(*full()); save('mark.svg',[('tick-1',P,G),('tick-2',Q,G)],'WillContact'); save('mark-mono.svg',[('tick-1',P,G),('tick-2',Q,G)],'WillContact')
    P,Q=norm(*full(.97,3.4)); save('mark-dark.svg',[('tick-1',P,B),('tick-2',Q,Y)],'WillContact')
    P,Q=norm(*small()); save('mark-small.svg',[('tick-1',P,G),('tick-2',Q,G)],'WillContact')
    P,Q=norm(*small(5)); save('mark-small-dark.svg',[('tick-1',P,B),('tick-2',Q,Y)],'WillContact')
    save('lockup.svg',lockup(*full(),(G,G,G),760),'WillContact'); save('lockup-dark.svg',lockup(*full(.97,3.4),(B,Y,B),735),'WillContact')
