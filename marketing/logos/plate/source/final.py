"""Builds every deliverable. All geometry from eng.py (stroke skeletons expanded by exact offsets). Edit the numbers in CFG."""
from eng import *
import os, sys
OUT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
H=700; T=lambda d: math.tan(math.radians(d))
# ---- lockup
S,OV=112,8
CFG=dict(WDS=dict(W=(4*T(18)*(H-S+OV)+S)/H, A=(2*T(25)*(H-S+OV)+S)/H, C=.77,O=.80,N=((H-S)/T(55)+S)/H,T=.77,L=.56),
 GAP={'WI':130,'IL':180,'LL':98,'CO':140,'ON':156,'NT':136,'TA':52,'AC':106,'CT':120}, WORD=335,M=330,END=275,NEAR=262,RS=220,SLOT=78,R=75,ANG=(-30,-55))
def setw(txt,c):
    L=[];x=0;prev=None
    for ch in txt:
        if prev: x+=c['GAP'][prev+ch]
        p,w=glyph(ch,H,S,c['WDS'][ch]*H if ch!='I' else None,ov=OV,cend=15); L.append((ch,p,x)); x+=w; prev=ch
    return L,x
def assemble(rows,box,screws,c):
    n={}; Wd,Hd=box; parts=[('plate',rrect(0,0,Wd,Hd,c['R']),'plate')]
    for L,ox,oy in rows:
        for ch,p,px in L: n[ch]=n.get(ch,0)+1; parts.append((f'letter-{ch.lower()}{n[ch]}',moved(p,ox+px,oy),'ink'))
    for i,(cx,cy,a) in enumerate(screws,1):
        d,s=screw(cx,cy,c['RS'],c['SLOT'],a,.1); parts+=[(f'screw-{i}',d,'ink'),(f'slot-{i}',s,'plate')]
    return parts,(0,0,Wd,Hd)
def build_lockup(**k):
    c=dict(CFG,**k); A,w1=setw('WILL',c); B2,w2=setw('CONTACT',c); w=w1+c['WORD']+w2
    ox=c['END']+2*c['RS']+c['NEAR']; Wd=math.ceil((w+2*ox)/10)*10; ox=(Wd-w)/2; Hd=H+2*c['M']
    return assemble([(A,ox,c['M']),(B2,ox+w1+c['WORD'],c['M'])],(Wd,Hd),[(c['END']+c['RS'],Hd/2,c['ANG'][0]),(Wd-c['END']-c['RS'],Hd/2,c['ANG'][1])],c)
def build_stack(**k):
    c=dict(CFG,**dict(dict(M=340,LEAD=290,RS=235,SLOT=84,R=90,SIDE=370,IN=0),**k)); A,w1=setw('WILL',c); B2,w2=setw('CONTACT',c)
    Wd=math.ceil((w2+2*c['SIDE'])/10)*10; ox=(Wd-w2)/2; Hd=2*H+c['LEAD']+2*c['M']; cx=ox+c['RS']+c['IN']; cy=c['M']+H/2
    return assemble([(A,(Wd-w1)/2,c['M']),(B2,ox,c['M']+H+c['LEAD'])],(Wd,Hd),[(cx,cy,c['ANG'][0]),(Wd-cx,cy,c['ANG'][1])],c)
# ---- W plate
def build_mark(aw=1500,ah=1400,s=150,ang=20,ov=10,r=105,slot=50,ins=185,R=100,A4=(-30,-55,-70,-15),dy=0):
    w=4*T(ang)*(H-s+ov)+s; p=glyph('W',H,s,w,ov=ov)[0]
    parts=[('plate',rrect(0,0,aw,ah,R),'plate'),('letter-w1',moved(p,(aw-w)/2,(ah-H)/2+dy),'ink')]
    for i,((x,y),a) in enumerate(zip([(ins,ins),(aw-ins,ins),(ins,ah-ins),(aw-ins,ah-ins)],A4),1):
        d,sl=screw(x,y,r,slot,a,.1); parts+=[(f'screw-{i}',d,'ink'),(f'slot-{i}',sl,'plate')]
    return parts,(0,0,aw,ah)
def build_small():
    p=glyph('W',160,39,232,ov=3)[0]
    parts=[('plate',rrect(0,0,320,320,30),'plate'),('letter-w1',moved(p,44,80),'ink')]
    for i,(x,y) in enumerate([(40,40),(280,40),(40,280),(280,280)],1): parts.append((f'screw-{i}',circle(x,y,21),'ink'))
    return parts,(0,0,320,320)
def write(name,built,col,title):
    parts,(x,y,w,h)=built; g=lambda v:('%.2f'%v).rstrip('0').rstrip('.')
    s=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{g(x)} {g(y)} {g(w)} {g(h)}" role="img"><title>{title}</title>'
    s+=''.join(f'<path id="{i}" fill="{col[k]}" fill-rule="evenodd" d="{d_of(p)}"/>' for i,p,k in parts)+'</svg>\n'
    open(os.path.join(OUT,name),'w').write(s)
def mono(built):
    """one colour: plate with letters and screw heads cut out; the slot bars stay, tied to the plate"""
    parts,box=built; d=dict((i,p) for i,p,_ in parts); plate=d['plate']; slots=[]
    for i,p in d.items():
        if i=='plate' or i.startswith('slot'): continue
        if i.startswith('screw') and 'slot'+i[5:] in d: p=diff(p,d['slot'+i[5:]])
        plate=diff(plate,p)
    return [('plate',plate,'plate')],box
if __name__=='__main__':
    C=dict(plate=BR,ink=G); mk,sm,lk,st=build_mark(),build_small(),build_lockup(),build_stack()
    for n,b,c,t in [('mark.svg',mk,C,'Will Contact'),('mark-dark.svg',mk,C,'Will Contact'),('mark-small.svg',sm,C,'Will Contact'),('mark-small-dark.svg',sm,C,'Will Contact'),
                    ('lockup.svg',lk,C,'Will Contact'),('lockup-dark.svg',lk,C,'Will Contact'),('lockup-stacked.svg',st,C,'Will Contact'),('lockup-stacked-dark.svg',st,C,'Will Contact'),('lockup-mono.svg',mono(lk),dict(plate=G),'Will Contact'),('mark-mono.svg',mono(mk),dict(plate=G),'Will Contact')]: write(n,b,c,t)
    # black-first proofs
    for n,b in [('black-mark.svg',mk),('black-lockup.svg',lk),('black-small.svg',sm),('black-stacked.svg',st)]: write('work/'+n,mono(b),dict(plate='#000'),'Will Contact')
    print('lockup',lk[1],'ratio',round(lk[1][2]/lk[1][3],2))
