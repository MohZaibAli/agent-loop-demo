# WillContact marketing

Logos, 3D films, sound and a 12-week launch campaign. Everything is drawn or synthesised in code, so nothing here costs
AI credits to change or re-render. Finished videos are not in git (they are large); they are on the design canvas and the
campaign page, and can be rendered again from here.

| Folder | What it is |
|---|---|
| `logos/` | `final/` is the finished logo, **The Switch**: wide, stacked, icon, browser tab, black and white, with a one-page sheet (`brand-sheet.pdf`) and the scripts that make them. The four folders beside it are the directions it was chosen from. |
| `studio/` | The 3D set and the films, for HyperFrames and three.js. `STUDIO.md` explains the set, `FILMS.md` how a film is made. `app/films/logo-*.html` are the logo films, `w01` to `w12` the weekly films, `wNN-still.html` the stills. |
| `sound/` | 33 sounds synthesised in Python. `python3 make.py` rebuilds them. |
| `campaign/` | `campaign.md` (calendar and all copy), `ads.md`, `plan.json` (the data), `check-before-posting.md` (placeholders, claims and legal questions: read it before posting). `build_page.py` fills the campaign page in `page/`. |
| `brand/` | The brief, the board layout and the logo tools. |

## Render

```bash
cd studio && ./setup.sh
node still.cjs films/w04.html /tmp/w04.png --at 0.4,2,3.3,6 --samples 4 --scale .3   # contact sheet in seconds
./render.sh films/w04.html ../final/w04.mp4 8 0.75 24                                # one finished film
echo "w04 8 0.75" >> queue.txt && ./queue.sh                                          # several, one after another
./master.sh w04 3.3                                                                   # loudness for social, plus a cover picture
```

Without a graphics card a 9-second film takes 15 to 40 minutes on four cores.

## The closing logo

Every film ends the same way: the word arrives with its switch off, the switch snaps up, the brass comes on. `endcard()` in
`studio/app/set/type.js` draws it; the logo files are in `studio/app/logos/current/`. Only that ending depends on the logo:
`./ending.sh w04` redraws it, rebuilds the sound from `app/films/_a_w04.html`, and joins it to the frames before it, which it
reads from `final/w04.mp4`.

## Not settled

The domain, the social names and the trademark are unchecked. Prices and the trial offer are
placeholders. Nobody has listened to the sound beyond measuring it.
