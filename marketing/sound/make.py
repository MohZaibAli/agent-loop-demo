"""Rebuilds every WAV, sfx.json and demo_mix.wav. Same seeds, same result.

    python3 make.py            everything
    ... make.py text_in ring_soft                                                   only these (plus json and mix)

Using a sound in a film: start the file at (moment - transient_at), at suggested_gain_db.
All suggested gains share one scale, so any set of sounds sits right together; master the sum afterwards.
"""
import sys, os, json, wave
import numpy as np
from scipy import signal
from dsp import SR, N, db, hp, true_peak
from sounds import S
from measure import read, loud, fast, HERE

# name: (how loud it should be in a mix: K-weighted level of its loudest 125 ms; for the rooms, LUFS over the loop. What it is for)
USE = {
 'phone_buzz_wood':   (-20.5, 'One vibration of a phone on the wooden desk. Sync = motor starts.'),
 'phone_buzz_double': (-20.0, 'The hero phone waking up: two vibrations, second 0.47 s after the first. Sync = first motor start.'),
 'text_in':           (-16.5, 'Brand text sound: E then up a fourth to A on a wooden bar. Sync = first note, second is 128 ms later.'),
 'ring_soft':         (-16.0, 'Brand ringtone phrase, ends open on B. Sync = first note. Repeat every 3 s for a longer ring.'),
 'call_connect':      (-21.5, 'The call is picked up: soft relay, a breath of line, one low held-back note. Sync = first contact.'),
 'tick_1':            (-25.5, 'Pen ticks a box on paper. Sync = pen lands.'),
 'tick_2':            (-24.0, 'Second tick, a little brighter, longer and more final. Sync = pen lands.'),
 'pen_write':         (-29.0, 'A short word written by hand. Sync = pen lands.'),
 'switch_on':         (-22.0, 'Solid rocker switch. Sync = the snap.'),
 'lamp_chain':        (-24.5, 'Lamp pull chain: beads, click, chain settles. Sync = the click, so the light changes on it.'),
 'lamp_off':          (-25.0, 'Same lamp going off, lower and shorter. Sync = the click.'),
 'bell_desk':         (-18.0, 'Reception bell, one strike, tuned to E so it agrees with the music. Sync = hammer.'),
 'plug_in':           (-21.5, 'Brass plug seats in a socket. Sync = it seats.'),
 'cord_slide':        (-32.0, 'Cloth cord drawn over wood. Sync = the middle of the pull.'),
 'paper_slip':        (-30.5, 'One sheet slid across the desk. Sync = fastest point.'),
 'envelope_slide':    (-29.5, 'Envelope slid in, stops square. Sync = the stop.'),
 'page_turn':         (-28.5, 'Page lifts, turns, lands. Sync = it lands.'),
 'paper_tear':        (-26.0, 'Paper torn by hand. Sync = the main pull starts.'),
 'paper_on_spike':    (-24.0, 'Slip pushed on a bill spike: pop, slide, hand meets base. Sync = the base.'),
 'stamp':             (-20.5, 'Rubber stamp. Sync = the hit.'),
 'mug_down':          (-24.0, 'Half-full mug set down. Sync = first touch.'),
 'keys_down':         (-23.5, 'Keys dropped on the desk. Sync = first touch.'),
 'screw_turn':        (-28.0, 'Brass screw, last half turn into oak. Sync = driver engages.'),
 'plate_down':        (-23.0, 'Small brass plate set on wood. Sync = it falls flat.'),
 'clock_tick':        (-34.0, 'Clock, tick. Sync = main knock.'),
 'clock_tock':        (-34.0, 'Clock, tock. Sync = main knock.'),
 'sign_flip':         (-21.5, 'Wooden shop sign turns over and knocks the door glass. Sync = first knock.'),
 'whoosh_soft':       (-35.0, 'Air for a camera move, left to right. Sync = the swell at its fullest.'),
 'room_night':        (-48.0, 'Night room, exact 20 s loop: fan hum on A, faint clock. Loop end to start, no crossfade.'),
 'room_morning':      (-46.0, 'Morning room, exact 20 s loop: brighter air, distant street. Loop end to start, no crossfade.'),
 'end_chord':         (-15.5, 'The brand sound: E, up to A, then a soft A major. Sync = first note, A 0.215 s later, chord at 0.70 s.'),
 'bed_night':         (-37.5, 'Music under a night film, 14 s, open and unresolved. At this gain it is 12 dB under a pen tick; raise up to 6 dB where nothing quiet is happening. Sync = first note.'),
 'bed_morning':       (-37.5, 'Music under a morning film, 14 s, major. Same level rule as bed_night. Sync = first note.'),
}

def write(path, x):
    q = np.clip(np.round(x * (2**23 - 1)), -2**23, 2**23 - 1).astype('<i4')
    b = q.reshape(-1, 1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); w.writeframes(b)

def onset(x, about):
    """the exact start of the event nearest `about`: 20 % of the local peak, found in the finished file"""
    y = np.abs(hp(x, 120)).max(axis=1); a = max(0, N(about - .004)); s = y[a:N(about + .022)]
    return (a + int(np.argmax(s > .2 * s.max()))) / SR

SMOOTH = {'phone_buzz_wood', 'phone_buzz_double', 'cord_slide', 'paper_slip', 'whoosh_soft', 'paper_tear', 'screw_turn', 'room_night', 'room_morning', 'bed_night', 'bed_morning'}

def build(names):
    os.makedirs(f'{HERE}/wav', exist_ok=True); meta = {}
    old = json.load(open(f'{HERE}/sfx.json')) if os.path.exists(f'{HERE}/sfx.json') else {}
    for n in USE:
        if n not in names and n in old:
            meta[n] = old[n]; x = read(f'{HERE}/wav/{n}.wav')
        else:
            x, marks, sync = S[n](); path = f'{HERE}/wav/{n}.wav'
            if n.startswith('room'):                 # loops are written quiet: about -40 LUFS
                x = x / true_peak(x) * db(-20); write(path, x); x = x * db(-40 - loud(path, pad=False)[0])
            write(path, x)
            meta[n] = dict(file=f'wav/{n}.wav', seconds=round(len(x) / SR, 4), transient_at=round(sync if n in SMOOTH else onset(x, sync), 4))
        if n in names or n not in old:
            if len(marks) > 1: meta[n]['marks'] = [round(float(m), 3) for m in marks]      # every note or event, seconds into the file
        M = loud(f'{HERE}/wav/{n}.wav', pad=False)[0] if n.startswith('room') else fast(x)
        meta[n]['suggested_gain_db'] = round(USE[n][0] - M, 1); meta[n]['use'] = USE[n][1]
    json.dump(meta, open(f'{HERE}/sfx.json', 'w'), indent=1)
    return meta

def limiter(x, ceil_db):
    """2 ms look-ahead, 90 ms release, on the oversampled peak"""
    os_ = 4; pk = np.abs(signal.resample_poly(x, os_, 1, axis=0)).max(axis=1); pk = pk[:len(x) * os_].reshape(-1, os_).max(axis=1)
    g = np.minimum(1, db(ceil_db) / np.maximum(pk, 1e-9)); la = N(.002)
    from scipy.ndimage import minimum_filter1d
    g = minimum_filter1d(g, 2 * la + 1); a = np.exp(-1 / (.09 * SR)); y = np.empty_like(g); s = 1.
    for i, v in enumerate(g):
        s = v if v < s else a * s + (1 - a) * v; y[i] = s
    k = np.hanning(la * 2 + 3)[1:-1]; k /= k.sum(); y = np.convolve(np.pad(y, la, mode='edge'), k, 'valid')
    return x * y[:, None], 20 * np.log10(y.min())

def mix(meta, seconds, cues, target=-16., ceil_db=-1.4, out='demo_mix.wav'):
    """cues: (name, moment of its transient, extra gain). Loops and beds start at the top."""
    x = np.zeros((N(seconds), 2))
    for n, at, extra in cues:
        s = read(f'{HERE}/{meta[n]["file"]}') * db(meta[n]['suggested_gain_db'] + extra)
        i = N(at) - (0 if n.startswith(('room', 'bed')) else N(meta[n]['transient_at']))
        a = max(0, -i); i = max(0, i); j = min(len(x), i + len(s) - a); x[i:j] += s[a:a + j - i]
    f = N(.25); x[:f] *= np.linspace(0, 1, f)[:, None]; f = N(.45); x[-f:] *= (np.cos(np.linspace(0, np.pi / 2, f))**2)[:, None]
    path = f'{HERE}/{out}'; g = 0.; red = 0
    for _ in range(5):
        y, red = limiter(x * db(g), ceil_db); write(path, y); I = loud(path, pad=False)[0]
        if abs(I - target) < .1: break
        g += target - I
    I, M, TP = loud(path, pad=False)
    print(f'{out}: {len(y) / SR:.2f} s, integrated {I:.1f} LUFS, max momentary {M:.1f}, true peak {TP:.1f} dBTP, master gain {g:+.1f} dB, deepest limiting {red:.1f} dB')
    return y

DEMO = [('room_night', 0, 0), ('bed_night', 0, 0), ('phone_buzz_double', 1.0, 0), ('text_in', 1.6, 0), ('tick_1', 2.6, 0),
        ('ring_soft', 3.6, 0), ('call_connect', 5.6, 0), ('tick_2', 6.4, 0), ('end_chord', 7.0, 0)]

if __name__ == '__main__':
    meta = build([a for a in sys.argv[1:]] or list(USE))
    mix(meta, 9.0, DEMO)
