from ex1 import *
D=dict(w=30,gap=178,T=168,A=246,b=33,wm=84,sag=80,sig=56,dotr=17.5,doty=154,tail=104,lw=58,lp=106,cw=30,rx=41,R=42,top=42,nw=69,il=76,j=1.1,foot=29.5,co=23,on=37,tr=40,y1=150,ct=30,ex=13,q=52,qt=56,is_=66,ls_=84,y1a=128,tri=34,sagn=85)
def qv(x,y,s,x2,y2,j):
    "nothing"
class T:
    """turn helpers: a straight vertical ends at y=R, turns through a free 45-degree node into the extremum"""
    def __init__(s,R,j): s.R,s.j=R,j
    def down(s,x,xb,yb=0):  # moving down at x, bottom at xb
        return [N(x,yb+s.R,-90,'y',j=s.j),N(x+(xb-x)*.3,yb+s.R*.3,None,'xy')]
    def up(s,xb,x,ln=True,yb=0): # from bottom xb to moving up at x
        return [N(xb+(x-xb)*.7,yb+s.R*.3,None,'xy'),N(x,yb+s.R,90,'y',ln=ln,j=s.j)]
def bowl(cx,rx,j,top=100,bot=0,f=.5):
    cy=(top+bot)/2; h=(top-bot)/2; k=.7071; n=[]
    for a,t in ((180,90),(135,None),(90,0),(45,None),(0,-90),(-45,None),(-90,180),(-135,None)):
        q=np.radians(a); n.append(N(cx+rx*np.cos(q)*(1.06 if t is None else 1),cy+h*np.sin(q)*(1.06 if t is None else 1),t,'xy' if t is None else ('y' if a in(180,0) else 'x')))
    return solve(n,closed=True)
def word(**kw):
    p={**D,**kw}; g=lambda k:p[k]; b,R,j,rx=(g(k) for k in('b','R','j','rx')); S={}; t=T(R,j); tr=g('tr'); ex=g('ex'); q=g('q'); qt=g('qt')
    S['w1']=solve([N(0,100,-90,ln=True)]+t.down(0,b)+[N(b,0,0)]+t.up(b,2*b)+[N(2*b,g('wm'),90)])
    S['w2']=solve([N(2*b,g('wm'),-90,ln=True)]+t.down(2*b,3*b)+[N(3*b,0,0)]+t.up(3*b,4*b)+[N(4*b,100,90)])
    x=4*b; xi=x+g('sig'); S['sag']=solve([N(x,100,-55),N((x+xi)/2,g('sag'),0,'x'),N(xi,100,55)])
    l1=xi+g('il'); l2=l1+g('lp'); lw=g('lw'); A=g('A'); top=g('top'); xc=l2+g('gap')+rx
    def loop(xs,y1): return [N(xs+lw,y1,90,ln=True,j=.6),N(xs+lw,A-top,90,j=.6),N(xs+lw*.88,A-top*.3,None,'xy'),N(xs+lw/2,A,180),N(xs+lw*.12,A-top*.3,None,'xy'),N(xs,A-top,-90,ln=True,j=.6),N(xs,R,-90,j=.6)]
    S['ill']=solve([N(xi,100,-90,ln=True),N(xi,g('is_'),-90,j=.5),N(xi+g('tri'),0,0,'x')]+loop(l1,g('y1a'))[:-1]+[N(l1,g('ls_'),-90,j=.5),N(l1+tr,0,0,'x')]+loop(l2,g('y1'))[:-1]+[N(l2,q,-90,j=.6),N(l2+q*.27,q*.27,None,'xy'),N(l2+q,0,0,ln=True,j=.6),N(xc-rx-q,0,0,j=.6),N(xc-rx-q*.27,q*.27,None,'xy'),N(xc-rx,q,90)],k1=0)
    def cee(xc): return solve([N(xc+g('cw'),81,127),N(xc+2,100,180,'x'),N(xc-rx*.75,86,None,'xy'),N(xc-rx,50,-90),N(xc-rx*.75,14,None,'xy'),N(xc+3,0,0,'x'),N(xc+rx,24,52)])
    c=cee(xc); at=c.near(complex(xc+3,0)); S['c1']=c.cut(0,at); q,th,kc=c.at(at)
    xo=xc+2*rx+g('co'); o=bowl(xo,rx,j); S['o']=o; S['c1x']=solve([N(q.real,q.imag,0),N(xo-rx-6,18,None,'xy'),N(xo-rx,52,90)],k0=kc,k1=0)
    xn=xo+rx+g('on'); q,th,_=o.at(o.near(complex(xo+15,99)))
    S['on']=solve([N(q.real,q.imag,np.degrees(th)),N((xo+32+xn)/2,g('sagn'),0,'x'),N(xn,100,54)])
    nw=g('nw'); S['n1']=solve([N(xn,100,-90,ln=True),N(xn,-1,-90)]); xt=xn+nw+2*g('foot')
    ft=g('foot')
    S['n2']=solve([N(xn,48,90),N(xn+nw*.16,86,None,'xy'),N(xn+nw/2+1,100,0,'x'),N(xn+nw*.86,86,None,'xy'),N(xn+nw,100-R,-90,'y',ln=True,j=j)]+t.down(xn+nw,xn+nw+ft)+[N(xn+nw+ft,0,0),N(xt-6,16,None,'xy'),N(xt,52,90)],k1=0)
    xa=xt+2*ft+rx+2; S['t1']=solve([N(xt,g('T'),-90,ln=True)]+t.down(xt,xt+ft)+[N(xt+ft+1,0,0),N(xt+2*ft-5,16,None,'xy'),N(xa-rx,52,90)],k1=0); S['b1']=solve([N(xt-33,100,0,ln=True),N(xt+35,100,0)])
    S['a']=bowl(xa,rx,j); xs=xa+rx; xc2=xs+2*ft+2+rx
    S['as']=solve([N(xs,100,-90,ln=True)]+t.down(xs,xs+ft)+[N(xs+ft+1,0,0),N(xs+2*ft-5,16,None,'xy'),N(xc2-rx,52,90)],k1=0)
    xt2=xc2+rx+g('ct'); S['c2']=solve([N(xt2+35,100,180,ln=True),N(xc2+4,100,180,'x',j=j),N(xc2-rx*.75,86,None,'xy'),N(xc2-rx,50,-90),N(xc2-rx*.75,14,None,'xy'),N(xc2+3,0,0,'x'),N(xc2+g('cw'),19,53)])
    S['t2']=solve([N(xt2,g('T'),-90,ln=True),N(xt2,qt,-90,j=.6),N(xt2+qt*.27,qt*.27,None,'xy'),N(xt2+qt,0,0,ln=True,j=.6),N(xt2+qt+g('tail'),0,0)])
    return S,dict(xi=xi,xt=xt,xt2=xt2,xs=xs,xo=xo,xn=xn,xc=xc,xc2=xc2,xa=xa,p=p)
def dotc(x,y,r): return f'<circle cx="{x}" cy="{-y}" r="{r}" fill="#111"/>'
def show(S,m,box=None,H=None,px=None,skel=False):
    p=m['p']; w=p['w']; cs=list(S.values()); Z=np.concatenate([c.z for c in cs]); x0,x1,y0,y1=box or (Z.real.min()-w/2,Z.real.max()+w/2,Z.imag.min()-w/2,Z.imag.max()+w/2)
    return f'<svg viewBox="{x0:.1f} {-y1:.1f} {x1-x0:.1f} {y1-y0:.1f}" style="{f"height:{H}px" if H else f"width:{px}px;border:1px solid #ddd"};margin:6px 14px">'+''.join(poly(c,'#111',w) for c in cs)+dotc(m['xi'],p['doty'],p['dotr'])+(''.join(poly(c,'#f55',1.2) for c in cs) if skel else '')+'</svg>'
def comb(c,lab,W=860,mx=1/16): return f'<svg viewBox="0 -60 {c.L:.0f} 120" preserveAspectRatio="none" style="width:{W}px;height:80px;border:1px solid #ddd"><line x1="0" x2="{c.L}" y1="0" y2="0" stroke="#aaa"/><path d="M'+'L'.join(f'{a:.1f} {-b/mx*55:.1f}' for a,b in zip(c.s,c.k))+f'" fill="none" stroke="#06c" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg><small>{lab}</small><br>'
