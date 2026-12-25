"""Builds one 1440x900 board per logo plus the side-by-side board, all from the same layout, as .dc.html files.
usage: boards.py <project folder> <json with film/poster urls per direction or {}>"""
import json, re, sys, os
B=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../logos/'); OUT=sys.argv[1]; URL=json.load(open(sys.argv[2])) if len(sys.argv)>2 else {}
DIRS=[('plate','Desk nameplate'),('switch','The switch'),('ticks','Two ticks'),('line','One line')]
F="'Plus Jakarta Sans',system-ui,sans-serif"; G,BN,BR='#1E3B2E','#F3EEE2','#F0B64A'; n=0
def svg(d,f,css,label=None):
    global n; n+=1; t=open(f'{B}{d}/{f}').read(); t=re.sub(r'<\?xml.*?\?>|<!--.*?-->|<title>.*?</title>|<desc>.*?</desc>|<metadata>.*?</metadata>','',t,flags=re.S); vb=re.search(r'viewBox="([^"]+)"',t).group(1); body=re.search(r'<svg[^>]*>(.*)</svg>',t,re.S).group(1); root=re.search(r'<svg[^>]*>',t).group(0); fill=re.search(r'\sfill="([^"]+)"',root)
    body=re.sub(r'\sid="([^"]+)"',lambda m:f' id="{d}{n}-{m.group(1)}"',body); a=f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return f'<svg viewBox="{vb}" {a}{" fill=%s"%json.dumps(fill.group(1)) if fill else ""} style="display:block;{css}">{body.strip()}</svg>'
def ratio(d,f): v=[float(x) for x in re.split(r'[ ,]+',re.search(r'viewBox="([^"]+)"',open(f'{B}{d}/{f}').read()).group(1).strip())]; return v[2]/v[3]
def fit(d,f,w,h): r=ratio(d,f); return (w,w/r) if w/r<=h else (h*r,h)
def img(d,f,w,h,label=None): a,b=fit(d,f,w,h); return svg(d,f,f'width:{a:.1f}px;height:{b:.1f}px;flex:none',label)
def page(title,w,h,body,script='class Component extends DCLogic { renderVals() { return {}; } }'):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&amp;display=swap">
<style>body{{margin:0}} a{{color:{G}}} a:hover{{color:#12251D}}</style>
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
{script}
</script>
</body>
</html>
'''
def context(d):
    tab=f'<div style="display:flex;align-items:center;gap:9px;height:36px;padding:0 14px;background:#fff;border-radius:10px 10px 0 0;width:178px;box-sizing:border-box;font:600 13px {F};color:#26332C">{img(d,"mark-small.svg",16,16)}<span>WillContact</span></div>'
    nav=f'<div style="display:flex;align-items:center;justify-content:space-between;height:74px;padding:0 24px;background:{G};color:{BN};font:600 14px {F}">{img(d,"lockup-dark.svg",168,30,"WillContact")}<div style="display:flex;align-items:center;gap:20px"><span>Pricing</span><span>Sign in</span><span style="background:{BR};color:#16211B;padding:11px 18px;border-radius:99px;font-weight:700">Start free</span></div></div>'
    site=f'<div style="background:#D9D4C6;padding:22px 24px 0;height:100%;box-sizing:border-box;display:flex;flex-direction:column">{tab}{nav}<div style="flex:1;background:{G};color:{BN};padding:16px 24px;font:800 40px/1.05 {F};letter-spacing:-.03em">Your form gets<br>answered.</div></div>'
    wid=f'<div style="background:#fff;height:100%;box-sizing:border-box;padding:30px 28px;display:flex;flex-direction:column;justify-content:center;gap:14px;font:600 16px {F};color:#16211B"><div style="display:flex;align-items:center;justify-content:space-between;gap:16px;border:1.5px solid #D5D0C3;border-radius:99px;padding:13px 14px 13px 22px"><span>Calling you now</span><span style="background:{G};color:{BN};border-radius:99px;padding:9px 16px;font-size:14px">0:12</span></div><div style="display:flex;align-items:center;gap:7px;font:500 12px {F};color:#5B665F;padding-left:22px"><span>Powered by</span>{img(d,"lockup.svg",92,14,"WillContact")}</div></div>'
    r=ratio(d,'mark.svg'); s=196; ic=img(d,'mark-dark.svg',s*.62 if r<1.4 else s*.70,s*.56); plate=d=='plate'
    icon=f'<div style="background:{BN};height:100%;display:flex;align-items:center;justify-content:center"><div style="width:{s}px;height:{s}px;border-radius:46px;background:{BR if plate else G};display:flex;align-items:center;justify-content:center;overflow:hidden">{img(d,"mark.svg",s,s) if plate else ic}</div></div>'
    return site,wid,icon
VID='''class Component extends DCLogic {
  componentDidMount() { const v = document.querySelector('video'); this.q = matchMedia('(prefers-reduced-motion: reduce)'); this.f = () => { if (!v) return; if (this.q.matches) v.pause(); else { const p = v.play(); if (p) p.catch(() => {}); } }; this.f(); this.q.addEventListener('change', this.f); }
  componentWillUnmount() { this.q && this.q.removeEventListener('change', this.f); }
  renderVals() { return {}; }
}'''
for d,name in DIRS:
    if not os.path.exists(f'{B}{d}/lockup.svg'): continue
    u=URL.get(d,{}); site,wid,icon=context(d)
    film=f'<video src="{u["film"]}" poster="{u["poster"]}" muted loop playsinline controls preload="metadata" aria-label="{name}, brand film" style="display:block;width:960px;height:540px;object-fit:cover;background:#050B08"></video>' if u.get('film') else f'<div style="width:960px;height:540px;background:{G};display:flex;align-items:center;justify-content:center">{img(d,"mark-dark.svg",300,260)}</div>'
    body=f'''<div style="position:relative;width:1440px;height:900px;overflow:hidden;background:{BN};display:grid;grid-template-columns:960px 480px;grid-template-rows:540px 360px;font-family:{F}">
{film}
<div style="background:{BN};display:flex;align-items:center;justify-content:center">{img(d,"lockup.svg",372,170,"WillContact logo, "+name)}</div>
<div style="display:grid;grid-template-columns:560px 400px;height:360px"><div>{site}</div><div>{wid}</div></div>
{icon}
</div>'''
    open(f'{OUT}/Brand{name.replace(" ","").replace("The","")[0].upper()+name.replace(" ","").replace("The","")[1:]}.dc.html','w').write(page(f'{name}, logo direction',1440,900,body,VID if u.get('film') else 'class Component extends DCLogic { renderVals() { return {}; } }'))
have=[x for x in DIRS if os.path.exists(f'{B}{x[0]}/lockup.svg')]; W=1440; rows=''
for d,name in have:
    c=lambda bg,inner,j='center': f'<div style="background:{bg};display:flex;align-items:center;justify-content:{j};gap:18px;height:176px;box-sizing:border-box;padding:0 28px">{inner}</div>'
    rows+=c(BN,img(d,'lockup.svg',300,84,name))+c(G,img(d,'lockup-dark.svg',250,72))+c('#fff',''.join(img(d,'mark-small.svg',s*1.9,s) for s in (48,32,24,16)))+c(BN,img(d,'mark-mono.svg',130,92))+c('#fff',f'<span style="font:500 12px {F};color:#5B665F;white-space:nowrap">Powered by</span>'+img(d,'lockup.svg',92,14))
body=f'<div style="width:1440px;height:{176*len(have)+8*(len(have)-1)}px;background:#D9D4C6;display:grid;grid-template-columns:380px 310px 330px 210px 210px;row-gap:8px;overflow:hidden">{rows}</div>'
open(f'{OUT}/BrandCompare.dc.html','w').write(page('All logo directions, side by side',1440,176*len(have)+8*(len(have)-1),body)); print([d for d,_ in have],176*len(have)+8*(len(have)-1))
