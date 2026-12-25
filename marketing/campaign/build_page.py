import json,sys,os; H=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path.insert(0,H+'_tools'); import data
P=json.load(open(H+'plan.json')); g=H+'page/'
for w in P:
    n=f"{w['week']:02d}"; w['has']={'film':os.path.exists(f'{g}films/w{n}.mp4'),'poster':os.path.exists(f'{g}posters/w{n}.jpg'),'still':os.path.exists(f'{g}stills/w{n}.jpg')}; w['film']={k:w['film'][k] for k in('title','seconds','beats','end_line')}
q=lambda s:(s or '').replace("'","’") if isinstance(s,str) else s
CHECK=[
 ['Fix these first',[
  ['Sign-up has to work by March 1','Weeks 9 to 12 ask people to sign up. If it isn’t open, use “Get on the list” instead.'],
  ['Say she’s an AI at the start of every call','The campaign says so everywhere. The landing page script opens with “this is the receptionist”, so the product has to match.'],
  ['Change the 9:12 pm call on the landing page','US telemarketing rules restrict some calls after 9 pm. The campaign uses 7:48 pm.'],
  ['Decide who answers the emails','Weeks 1, 3 and 5 ask people to write back.']]],
 ['Placeholders',[
  ['$49, $149 and $399 a month','Only in the week 11 email.'],
  ['“14 days free, no card”','Week 11 email, week 12 posts, Meta ad 5. No video shows it.'],
  ['willcontact.com and “link in bio”','The domain and the social handles aren’t checked or claimed yet.']]],
 ['Ask a lawyer',[
  ['Does filling out a form count as consent to an AI voice call?','The FCC treats AI voices as artificial voices, which need prior express consent.'],
  ['What wording do texts need, and how do people opt out?','The campaign doesn’t claim an opt-out, because the product doesn’t show one yet.'],
  ['Do late forms wait until morning?','Calling hours follow the time zone of the person called.'],
  ['Is recording allowed where your customers live?','Some states need everyone on the call to agree.']]]]
json.dump({'weeks':P,'meta':data.META,'google':data.GOOGLE,'check':CHECK},open(g+'data.json','w'),ensure_ascii=False); print({k:sum(w['has'][k] for w in P) for k in('film','poster','still')})
