import json,re,sys,os
sys.path.insert(0,os.path.dirname(__file__))
import build as B
P=json.load(open(f'{B.OUT}/plan.json')); err=[]
wc=lambda t:len([x for x in t.split() if re.search(r'\w',x)])
E=lambda *a:err.append(' '.join(map(str,a)))
need={'week','dates','object','theme','belief','film','still','posts','words_post','email','call_to_action','sources'}
if len(P)!=12: E('weeks',len(P))
for w in P:
    n=w['week']; f=w['film']
    if need-set(w): E(n,'missing',need-set(w))
    tot=sum(wc(b['words']) for b in f['beats']); mx=max(wc(b['words'])+wc(b.get('held','')) for b in f['beats'])
    ends=[tuple(map(float,b['t'].split('-'))) for b in f['beats']]
    if tot>14: E(n,'film words',tot)
    if mx>7: E(n,'at once',mx)
    if not 8<=f['seconds']<=10 or ends[-1][1]!=f['seconds'] or ends[0][0]!=0: E(n,'seconds')
    if any(a[1]!=b[0] for a,b in zip(ends,ends[1:])): E(n,'beat gap',ends)
    if 'wordmark' not in f['beats'][-1]['what_we_see']: E(n,'no logo end')
    if not any(f['end_line'] in b['words'] for b in f['beats']): E(n,'end_line not on screen')
    h=wc(w['still']['headline'])
    if h>9: E(n,'still headline',h)
    for k in ('posts','words_post'):
        x=re.sub(r'https?://\S+','x'*23,w[k]['x'])
        if len(x)>280: E(n,k,'X',len(x))
    if (w['email'] is not None)!=(n in (1,3,5,7,9,11)): E(n,'email')
    c=wc(w['call_to_action'])
    if not 2<=c<=6: E(n,'cta',c)
    for s in w['sources']:
        if not all(s.get(k) for k in('title','publisher','year','url','figure','label')): E(n,'source')
    print(f"wk{n:>2} film {tot:>2} words, max {mx} at once, {f['seconds']}s | still {h} | X {len(w['posts']['x'])}/{len(w['words_post']['x'])} | LI {wc(w['posts']['linkedin'])}/{wc(w['words_post']['linkedin'])} | email {wc(w['email']['body']) if w['email'] else '-'}")
if len({w['object'] for w in P})!=12: E('objects repeat')
for i,g in enumerate(B.GOOGLE,1):
    for h in g['h']:
        if len(h)>30: E('G',i,len(h),h)
        if '!' in h: E('G',i,'!')
    for d in g['d']:
        if len(d)>90: E('G',i,len(d),d)
for i,m in enumerate(B.META,1):
    for k,l in (('primary',125),('headline',40),('description',30)):
        if len(m[k])>l: E('Meta',i,k,len(m[k]))
if len(B.GOOGLE)!=10 or len(B.META)!=5: E('ad count')
ban=r"revolutioni[sz]|seamless|\bunlock|game.?chang|24/7|never miss|fast-paced|delve|testament|cutting-edge|unleash|\brealm|pinnacle|\blandscape\b|leverag|robust|synerg|world-class|crucial|beacon|groundbreaking|empower|best-in-class|forefront|harness|elevate|tapestry|trusted by|\bOutreach\b|\bWC\b"
allt=B.TXT+[(f"week {w['week']} see",b['what_we_see']) for w in P for b in w['film']['beats']]+[(f"week {w['week']} belief",w['belief']) for w in P]
for p,t in allt:
    if re.search(ban,t,re.I): E('banned',p,re.search(ban,t,re.I)[0])
    if '—' in t: E('em dash',p)
    if re.search(r'#\w',t): E('hashtag',p)
    if re.search(r'[\U0001F000-\U0001FAFF\u2600-\u27BF]',t): E('emoji',p)
    if re.search(r'\d+ seconds|seconds later',t,re.I): E('seconds promise',p)
    if re.search(r"\b(it|this|that)(’s| is)(n’t| not) (just |only )?[^.,]{1,40}[,.;] (it|this|that)(’s| is) ",t,re.I): E('not X its Y?',p,re.search(r"\b(it|this|that)(’s| is)(n’t| not)[^.]*\.?[^.]*",t,re.I)[0][:90])
    if ('post' in p or 'email.body' in p) and re.match(r'[^.!:\n]*\?',t.replace('Hi,\n\n','').strip('“')): E('question opener',p,t[:60])
for fn in ('campaign.md','ads.md','check-before-posting.md'):
    s=open(f'{B.OUT}/{fn}').read()
    if '—' in s: E('em dash in',fn)
    if 'NOT FOUND' in s: E('missing location in',fn)
print('\nPROBLEMS:' if err else '\nALL CHECKS PASS'); print('\n'.join(err))
