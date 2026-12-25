from final import *
def coil(n=2,w=34,lw=62,lp=112,A=226,top=46,inrun=34,out=92,q=50,ls_=66,y1=116,j=.6,tr=None,run0=0,first=None,**k_):
    """a flat line, n tall loops, and the line again. all vertical parts are straight and fixed, only the turns are solved"""
    tr=tr or lp*.38; first=lp-tr if first is None else first; ns=[N(-inrun,0,0,ln=True),N(run0,0,0,j=j)] if inrun>0 else [N(0,0,0)]
    for k in range(n):
        xs=first+k*lp; ns+=[N(xs+lw,y1,90,ln=True,j=j),N(xs+lw,A-top,90,j=j),N(xs+lw*.86,A-top*.3,None,'xy'),N(xs+lw/2,A,180),N(xs+lw*.14,A-top*.3,None,'xy'),N(xs,A-top,-90,ln=True,j=j)]
        ns+=[N(xs,ls_,-90,j=j),N(xs+tr,0,0,'x' if k_.get('fx') else '')] if k<n-1 else [N(xs,q,-90,j=j),N(xs+q*.27,q*.27,None,'xy'),N(xs+q,0,0,ln=True,j=j),N(xs+out,0,0)]
    return solve(ns)
def ic(c,w,H=None,W=None,skel=False,bg=''):
    x0,x1,y0,y1=c.z.real.min()-w/2,c.z.real.max()+w/2,c.z.imag.min()-w/2,c.z.imag.max()+w/2
    st=f'height:{H}px' if H else f'width:{W}px'
    return f'<svg viewBox="{x0:.2f} {-y1:.2f} {x1-x0:.2f} {y1-y0:.2f}" style="{st}">'+poly(c,'#111',w)+(poly(c,'#f55',1.2) if skel else '')+f'</svg><small>{(x1-x0)/(y1-y0):.2f}</small>'
if __name__=='__main__':
    B=dict(A=246,lw=72,lp=128,top=48,inrun=22,out=100,y1=164,ls_=84,q=60,tr=46)
    M=[('y164',38,dict(B)),('y176 ls96',38,dict(B,y1=176,ls_=96)),('taller',38,dict(B,A=264,y1=176,ls_=92,tr=45)),('w34',34,dict(B,A=250,lw=68,lp=118,tr=42)),
       ('wider',40,dict(B,lw=80,lp=138,tr=50,y1=170,A=250,out=108,top=54)),('ls100 q68',38,dict(B,ls_=100,q=68,out=112,tr=48)),('S1',50,dict(B,lw=92,lp=158,A=250,out=104,inrun=0,top=62,q=62,tr=56,y1=164)),('S one',54,dict(n=1,lw=98,lp=146,A=240,out=128,inrun=0,top=64,q=66,tr=30,y1=156))]
    h='<body style="margin:14px;background:#fff;font:12px sans-serif"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:26px">'
    for k,w,kw in M:
        c=coil(w=w,**kw); h+=f'<div>{k}<br>{ic(c,w,H=230)}<br>'+' '.join(ic(c,w,W=s) for s in(48,32,24,16))+'</div>'
    open('m1.html','w').write(h)
