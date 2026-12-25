"""Writes every deliverable into the parent folder. Run: python final.py"""
import switch as S
from switch import *
from small import Sm
OUT='../'
def rev(p):
    """reverse contour direction, so a hole can be added by hand without a boolean"""
    cs=[]
    for c in contours(p): cs.append([tuple(reversed(s)) for s in reversed(c)])
    return emit(cs)
def area(p):
    return sum((s[0][0]*s[-1][1]-s[-1][0]*s[0][1]) for c in contours(p)[:1] for s in c)
def add(*ps):
    q=Path(); k=q.getPen()
    for p in ps:
        for v,a in p.segments: getattr(k,v)(*a)
    return q
def stadium(x0,x1,r,cy=CY):
    p=Path(); k=p.getPen(); h=r*K; a,b=x0+r,x1-r
    k.moveTo((a,cy-r)); k.lineTo((b,cy-r)); k.curveTo((b+h,cy-r),(x1,cy-h),(x1,cy)); k.curveTo((x1,cy+h),(b+h,cy+r),(b,cy+r)); k.lineTo((a,cy+r)); k.curveTo((a-h,cy+r),(x0,cy+h),(x0,cy)); k.curveTo((x0,cy-h),(a-h,cy-r),(a,cy-r)); k.closePath(); return p
S.ringp=lambda cx,ro,W: add(ell(cx,CY,ro),rev(ell(cx,CY,ro-W)))
_old=S.switch
def switch2(mode,**kw):
    out=_old(mode,**kw); q={**P,**kw}
    if mode=='bone':
        w,ro,W,t=(q[k] for k in('w','ro','W','t')); cx=w-ro; win=soften(D(smoothend(t,cx,ro-t),ell(cx,CY,ro)),q['soft'])
        out[1]=('case',add(stadium(0,w,ro),rev(win) if area(win)*area(stadium(0,w,ro))>0 else win,rev(ell(cx,CY,ro-W/2))),G)
    return out
S.switch=switch2
def norm(parts,s=1.0):
    x0,y0,_,_=bounds([p for _,p,_ in parts]); return [(i,T(p,-x0*s,-y0*s,s),f) for i,p,f in parts]
def save(name,parts,s,title):
    open(OUT+name,'w').write(svg(norm(parts,s),title=title)+'\n')
if __name__=='__main__':
    k=.5
    save('mark.svg',S.switch('bone'),k,'WillContact switch'); save('mark-dark.svg',S.switch('dark'),k,'WillContact switch, on green'); save('mark-mono.svg',S.switch('mono'),k,'WillContact switch, one colour')
    sk=dict(h=8,t=1.1,W=1.9,g=.9,u=32)
    save('mark-small.svg',Sm('bone',**sk),1,'WillContact switch, small'); save('mark-small-dark.svg',Sm('dark',**sk),1,'WillContact switch, small, on green')
    save('lockup.svg',S.word('bone'),k,'willcontact'); save('lockup-dark.svg',S.word('dark'),k,'willcontact, on green')
    # for the film: the case with its track open full length, so the disc can slide left over it
    w,ro,W,t=(P[k] for k in('w','ro','W','t')); cx=w-ro
    save('work/film-parts.svg',[('floor',stadium(t-12,w-t+12,ro-t+12),Y),('case',add(stadium(0,w,ro),rev(stadium(t,w-t,ro-t))),G),('disc',S.ringp(cx,ro,W),G)],k,'film parts')
