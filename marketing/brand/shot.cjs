// node shot.cjs page.html out.png [width height] [scale]   renders any local HTML file (or .svg) to PNG
const { chromium } = require('playwright'); const path=require('path');
(async()=>{ const [,, f, out, w=1440, h=900, s=1]=process.argv; const b=await chromium.launch(); const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:+s});
 await p.goto('file://'+path.resolve(f)); await p.evaluate(()=>document.fonts&&document.fonts.ready); await p.waitForTimeout(200); await p.screenshot({path:out}); await b.close(); })();
