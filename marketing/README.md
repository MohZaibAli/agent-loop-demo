# WillContact marketing

Logos, 3D films, sound and a 12-week launch campaign. Everything is drawn or synthesised in code, so nothing here costs
AI credits to change or re-render. Finished videos are not in git (they are large); they are on the design canvas and the
campaign page, and can be rendered again from here.

| Folder | What it is |
|---|---|
| `logos/` | Four logo directions as clean SVG: `plate` (desk nameplate), `switch`, `ticks` (two ticks), `line` (one line). Each has light, dark, one-colour and small-size files, and `notes.json` with the idea and its weak point. |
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

## Change the logo everywhere

Copy `lockup.svg` and `lockup-dark.svg` of the chosen logo into `studio/app/logos/current/`, then render again. Only the
last two seconds or so of a film depend on the logo, so `./render.sh films/w04.html ../final/w04-end.mp4 8 0.75 24 --start 6.5`
is enough to replace the ending. The current choice is `plate`, until the client decides.

## Not settled

The client hasn't chosen a logo. The domain, the social names and the trademark are unchecked. Prices and the trial offer are
placeholders. Nobody has listened to the sound beyond measuring it.
