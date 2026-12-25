# The 3D studio (HyperFrames + three.js 0.187)

Everything is in this folder. `app/` is one HyperFrames project; films are separate
composition files in `app/films/`. HyperFrames asks for each frame by time (`hf-seek`), so **every moving thing must be a
pure function of t**: no timers, no requestAnimationFrame, no Math.random (use `rand(i)`), no state carried between frames.

**World.** 1 unit = 10 cm. Desk top is y = 0 (about x -11..11, z -4.4..5.5). Green wall at z = -4.6. The camera looks toward -z.
A phone is .78 x 1.62 x .085. A mug is about .9 tall.

**Files** (shared, read only unless your task says otherwise)
- `app/set/studio.js`: stage, camera, lights, soft shadows, focus blur, motion blur, grade; helpers `seg, spring, ring, lerp, clamp, ease, rand`; `film(id, {...build})`.
- `app/set/base.js`: `materials()` (walnut, brass, brassPolished, steel, paper, leather, ceramic, black, rubber, glass, greenEnamel,
  greenMatte, boneMatte, brassPaint, `simple()`, `std()`), `desk, wall, lamp, phone, screens, logo3d`, and geometry helpers
  `slab, rrect, lathe, profile, planar, shadow, RoundedBoxGeometry`.
- `app/set/type.js`: `say()` for words on screen, `endcard()` for the closing logo. `app/films/_template.html`: start from a copy.
- `app/set/props/*.js`: props made by other people. `app/audio/`: sounds, with `sfx.json` when ready.

**Camera.** `S.cam = {pos, look, fov, focus, aperture, roll}` set inside the update function. `aperture` .03 (deep) to .12 (dreamy).
`focus` is the point that is sharp. **Light.** `S.night(lampOn, moon)`, `S.morning(k)`, or set `S.lamp / S.win / S.hemi / S.scene.environmentIntensity / S.look`
directly. `lamp()` returns `{set(k), pull(k)}`.

**Speed rules (no graphics card here, all software).** Large surfaces use `simple()` materials (MeshStandard); clearcoat or `std()` only for small hero
parts. No transmission, no extra shadow-casting lights, at most one extra point light. Keep a prop under about 25k triangles.
Don't add or remove lights or toggle `visible` on a light during a film (it recompiles shaders mid-render).

**Look rules.** Real objects, real proportions, slightly imperfect: soft bevels on every edge, small rotations off the grid, contact with the
desk (nothing floats). Colours stay in the family: green, bone, brass, walnut, black, one muted red only if an object needs it.
No neon, no glow effects, no floating UI panels, no particles, no lens flares. An HTML box that covers part of the picture needs
`opacity:.999`, otherwise the browser clips the 3D canvas.

**Look at your work.** `node still.cjs films/x.html /abs/out.png --at 0.4,2,5 --samples 4 --scale .3 --cols 6` gives a contact sheet in seconds; then
use the Read tool on it. For one hero frame use `--at 3 --samples 8 --scale .6667`. Sixteen or more quick frames
(`--samples 1 --scale .2`) are the way to judge motion. Draft clip: `./render.sh films/x.html /abs/out.mp4 1 .4 12`. Never render finals
(the lead does that in a queue) and never run more than one render at a time: four cores are shared by many people.
Keep any single command under about a minute.

## Props reference: app/set/props/paper.js (finished)
All setters take k 0..1. Entries start fully written, so call `write(0)` first if you want to see the writing. `tip()` gives the pen point.
- `slipPad {text:{for,from,phone,time,message,tick:0|1|2|null}, thick, away:[x,y,z]}`: `write(k) tear(k) tip()`. The slip comes free at .72 and ends at `away`; its back is blank.
- `slip {text,seed}`: `write(k) pose({x,y,z,rx,ry,rz,curl:-1..1})`. y is the lowest point; fields you leave out reset.
- `spike {count:9,height,text,seed}`: `drop(k) level(n)`. The needle is thin and dark at night: give it a light edge.
- `envelope {letter:{head,lines,sign}, address:[]}`: `open(k)` first, then `slide(k)`.
- `calendar {day,month,weekday,next,away}`: `tear(k)`. - `book {open, day,month,weekday, entries:[{time,text,page:'left'|'right'}], written, title, ribbon}`: `write(k,i) turn(k) tip(i)`, hours 8 to 5.

## Props reference: app/set/props/room.js (finished; functions are async, setters 0..1 unless noted)
- `mug {x,y,z,ry,scale,level=.82}`: `level(k)`, `steam(k, tSeconds)` (use .6; weakest up close).
- `windowLight {lamp,aim:[x,z],from:1|-1,panes,pane,lampOff=.5,sun,leaves}`: `daybreak(k)`, `breeze(tSeconds)`. Create it after `lamp()`, then don't set the lights anywhere else.
- `door {x,y,z=8.5,ry,width=5.6,orbit,side=-9,lamp}`: `light(cold,warm)`, `.hook`, `.centre`. Create after desk, wall, lamp and props.
- `shopSign {on:doorApi,front='Closed',back='Open',size,drop,arm}`: `flip(k)`, `swing(tSeconds,amount)`, `knock(tSeconds,strength)`.
  Week 2: `door({orbit:9,lamp})`, `lamp({x:-2})`, `shopSign({on:door})`; circle `door.centre` at radius 9 to 10 from 0 deg (Closed) to 180 deg (Open) on the +x side.

## Props reference: app/set/props/metal.js (finished; k 0..1, angles in radians, all take {x,z,ry,scale})
- `bell {rim:'green'|'black'}`: `press(k)`, `ringing(seconds)`. - `plate {text,width,border}`: `screw(k,i?)`, `glint(k)`.
- `clock {mount:'desk'|'wall',y:3.3,dial:'numerals'|'batons',second:'red'|'brass'|false}`: `time(h,m,s,{tick})`, `jump(k,h,m,s,hours=1)`.
- `cords {to:[1,4],labels:[12],panel:'black'|'walnut'}`: `plug(i,k,socket?,sway?)`, `lit(socket,k)`; sockets 0 to 11, top row first. Heavy (45k triangles): nothing else complex in that shot.
- `keys {text,tag:'leather'|'enamel'}`: `drop(k,{from})` over .9 s, `pose({at:[x,z],ry,fan})`, `pose({hang:[x,y,z],swing})`. Use the leather tag.
- `pen {kind:'pen'|'pencil',color,stamp}`: `pose({tip,lift,lean,turn,roll})`, `rest({at,ry,rolling})`.
- Metal reflections jump to daylight when `S.lamp.intensity` drops below 2: hide that moment in the click of the lamp.
