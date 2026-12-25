import numpy as np
from PIL import Image
from scipy import ndimage as nd
import os; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'app/tex/'); rng=np.random.default_rng(11)
def noise(h,w,sy,sx,seed):
    r=np.random.default_rng(seed); n=nd.gaussian_filter(r.normal(0,1,(h,w)),(sy,sx),mode='wrap'); return (n-n.mean())/n.std()
def save(a,n,q=92):
    a=np.clip(a,0,1); Image.fromarray((a*255).round().astype('uint8')).save(O+n,quality=q)
# walnut: planks run along x. growth rings = warped sine of a slow field; pores = short dark dashes along the grain
H,W=1536,3072
yy,xx=np.mgrid[0:H,0:W]/H
warp=.9*noise(H,W,150,620,1)+.28*noise(H,W,40,330,2)+.10*noise(H,W,12,200,3)
f=(yy*7.0+warp*1.05); ring=(np.sin(f*2*np.pi)*.5+.5)**1.6
fine=noise(H,W,1.1,95,4)*.5+noise(H,W,2.6,170,5)*.5
pores=np.clip(noise(H,W,.75,13,6)-1.45,0,None); pores=pores/pores.max()
tone=noise(H,W,210,500,7)
v=np.clip(.50+.16*(ring-.4)+.075*fine+.07*tone,0,1)
c0=np.array([.135,.072,.040]); c1=np.array([.335,.196,.112]); c2=np.array([.475,.300,.180])
m=v[...,None]; col=np.where(m<.5,c0+(c1-c0)*(m/.5),c1+(c2-c1)*((m-.5)/.5)); col*=1-.62*np.clip(pores*2.2,0,1)[...,None]
save(col**(1/1.0),'walnut.jpg')
save(np.clip(.46+.05*fine-.05*ring+.32*np.clip(pores*2,0,1),0,1),'walnut_rough.jpg')
save(np.clip(.62+.05*fine+.05*ring-.55*np.clip(pores*2.2,0,1),0,1),'walnut_bump.jpg')
# brushed brass (streaks along x) and fine scuffs
b=.5+.10*noise(1024,1024,.7,120,20)+.05*noise(1024,1024,1.4,60,21); save(b,'brush.jpg')
s=.42+.05*noise(1024,1024,30,30,22)+.035*noise(1024,1024,.8,40,23)
for i in range(130):
    y,x=rng.integers(0,1024,2); L=rng.integers(20,140); a=rng.uniform(0,np.pi); 
    for k in range(L): s[int(y+np.sin(a)*k)%1024,int(x+np.cos(a)*k)%1024]+=.10
save(nd.gaussian_filter(s,.6,mode='wrap'),'brass_rough.jpg')
# paper, leather, plaster, rubber
p=.5+.10*noise(1024,1024,1.0,1.0,30)+.08*noise(1024,1024,5,5,31); save(p,'paper_bump.jpg')
pc=.965+.008*noise(1024,1024,3,3,32)+.010*noise(1024,1024,60,60,33); save(np.stack([pc,pc*.985,pc*.945],-1),'paper.jpg')
pts=rng.integers(0,1024,(5200,2)); lab=np.zeros((1024,1024)); 
from scipy.spatial import cKDTree
allp=np.concatenate([pts+np.array([dy,dx]) for dy in(-1024,0,1024) for dx in(-1024,0,1024)]); g=np.stack(np.mgrid[0:1024,0:1024],-1).reshape(-1,2)
d,_=cKDTree(allp).query(g+noise(1024,1024,6,6,34).reshape(-1,1)*2.2,k=2); e=(d[:,1]-d[:,0]).reshape(1024,1024); lea=1-np.exp(-(e/3.4)**1.3); save(nd.gaussian_filter(lea*.8+.1+.04*noise(1024,1024,2,2,35),.7,mode='wrap'),'leather_bump.jpg')
w=.5+.14*noise(1024,1024,22,22,36)+.05*noise(1024,1024,3,3,37); save(w,'plaster_bump.jpg')
