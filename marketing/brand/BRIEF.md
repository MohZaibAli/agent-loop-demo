# WillContact brand brief (read all of it first)

## The product
Someone fills in the contact form on a business's website. Within seconds they get a text, and then a phone call
from an AI receptionist who answers questions and books them in. If they don't pick up, she texts and calls again.
The business adds one line of code to its site; the form stays the same. Buyers are ordinary small businesses and the
agencies that serve them, not developers. The product was called "Outreach"; the new name is **WillContact**
(willcontact.com). The hero scene of the brand is a desk at night with nobody at it and one phone lighting up.

One sentence to hold on to: **your form gets answered while your desk is empty.**

## The client's taste (this decides whether the work lives or dies)
The client has said "AI slop" many times. What set it off: gradients and glows, icon tiles, comparison tables, dark toasts,
identical rounded cards, generic line icons, text pretending to be a logo, anything that looks like a template or a stock
icon, too much on screen, too much text, too much empty space.
What the client liked: one real photograph, bold type on one flat colour, real product interface, very few words,
things that feel like real objects, choosing between clearly different options.
Latest words: "Can you make this feel good?" Aim for warmth, weight, a small delight. Not clever for its own sake.

## Tokens
- green `#1E3B2E` (ink and dark ground), bone `#F3EEE2` (light ground), brass `#F0B64A` (accent), brass-ink `#B07A14`
- Plus Jakarta Sans, 500 to 800. Pill buttons.
- Brass on bone is about 1.6:1. Never put brass letters on bone, and never let the reading of a mark on bone depend on
  brass alone: on bone the shape must still read if the brass part vanished. Brass on green is fine.
- Flat colour in the logo itself. No gradients, no shadows, no glow in the logo files.

## Traps in the name
- "WC" means toilet in much of the world: never use the initials W+C. W alone is fine.
- If the W is split off as an icon *inside* the word, the rest reads "ill contact". A mark may stand beside the full
  word, but never replace the W of the word.
- In all caps as one word, WILLCONTACT hides "LLC". Two words in caps ("WILL CONTACT") is fine.
- Don't use: a handset icon, chat bubble with dots, sound-wave bars, crescent moon, headset, location pin, lightning bolt,
  signal rings, circular arrows, a coloured full stop, a smiley.

## Tools (already installed, no network needed)
- Python with fonttools, uharfbuzz, skia-pathops (union/difference/simplify), numpy, scipy, pillow:
  `python3` (the system Python's PIL is broken, use this one)
- `kit/outline.py` text to kerned vector letters (CLI or import). `kit/shot.cjs` HTML or SVG to PNG.
  `kit/sizes.cjs <folder> out.png` the size test sheet. Node's `playwright` works from any folder, no install.
- `kit/img/`: `desk-lit.jpg`, `desk-off.jpg` (night desk, 1920x1080), `desk-portrait-off.jpg` (1080x1920), `morning.jpg`.
- Open every PNG you make with the Read tool and look at it. Judge with your eyes, not from the code.

## Hard limits
- Work only inside your own folder. Never edit `kit/`, another agent's folder, the repo at /home/user, or anything else.
- No AI image, video or audio generators, no paid services, no connectors, no web lookups of the name. Everything is drawn
  in code. Don't publish, upload, commit or message anyone. Don't spawn more agents.
- No invented statistics, testimonials or customer names.
- Names of people whose pronouns you don't know take "they".

## Added by the client: the logo-design skill (logo agents: use it)
The client sent this skill and wants it used: `github.com/kaankiziltug/logo-design-skill, skills/logo-design/` (read only).
Read `SKILL.md`, then `references/visual-techniques.md`, `references/svg-construction.md`, `references/testing-checklist.md`
and `references/critique.md`. Your direction is already chosen and the lead handles the client checkpoint, so skip its
discovery questions, its three-concept rule, its kit phase and anything that asks the user. Use these parts:
- black first: get the form right in one flat colour before any brass;
- `python3 scripts/search_library.py ...` to find existing logos close to your idea, then look at them. If yours could be
  mistaken for one, change it. The library is for avoiding and learning, never tracing;
- `python3 scripts/svg_audit.py your.svg` on every final file, and fix what it flags or say why you kept it;
- `python3 scripts/preview_sheet.py your.svg --refs <three or four exemplary library files> -o preview.html`, screenshot it
  with `kit/shot.cjs`, and look: yours must look as resolved as theirs;
- the craft pass: letter test, junctions (no notches, slivers, lumps), peer test, literalness, mirror and upside-down reading.
Your deliverables, file names and limits stay as in your task.
