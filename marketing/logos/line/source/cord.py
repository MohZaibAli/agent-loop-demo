"""Centre-line engine. Runs are Euler-spiral splines (curvature varies linearly along each segment), solved for
continuous curvature; then sampled, fitted to few cubic Beziers, and expanded to constant width with round ends."""
import numpy as np
from scipy.optimize import least_squares
G,W=np.polynomial.legendre.leggauss(12); G=G/2; W=W/2     # on [-.5,.5]
def _cl(k0,k1):
    t=np.outer(k0,G)+np.outer(k1,G*G/2); z=(np.exp(1j*t)*W).sum(1); return np.angle(z),np.abs(z)
def hermite(a0,a1):
    k0=a1-a0; m=(a0+a1)/2; k1=12*m
    for _ in range(9):
        p,_c=_cl(k0,k1); f=k1/8-p-m; p2,_=_cl(k0,k1+1e-4); d=1/8-(p2-p)/1e-4; k1=k1-f/d
    p,c=_cl(k0,k1); return k0,k1,p,c
wrap=lambda a:(a+np.pi)%(2*np.pi)-np.pi
class N:
    """node: x,y fixed unless listed in free ('x','y','xy'); t tangent in degrees or None; ln: straight line to next node; j: weight of curvature jump here"""
    def __init__(s,x,y,t=None,free='',ln=False,j=1.0): s.x,s.y,s.t,s.free,s.ln,s.j=x,y,t,free,ln,j
class Curve:
    """dense arc-length sampled curve"""
    def __init__(s,z,th,k,nodes=None): s.z=z; s.th=np.unwrap(th); s.k=k; s.s=np.r_[0,np.cumsum(np.abs(np.diff(z)))]; s.nodes=nodes or []
    L=property(lambda s:s.s[-1])
    def cut(s,a,b):
        a=max(0,a); b=min(s.L,b); g=np.r_[a,s.s[(s.s>a+1e-6)&(s.s<b-1e-6)],b]; return Curve(np.interp(g,s.s,s.z.real)+1j*np.interp(g,s.s,s.z.imag),np.interp(g,s.s,s.th),np.interp(g,s.s,s.k),[n-a for n in s.nodes if a<n<b])
    def rev(s): return Curve(s.z[::-1],s.th[::-1]+np.pi,-s.k[::-1],[s.L-n for n in s.nodes[::-1]])
    def near(s,p): return s.s[np.argmin(np.abs(s.z-p))]
    def at(s,a): return complex(np.interp(a,s.s,s.z.real),np.interp(a,s.s,s.z.imag)),float(np.interp(a,s.s,s.th)),float(np.interp(a,s.s,s.k))
    def shear(s,deg,sx=1):
        q=np.tan(np.radians(deg)); z=s.z.real*sx+q*s.z.imag+1j*s.z.imag; d=np.exp(1j*s.th); d=d.real*sx+q*d.imag+1j*d.imag; th=np.unwrap(np.angle(d)); c=Curve(z,th,np.zeros(len(z)),None); c.k=np.gradient(c.th,np.maximum(c.s,np.arange(len(z))*1e-9)); c.nodes=[float(np.interp(n,s.s,c.s)) for n in s.nodes]; return c
def join(*cs):
    z=cs[0].z;th=cs[0].th;k=cs[0].k; nd=list(cs[0].nodes); L=cs[0].L
    for c in cs[1:]: nd+= [L]+[L+n for n in c.nodes]; L+=c.L; z=np.r_[z,c.z[1:]];th=np.r_[th,c.th[1:]+2*np.pi*round((th[-1]-c.th[0])/2/np.pi)];k=np.r_[k,c.k[1:]]
    return Curve(z,th,k,nd)
def solve(ns,closed=False,mvc=0.12,step=0.8,k0=None,k1=None):
    """k0/k1: wanted end curvatures (None = natural)"""
    n=len(ns); X=np.array([[p.x,p.y] for p in ns],float); m=n if closed else n-1
    idx=[]; x0=[]
    for i,p in enumerate(ns):
        for c,a in (('x',0),('y',1)):
            if c in p.free: idx.append((i,a)); x0.append(X[i,a]/50)
    T=np.zeros(n); fr=[]
    for i,p in enumerate(ns):
        if p.t is not None: T[i]=np.radians(p.t)
        else:
            a=X[(i-1)%n] if (closed or i>0) else X[i]; b=X[(i+1)%n] if (closed or i<n-1) else X[i]; d1=X[i]-a; d2=b-X[i]
            l1,l2=np.hypot(*d1),np.hypot(*d2); u=(d1/l1*l2 if l1 else 0)+(d2/l2*l1 if l2 else 0); T[i]=np.arctan2(u[1],u[0]); fr.append(i); x0.append(T[i])
    nx=len(idx); ln=np.array([ns[i].ln for i in range(m)]); I0=np.arange(m); I1=(I0+1)%n; jw=np.array([p.j for p in ns]); start=np.array(x0)
    def unpack(v):
        Y=X.copy(); t=T.copy()
        for q,(i,a) in enumerate(idx): Y[i,a]=v[q]*50
        for q,i in enumerate(fr): t[i]=v[nx+q]
        return Y,t
    def geo(v):
        Y,t=unpack(v); d=Y[I1]-Y[I0]; ch=np.hypot(d[:,0],d[:,1]); psi=np.arctan2(d[:,1],d[:,0]); a0=wrap(t[I0]-psi); a1=wrap(t[I1]-psi)
        K0,K1,p,c=hermite(np.where(ln,0,a0),np.where(ln,0,a1)); L=ch/c; return Y,t,a0,a1,K0,K1,p,L,psi
    def res(v):
        Y,t,a0,a1,K0,K1,p,L,psi=geo(v); ks=np.where(ln,0,(K0-K1/2)/L)*50; ke=np.where(ln,0,(K0+K1/2)/L)*50; r=[]
        if closed: r+=list(jw*(np.roll(ke,1)-ks))
        else:
            r+=list(jw[1:-1]*(ke[:-1]-ks[1:]))
            if k0 is not None: r.append(ks[0]-k0*50)
            if k1 is not None: r.append(ke[-1]-k1*50)
        r+=list(mvc*np.where(ln,0,(ke-ks)/np.sqrt(L/50))); r+=list(np.where(ln,20*a0,0)); r+=list(np.where(ln,20*a1,0)); r+=list(1e-3*(v-start)); return np.array(r)
    sol=least_squares(res,start,x_scale='jac',max_nfev=300) if len(start) else None; v=sol.x if sol else start
    Y,t,a0,a1,K0,K1,p,L,psi=geo(v); Z=[];TH=[];KK=[];nd=[0]
    for i in range(m):
        q=max(6,int(L[i]/step)); u=np.linspace(-.5,.5,q+1); z0=complex(*Y[I0[i]]); z1=complex(*Y[I1[i]])
        if ln[i]: z=z0+(z1-z0)*(u+.5); th=np.full(q+1,psi[i]); k=np.zeros(q+1)
        else:
            th=K0[i]*u+K1[i]*u*u/2; h=1/q; mid=lambda a:np.exp(1j*(K0[i]*a+K1[i]*a*a/2)); c=u[:-1]+h/2; g=h/2*np.sqrt(.6); inc=h*(5*mid(c-g)+8*mid(c)+5*mid(c+g))/18
            zz=np.r_[0,np.cumsum(inc)]; z=z0+zz/zz[-1]*(z1-z0); rot=np.angle((z1-z0)/zz[-1]); th=th+rot; k=(K0[i]+K1[i]*u)/L[i]
        s=1 if i else 0; Z.append(z[s:]);TH.append(th[s:]);KK.append(k[s:]); nd.append(nd[-1]+L[i])
    c=Curve(np.concatenate(Z),np.concatenate(TH),np.concatenate(KK),nd[1:-1]); c.solved=(Y,np.degrees(t)); return c
# ---------- Bezier fitting
def bez(p,u): u=np.asarray(u); v=1-u; return v**3*p[0]+3*v*v*u*p[1]+3*v*u*u*p[2]+u**3*p[3]
def fit1(z,t0,t1):
    """best cubic through ends with fixed end tangent directions"""
    s=np.r_[0,np.cumsum(np.abs(np.diff(z)))]; L=s[-1]; u=s/L; e0=np.exp(1j*t0); e1=np.exp(1j*t1); h=np.array([L/3,L/3])
    for _ in range(12):
        p=[z[0],z[0]+h[0]*e0,z[-1]-h[1]*e1,z[-1]]; b=bez(p,u); A=np.c_[3*(1-u)**2*u*1.0,-3*(1-u)*u*u]; a=A[:,0]*e0; c=A[:,1]*e1; base=b-h[0]*a-h[1]*c; r=z-base
        M=np.r_[np.c_[a.real,c.real],np.c_[a.imag,c.imag]]; h=np.clip(np.linalg.lstsq(M,np.r_[r.real,r.imag],rcond=None)[0],L*.02,L)
        p=[z[0],z[0]+h[0]*e0,z[-1]-h[1]*e1,z[-1]]; v=1-u; d1=3*v*v*(p[1]-p[0])+6*v*u*(p[2]-p[1])+3*u*u*(p[3]-p[2]); b=bez(p,u); u=np.clip(u+((z-b)*np.conj(d1)).real/np.maximum(np.abs(d1)**2,1e-9),0,1); u[0]=0;u[-1]=1
    return p,np.abs(z-bez(p,u)).max()
def fit(z,th,tol=0.05,brk=(),joints=()):
    """z dense points, th tangent angles; splits at horizontal/vertical extrema and where error > tol"""
    th=np.unwrap(th); n=len(z)-1; q=th/(np.pi/2); S=np.r_[0,np.cumsum(np.abs(np.diff(z)))]; flat=np.abs(np.diff(th))<1e-7; cuts={0:9,n:9}; runs=[]
    i=0
    while i<n:                                   # straight stretches
        if flat[i]:
            k=i
            while k<n and flat[k]: k+=1
            if S[k]-S[i]>1.5: runs.append((i,k)); cuts.setdefault(i,5); cuts.setdefault(k,5)
            i=k
        else: i+=1
    inrun=lambda i:any(a<=i<=b for a,b in runs)
    for i in range(1,n):                         # true horizontal / vertical extrema
        lo,hi=sorted((q[i-1],q[i+1])); f=np.round(q[i])
        if lo<f<hi and abs(q[i]-f)<=min(abs(q[i-1]-f),abs(q[i+1]-f)) and not inrun(i): cuts.setdefault(i,1)
    for b in brk: cuts[int(b)]=5
    mrg=[]
    for c in sorted(cuts):
        if mrg and S[c]-S[mrg[-1]]<5 and min(cuts[c],cuts[mrg[-1]])<5:
            if cuts[c]>cuts[mrg[-1]]: mrg[-1]=c
            continue
        if mrg and S[c]==S[mrg[-1]]: continue
        mrg.append(c)
    out=[]; rs=set(runs); kk=np.diff(th)/np.maximum(np.diff(S),1e-9); jump={j:abs(np.median(kk[j:j+4])-np.median(kk[max(0,j-4):j])) if 0<j<n else 0 for j in joints}
    def rec(a,b):
        if (a,b) in rs: v=z[b]-z[a]; out.append([z[a],z[a]+v/3,z[b]-v/3,z[b]]); return
        p,e=fit1(z[a:b+1],th[a],th[b])
        if e<=tol or b-a<6: out.append(p); return
        cand=[j for j in joints if S[a]+3<S[j]<S[b]-3]; m=max(cand,key=lambda j:jump[j]) if cand and max(jump[j] for j in cand)>.004 else int(np.searchsorted(S,(S[a]+S[b])/2)); m=min(max(m,a+1),b-1); rec(a,m); rec(m,b)
    for a,b in zip(mrg[:-1],mrg[1:]): rec(a,b)
    return out
def fmt(v): s=f'{v:.2f}'.rstrip('0').rstrip('.'); return '0' if s in('-0','') else s
def pt(z,tf): z=tf(z); return f'{fmt(z.real)} {fmt(z.imag)}'
flip=lambda z:complex(z.real,-z.imag)
def dpath(bs,tf=flip,move=True): return (f'M{pt(bs[0][0],tf)}' if move else '')+''.join(f'C{pt(b[1],tf)} {pt(b[2],tf)} {pt(b[3],tf)}' for b in bs)
def ribbon(c,w,tol=0.05):
    """closed outline (list of beziers) of constant width w with round ends"""
    n=1j*np.exp(1j*c.th); L=fit(c.z+n*w/2,c.th,tol); R=fit((c.z-n*w/2)[::-1],c.th[::-1]+np.pi,tol)
    def cap(z0,th,z1):   # semicircle from left side to right side around the end, th = travel direction
        o=(z0+z1)/2; r=w/2; k=.5522847498*r; e=np.exp(1j*th); l=1j*e; tip=o+r*e; return [[z0,z0+k*e,tip+k*l,tip],[tip,tip-k*l,z1+k*e,z1]]
    return L+cap(L[-1][3],c.th[-1],R[0][0])+R+cap(R[-1][3],c.th[0]+np.pi,L[0][0])
def area(paths,w):
    import pathops
    P=pathops.Path()
    for c in paths:
        b=ribbon(c,w); q=pathops.Path(); f=lambda z:(round(z.real,3),round(-z.imag,3)); q.moveTo(*f(b[0][0])); [q.cubicTo(*f(s[1]),*f(s[2]),*f(s[3])) for s in b]; q.close()
        q.simplify(fix_winding=True,keep_starting_points=False); P=pathops.op(P,q,pathops.PathOp.UNION,fix_winding=True)
    return P
