from final import *
from marks import coil
import json,os,pathops
OUT='../'
GREEN,BONE,BRASS='#1E3B2E','#F3EEE2','#F0B64A'
PRE=dict(tr=47,A=264,lw=72,lp=128,top=48,inrun=22,out=100,y1=172,ls_=88,q=60)
SM=dict(A=280,lw=80,lp=140,first=60,out=80,inrun=0,top=56,q=56,tr=54,y1=176,ls_=92)
MW,SW=38,40
# ---- union outline -> clean svg path
def union(curves,w,discs=(),off=0j):
    """each run expanded to its own closed outline, then united. returns contours as lists of ('L'|'C',points)"""
    P=pathops.Path()
    for c in curves:
        q=pathops.Path(); f=lambda z:(round((z+off).real,3),round(-(z+off).imag,3)); b=ribbon(c,w); q.moveTo(*f(b[0][0]))
        for s in b:
            v=s[3]-s[0]; 
            if max(abs(((s[1]-s[0])*np.conj(v)).imag),abs(((s[2]-s[0])*np.conj(v)).imag))/max(abs(v),1e-9)<.004: q.lineTo(*f(s[3]))
            else: q.cubicTo(*f(s[1]),*f(s[2]),*f(s[3]))
        q.close(); q.simplify(fix_winding=True); P=pathops.op(P,q,pathops.PathOp.UNION)
    P.simplify(fix_winding=True); C=[]
    for verb,p in P.segments:
        if verb=='moveTo': cur=[]; C.append(cur); last=complex(*p[0]); start=last
        elif verb=='lineTo':
            z=complex(*p[0]); 
            if abs(z-last)>.02: cur.append(['L',[last,z]]); last=z
        elif verb=='curveTo': z=[complex(*a) for a in p]; cur.append(['C',[last]+z]); last=z[-1]
        elif verb=='qCurveTo':
            pts=[complex(*a) for a in p]
            for i in range(len(pts)-1):
                c=pts[i]; e=pts[-1] if i==len(pts)-2 else (pts[i]+pts[i+1])/2; cur.append(['C',[last,last+(c-last)*2/3,e+(c-e)*2/3,e]]); last=e
        elif verb in('closePath','endPath'):
            if abs(last-start)>.02: cur.append(['L',[last,start]])
    return [refit(tidy(c)) for c in C]
def tidy(c):
    """merge collinear lines and drop specks"""
    out=[]
    for k,p in c:
        if out and k=='L' and out[-1][0]=='L':
            a,b=out[-1][1]; d=p[1]-a
            if abs(((b-a)*np.conj(d)).imag)/max(abs(d),1e-9)<.02: out[-1][1][1]=p[1]; continue
        out.append([k,list(p)])
    if len(out)>2 and out[0][0]==out[-1][0]=='L':
        a=out[-1][1][0]; d=out[0][1][1]-a
        if abs(((out[0][1][0]-a)*np.conj(d)).imag)/max(abs(d),1e-9)<.02: out[0][1][0]=a; out.pop()
    return out
def refit(c,tol=.045):
    """one contour: keep true corners, refit everything between them with as few nodes as the tolerance allows"""
    c=[q for q in c if abs(q[1][-1]-q[1][0])>1e-6]; ang=lambda v:np.angle(v)
    def t0(q): p=q[1]; return next(v for v in(p[1]-p[0],p[-1]-p[0]) if abs(v)>1e-9)
    def t1(q): p=q[1]; return next(v for v in(p[-1]-p[-2],p[-1]-p[0]) if abs(v)>1e-9)
    n=len(c); cor=[i for i in range(n) if abs(wrap(ang(t0(c[i]))-ang(t1(c[i-1]))))>np.radians(6)]
    if not cor: cor=[max(range(n),key=lambda i:abs(c[i][1][-1]-c[i][1][0]))]
    out=[]
    for a,b in zip(cor,cor[1:]+[cor[0]+n]):
        Z=[];TH=[];J=[]
        for i in range(a,b):
            k,p=c[i%n]; L=abs(p[-1]-p[0]); m=max(3,int(L/.5)); u=np.linspace(0,1,m+1)
            if k=='L': z=p[0]+(p[1]-p[0])*u; th=np.full(m+1,ang(p[1]-p[0]))
            else: v=1-u; z=bez(p,u); d=3*v*v*(p[1]-p[0])+6*v*u*(p[2]-p[1])+3*u*u*(p[3]-p[2]); d[0]=t0(c[i%n]); d[-1]=t1(c[i%n]); th=np.angle(d)
            s=1 if Z else 0; Z.append(z[s:]);TH.append(th[s:]);J.append(z[-1])
        z=np.concatenate(Z);th=np.unwrap(np.concatenate(TH)); keep=np.r_[True,np.abs(np.diff(z))>1e-4]; z,th=z[keep],th[keep]
        snap=np.round(th/(np.pi/2))*np.pi/2; th=np.where(abs(th-snap)<.004,snap,th)
        for q in fit(z,th,tol,joints=[int(np.argmin(abs(z-j))) for j in J[:-1]]):
            v=q[3]-q[0]; st=max(abs(((q[1]-q[0])*np.conj(v)).imag),abs(((q[2]-q[0])*np.conj(v)).imag))/max(abs(v),1e-9)<.02; out.append(['L',[q[0],q[3]]] if st else ['C',q])
    return tidy(out)
def sd(C,o):
    s=''
    for c in C:
        f=lambda z:f'{fmt((z-o).real)} {fmt((z-o).imag)}'; s+='M'+f(c[0][1][0]); cur=(c[0][1][0]-o)
        for i,(k,p) in enumerate(c):
            if k=='L':
                if i==len(c)-1: continue
                a,b=p[0]-o,p[1]-o; s+=('H'+fmt(b.real)) if fmt(a.imag)==fmt(b.imag) else ('V'+fmt(b.imag)) if fmt(a.real)==fmt(b.real) else 'L'+f(p[1])
            else: s+='C'+' '.join(f(z) for z in p[1:])
        s+='Z'
    return s
def disc(c,r): k=.5522847498*r; q=[]; pts=[(r,0),(0,r),(-r,0),(0,-r)]; tg=[(0,1),(-1,0),(0,-1),(1,0)]; return [[['C',[c+complex(*pts[i]),c+complex(*pts[i])+k*complex(*tg[i]),c+complex(*pts[(i+1)%4])-k*complex(*tg[(i+1)%4]),c+complex(*pts[(i+1)%4])]] for i in range(4)]]
def ext(cs,w): Z=np.concatenate([c.z for c in cs]); return Z.real.min()-w/2,Z.real.max()+w/2,Z.imag.min()-w/2,Z.imag.max()+w/2
def write(name,title,parts,W,H):
    open(OUT+name,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmt(W)} {fmt(H)}" role="img">\n<title>{title}</title>\n'+''.join(f'<path id="{i}" fill="{col}" d="{d}"/>\n' for i,col,d in parts)+'</svg>\n')
# ---- skeleton json
def js(c,o): return [[[round((z-o).real,3),round((-z.imag-o.imag),3)] for z in s] for s in fit(c.z,c.th,.02)]
def route(S,m):
    """the single trip of the pen: (label, curve, note). 'back' marks parts where the line returns over itself"""
    R=[]; a=lambda k,c,n='':R.append((k,c,n)); g=lambda c,z:c.near(z)
    p=m['p']; rx=p['rx']; a('w',S['w1']); a('w',S['w2'],''); a('wi',S['sag']); a('ill, run',S['ill'])
    c=S['c1']; e=S['ill'].z[-1]; s=g(c,e); a('c',c.cut(0,s).rev(),'back'); a('c',c); a('co',S['c1x'])
    o=S['o']; e=S['c1x'].z[-1]; i=g(o,e); oo=join(o,o,o); d=g(o,S['on'].z[0]); s0=i; s1=d; 
    while s1<s0+o.L: s1+=o.L
    a('o',oo.cut(s0,s1)); a('on',S['on']); a('n',S['n1']); n=S['n1']; a('n',n.cut(g(n,S['n2'].z[0]),n.L).rev(),'back'); a('n, up',S['n2'])
    t=S['t1']; b=S['b1']; e=g(t,S['n2'].z[-1]); xb=g(t,complex(m['xt'],100)); a('t',t.cut(0,e).rev()); a('t',t.cut(0,xb),'back'); mid=g(b,complex(m['xt'],100))
    a('t bar',b.cut(0,mid).rev()); a('t bar',b.cut(0,mid),'back'); a('t bar',b.cut(mid,b.L)); a('t bar',b.cut(mid,b.L).rev(),'back'); a('t, foot',t.cut(xb,t.L))
    A=S['a']; i=g(A,t.z[-1]); AA=join(A,A,A); st=S['as']; xs=m['xs']; r=g(A,complex(xs,50)); s1=r
    while s1<i+A.L: s1+=A.L
    a('a',AA.cut(i,s1)); h=g(st,complex(xs,50)); a('a stem',st.cut(0,h).rev()); a('a stem',st.cut(0,h),'back'); a('a, foot',st.cut(h,st.L))
    c=S['c2']; s=g(c,st.z[-1]); xt=g(c,complex(m['xt2'],100)); a('c',c.cut(s,c.L)); a('c',c.cut(s,c.L).rev(),'back'); a('c into t bar',c.cut(0,s).rev()); a('t bar',c.cut(0,xt),'back')
    t=S['t2']; x=g(t,complex(m['xt2'],100)); a('t',t.cut(0,x).rev()); a('t',t.cut(0,x),'back'); a('t, tail',t.cut(x,t.L)); return R
if __name__=='__main__':
    S,m=word(); p=m['p']; w=p['w']; cs=list(S.values()); x0,x1,y0,y1=ext(cs,w); o=complex(x0,-y1); W,H=x1-x0,y1-y0; dc=complex(m['xi'],-p['doty'])
    U=union(cs,w); U2=union(cs,w*.97)
    write('lockup.svg','will contact',[('line',GREEN,sd(U,o)),('dot',GREEN,sd(disc(dc,p['dotr']),o))],W,H)
    write('lockup-dark.svg','will contact',[('line',BONE,sd(U2,o)),('dot',BONE,sd(disc(dc,p['dotr']*.985),o))],W,H)
    sk=dict(units='same as the SVG files, y down',note="Beziers are [p0,p1,p2,p3] in drawing order. 'path' is the whole trip without a lift, including the places where the line goes back over itself (back:true). 'strokes' is the same drawing with no repeats: use it for a solid cord.")
    rt=route(S,m); pa=[]
    for k,c,n in rt:
        b=js(c,o); 
        if pa: b[0][0]=pa[-1]['beziers'][-1][-1]
        pa.append(dict(part=k,back=n=='back',length=round(c.L,2),beziers=b))
    sk['word']=dict(svg='lockup.svg',viewBox=[round(W,2),round(H,2)],width=w,dot=dict(cx=round((dc-o).real,2),cy=round((dc-o).imag,2),r=p['dotr']),
        path=pa,strokes={k:dict(closed=k in('o','a'),beziers=js(c,o)) for k,c in S.items()})
    gaps=[abs(a[1].z[-1]-b[1].z[0]) for a,b in zip(rt[:-1],rt[1:])]; print('largest gap along the pen route',round(max(gaps),4),'length',round(sum(c.L for _,c,_ in rt)))
    def mk(kw,ww,names,key):
        c=coil(w=ww,**kw); x0,x1,y0,y1=ext([c],ww); o=complex(x0,-y1); u=union([c],ww); W,H=x1-x0,y1-y0
        for nm,col,f in names: write(nm,'will contact',[('line',col,sd(union([c],ww*f) if f!=1 else u,o))],W,H)
        sk[key]=dict(svg=names[0][0],viewBox=[round(W,2),round(H,2)],width=ww,beziers=js(c,o)); print(key,round(W,1),round(H,1),[len(q) for q in u]); return c
    mk(PRE,MW,[('mark.svg',GREEN,1),('mark-dark.svg',BRASS,.97),('mark-mono.svg',GREEN,1)],'mark')
    mk(SM,SW,[('mark-small.svg',GREEN,1),('mark-small-dark.svg',BRASS,1)],'mark_small')
    json.dump(sk,open(OUT+'skeleton.json','w'),separators=(',',':')); print('word',round(W),round(H),[len(q) for q in U])
