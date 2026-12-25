import json,re,sys,os,datetime as D
sys.path.insert(0,os.path.dirname(__file__))
from data import W,META,GOOGLE
OUT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def smart(t):
    if t.startswith('http'): return t
    out=[]
    for para in t.split('\n'):
        o=True; b=''
        for i,c in enumerate(para):
            if c=='"': b+='“' if o else '”'; o=not o
            elif c=="'": b+='’'
            else: b+=c
        assert o,('unbalanced quotes',para)
        out.append(b)
    return '\n'.join(out)
def walk(x):
    if isinstance(x,str): return smart(x)
    if isinstance(x,list): return [walk(i) for i in x]
    if isinstance(x,dict): return {k:walk(v) for k,v in x.items()}
    return x
W=walk(W); META=walk(META); GOOGLE=walk(GOOGLE)
# ---- dates
S=D.date(2027,1,4)
def fd(d): return d.strftime('%a %b ')+str(d.day)
for w in W:
    a=S+D.timedelta(7*(w['week']-1)); b=a+D.timedelta(6)
    w['dates']=f"{a.strftime('%b')} {a.day} to {b.strftime('%b')} {b.day}, 2027"
    days=dict(film=a+D.timedelta(1),words_post=a+D.timedelta(3),still=a+D.timedelta(5))
    if w['week']==12: days['still']=a+D.timedelta(4)
    if w['email']: days['email']=a+D.timedelta(2)
    w['post_days']={k:fd(v) for k,v in sorted(days.items(),key=lambda kv:kv[1])}
order=['week','dates','post_days','object','theme','belief','film','still','posts','words_post','email','call_to_action','sources']
plan=[{k:w[k] for k in order} for w in W]
json.dump(plan,open(f'{OUT}/plan.json','w'),ensure_ascii=False,indent=2)
# ---- campaign.md
L=[]; A=L.append
q=lambda t:'\n'.join('> '+l if l else '>' for l in t.split('\n'))
A('# The desk at night\n\nWillContact launch campaign. Twelve weeks, January 4 to March 28, 2027, United States.\n')
A('## The idea in five lines\n')
A('1. Every week shows one object on an empty desk after closing time.')
A('2. The object says something true about a lead nobody answered.')
A('3. Weeks 1 to 4 make that sting a little. Weeks 5 to 8 show how the form gets answered. Weeks 9 to 12 deal with the doubts and ask for the sign-up.')
A('4. No people, no faces, no hands. Things move by themselves, which is funny the first time and the whole promise by the twelfth.')
A('5. In week 12 the lamp turns itself off, because the desk is covered.\n')
A('## Calendar\n')
A('Films go out at 7:48 pm Eastern on Tuesdays, the time on the phone in week 5. Words go out Thursday at 8 am, stills Saturday at 9 am, emails Wednesday at 8 am in odd weeks. The hours are a creative choice, so move them once your own numbers say something.\n')
A('| Week | Object | Film (LinkedIn, Instagram, X) | Email | Words (LinkedIn, X) | Still (Instagram, LinkedIn) | Call to action |')
A('|---|---|---|---|---|---|---|')
for w in W:
    p=w['post_days']
    A(f"| {w['week']} | {w['object']} | {p['film']}: {w['film']['title']} | {p.get('email','')} | {p['words_post']} | {p['still']} | {w['call_to_action']} |")
A('\nSeason hooks: January fresh start (1), Valentine’s week (6), tax season (8), clocks go forward Sunday March 14 (10), light evenings (11), Easter weekend, March 26 to 28 (12, so its still moves to Friday).\n')
A('**If sign-up isn’t open by March 1,** run weeks 9 to 12 with “Get on the list” in place of the sign-up lines. The exact swaps are in `check-before-posting.md`.\n')
A('## How the films differ\n')
A('| Week | Object | Camera | Light | Length |\n|---|---|---|---|---|')
for w in W: A(f"| {w['week']} | {w['object']} | {w['film']['camera']} | {w['film']['light']} | {w['film']['seconds']} s |")
A('\nFor whoever renders these: the words listed in each beat are everything a viewer should be able to read, props included. Any other print on a prop stays too small or too soft to read. The WillContact wordmark isn’t counted. A slash separates words on a prop from the caption. In `plan.json`, `words` are the new ones in that beat and `held` are the ones still showing from before. The phone in week 5 has to use the wording of the real interface, so change the film if the product says it differently. Keep words and the hero object clear of the top 12% and bottom 20% of the frame, where the apps put their buttons.\n')
for part,rng,intro in [('Part one: the problem',range(1,5),'Nobody is told off. The owner recognizes the evening.'),('Part two: how it works',range(5,9),'Form, text, call, second try, booking. One step a week.'),('Part three: doubts, then the ask',range(9,13),'Is it honest, is it a hassle, do I lose control, what do I risk.')]:
    A(f'## {part}\n\n{intro}\n')
    for w in [x for x in W if x['week'] in rng]:
        f=w['film']
        A(f"### Week {w['week']}. {w['object']}\n")
        A(f"{w['dates']}. Theme: **{w['theme']}**\n")
        A(f"What they should believe afterwards: {w['belief']}\n")
        A(f"**Film, {w['post_days']['film']}: “{f['title']}”** ({f['seconds']} seconds)\n")
        A('| Time | What we see | Words on screen |\n|---|---|---|')
        for b in f['beats']:
            t=b['words'] or ''
            if b.get('held'): t+=f" *(still showing: {b['held']})*"
            A(f"| {b['t']} | {b['what_we_see']} | {t} |")
        A(f"\nCamera: {f['camera']}  \nLight: {f['light']}  \nSound: {'; '.join(f['sound_cues'])}.\n")
        A('Post with the film\n')
        for k,n in (('linkedin','LinkedIn'),('instagram','Instagram'),('x','X')): A(f"*{n}*\n\n{q(w['posts'][k])}\n")
        if w['email']:
            e=w['email']; A(f"**Email, {w['post_days']['email']}**\n\nSubject: {e['subject']}  \nPreview: {e['preview']}\n\n{q(e['body'])}\n")
        A(f"**Words-only post, {w['post_days']['words_post']}**\n")
        for k,n in (('linkedin','LinkedIn'),('x','X')): A(f"*{n}*\n\n{q(w['words_post'][k])}\n")
        A(f"**Still, {w['post_days']['still']}**\n\nHeadline: **{w['still']['headline']}**  \nWhat we see: {w['still']['what_we_see']}  \nCaption: {w['still']['caption']}\n")
        A(f"**Call to action:** {w['call_to_action']} ({w['link']})\n")
        for s in w['sources']: A(f"**Source:** {s['title']}, {s['publisher']}, {s['year']}. {s['figure']} {s['label']} {s['url']}\n")
open(f'{OUT}/campaign.md','w').write('\n'.join(L))
# ---- ads.md
L=[];A=L.append
A('# Ads\n\nFive for Meta, ten for Google search. Each one belongs to a week. Meta 1 can run from week 3 and points at the study. Hold everything else until the page it points to works on a phone, and hold the two “Sign up” ads until sign-up is open.\n')
A('Limits checked by `_tools/validate.py`: Google headlines 30 characters, descriptions 90. Meta primary text 125, headline 40, description 30, so nothing gets cut off in the feed.\n\n## Meta\n')
for i,m in enumerate(META,1):
    A(f"### Meta {i}. {m['name']} (week {m['week']})\n\nCreative: {m['creative']}  \nPrimary text: {m['primary']}  \nHeadline: {m['headline']}  \nDescription: {m['description']}  \nButton: {m['button']}\n")
A('## Google search\n\nNo competitor names in the keywords. Add “jobs”, “salary”, “template” and “free number” as negatives.\n')
for i,g in enumerate(GOOGLE,1):
    A(f"### Google {i}. {g['group']} (week {g['week']})\n\n| | Text | Characters |\n|---|---|---|")
    for j,h in enumerate(g['h'],1): A(f"| Headline {j} | {h} | {len(h)} |")
    for j,d in enumerate(g['d'],1): A(f"| Description {j} | {d} | {len(d)} |")
    A('')
open(f'{OUT}/ads.md','w').write('\n'.join(L))
# ---- locations
def leaves(x,path=''):
    if isinstance(x,str): yield path,x
    elif isinstance(x,list):
        for i,v in enumerate(x): yield from leaves(v,f'{path}[{i+1}]' if not path.endswith('beats') else f'{path}[{i+1}]')
    elif isinstance(x,dict):
        for k,v in x.items(): yield from leaves(v,f'{path}.{k}' if path else k)
TXT=[]
for w in plan:
    for p,t in leaves({k:w[k] for k in ('film','still','posts','words_post','email','call_to_action') if w[k]}):
        if p.endswith('what_we_see') or '.sound' in p or p.endswith('.t') or p in ('film.light','film.camera'): continue
        TXT.append((f"week {w['week']} {p}",t))
for i,m in enumerate(META,1):
    for k in ('primary','headline','description','button'): TXT.append((f'ads Meta {i} {k}',m[k]))
for i,g in enumerate(GOOGLE,1):
    for j,h in enumerate(g['h'],1): TXT.append((f'ads Google {i} headline {j}',h))
    for j,h in enumerate(g['d'],1): TXT.append((f'ads Google {i} description {j}',h))
NAMES={'posts':'film post','words_post':'words post','linkedin':'LinkedIn','instagram':'Instagram','x':'X'}
def find(rx):
    r=[]
    for p,t in TXT:
        if re.search(rx,t,re.I):
            p=re.sub(r'\bposts\.(\w+)',lambda m:'film post '+NAMES.get(m[1],m[1]),p); p=re.sub(r'words_post\.(\w+)',lambda m:'words post '+NAMES.get(m[1],m[1]),p)
            p=re.sub(r'film\.beats\[(\d+)\]\.(words|held)',r'film beat \1',p).replace('film.end_line','film end line').replace('film.title','film title').replace('email.','email ').replace('still.','still ').replace('call_to_action','call to action')
            if p not in r: r.append(p)
    # group by week
    g={}
    for p in r:
        m=re.match(r'(week \d+|ads \w+ \d+) (.*)',p); g.setdefault(m[1],[]).append(m[2])
    return '; '.join(f"**{k[0].upper()+k[1:]}** {', '.join(v)}" for k,v in g.items()) or 'NOT FOUND'
if __name__=='__main__':
    from check import render
    open(f'{OUT}/check-before-posting.md','w').write(render(find))
    print('built')
