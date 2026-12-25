def render(f):
    L=[];A=L.append
    def table(head,rows):
        A('| '+' | '.join(head)+' |');A('|'+'---|'*len(head))
        for r in rows: A('| '+' | '.join(r)+' |')
        A('')
    A('# Check before posting\n')
    A('Locations are pulled from `plan.json` and `ads.md` by script. If you edit a line, run `_tools/build.py` again and this list updates.\n')
    A('## Fix these first\n')
    A('1. **Is she open for business?** Every line assumes a stage: weeks 1 to 4 say we’re still building her, week 5 says she isn’t on duty for customers yet, weeks 6 to 8 describe how she works, weeks 9 to 12 ask people to sign up. Confirm sign-up works by March 1 or use the swaps at the bottom of this page.')
    A('2. **Does she say she’s an AI?** This campaign says so everywhere, and the sample call in week 5 opens with “this is the AI receptionist.” The landing page script opens with “this is the receptionist” and the FAQ says she admits it only if asked. Make the product match the campaign before February 4.')
    A('3. **The landing page’s 9:12 pm call.** Federal telemarketing rules restrict some calls before 8 am and after 9 pm in the called person’s time zone. Whether that covers a call somebody asked for is a question for a lawyer. The campaign uses 7:48 pm to stay out of it. The landing page, and any 3D scene with the old time on the phone, should match.')
    A('4. **Who answers replies to our emails?** We ask people to write back in weeks 1, 3 and 5. A slow answer from a company that sells fast answers would be remembered.\n')
    A('## Placeholders\n')
    table(['What','Where','Needs'],[
     ['$49, $149, $399 a month',f(r'\$\d+'),'Final prices. They appear in one email only, on purpose.'],
     ['“14 days free, no card”',f(r'14 days|free trial|\bno card\b|ask for a card|costs me nothing'),'Final offer. The week 12 film leaves it out, so nothing needs re-rendering if it changes.'],
     ['“Start free” and “Sign up”',f(r'start free|^sign up$'),'Working sign-up page.'],
     ['willcontact.com and “link in bio”',f(r'willcontact\.com|link in bio'),'Domain live, page works on a phone, social handles claimed.'],
     ['Demo or sample call on the site',f(r'sample call on our site|ask her yourself|hear a sample call|see how a call goes'),'The call-me demo or a written sample call has to exist. The landing page number (628) 555-0100 is fictional and isn’t used here.'],
     ['“We’re building”, “isn’t open yet”, “isn’t on duty”',f(r'we’re building|isn’t open yet|every other week|isn’t on duty'),'True on the day. Change them if she opens sooner.'],
    ])
    A('## Things we say about the product\n\nThese come from the brief, the landing page or the product screens, with two exceptions I inferred: that she leaves blocked calendar time (lunch) alone, and that removing the line of code puts the form back as it was. Someone who has used the current build should tick each one.\n')
    table(['Claim','Where'],[
     ['Texts first, then calls, and tries again if they miss it',f(r'texts? (them|the person|and calls|back|first|goes out)|sends a text|a text, (and then|then)|get a text|gets a text|calls again|tries again|text, call|text\. call')],
     ['Says she’s an AI, never claims to be a person',f(r'she’ll (tell you|say so)|she says (so|yes)|we say so|ai and says so|admit|never claims|won’t (pretend|claim)|never dress|we say it|honest about')],
     ['Calls only people who filled out the form',f(r'only calls people|people who filled out your form\. nobody|calls them and nobody else')],
     ['Reads your calendar, respects blocked time, offers real openings',f(r'your (own )?calendar|open slots|slots you have open|she books your gaps|books into the gaps|books around|client’s calendar')],
     ['Doesn’t guess, hands over what she doesn’t know',f(r'doesn’t guess|never guesses|hand them to you|comes? to you\b')],
     ['Calls the owner first about urgent jobs',f(r'calls you first(?!,)|she calls you\b|call me|reach you|straight to you|urgent')],
     ['Takes rules in plain sentences',f(r'plain sentences|ordinary sentences|writes her own script')],
     ['One line of code, form unchanged, about ten minutes',f(r'one line|line of code|ten minutes|setup won’t')],
     ['Writes her own script and calls the owner as a test before going live',f(r'writes her own script|hear her before')],
     ['Transcripts exist, and recording can be switched off',f(r'transcript')],
     ['Removing the line of code puts the form back as it was',f(r'line of code off')],
     ['Agency plan, several sites, own brand',f(r'agency plan|own brand')],
    ])
    A('## Evidence\n\nI opened each page and read the figure there on December 25, 2026. No other numbers about the market appear anywhere in the campaign.\n')
    table(['Figure','Source','Label','Where'],[
     ['42.6% of 225 small-business forms got no reply in three weeks (“four in ten”)','[Leadferno, 2024](https://leadferno.com/blog/research-website-contact-forms-and-lead-management-uncovering-costly-mistakes)','Vendor study, sells lead software. Page doesn’t name the country, so we don’t say “US.”',f(r'42\.6|four in ten|four never|ten people|225')],
     ['First human reply averaged 17 h 49 min; 10.6% of first replies within an hour','Same page','Same',f(r'17 hours|10\.6')],
     ['65.5% made one attempt (“Most stop here”)','Same page','Same. The page also prints 65.9% for a near-identical measure. We use the lower one.',f(r'65\.5|most stop')],
     ['40% of 466 US home-service companies never replied within five days','[Valve+Meter, 2018, PDF](https://valveandmeter.com/wp-content/uploads/2024/03/VM_Speed2Lead.pdf), also in [Pro Remodeler, Dec 2018](https://www.proremodeler.com/business/financials/article/55187904/a-5-day-look-at-response-times)','Old, and by a marketing agency. The post says both.',f(r'466')],
     ['26% of 1,333 US law firms didn’t reply within seven days; forms sent 10 am to noon','[Hennessey Digital, 2025](https://hennessey.com/2025-lead-form-response-time-study/)','Vendor study, agency for law firms. The page doesn’t say which weekdays.',f(r'1,333')],
    ])
    A('Found but left out: the often-quoted Harvard Business Review audit from 2011 (2,241 US companies, 23% never responded, 42-hour average). It is fifteen years old, one author ran InsideSales.com, and the [original](https://hbr.org/2011/03/the-short-life-of-online-sales-leads) is behind a paywall. I could only confirm the figures as quoted in a [2011 SmartCompany article](https://www.smartcompany.com.au/marketing/20110704-are-you-letting-online-leads-go-cold/). Clio’s law-firm figures were blocked to me, so they are out too. A UK dental test (40% silent after a week) is real but British and small.\n')
    A('The week 3 film, the week 3 still and the week 7 film carry “Leadferno, 2024” on screen. Ask Leadferno whether they mind being named in paid ads before Meta 1 and Google 3 run. The page those ads point to should show the source as well.\n')
    A('## For a lawyer\n\nQuestions, not advice. Ask before the first real call, and before weeks 5, 7 and 9 go out.\n')
    for t in [
     '**Consent for AI voice calls.** The FCC ruled in February 2024 that AI-generated voices count as “artificial” under the TCPA and need the called person’s prior express consent, with identification and, for marketing calls, a way to opt out ([FCC 24-17](https://docs.fcc.gov/public/attachments/FCC-24-17A1.pdf)). Does filling out a form with a phone number count, or does the form need its own wording? Our “nothing on your form changes” line may have to change. Where: '+f(r'form (stays|you have)|same form|form goes back|form stays'),
     '**Texts.** Consent wording, opt-out language, and carrier registration for business texting. Where: every line listed under “Texts first” above.',
     '**The second try.** How many attempts, how close together, and what happens after “stop.” Neither the brief nor the landing page mentions an opt-out, so the campaign doesn’t claim one. Where: '+f(r'(and|then) calls again|tries again|second (call|try)'),
     '**Calling hours.** 47 CFR 64.1200(c) and stricter state rules, by the time zone of the person called. Does she hold late forms until morning? Where: '+f(r'evening|7:48|after hours|after-hours|bedtime|tonight\. you|late shift|home'),
     '**Saying it’s an AI.** Several states have their own disclosure rules for bots. Should she say it in the first sentence every time? Where: week 5 words post, week 9 in full.',
     '**Recording.** Some states need everyone on the call to agree. Where: '+f(r'transcript|recording'),
     '**Health and legal details.** Dental, medical and law-office forms carry sensitive information. Check before targeting them. Where: '+f(r'dent(al|ist)|tooth|clinic|law (office|firm)|consultation'),
     '**Our own emails.** Sender address, unsubscribe link, and an opted-in list. Where: weeks 1, 3, 5, 7, 9, 11.',
     '**Using a made-up name on forms.** Week 1 suggests testing your own form under a fake name. Harmless on your own site, and worth a glance for clinics. Where: '+f(r'fake name|won’t (know|recognize)')]:
        A('- '+t)
    A('\n## Invented for the posts\n')
    A('Maya, Luis, Ana, Dana, Rob and the dentist don’t exist. The posts say so where a reader might wonder (weeks 4 and 5). Don’t present any of them as customers. “Bright Smile Dental” from the landing page is left out because real practices are likely to use that name.\n')
    A('## Dates\n')
    A('- Clocks go forward Sunday, March 14, 2027. Hawaii and most of Arizona don’t change. Where: '+f(r'clocks go|sunday takes|arizona'))
    A('- Valentine’s Day is a Sunday. “Tuesday the 16th” is right for 2027. Where: '+f(r'the 16th|valentine'))
    A('- “Light until about seven” holds for most of the lower 48 in mid-March. Skip it for Alaska and Hawaii targeting. Where: '+f(r'light until'))
    A('- Good Friday is March 26 and Easter is March 28. Not everyone gets a long weekend, and the post says “some of you.” Where: '+f(r'long weekend')+'\n')
    A('## If sign-up isn’t open by March 1\n')
    table(['Week','Says now','Say instead'],[
     ['9','Ask her yourself','Read our answers'],
     ['10','Put the line on your site','Get on the list'],
     ['11','“put her on your site this week and fill out your own form tonight. You’ll know by bedtime.”','“get on the list and we’ll write when she’s open. Until then, fill out your own form tonight.”'],
     ['12','“Start free, then go home. 14 days, no card.”','“Get on the list, then go home.”'],
     ['Meta 4 and 5','Sign up / Start free, then go home','Learn more / Get on the list, then go home'],
    ])
    A('No film mentions the price, the trial or the sign-up, so none of them needs rendering again.\n')
    return '\n'.join(L)
