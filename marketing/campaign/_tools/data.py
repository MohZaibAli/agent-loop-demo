# Source of truth for the campaign. build.py turns this into plan.json, campaign.md, ads.md, check-before-posting.md
LF=dict(title="RESEARCH: Website Contact Forms and Lead Management – Uncovering Costly Mistakes",publisher="Leadferno (Aaron Weiche)",year=2024,
        url="https://leadferno.com/blog/research-website-contact-forms-and-lead-management-uncovering-costly-mistakes",
        label="Vendor study. Leadferno sells lead-messaging software.")
def lf(fig): return dict(LF,figure=fig)
VM=dict(title="The State of Speed to Lead in Home Services",publisher="Valve+Meter Performance Marketing",year=2018,
        url="https://valveandmeter.com/wp-content/uploads/2024/03/VM_Speed2Lead.pdf",
        figure="Test service requests sent through the web forms of 466 US home-service companies; 40% of the companies never responded within the five days tracked.",
        label="Older (reported December 2018) and by a marketing agency. Also reported by Pro Remodeler, Dec 20, 2018: https://www.proremodeler.com/business/financials/article/55187904/a-5-day-look-at-response-times")
HD=dict(title="2025 Lead Form Response Times & Trends",publisher="Hennessey Digital",year=2025,
        url="https://hennessey.com/2025-lead-form-response-time-study/",
        figure="1,333 US law firms contacted through their web forms between 10 am and noon local time, Q1 2025; 26% did not respond within seven days.",
        label="Vendor study. Hennessey Digital is a marketing agency for law firms.")

LOGO="The light falls away. The WillContact wordmark sits alone, bone on the dark green wall."

W=[
# ------------------------------------------------------------------ 1
dict(week=1,object="Tear-off calendar block",theme="How long is “shortly”?",
 belief="“We’ll reply shortly” turns into days at my place too, and people don’t wait days.",
 film=dict(title="Shortly",seconds=9,
  beats=[
   dict(t="0.0-1.2",what_we_see="Dead-on view of a desk calendar block. The top sheet is already tearing itself off. It curls toward us and drops out of frame. The caption reads like an auto-reply.",words="“We’ll reply shortly.” / MON"),
   dict(t="1.2-4.2",what_we_see="Three more sheets rip away, each a little faster. With every sheet the lamp dips and comes back, like a night going by.",words="TUE / WED / THU",held="“We’ll reply shortly.”"),
   dict(t="4.2-5.4",what_we_see="The caption goes. Friday’s sheet hangs on by one corner, thinks about it, and lets go.",words="FRI"),
   dict(t="5.4-7.5",what_we_see="There is no Saturday underneath. There is a note in blue ink, in a stranger’s handwriting. Everything is still.",words="Found someone else. Thanks though."),
   dict(t="7.5-9.0",what_we_see=LOGO,words="")],
  camera="Locked. Straight on, at the height of the block, close enough that the sheet fills most of the frame.",
  light="One lamp from the left. It dips once per sheet, so four nights pass in three seconds.",
  sound_cues=["paper tear on each sheet, slightly quicker each time","half a second of nothing before the note","lamp chain click on the logo"],
  end_line="Found someone else. Thanks though."),
 still=dict(headline="“Shortly” is not a day of the week.",
  what_we_see="The calendar block from above on bare walnut, torn sheets in a loose drift around it. Headline large in the empty dark half of the frame.",
  caption="Monday, Tuesday, Wednesday. Still no Shortly."),
 posts=dict(
  linkedin="""Every contact form makes the same promise. "Thanks, we'll get back to you shortly."

On Monday that's true. By Thursday it's a story.

January is when people finally do the thing. They join the gym, fix the tooth, ask about the kitchen. They fill out a form after dinner and then they wait to see who answers.

So before you buy a planner, try this. Fill out your own form tonight and time the reply. Don't warn the team.

We're building WillContact, an AI receptionist who answers those forms for you. More on her later. First, find out how long "shortly" is at your place.""",
  instagram="""Monday: "We'll reply shortly."
Friday: they found someone else.

Fill out your own contact form tonight and see how long "shortly" is at your place.""",
  x="""\"We'll reply shortly" is a fine thing to say on Monday. By Friday it's fiction. Fill out your own contact form tonight and time it."""),
 words_post=dict(
  linkedin="""A small January job for anyone with a website.

After dinner, open your own site on your phone. Fill out the contact form the way a stranger would, with a name the team won't recognize. Write down the time. Say nothing.

You're waiting for a person. The automatic "we got your message" doesn't count, and neither does "please call us during business hours," because you've already done your part.

If somebody gets back to you within the hour, buy them lunch. If it's Thursday and you're still waiting, so is everyone else who wrote this week.

Tell us what you found. The bad ones are more useful.""",
  x="""January job: fill out your own contact form tonight under a fake name. Don't tell the team. Write down when a person gets back to you. The auto-reply doesn't count."""),
 email=dict(subject="Fill out your own form tonight",preview="Fake name. Tell nobody. Write down the time.",
  body="""Hi,

A small job for the first week of January. It costs nothing and you can do it from the couch.

Open your website on your phone tonight. Fill out the contact form the way a stranger would, with a name your team won't know. Note the time. Then say nothing and wait.

What counts is the first reply from a person. The automatic "thanks, we got your message" doesn't.

If somebody gets back to you before you've brushed your teeth, great. If it's Thursday and you're still waiting, so is everybody else who wrote to you this week.

We're building WillContact, an AI receptionist who answers those forms with a text and then a phone call. It isn't open yet. We'll write every other week until it is, and you can leave any time from the link at the bottom.

Hit reply and tell us how long yours took.

The WillContact team"""),
 call_to_action="Fill out your own form tonight",link="none, it’s a dare",sources=[]),
# ------------------------------------------------------------------ 2
dict(week=2,object="Open/closed shop sign",theme="Two signs, two stories",
 belief="My form stays open all night, whether or not anyone is there.",
 film=dict(title="The other side of the sign",seconds=8,
  beats=[
   dict(t="0.0-1.0",what_we_see="A shop sign swings hard on its chain, as if the door has just been pulled shut. Cold streetlight comes through the glass.",words="CLOSED"),
   dict(t="1.0-3.2",what_we_see="The sign settles. The camera begins to walk around it.",words="You closed at six.",held="CLOSED"),
   dict(t="3.2-4.4",what_we_see="Edge-on, the sign is a thin line between blue street and warm room. No words.",words=""),
   dict(t="4.4-6.5",what_we_see="We arrive on the inside. The back of the same sign says the opposite, lamp-lit, with the empty desk behind it.",words="OPEN / Your form didn’t."),
   dict(t="6.5-8.0",what_we_see=LOGO,words="")],
  camera="One slow half circle around the sign, from the street side to the desk side.",
  light="Two lights that never mix: cold streetlight on CLOSED, warm lamp on OPEN. The camera carries us from one to the other.",
  sound_cues=["door shuts, chain rattles","street noise thins as we come round","room tone and a faint lamp hum on the desk side"],
  end_line="Your form didn’t."),
 still=dict(headline="You lock the door. The form stays open.",
  what_we_see="The sign seen exactly edge-on, a thin vertical line. Cold blue on the left of it, warm lamplight on the right.",
  caption="Same business, same night, two answers."),
 posts=dict(
  linkedin="""At six you flip the sign, kill the lights and check the door twice.

Your website does none of that. Around seven, somebody with a sore tooth or a dead water heater is filling out your form, and as far as they can tell you're open. The page loaded. It said "How can we help?"

Nobody is asking you to sit there until bedtime. You did your hours. But every night your business hangs out two signs, and they disagree.

We're building WillContact, an AI receptionist for the form. She'll take the late shift.""",
  instagram="""The door says closed. The form says "How can we help?"

Somebody is going to believe the form.""",
  x="""Every night your business hangs out two signs. The door says closed. The contact form says "How can we help?\""""),
 words_post=dict(
  linkedin="""Read your own contact page tonight, at about eight, the way a customer would.

"Get in touch today." Today is mostly over.

"We'd love to hear from you." You have. It's in the inbox.

"Someone will be in touch." This is the interesting one, because nobody has decided who.

So decide. Put a name on it, a time they check, and a backup for the days they're out. That fix is free and it works on Monday. We sell software for this and we'd still do that first.""",
  x="""\"Someone will be in touch." Decide who. Write the name down. It's the cheapest fix for a contact form and you don't need us for it."""),
 email=None,call_to_action="Decide who answers the form",link="none",sources=[]),
# ------------------------------------------------------------------ 3
dict(week=3,object="Paper spike and message slips",theme="Four in ten",
 belief="Plenty of good businesses never answer these. I might be one.",
 film=dict(title="Four on the spike",seconds=9,
  beats=[
   dict(t="0.0-1.6",what_we_see="Looking up from desk height. Ten message slips hang frozen in the air under the lamp, turning very slightly. Below them, one tall brass spike.",words="Ten people wrote in."),
   dict(t="1.6-3.4",what_we_see="Time starts again. Six slips sail off sideways, out of the light. Those got an answer.",words=""),
   dict(t="3.4-5.8",what_we_see="The other four drop straight down onto the spike. Thunk, thunk, thunk, thunk. The base shivers.",words="Four never heard back. / Leadferno, 2024"),
   dict(t="5.8-7.5",what_we_see="Focus moves to the top slip. The printed tick-box line has been crossed out in pen. All other print on the slips stays too soft to read.",words="WILL CALL AGAIN",held="Leadferno, 2024"),
   dict(t="7.5-9.0",what_we_see=LOGO,words="")],
  camera="Low, almost lying on the desk. One slow tilt down, following the slips from the lamp to the spike.",
  light="Lamp directly overhead. The paper glows from behind like leaves, the desk is nearly black.",
  sound_cues=["silence while time is stopped","a rush of paper when it starts","four thunks, evenly spaced"],
  end_line="Four never heard back."),
 still=dict(headline="Four in ten never heard back.",
  what_we_see="The full spike in hard profile on flat dark green, slips packed down to the base. Small line at the foot of the image: Leadferno, 2024, 225 small-business contact forms.",
  caption="42.6%, to be exact. Leadferno, 2024. They sell lead software, so read their method too."),
 posts=dict(
  linkedin="""In 2024 a software company called Leadferno filled out the contact forms of 225 small businesses. Home services, clinics, professional offices. Every message asked for an appointment, an estimate or a next step, and left a phone number.

Then they waited three weeks.

42.6% never got a single reply. (Leadferno sells software for this problem, and so will we. Their method is on the page, so judge it yourself.)

These were good shops. Each one ranked in the top ten on its local map and had at least 25 reviews. Nobody ignores a customer on purpose. The form lands in an inbox, and after closing time the inbox is nobody's job.

Go count your last ten.

https://leadferno.com/blog/research-website-contact-forms-and-lead-management-uncovering-costly-mistakes""",
  instagram="""A test message went to 225 small businesses through their own contact forms. 42.6% never answered.

Count your last ten.

Source: Leadferno, 2024. They sell lead software, so read the method and make up your own mind.""",
  x="""225 small-business contact forms, each filled out with a request for an appointment, an estimate or a next step. 42.6% never got one reply. Leadferno, 2024. They sell lead software. The method's on the page."""),
 words_post=dict(
  linkedin="""The other half of that Leadferno study is about the businesses that did write back.

Their first human reply took 17 hours and 49 minutes on average. Put that on a clock. Somebody fills out your form at 7 pm on Tuesday. The answer arrives at 12:49 on Wednesday. By then they've slept on it, mentioned it at work, and been handed the number of somebody's cousin.

Averages hide the quick ones. 10.6% of first replies came within the hour.

If that's you, put it on your contact page in plain words. "We usually call back the same evening" is a better line than anything about quality.

Source: Leadferno, 2024, 225 small-business forms. They sell lead software.""",
  x="""Of the small businesses that did answer a contact form, the first human reply took 17 hours 49 minutes on average. Write in at 7 pm, hear back at 12:49 the next day. Leadferno, 2024, a lead-software company."""),
 email=dict(subject="225 forms, and what came back",preview="Good shops, too. That’s the uncomfortable part.",
  body="""Hi,

In 2024 a software company called Leadferno filled out the contact forms of 225 small businesses. Home services, clinics, professional offices. Every message asked for an appointment, an estimate or a next step, with a phone number attached.

They tracked replies for three weeks. 42.6% of those messages never got one.

Each of those businesses ranked in the top ten on its local map and had at least 25 reviews, so somebody there cares. The form goes to an inbox, though, and after closing the inbox belongs to nobody.

Leadferno sells software for this problem, and so will we. Their method is written up here if you want to argue with it:
https://leadferno.com/blog/research-website-contact-forms-and-lead-management-uncovering-costly-mistakes

Now the version for your place. Find the last ten forms that came in. Next to each one, write when it arrived and when somebody answered. Ten lines on the back of an envelope will tell you more than any study.

If all ten got a reply, write back and tell us how you do it. We mean that.

The WillContact team"""),
 call_to_action="Count your last ten forms",link="Leadferno study",
 sources=[lf("225 small-business contact forms; 42.6% never received a single response in three weeks. First human reply averaged 17 hours 49 minutes; 10.6% of first replies came within an hour.")]),
# ------------------------------------------------------------------ 4
dict(week=4,object="Reception bell",theme="They tried next door",
 belief="People who don’t hear from me don’t wait. They ask the next business.",
 film=dict(title="Next door",seconds=9,
  beats=[
   dict(t="0.0-1.0",what_we_see="Extreme close-up of a polished bell dome with the whole empty room bent into its reflection. The plunger drops by itself. The reflection shivers.",words=""),
   dict(t="1.0-2.8",what_we_see="It drops again. Then three times fast. Whoever it is, they are getting impatient.",words=""),
   dict(t="2.8-5.2",what_we_see="Pulling back, we find a small printed card leaning against the bell.",words="We’ll reply in two business days."),
   dict(t="5.2-7.5",what_we_see="The bell goes still and the card slips out of focus. Far behind, in the dark, a second lamp clicks on over a second desk, and a second bell starts being pressed.",words="So they tried next door."),
   dict(t="7.5-9.0",what_we_see=LOGO,words="")],
  camera="One slow pull back, from the dome filling the frame to the desk with darkness behind it.",
  light="Tight pool of lamplight on the bell and black everywhere else, so the second lamp is a real event.",
  sound_cues=["ding","ding, then ding-ding-ding","long quiet","one smaller ding from far away"],
  end_line="So they tried next door."),
 still=dict(headline="They rang. Then they found a guy.",
  what_we_see="The bell alone at the bottom edge of a large, empty, flat green frame. A little dust on the dome.",
  caption="There is always a guy."),
 posts=dict(
  linkedin="""Somebody with no hot water has more than one tab open.

Valve+Meter, a marketing agency, sent service requests through the web forms of 466 US home-service companies. After five days, 40% hadn't answered. The study is from 2018 and agencies have something to sell, so take it with some salt. Then go look at last Friday's inbox.

Nobody would stand at a reception bell for two business days. Online they don't even have to walk next door. They hit the back button.

We're building WillContact, an AI receptionist who gets back to people while they're still thinking about it.""",
  instagram="""Ding.
Ding.
Dingdingding.

Then nothing. Then a ding from down the street.""",
  x="""Nobody stands at a reception bell for two business days. Online they don't even have to walk next door."""),
 words_post=dict(
  linkedin="""You'll find a forgotten one in the inbox this week. Everybody does. Here's a reply that beats "Sorry for the delay":

"Hi Dana, it's Rob from the shop. You asked about your water heater on Tuesday and we were slow. That's on us. If it's still cold, I can come Thursday at 8 or Friday after 3. If you've found someone, no hard feelings, just say so and I'll leave you alone."

It remembers what they asked. It has two real times in it. And it makes "no thanks" easy to type, so you'll at least know.

Steal it. Dana and Rob are made up and won't mind.""",
  x="""When you find a lead you forgot, say what they asked about, offer two real times, and give them an easy way to tell you they're all set. Skip "sorry for the delay.\""""),
 email=None,call_to_action="Text back the one you forgot",link="Valve+Meter study",sources=[VM]),
# ------------------------------------------------------------------ 5
dict(week=5,object="Phone",theme="7:48 pm",
 belief="When someone fills out the form, they get a text and a call, and I don’t have to do anything.",
 film=dict(title="You were on the couch",seconds=9,
  beats=[
   dict(t="0.0-1.6",what_we_see="Black. A phone screen wakes, seen from straight above, and the walnut appears around it in its light. One line of our real interface.",words="New form, 7:48 pm"),
   dict(t="1.6-3.6",what_we_see="The line changes by itself. A thin brass rule runs along under it while the call is on.",words="Calling Maya"),
   dict(t="3.6-5.2",what_we_see="The rule stops. The line changes once more and holds.",words="Booked Wed 10:30"),
   dict(t="5.2-7.5",what_we_see="We expect it to ring for us. It switches itself off instead, and the desk goes back to sleep. The caption sits in the dark.",words="You were on the couch."),
   dict(t="7.5-9.0",what_we_see=LOGO,words="")],
  camera="Locked. Straight down from above, the phone upright in the center of the frame.",
  light="The screen is the only light in the room. When it goes, everything goes.",
  sound_cues=["one soft tick when the screen wakes","a quiet line-ring, twice, heard as if through a wall","a pencil tick on Booked","no ringtone at any point"],
  end_line="You were on the couch."),
 still=dict(headline="7:48 pm. Booked. You kept your feet up.",
  what_we_see="Overhead: the lit phone on dark walnut showing one booking in our real interface, and the ring left by a mug that has gone home.",
  caption="A made-up evening. Hopefully a familiar couch."),
 posts=dict(
  linkedin="""7:48 pm. Maya fills out a dentist's contact form.

She gets a text, and then her phone rings. An AI receptionist asks about the tooth, offers two times the clinic has open and puts her down for Wednesday at 10:30. The dentist finds out in the morning, over coffee.

Maya is made up. The order of events is the product: form, text, call, booked. That's WillContact. Your form gets answered while your desk is empty.

Two things worth saying early. The caller is an AI, and we'll never dress her up as a person. And she only calls people who filled out your form.

She isn't on duty for customers yet. You'll see it here first.""",
  instagram="""7:48 pm. The form comes in. Maya gets a text, then a call from an AI receptionist, then a time on Wednesday.

The dentist was on the couch.

(Maya is made up. So is the dentist. The couch could be anyone's.)""",
  x="""7:48 pm, a form comes in. A text goes out, then a call from an AI receptionist. Booked for Wednesday at 10:30. The dentist was on the couch the whole time. That's WillContact."""),
 words_post=dict(
  linkedin="""Here's roughly how a call goes. It's a sample. We wrote it.

"Hi Maya, this is the AI receptionist at the dental office. You just sent us a note about a chipped tooth. Is it hurting right now?"

"A bit. Mostly I don't want to go to work like this."

"We have tomorrow at 10:30 or Thursday at 4. Which is better?"

"Tomorrow."

"Done. I'll text you the address. See you tomorrow, Maya."

Then she hangs up, which is an underrated skill. She asks the question you'd ask first, offers times from your calendar and lets people get on with their evening.""",
  x="""A sample call from our AI receptionist: she says who's calling, asks about the tooth, offers two times, books one, hangs up. No menu. No "your call is important to us.\""""),
 email=dict(subject="7:48 pm, somebody fills out your form",preview="What happens next, in order.",
  body="""Hi,

Here's what WillContact does, in the order it happens.

1. Somebody fills out the form on your site. It's the form you have now.

2. They get a text, so the next part isn't a surprise.

3. Their phone rings. It's an AI receptionist calling for your business. She asks about what they wrote, answers what she can from what you've taught her, and offers times from your calendar.

4. If they don't pick up, she texts and calls again.

5. You see it in the morning: who wrote, what they wanted, when they're coming in.

She only calls people who filled out your form. They asked to hear from you, so they do. And she's an AI. We say so, and we'd like you to say so too.

She isn't on duty for customers yet. There's a sample call on our site, though, so tell us where she sounds wrong. We'd rather hear it from you than from your customers.

https://willcontact.com

The WillContact team"""),
 call_to_action="See how a call goes",link="willcontact.com, sample call",sources=[]),
# ------------------------------------------------------------------ 6
dict(week=6,object="Sealed envelope",theme="Somebody wrote to you",
 belief="A booking request deserves an answer the same evening, and a text back is where it starts.",
 film=dict(title="Love letter",seconds=9,
  beats=[
   dict(t="0.0-1.6",what_we_see="A heavy bone-colored envelope, close, sealed with a plain disc of brass-colored wax. The wax cracks by itself.",words="Somebody wrote to you."),
   dict(t="1.6-3.0",what_we_see="The flap lifts. A card rises out slowly. We are expecting poetry.",words=""),
   dict(t="3.0-5.2",what_we_see="The card is a booking request, typed as plainly as a web form.",words="Can you fit me in Friday?"),
   dict(t="5.2-7.5",what_we_see="The card drops back in. The envelope turns over, seals itself with fresh wax and slides out of frame, back the way it came.",words="We wrote back."),
   dict(t="7.5-9.0",what_we_see=LOGO,words="")],
  camera="One slow push in at desk level, very shallow focus.",
  light="Candle-warm and low from the right, moving slightly. The only week with a flicker in it.",
  sound_cues=["wax snap","card sliding on paper","a soft press as the new seal goes down","envelope across wood"],
  end_line="We wrote back."),
 still=dict(headline="Roses optional. Reply required.",
  what_we_see="The envelope with its brass wax seal, square in the middle of a flat green frame. Headline above it in bone.",
  caption="Full on Friday? Say so tonight and offer Thursday."),
 posts=dict(
  linkedin="""Some people will tell you to wait three days before you reply. That's dating advice, and it isn't good dating advice either.

It's Valentine's week. The person who wrote to your salon at 8 pm wants one of two answers. "Yes, six works," or "We're full Friday, how's Thursday?" They'll take either. Silence sends them down the road.

WillContact texts first and then calls. She's an AI receptionist, she knows which slots you have open, and she has never once played it cool.""",
  instagram="""It looked like a love letter. It was somebody asking for a haircut on Friday.

Answer it anyway. WillContact is an AI receptionist who texts back, then calls.""",
  x="""Waiting three days to reply is a dating strategy, and a poor one. Valentine's week is a bad time to try it on customers."""),
 words_post=dict(
  linkedin="""If you run a salon, a florist or anything with a chair in it, you'll turn people away this week. Do it fast and put a time in it.

"We're booked solid Friday. Thursday at 5:30 is open. Want it?"

"Full through Sunday. I have Tuesday the 16th, and it'll be a lot calmer."

"I can't this week. Here's who I'd call."

That last one feels like losing. It's also the one people tell their friends about. A quick no with some help in it is still service, and they'll need a haircut in March.""",
  x="""\"We're full Friday, how's Thursday at 5:30?" sent tonight beats "Sorry, just saw this" sent Monday. Valentine's week, every week."""),
 email=None,call_to_action="See how she writes back",link="willcontact.com",sources=[]),
# ------------------------------------------------------------------ 7
dict(week=7,object="Patch cord and brass plug",theme="Sorry, I was driving",
 belief="A second try is worth making, and it will happen without me having to remember it.",
 film=dict(title="Second try",seconds=9,
  beats=[
   dict(t="0.0-1.2",what_we_see="A cloth-covered switchboard cord wakes up on the desk. Its brass plug lifts its head and sets off toward a brass socket.",words=""),
   dict(t="1.2-3.0",what_we_see="Plug meets socket. The little lamp above it stays dark. The plug backs out.",words="No answer."),
   dict(t="3.0-4.8",what_we_see="The cord flops down on the desk, finished.",words="Most stop here. / Leadferno, 2024"),
   dict(t="4.8-7.5",what_we_see="One loop twitches. The plug gets up, goes back and clicks home. The lamp comes on, amber, and the other end finally speaks.",words="“Sorry, I was driving.”"),
   dict(t="7.5-9.0",what_we_see=LOGO,words="")],
  camera="One sideways track, close, keeping pace with the plug. It stops when the plug stops.",
  light="Hard light raking low across the desk, long shadow of the cord. The amber jack lamp is the only new light and it arrives late.",
  sound_cues=["cloth cord dragging on wood","dull tap of a missed connection","flop","solid brass click","a second of line hum that opens into a room"],
  end_line="“Sorry, I was driving.”"),
 still=dict(headline="“Sorry, I was driving.” Booked on the second call.",
  what_we_see="Macro of the brass plug seated in its socket, amber lamp lit above it, cord running off the bottom of the frame.",
  caption="She didn’t take the first one personally."),
 posts=dict(
  linkedin="""People miss the first call. You do it too. You were driving, or up a ladder, or it was a number you didn't know.

In Leadferno's 2024 test of small-business contact forms, 65.5% made just one attempt to reach the lead. One. (They sell lead software, and the method is on their page.)

It makes sense. By the time you'd call again there are four other things on fire. So it goes on a sticky note, and the sticky note goes wherever they go.

If the person who filled out your form doesn't pick up, WillContact sends a text and calls again. She's an AI receptionist. She has no sticky notes.

https://leadferno.com/blog/research-website-contact-forms-and-lead-management-uncovering-costly-mistakes""",
  instagram="""First call, no answer. Most stop there.

Our AI receptionist sends a text and tries again.

"Sorry, I was driving."

(65.5% made just one attempt. Leadferno, 2024, a lead-software company.)""",
  x="""\"Sorry, I was driving" is worth a second call. In Leadferno's 2024 test of small-business forms, 65.5% tried once and stopped. They sell lead software, but still."""),
 words_post=dict(
  linkedin="""How to try twice without being a pest. Real estate agents and contractors, this one's for you.

Text before you call again, so your number isn't a stranger.

Say what they asked about. "About the two-bedroom you wrote in on" is a reason to pick up. "Just following up" is a reason to go into a tunnel.

Change the time of day. Someone who missed you at noon is probably at work at noon.

Then stop. Twice is thorough. Six times and they'll remember your name for the wrong reason.""",
  x="""Follow-up manners: text before you call again, say what they asked about, try a different time of day. Then leave them alone."""),
 email=dict(subject="“Sorry, I was driving”",preview="In praise of the second call.",
  body="""Hi,

Somebody fills out your form. You call. Nobody picks up.

What happens next at most places is a sticky note. In Leadferno's 2024 test of small-business contact forms, 65.5% made just one attempt to reach the person. They sell lead software, so read it with that in mind, but it rings true.

One missed call tells you very little. They were driving. They were in a meeting, or bathing a dog. Anyone who took the trouble to write to you probably still has the problem.

If you do this by hand, text first and mention what they asked about. Then call at a different time of day. Then let it go.

If you'd rather not do it by hand, that's the part WillContact was built for. When someone doesn't pick up, she texts and calls again. She's an AI receptionist, and she only calls people who filled out your form.

https://willcontact.com

The WillContact team"""),
 call_to_action="Give someone a second call",link="willcontact.com",
 sources=[lf("65.5% of businesses made just one attempt to reach the lead. (The same page also gives 65.9% for leads that received only one response.)")]),
# ------------------------------------------------------------------ 8
dict(week=8,object="Open appointment book",theme="Lunch stays lunch",
 belief="She books into my real openings, by my rules, and the calendar is still mine.",
 film=dict(title="Lunch stays lunch",seconds=10,
  beats=[
   dict(t="0.0-1.2",what_we_see="High view of an open appointment book at night. A name is writing itself in ink, with nobody holding a pen.",words="Maya"),
   dict(t="1.2-3.0",what_we_see="A second name goes in on the next line. The window light begins to turn from night to gray. Printed hours stay too small to read.",words="Luis / She books your gaps.",held="Maya"),
   dict(t="3.0-5.0",what_we_see="The caption goes. The ink moves down to a line already filled in, in heavy pencil, underlined twice. It stops there. It considers its options.",words="LUNCH",held="Maya / Luis"),
   dict(t="5.0-6.8",what_we_see="It hops over and writes on the line below. The page is in morning light now.",words="Ana",held="Maya / Luis / LUNCH"),
   dict(t="6.8-8.5",what_we_see="The names go soft. LUNCH stays sharp, with a crumb next to it.",words="Lunch stays lunch.",held="LUNCH"),
   dict(t="8.5-10.0",what_we_see="A page turns across the lens and leaves the green wall in morning shade. The WillContact wordmark sits alone in bone.",words="")],
  camera="Locked. High three-quarter angle, the open spread running corner to corner.",
  light="Night turns to morning across the page in about five seconds. Window light, no lamp.",
  sound_cues=["nib on paper","nib stops, taps once, thinks","a small hop","first birds, a cup set down"],
  end_line="Lunch stays lunch."),
 still=dict(headline="She never asks for lunch. She books around yours.",
  what_we_see="Close on the page in morning light: LUNCH in thick pencil, underlined twice, ink names tidy above and below it.",
  caption="The pencil outranks the ink."),
 posts=dict(
  linkedin="""Late February in an accounting office. The phone is ringing, the printer is out of toner, and somebody has just arrived with a shoebox.

Nobody is checking the contact form. Of course they aren't.

WillContact calls that person back for you. She's an AI receptionist. She asks what you'd ask (personal or business, new client or not) and offers times from your own calendar. If you've blocked out lunch, it stays blocked.

You come in, open the book, and there's a name in it.""",
  instagram="""She books your gaps. Lunch stays lunch.

An AI receptionist who reads your calendar before she offers a time.""",
  x="""Our AI receptionist books into the gaps in your calendar and leaves lunch alone. Somebody around here should."""),
 words_post=dict(
  linkedin="""Open next week's calendar and look at it like a new receptionist on her first morning.

Would she know you don't see new clients on Fridays in tax season? That 4 pm is really school pickup? That the last slot before lunch always runs over, because it always has?

Whoever books for you works from what's written down. That goes for a person, a booking page and our AI. So write it down. Block the lunch, block the pickup, and mark the two slots you'd give somebody brand new.

It's about one coffee's worth of work, and you'll thank yourself in March.""",
  x="""Your calendar knows about the 2 pm. It may not know about school pickup. Block it before somebody books it."""),
 email=None,call_to_action="Block your lunch first",link="willcontact.com",sources=[]),
# ------------------------------------------------------------------ 9
dict(week=9,object="Brass nameplate",theme="Yes, she’s an AI",
 belief="They’re straight about it being an AI, so I can be straight with my customers.",
 film=dict(title="The new receptionist",seconds=8,
  beats=[
   dict(t="0.0-1.4",what_we_see="Tight on a brass desk plate. The last letter is still being cut and a curl of brass drops away.",words="RECEPTION"),
   dict(t="1.4-4.0",what_we_see="A beat. The plate turns itself around to show its back, engraved in the same serious lettering.",words="AI. No coffee, thanks."),
   dict(t="4.0-6.5",what_we_see="It turns back to face front, straightens itself by a hair and sits there, on duty.",words="Ask her. She’ll tell you.",held="RECEPTION"),
   dict(t="6.5-8.0",what_we_see=LOGO,words="")],
  camera="Locked. Dead center at desk height, framed like a portrait.",
  light="One small, hard light from above on polished brass. Everything else is flat dark green.",
  sound_cues=["engraver’s scrape, then a puff of air","weighted brass turning on wood","one confident tap as it settles"],
  end_line="Ask her. She’ll tell you."),
 still=dict(headline="She’s an AI. She’ll tell you so herself.",
  what_we_see="The nameplate alone on the desk edge, back side showing: AI. No coffee, thanks.",
  caption="We’d want to know. So we say it."),
 posts=dict(
  linkedin="""The voice on the phone is an AI. We'd like to say that before anyone has to ask.

She gives the name of your business and says what the person wrote in about. Ask whether she's an AI and she says yes. She won't claim to be Jennifer from the front desk.

Some people would rather talk to a person. Fair enough. She can hand them to you.

What she's good at is small and useful: your hours, your prices, your address, a time that works. When she doesn't know, she doesn't guess.""",
  instagram="""RECEPTION.

Other side: AI. No coffee, thanks.

Ask our receptionist if she's an AI and she'll tell you. We'd want to know too.""",
  x="""Our receptionist is an AI. Ask her and she'll say so. She won't pretend to be Jennifer from the front desk, and your stapler is safe."""),
 words_post=dict(
  linkedin="""Five questions for anyone selling you an AI receptionist. Ask us too.

Does she admit she's an AI?

Who does she call, and did they ask to be called?

What does she do when she doesn't know the answer?

Can I read what was said?

How do I turn her off?

Good answers are short. If you get a brochure instead, keep your form the way it is.""",
  x="""Ask anyone selling an AI receptionist, us included: Does she admit it? Who does she call? What does she do when she doesn't know? How do I turn her off?"""),
 email=dict(subject="Yes, she’s an AI",preview="Five questions to ask us, and our answers.",
  body="""Hi,

If you're thinking about letting an AI call your customers, you should ask some blunt questions first. Here are five, with our answers.

Does she admit she's an AI? Yes. Ask her and she says so. She never claims to be a person.

Who does she call? People who filled out your form. Nobody else.

What if she doesn't know something? She doesn't guess. She answers from what you've taught her, and when something is urgent or unusual she comes to you.

Can I read what was said? Yes, every call has a transcript. You can switch recordings and transcripts off if you'd rather not keep them.

How do I turn her off? Take the line of code off your site. Your form goes back to doing what it did before.

Your customers will ask you the first one. "It's an AI, she books our appointments, and I'm here if you need me" is a perfectly good answer.

https://willcontact.com

The WillContact team"""),
 call_to_action="Ask her yourself",link="willcontact.com, call-me demo",sources=[]),
# ------------------------------------------------------------------ 10
dict(week=10,object="Wall clock",theme="Sunday takes an hour",
 belief="Setting this up is small: one line on the site, and my form stays the same.",
 film=dict(title="Sunday takes an hour",seconds=9,
  beats=[
   dict(t="0.0-1.0",what_we_see="Looking steeply up at a plain wall clock, ticks and no numerals, two o’clock. The second hand stops dead.",words=""),
   dict(t="1.0-3.6",what_we_see="The minute hand whips round once and the hour hand clunks from two to three. An hour, gone.",words="Sunday takes an hour."),
   dict(t="3.6-5.2",what_we_see="The clock looks almost sorry. The thin brass second hand works loose and falls off its pin.",words="Setup won’t."),
   dict(t="5.2-7.5",what_we_see="It lands flat across the bottom of the frame: one straight brass line, with the words sitting on it.",words="One line on your site."),
   dict(t="7.5-9.0",what_we_see=LOGO,words="")],
  camera="Steep low angle, starting a few degrees crooked. One slow roll that comes level as the hand lands.",
  light="Moonlight on the wall, gray and cool. One set of car headlights slides across as the hour jumps.",
  sound_cues=["ticking, already running","ticking stops","one heavy clunk for the hour","a thin metal ping as the hand lands","ticking resumes, softer"],
  end_line="One line on your site."),
 still=dict(headline="One line on your site. Same form.",
  what_we_see="The clock without its second hand. The hand lies underneath, a single straight brass line that underlines the headline on dark green.",
  caption="Your form stays where it is and looks the way it looks."),
 posts=dict(
  linkedin="""This Sunday the clocks go forward and most of us lose an hour. (Hawaii and most of Arizona, as you were.)

Setting up WillContact takes about ten minutes. You put one line of code on your site and your form stays exactly where it is. You tell the AI receptionist what your business does, in a sentence. She writes her own script and calls you first, so you can hear her before any customer does.

If "one line of code" made your shoulders go up, forward it to whoever built your site. It's the kind of email they like getting.""",
  instagram="""Sunday takes an hour. Setup won't.

One line on your site. The form you have now stays the form you have.""",
  x="""Clocks go forward Sunday. There goes an hour. Putting our AI receptionist on your site takes one line of code, and your form stays exactly as it is."""),
 words_post=dict(
  linkedin="""If you build websites for small businesses, you've had this email.

"The form isn't working."

You check. The form is working fine. It has been sending messages all month to an inbox nobody opens. It isn't your fault, and there's no polite way to say so.

WillContact goes on a client's site as one line of code. When somebody fills out the form, an AI receptionist texts them, calls them and offers a time from the client's calendar. You don't redesign anything.

There's an agency plan that covers several sites under your own brand. Try it on your own contact form first. Agencies are not famous for answering theirs.""",
  x="""Web designers know this email: "The form isn't working." The form is working. It's been writing to an inbox nobody opens."""),
 email=None,call_to_action="Put the line on your site",link="willcontact.com, sign-up",sources=[]),
# ------------------------------------------------------------------ 11
dict(week=11,object="Bunch of keys",theme="You keep the keys",
 belief="I stay in charge. The urgent ones reach me and the rest waits until morning.",
 film=dict(title="You keep the keys",seconds=9,
  beats=[
   dict(t="0.0-1.0",what_we_see="Evening sun, for once. A bunch of keys drops into frame, hits the desk, bounces and skids straight at us.",words=""),
   dict(t="1.0-3.0",what_we_see="They keep sliding, throwing long shadows, and we back away in front of them.",words="She runs the desk."),
   dict(t="3.0-5.2",what_we_see="They stop with half the bunch over the edge. The brass tag swings out over nothing, spins twice and settles facing us. It has a rule on it.",words="URGENT: CALL ME"),
   dict(t="5.2-7.5",what_we_see="The sun drops a little. The keys hold still.",words="You keep the keys.",held="URGENT: CALL ME"),
   dict(t="7.5-9.0",what_we_see="Dusk. The wordmark, bone on the dark green wall.",words="")],
  camera="Low, just above the desk edge. One slide backward, matched to the keys, stopping when they stop.",
  light="Low golden evening sun from the side. The only film shot in sunshine.",
  sound_cues=["keys land, loud","keys skid","tag ticks round twice","a sprinkler or a mower, far off"],
  end_line="You keep the keys."),
 still=dict(headline="She runs the desk. You’re still the boss.",
  what_we_see="Keys on the desk edge in low sun with the brass tag hanging over it: URGENT: CALL ME.",
  caption="Burst pipes reach you. Paint colors can wait."),
 posts=dict(
  linkedin="""It's light until about seven now. Go home.

You decide what the AI receptionist handles and what comes to you. For a burst pipe she calls you first, then the customer. Somebody pricing a deck for June gets a time for a site visit, and you read about it in the morning.

You give her the rules in ordinary sentences. "If water's still running, call me." "Never book Fridays." You change them the same way.

She runs the desk. You keep the keys.""",
  instagram="""The desk is covered. She calls you first about the urgent ones. The rest can wait until you've had dinner.

You set the rules for our AI receptionist in plain sentences.""",
  x="""Burst pipe: she calls you. Quote for a deck in June: she books the visit and lets you eat. You set the rules for the AI receptionist in plain sentences."""),
 words_post=dict(
  linkedin="""\"We're pretty good at answering our forms." You may well be. It's worth checking.

In early 2025 Hennessey Digital, a marketing agency for law firms, sent a message through the web forms of 1,333 US firms. They sent them between 10 am and noon, local time. Lights on, coffee made.

26% hadn't answered within seven days.

If you're in the other 74%, good for you, and we mean it. Then the question is what happens to the one that comes in on a warm Friday at six, when you've already found your keys.

https://hennessey.com/2025-lead-form-response-time-study/""",
  x="""1,333 US law firms got a web form message between 10 am and noon. 26% hadn't answered a week later. Coffee was made and everything. Hennessey Digital, 2025, an agency for law firms."""),
 email=dict(subject="What it costs, and who keeps the keys",preview="Prices, the free trial, and who stays in charge.",
  body="""Hi,

You've had a few emails from us about forms. This is the one with prices in it.

One site is $49 a month. Three sites are $149. Agencies pay $399 and can put it under their own brand. The first 14 days are free and we don't ask for a card.

For that, an AI receptionist answers your form. She texts the person, calls them, offers a time from your calendar, and tries again if they miss it.

You stay in charge. Tell her which jobs are urgent and she calls you first about those. Tell her what you don't do and she won't offer it. You give her the rules in plain sentences and change them whenever you like.

It isn't for everyone. If you get two forms a month and answer both, keep your money and buy a nice pen.

If you get more than you can keep up with, put her on your site this week and fill out your own form tonight. You'll know by bedtime.

https://willcontact.com

The WillContact team"""),
 call_to_action="Set your own rules",link="willcontact.com, sign-up",sources=[HD]),
# ------------------------------------------------------------------ 12
dict(week=12,object="Brass lamp with pull chain",theme="Lights off",
 belief="I can go home. The form gets answered, and trying it costs me nothing.",
 film=dict(title="Lights off",seconds=10,
  beats=[
   dict(t="0.0-1.0",what_we_see="The lamp, and for the first time the whole desk: calendar, spike, bell, book, keys, all small and in their places. The lamp chain gives itself a sharp tug. The light flickers.",words=""),
   dict(t="1.0-3.2",what_we_see="Another tug, more insistent. We are pulling slowly away.",words="Go home."),
   dict(t="3.2-4.4",what_we_see="A proper pull. Click. The film goes completely black, as if it has ended.",words=""),
   dict(t="4.4-6.4",what_we_see="Then, small in the dark, the phone lights up on its own.",words="We’ve got the form."),
   dict(t="6.4-8.5",what_we_see="Morning comes up over the same desk. The spike is empty. The lamp is off and still swinging its chain.",words="Good morning."),
   dict(t="8.5-10.0",what_we_see="The wordmark on the same green wall, now lit by the window. The only morning logo of the twelve.",words="")],
  camera="Wide, and one long slow pull back. The widest shot of the campaign.",
  light="Lamp, then nothing at all, then a phone, then morning.",
  sound_cues=["chain rattle","second rattle, impatient","click, and all room tone cuts out","one soft tick from the phone","morning: door, birds, keys in a lock"],
  end_line="We’ve got the form."),
 still=dict(headline="Go home. Your form gets answered.",
  what_we_see="The lamp switched off, chain hanging straight, the empty desk in early window light. Headline in bone on the green wall.",
  caption="Lamp off. Form on."),
 posts=dict(
  linkedin="""For eleven weeks we've shown you one desk after closing time. A calendar, a bell, a spike full of messages. Nobody ever came back to sit at it, and nobody should have to.

So this week we turn the lamp off.

Put one line on your site. When somebody fills out your form, an AI receptionist texts them, calls them and books them in. If they miss her, she tries again. The urgent ones come straight to you.

It's a long weekend for some of you. Start free, then go home. 14 days, no card.

https://willcontact.com""",
  instagram="""Lamp off. Form covered. Go home.

An AI receptionist texts and calls the people who fill out your form. 14 days free, no card. Link in bio.""",
  x="""Eleven weeks of one desk at night. This week we turn the lamp off. Our AI receptionist has the form. Start free, then go home. 14 days, no card."""),
 words_post=dict(
  linkedin="""Twelve weeks of posts, shorter.

People fill out your form after you've gone home.

A lot of them never hear back. (42.6% of 225 test messages, Leadferno, 2024.)

They ask someone else.

A text and a call that same evening is good manners, and an AI can do it as long as it's honest about being one.

If you only take one thing from us, take the free one from January. Fill out your own form tonight. If the answer is quick and kind, keep doing what you're doing. If it never comes, that's what we're for.""",
  x="""If you do one thing after twelve weeks of our desk: fill out your own contact form tonight. If the reply is good, keep going. If it never comes, that's what we're for."""),
 email=None,call_to_action="Start free",link="willcontact.com, sign-up",
 sources=[lf("225 small-business contact forms; 42.6% never received a single response in three weeks.")]),
]

META=[
 dict(week=3,name="Four in ten",creative="Week 3 film",primary="A test message went through 225 small-business contact forms. 42.6% never got a reply. Leadferno, 2024.",headline="Count your last ten forms",description="An AI receptionist for forms",button="Learn more"),
 dict(week=5,name="On the couch",creative="Week 5 film",primary="7:48 pm, a form comes in. A text, a call from an AI receptionist, a booking. You were on the couch.",headline="Your form, answered after hours",description="Text, call, booked",button="Learn more"),
 dict(week=6,name="Love letter (salons, spas, florists)",creative="Week 6 film",primary="It looked like a love letter. It was a haircut request for Friday. Our AI receptionist texts back, then calls.",headline="Somebody wrote to you",description="She writes back",button="Learn more"),
 dict(week=11,name="Keys (plumbing, HVAC, electrical)",creative="Week 11 film",primary="Burst pipe: she calls you first. Quote for June: she books it and lets you eat. An AI receptionist on your rules.",headline="She runs the desk. You keep the keys.",description="Urgent ones reach you",button="Sign up"),
 dict(week=12,name="Lights off",creative="Week 12 film",primary="One line on your site. When someone fills out the form, an AI receptionist texts, calls and books. Go home.",headline="Start free, then go home",description="14 days free. No card.",button="Sign up"),
]
GOOGLE=[
 dict(week=1,group="contact form follow up",h=["Contact Form Follow-Up","How Long Is “Shortly”?","A Text, Then a Phone Call","For the Form You Already Have"],
  d=["Someone fills out your form. An AI receptionist texts them, calls them and offers a time.","Works with the contact form on your site today. One line of code, nothing to redesign."]),
 dict(week=2,group="after hours answering for websites",h=["You Close. Your Form Doesn’t.","After-Hours Form Answering","AI Receptionist for Web Forms","Answered While You’re Home"],
  d=["Your form takes messages all evening. Give it a receptionist who texts and calls back.","She only calls people who filled out your form. She’s an AI and she’ll say so."]),
 dict(week=3,group="unanswered website leads",h=["Website Leads Going Quiet?","Four in Ten Never Hear Back","Answer the Forms You Get","Text and Call Each Form Lead"],
  d=["225 small-business forms tested, 42.6% never got a reply (Leadferno, 2024).","An AI receptionist texts and calls the people who write in, then books them in for you."]),
 dict(week=4,group="contractor lead follow up",h=["Lead Follow-Up for Contractors","Before They Try Next Door","AI Receptionist for the Trades","Quote Requests, Called Back"],
  d=["They filled out your form from under the sink. She texts, calls and books the visit.","Urgent jobs reach you first. The rest get a time from your calendar. You finish the job."]),
 dict(week=5,group="ai receptionist small business",h=["AI Receptionist for Your Form","Form In. Text. Call. Booked.","For Clinics, Trades and Salons","Hear a Sample Call"],
  d=["When someone fills out your form she texts, calls, answers questions and offers a time.","She’s an AI and says so. She only calls people who filled out the form on your site."]),
 dict(week=6,group="salon booking requests",h=["Booking Requests, Answered","AI Receptionist for Salons","Full Friday? She Offers Monday","Texts Back, Then Calls"],
  d=["They ask for Friday at six. She checks your calendar, texts back and calls to book it.","Keep the form on your site. She answers it while you’re busy with the person in the chair."]),
 dict(week=7,group="lead follow up calls",h=["The Second Call, Made for You","Automatic Lead Follow-Up","No Answer? She Tries Again","Web Form Leads, Called Back"],
  d=["If they don’t pick up, she sends a text and calls again. No sticky notes involved.","An AI receptionist for the people who fill out your form. She calls them and nobody else."]),
 dict(week=8,group="ai appointment booking accountant",h=["Books Into Your Own Calendar","AI Receptionist for Tax Season","New Client Calls, Booked","Lunch Stays Lunch"],
  d=["She asks new clients what you’d ask, then offers the openings in your own calendar.","Someone fills out your form during tax season. She texts, calls and finds them a time."]),
 dict(week=9,group="ai receptionist law firm",h=["AI Receptionist for Law Firms","She’s an AI. She’ll Say So.","Consultations, Booked by Phone","Five Questions to Ask Us"],
  d=["She calls people who filled out your form, asks what you need to know and books a time.","She never claims to be a person and never guesses. Unusual questions come to you."]),
 dict(week=10,group="ai receptionist for agencies",h=["AI Receptionist for Agencies","One Line on a Client’s Site","Their Form Stays the Same","Sold Under Your Own Brand"],
  d=["Your client’s form gets a text and a call back. You add one line and redesign nothing.","An agency plan for several client sites, under your brand. Try it on your own form first."]),
]
