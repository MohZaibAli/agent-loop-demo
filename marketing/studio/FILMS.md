# Making a campaign film

Read, in order: `../brand/BRIEF.md` (product and the client's taste; skip the logo sections), `STUDIO.md`, `app/set/studio.js`, `app/set/base.js`,
`app/set/type.js`, the exported functions of the props you need in `app/set/props/*.js`, and your weeks in `../campaign/plan.json`.
Load the skills `animate` and `choreograph` and use their judgement on timing and overlap. Render `app/films/_look.html` once: that is the quality bar.

**For each of your weeks, two files** in `app/films/`:
1. `wNN.html` (for example `w04.html`), copied from `_template.html`: 1080x1920, composition id `wNN`, fps 24, duration from the plan. Follow the plan's
   beats, words, camera and light. You are the director: improve the staging when you see something better, but keep the words, the idea and the length.
2. `wNN-still.html`: 1080x1350, duration 1, one composed frame for the feed with the plan's still headline set with `say()`, and the small logo
   (`logos/current/lockup-dark.svg`, about 230 px wide) in a bottom corner. It should be a different picture from the film's frames, not a screenshot of it.

**Rules**
- The end: use `endcard()` with `from: 'light'` (dim or empty the scene first so the logo stands on dark green), or `'up'` / `'cut'` when that suits the rhythm. Hold the finished logo at least 1.4 s.
  The logo is read from `logos/current`; never hard-code its shape, because the client hasn't chosen one yet and every film will be re-rendered with it.
- Keep words inside x 84..996, clear of the bottom 300 px and the top 180 px (phones cover those with buttons), never over the hero object. One text style per film; sizes 84 to 130 px.
  Words must stay up long enough to read twice.
- First frame: a picture worth stopping for, already moving by 0.3 s. No fade in from black.
- Use at most one hero object, one camera move, one surprise. Weight and contact: things accelerate, land, settle, cast shadows.
- On the phone, name the caller "Your dentist" or what the plan says. Never "Bright Smile Dental" (real clinics use that name).
- No AI generators, no downloads, no new libraries, no network. Don't edit shared files: if a shared file or a prop has a bug that blocks you,
  copy the function into your film file, fix it there, and tell the lead.
- Sound: `app/audio/sfx.json` lists every sound with `transient_at` and `suggested_gain_db`. Add `<audio>` tags as in the template, so that the
  transient lands on the frame of its event (volume = 10^(dB/20)). Add `room_night` (or `room_morning`) under everything and `end_chord` on the logo. A sound may not start before 0.

**How to work.** Block all your films first with rough moves, look at 16-frame contact sheets, then refine one at a time: at least three rounds each, looking at
every sheet with the Read tool and naming what is wrong before you change it. Judge: is the first second worth stopping for; is the object recognisable at
thumbnail size; does the surprise land; do words and objects collide; does anything float, clip, flicker or pop between frames; is the light beautiful.
Finish with four good-quality frames per film (`--samples 8 --scale .5`) and one of the still (`--w 1080 --h 1350`). Keep single commands under a minute and
run only one render at a time: four cores are shared by many people. Don't render finals; the lead does that in a queue.
Save the four good frames as `look-wNN.png` in `review/`.
