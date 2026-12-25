"""Every sound. Each function returns (stereo array, marks in seconds, sync time)."""
import numpy as np
from scipy import signal
from scipy.signal import fftconvolve
from dsp import *

S = {}
def sound(fn):
    S[fn.__name__] = fn
    return fn

A3, E4, A4, B4, Cs5, E5 = 220.0, 329.63, 440.0, 493.88, 554.37, 659.26
L = LEAD

# ================================================================= the wooden bar (brand instrument)
def bar(f0, vel=1.0, contact=.0010, dur=1.8, ring=1.0, knock=.20, r=None, spot=.42, core=.13):
    """A tuned hardwood bar over a tube, struck with a wrapped mallet, resting on the desk.
    Bending modes undercut to about 1 : 3.93 : 9.55 (a plain bar would be 1 : 2.756 : 5.404);
    weak torsional modes between. Loss factor .006 rising with frequency, as in dry rosewood."""
    r = r or rng(f'bar{f0}')
    ratio = np.array([1, 1.83, 3.93, 5.6, 9.55, 16.6])
    amp   = np.array([1, .05, .66, .09, 1.0, .5])
    f = f0 * ratio * (1 + .002 * r.standard_normal(6))
    f[0] = f0
    eta = .0056 + .0036 * (f / 2000)
    t60 = loss_t60(f, eta, 1.2) * ring
    ir = bank(f[1:], t60[1:], amp[1:], dur)
    t = np.arange(N(dur)) / SR
    e = np.exp(-6.908 * t / t60[0])
    # the bar and its tube are two coupled resonators a fraction of a hertz apart
    ir += e * (.80 * np.sin(2 * np.pi * f0 * t) + .20 * np.sin(2 * np.pi * (f0 + .9) * t))
    # wrapped mallet: a long soft contact, with the hard core just felt through the wrapping
    F = forces([(0, 1, contact), (contact * .3, core, .00026)], .02, r, .18)
    y = drive(F, ir, dur)
    y /= np.abs(y).max()
    k = drive(forces([(0, 1, contact * 1.1)], .02, r, .3), desk(spot, .5), dur)
    y += knock * k / np.abs(k).max()
    return vel * y

def lay(dur, items):
    """items: (time, mono array, gain, pan) -> stereo"""
    out = np.zeros((N(dur), 2))
    for t, x, g, p in items:
        i = N(t); x = pan(x * g, p); j = min(len(out), i + len(x))
        out[i:j] += x[:j - i]
    return out

@sound
def text_in():
    r = rng('text_in')
    a = bar(E4, .72, .00088, 1.2, .72, .34, r)
    b = bar(A4, 1.0, .00080, 1.2, .82, .30, r, .47)
    return finish(in_room(lay(1.3, [(L, a, 1, -.12), (L + .128, b, 1, .10)]), .21)), [L, L + .128], L

@sound
def ring_soft():
    """the rising fourth twice (E-A, B-E), then an open B: a question that waits for an answer"""
    r = rng('ring'); g = .152
    seq = [(0, E4, .78), (1, A4, 1.0), (3, B4, .80), (4, E5, .92), (6.5, B4, .62)]
    items, marks = [], []
    for k, f, v in seq:
        t = L + k * g + (0 if k == 0 else .003 * r.standard_normal())
        items.append((t, bar(f, v, .00078, 1.3, .74, .24, r), 1, .22 * np.log2(f / A4)))
        marks.append(t)
    items.append((L, bar(A3 / 1, .34, .0019, 1.4, .55, .1, r), 1, -.1))
    items.append((L + 3 * g, bar(E4, .30, .0019, 1.4, .6, .1, r), 1, -.1))
    x = lay(1.9, items)
    n = N(1.8); x = x[:n]; x[-N(.30):] *= np.cos(np.linspace(0, np.pi / 2, N(.30)))[:, None]**1.5
    return finish(in_room(x, .21, tail=.05), seconds=1.85, tail_fade=.02), marks, L

@sound
def end_chord():
    """E, up a fourth to A, then the A major resolve, softer, rolled by hand"""
    r = rng('end')
    it = [(L, bar(E4, .74, .00092, 2.4, .95, .32, r), 1, -.12),
          (L + .215, bar(A4, 1.0, .00084, 2.4, 1.1, .30, r), 1, .08)]
    t2 = L + .70
    for dt, f, v, p in [(0, A3, .66, -.15), (.027, E4, .42, -.02), (.058, Cs5, .36, .16)]:
        it.append((t2 + dt, bar(f, v, .0017, 2.4, 1.55, .14, r, core=.05), 1, p))
    x = lay(2.6, it)
    n = N(2.5); x = x[:n]; x[-N(.5):] *= np.cos(np.linspace(0, np.pi / 2, N(.5)))[:, None]**1.5
    return finish(in_room(x, .23, tail=.02), seconds=2.55, tail_fade=.03, floor=-90), [L, L + .215, t2], L

# ================================================================= phone on the desk
def motor(dur, on, f_top=176, up=.028, down=.075, r=None):
    """eccentric motor: speed curve and its force (goes with speed squared)"""
    n = N(dur); t = np.arange(n) / SR; f = np.zeros(n)
    for a, b in on:
        k = (t >= a) & (t < b); f[k] = np.maximum(f[k], f_top * (1 - np.exp(-(t[k] - a) / up)))
        top = f_top * (1 - np.exp(-(b - a) / up)); k = t >= b
        f[k] = np.maximum(f[k] * (t[k] < 0), top * np.exp(-(t[k] - b) / down))
    f *= 1 + .012 * smooth_noise(n, 9, r)
    return f, np.sin(2 * np.pi * np.cumsum(f) / SR) * (f / f_top)**2

def chatter(drive_g, r):
    """A 0.2 kg phone on two contact lines, shaken from inside, on a stiff surface it can leave.
    Integrated at 192 kHz. Returns the two contact forces: that is what the desk hears."""
    os_ = 4; g = 9.81; m = .2; half = .068; I = m * .15**2 / 12
    F = signal.resample_poly(drive_g, os_, 1) * m * g
    dt = 1 / (SR * os_); k = 9e5; c = 300.
    y = -m * g / (2 * k); th = 0.; vy = 0.; w = 0.
    out = np.zeros((len(F), 2)); off = .021
    uneven = 6e-7
    for i in range(len(F)):
        p1 = -(y - half * th); p2 = -(y + half * th) - uneven
        v1 = -(vy - half * w); v2 = -(vy + half * w)
        f1 = k * p1 + c * v1 if p1 > 0 else 0.
        f2 = k * p2 + c * v2 if p2 > 0 else 0.
        if f1 < 0: f1 = 0.
        if f2 < 0: f2 = 0.
        fy = F[i]
        vy += ((f1 + f2 + fy) / m - g) * dt
        w += ((f2 - f1) * half + fy * off) / I * dt
        y += vy * dt; th += w * dt
        out[i, 0] = f1; out[i, 1] = f2
    return signal.resample_poly(out, 1, os_, axis=0)

def buzz(on, dur, seed):
    r = rng(seed)
    f, s = motor(dur, on, r=r)
    cf = chatter(1.45 * s, r)
    cf -= cf[:10].mean(axis=0)
    wood = fftconvolve(cf[:, 0], desk(.38, .5))[:N(dur)] + fftconvolve(cf[:, 1], desk(.47, .52))[:N(dur)]
    # the phone's own body: a stiff, lossy slab (bending f1 about 1.3 kHz)
    body = bank([1310, 2080, 3560, 5100], [.040, .028, .016, .010], [1, .7, .5, .22], .1)
    body = fftconvolve(cf.sum(axis=1), body)[:N(dur)]
    hum = lp(s, 700)
    y = wood / wood.std() + .55 * body / body.std() + .20 * hum / hum.std()
    return lp(hp(y, 90, 2), 5200, 1)

@sound
def phone_buzz_wood():
    y = buzz([(L, L + .36)], .75, 'buzz1')
    return finish(in_room(y, .24, -.05, .3), floor=-56), [L], L + .02

@sound
def phone_buzz_double():
    y = buzz([(L, L + .29), (L + .47, L + .80)], 1.2, 'buzz2')
    return finish(in_room(y, .24, -.05, .3), floor=-56), [L, L + .47], L + .02

@sound
def call_connect():
    """the line opening: a small relay (two contacts), its box on the wood, a breath of line air, one held-back low note"""
    r = rng('connect'); d = 1.0
    ev = [(L, 1, .0005), (L + .0042, .45, .0004), (L + .058, .55, .0007), (L + .0605, .22, .0005)]
    F = forces([(t, a, c * .6) for t, a, c in ev], d, r)
    box = drive(F, clack(620, 4600, 18, .024, r, -2.5), d)
    wd = drive(forces([(t, a, c * 3) for t, a, c in ev], d, r), desk(.55, .45), d)
    t = np.arange(N(d)) / SR
    air = bp(r.standard_normal(N(d)), 380, 2200, 3) * np.clip((t - L - .06) / .07, 0, 1) * np.exp(-np.clip(t - L - .06, 0, None) / .085)
    note = np.zeros(N(d)); b = bar(A3, 1, .0024, .8, .45, 0, r, core=.02); i = N(L + .060); note[i:i + len(b)] = b[:len(note) - i]
    y = .62 * box / np.abs(box).max() + .42 * wd / np.abs(wd).max() + .012 * air / air.std() + .40 * note
    return finish(in_room(y, .18, .02)), [L, L + .058], L

# ================================================================= pen and paper
def pen(v, press, r, bright=0., pad=.35):
    dur = len(v) / SR
    fr = friction(v, 10e-6, r, heavy=.6, load=.34, load_mm=1.2, power=.8)
    P = paper_body(r, 700, 9500, 3300 * (1 + bright), 1.0, .0040)
    B = bank([2050, 3450, 5550], [.010, .007, .005], [.8, 1, .5 + bright], .05)
    a = fftconvolve(fr * press, P)[:len(v)]
    b = fftconvolve(fr * press, B)[:len(v)]
    c = fftconvolve(lp(fr * press, 1400, 1), desk(.5, .4))[:len(v)]
    ref = np.abs(a).max()
    return a / ref + .35 * b / np.abs(b).max() + pad * c / np.abs(c).max()

def tap(t, amp, tc, dur, r, tip=.5, wood=1.0):
    F = forces([(t, 1, tc)], dur, r)
    a = drive(F, desk(.5, .4), dur); b = drive(F, paper_body(r, 500, 6500, 1700, 1.1, .006), dur)
    return amp * (wood * a / np.abs(a).max() + tip * b / np.abs(b).max())

@sound
def tick_1():
    r = rng('tick1'); d = .42
    v = speed(d, [(L + .002, .008, .072), (L + .086, .021, .138)])
    press = 1 - .25 * np.clip((np.arange(N(d)) / SR - L - .15) / .07, 0, 1)
    y = .62 * pen(v, press, r, 0, .16) + tap(L, .62, .0007, d, r, .9, .7)
    return finish(in_room(lp(y, 9500, 1), .13, .04, .3)), [L, L + .086], L

@sound
def tick_2():
    r = rng('tick2'); d = .46
    v = speed(d, [(L + .002, .009, .062), (L + .078, .028, .128)])
    press = np.ones(N(d))
    y = .74 * pen(v, press, r, .22, .18) + tap(L, .70, .0006, d, r, 1., .75) + tap(L + .070, .26, .0008, d, r, 1., .6)
    return finish(in_room(lp(y, 12000, 1), .13, .04, .3)), [L, L + .078], L

@sound
def pen_write():
    """a short word and a dash: strokes of 60 to 130 ms, two pen lifts"""
    r = rng('write'); d = 1.40; t = L; st = []; lifts = [L]
    plan = [5, 4, 3]
    for g, n in enumerate(plan):
        for _ in range(n):
            T = r.uniform(.062, .098); st.append((t, r.uniform(.004, .0085), T)); t += T * r.uniform(.80, .92)
        if g < 2:
            t += r.uniform(.045, .065); lifts.append(t)
    st.append((t + .06, .020, .125)); lifts.append(t + .055)
    v = speed(d, st) + 0
    press = np.exp(.22 * smooth_noise(N(d), 7, r))
    y = .75 * pen(v, press, r, -.05, .13)
    for k in lifts:
        y += tap(k, .26 * r.uniform(.7, 1.1), .0008, d, r, .9, .6)
    return finish(in_room(lp(y, 9000, 1), .13, .05, .3)), lifts, L

@sound
def paper_slip():
    """one sheet pushed across the desk, 32 cm, stopping under a finger"""
    r = rng('slip'); d = .85
    v = speed(d, [(L, .32, .55)])
    fr = friction(v, 15e-6, r, .5, .42, 9, 1.15)
    y = fftconvolve(fr, paper_body(r, 450, 9000, 2500, 1.15, .006))[:N(d)]
    y /= np.abs(y).max()
    w = fftconvolve(lp(fr, 900, 1), desk(.5, .5))[:N(d)]; y += .12 * w / np.abs(w).max()
    y += tap(L + .515, .20, .002, d, r, .9, .6)
    p = np.interp(np.arange(N(d)) / SR, [0, L, L + .55, d], [-.35, -.35, .2, .2])
    return finish(in_room(pan(lp(y, 9000, 1), p), .15, tail=.3)), [L, L + .515], L + .275

@sound
def envelope_slide():
    """heavier, softer stock than paper_slip: lower, a double layer, a soft square stop"""
    r = rng('env'); d = .95
    v = speed(d, [(L, .38, .62)])
    fr = friction(v, 22e-6, r, .5, .45, 14, 1.1); f2 = friction(np.roll(v, N(.004)), 30e-6, r, .5, .45, 14, 1.1)
    y = fftconvolve(fr + .7 * f2, paper_body(r, 320, 6500, 1500, 1.15, .008))[:N(d)]; y /= np.abs(y).max()
    w = fftconvolve(lp(fr, 700, 1), desk(.5, .5))[:N(d)]; y += .22 * w / np.abs(w).max()
    y += tap(L + .585, .80, .0024, d, r, .9)
    p = np.interp(np.arange(N(d)) / SR, [0, L, L + .62, d], [.4, .4, -.05, -.05])
    return finish(in_room(pan(lp(y, 7500, 1), p), .16, tail=.35)), [L, L + .585], L + .585

@sound
def page_turn():
    r = rng('page'); d = 1.05; n = N(d); t = np.arange(n) / SR - L
    P = paper_body(r, 420, 8500, 2300, 1.2, .007)
    lift = friction(speed(d, [(L, .05, .20)]), 24e-6, r, .7, .5, 4, 1.0)
    lift = fftconvolve(lift, P)[:n]; lift /= np.abs(lift).max()
    env = np.exp(-.5 * ((t - .33) / .10)**2)
    cr = fftconvolve(crackle(420 * env, r, 1.9, 7), P)[:n]; cr /= np.abs(cr).max()
    flut = 1 + .55 * np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, .3, .6], [13, 21, 11])) / SR)
    air = bp(r.standard_normal(n), 220, 1500, 1) * env * flut; air /= np.abs(air).max()
    k = N(L + .53); land = np.zeros(n); m = N(.11); tt = np.arange(m) / SR
    land[k:k + m] = lp(r.standard_normal(m), 1500, 2) * (1 - np.exp(-tt / .004)) * np.exp(-tt / .018); land /= np.abs(land).max()
    settle = fftconvolve(friction(speed(d, [(L + .555, .035, .20)]), 24e-6, r, .6, .5, 5, 1.1), P)[:n]; settle /= np.abs(settle).max()
    y = .34 * lift + .50 * cr + .42 * air + .50 * land + .22 * settle + tap(L + .53, .22, .004, d, r, .8)
    p = np.interp(t, [0, .5, .7], [.35, -.3, -.3])
    return finish(in_room(pan(lp(y, 9000, 1), p), .16, tail=.35)), [L, L + .53], L + .53

@sound
def paper_tear():
    """fibres breaking: thousands of small snaps, their rate following the hand; one pull, a catch, the finish"""
    r = rng('tear'); d = .95; n = N(d)
    v = speed(d, [(L, .045, .22), (L + .19, .15, .40)])
    wob = np.exp(.55 * smooth_noise(n, 34, r) - .15)
    rate = 3400 * (v / v.max())**.8 * wob
    x = crackle(rate, r, 1.7, 9) * wob**.6
    # the torn edge gets longer and the held paper shorter, so the pitch of the tear climbs
    P = paper_body(r, 600, 10000, 2700, 1.0, .0035); P2 = paper_body(r, 900, 11000, 4300, .9, .0028)
    climb = np.clip((np.arange(n) / SR - L - .12) / .45, 0, 1)
    y = fftconvolve(x * (1 - .7 * climb), P)[:n] + fftconvolve(x * (.25 + .75 * climb), P2)[:n]; y /= np.abs(y).max()
    sheet = fftconvolve(x, bank([210, 330, 470, 690], [.05, .04, .03, .022], [1, .8, .7, .5], .12))[:n]; sheet /= np.abs(sheet).max()
    end = tap(L + .575, .34, .0009, d, r, 1.4, .25)
    y = .8 * y + .13 * sheet + end
    p = np.interp(np.arange(n) / SR, [0, L, L + .6, d], [-.15, -.15, .15, .15])
    return finish(in_room(pan(lp(y, 8000, 1), p), .15, tail=.3)), [L, L + .19, L + .575], L + .19

@sound
def paper_on_spike():
    """tip dimples the slip, pops through, paper runs down the steel, the hand meets the base on the desk"""
    r = rng('spike'); d = .85; n = N(d); t = np.arange(n) / SR - L
    P = paper_body(r, 420, 8000, 2000, 1.2, .009)
    spike_f = cantilever(.15, .0015, 200e9, 7850)
    ST = bank(spike_f, [.30, .26, .16, .09, .05], [.25, .8, 1, .55, .25], .5, split=.004)
    pre = fftconvolve(crackle(260 * np.clip(t / .05, 0, 1) * (t < .055), r, 2, 5), P)[:n]
    pop = fftconvolve(forces([(L + .056, 1, .0005), (L + .0575, .4, .0004)], d, r, .5), P)[:n]
    run = fftconvolve(friction(speed(d, [(L + .058, .085, .115)]), 20e-6, r, .7, .5, 4, 1.), P)[:n]
    thF = forces([(L + .168, 1, .0026)], d, r)
    th = drive(thF, desk(.6, .5), d)
    st = drive(forces([(L + .056, .5, .0007), (L + .168, 1, .0011)], d, r), ST, d)
    u = lambda z: z / np.abs(z).max()
    y = .16 * u(pre) + .74 * u(pop) + .30 * u(run) + .70 * u(th) + .22 * u(st) + tap(L + .168, .30, .003, d, r, 1., .2)
    return finish(in_room(lp(y, 9000, 1), .17, .08, .4)), [L + .056, L + .168], L + .168

# ================================================================= switches and lamp
@sound
def switch_on():
    """a rocker with an over-centre spring: finger takes up the slack, it snaps, contact bounces, the wall plate thuds"""
    r = rng('switch'); d = .5
    snap = L + .052
    H = clack(780, 5200, 22, .026, r, -2.); brass = bank([2950, 4420, 6100], [.022, .016, .010], [1, .7, .35], .06)
    wall = bank([128, 205, 318, 455, 640], [.12, .095, .07, .05, .035], [.8, 1, .75, .5, .35], .3)
    ev = [(snap, 1, .00034), (snap + .0021, .42, .0003), (snap + .0036, .18, .0003)]
    F = forces([(L, .10, .0010)] + ev, d, r)
    u = lambda z: z / np.abs(z).max()
    y = .90 * u(drive(F, H, d)) + .20 * u(drive(F, brass, d)) + .50 * u(drive(forces([(L, .06, .003), (snap + .0004, 1, .0018)], d, r), wall, d))
    return finish(in_room(lp(y, 9500, 1), .17, 0, .35)), [L, snap], snap

def chain_beads(times, amps, dur, r, stem=True):
    """bead chain touching a brass stem (tube, clamped at one end) and itself"""
    out = np.zeros(N(dur))
    for t, a in zip(times, amps):
        f = np.array([1720, 2890, 4310, 6050]) * (1 + .03 * r.standard_normal())
        ir = bank(f, [.055, .04, .026, .014], [.5, 1, .55, .22] * r.uniform(.5, 1.2, 4), .09, split=.006)
        i = N(t); h = drive(forces([(0, a, r.uniform(.00030, .00060))], .01, r, .3), ir, .09)
        j = min(len(out), i + len(h)); out[i:j] += h[:j - i]
    return out

def lamp(seed, rattle, deep, d):
    r = rng(seed); snap = L + .135
    pull = np.sort(L + .012 + .115 * np.linspace(0, 1, 9)**.8 + r.uniform(-.003, .003, 9))
    beads = chain_beads(pull, .10 * r.uniform(.5, 1, 9), d, r)
    H = clack(820 * deep, 4800 * deep, 18, .022, r, -2.5)
    ev = [(snap, 1, .0004), (snap + .0026, .35, .0004), (snap + .098, .42, .0005)]
    F = forces(ev, d, r)
    shade = bank(np.array([412, 655, 1040, 1530]) * deep, [.12, .09, .06, .04], [1, .7, .5, .3], .25)
    base = drive(forces([(snap, 1, .003)], d, r), desk(.72, .35), d)
    u = lambda z: z / np.abs(z).max()
    y = .85 * u(drive(F, H, d)) + .26 * u(drive(F, shade, d)) + .26 * u(base)
    # the chain springs back, swings and taps the stem, each time later and softer
    ts, am, t0, a = [], [], snap + .125, .5
    for k in range(rattle):
        for m in range(r.integers(2, 5)):
            ts.append(t0 + abs(r.normal(0, .010)) + .008 * m); am.append(a * r.uniform(.25, 1) * .75**m)
        t0 += .070 + .010 * k; a *= .62
    rt = chain_beads(ts, am, d, r) if ts else np.zeros(N(d))
    ref = np.abs(chain_beads([0], [1], .1, rng('ref'))).max()
    y += .42 * (rt + beads) / ref
    return finish(in_room(lp(y, 9000, 1), .18, .22, .4)), [snap, snap + .098], snap

@sound
def lamp_chain():
    return lamp('chain', 6, 1.0, 1.05)

@sound
def lamp_off():
    return lamp('chainoff', 2, .82, .75)

# ================================================================= bell
def hemisphere_ratios(smax=6):
    """Rayleigh, Theory of Sound 235c: inextensional modes of a free hemispherical shell.
    Gives p2:p3:p4 = 5.240 : 14.726 : 28.462 = 1 : 2.810 : 5.432"""
    th = np.linspace(1e-4, np.pi / 2, 40001); out = []
    for s in range(2, smax + 1):
        T = np.tan(th / 2)**(2 * s)
        V = (s**3 - s)**2 * np.trapezoid(T / np.sin(th)**3, th)
        K = np.trapezoid(np.sin(th) * (2 * np.sin(th)**2 + (s + np.cos(th))**2) * T, th)
        out.append(np.sqrt(V / K))
    return np.array(out) / out[0]

@sound
def bell_desk():
    """brass dome on a post: Rayleigh's hemisphere partials, each a slightly split pair because no cast dome is round"""
    r = rng('bell'); d = 2.7
    f0 = 1318.5                                   # E6, so it sits with the wooden notes
    q = hemisphere_ratios(6)                      # 5 ring modes
    f = f0 * q * (1 + .004 * np.array([0, .6, -.8, .5, -1]))
    t60 = np.array([2.7, 1.75, .85, .38, .18]); a = np.array([.80, 1., .62, .34, .12])
    split = [2.1, 3.7, 6.1, 9., 14.]             # Hz between the two halves of each pair
    t = np.arange(N(d)) / SR; ir = np.zeros(N(d))
    for i in range(5):
        if f[i] > 15000: continue
        e = np.exp(-6.908 * t / t60[i])
        ir += a[i] * e * (.70 * np.sin(2 * np.pi * f[i] * t) + .30 * np.sin(2 * np.pi * (f[i] + split[i]) * t))
    # post and base hum under it, quickly gone
    ir += bank([505, 842], [.16, .11], [.10, .08], d)
    hit = L + .030
    y = drive(forces([(hit, 1, .00020)], d, r, .15), ir, d); y /= np.abs(y).max()
    btn = drive(forces([(L, .5, .0012), (hit + .004, 1, .0010), (hit + .150, .55, .0011)], d, r), clack(480, 2600, 12, .022, r, -4), d)
    wd = drive(forces([(hit + .003, 1, .004)], d, r), desk(.6, .4), d)
    y += .15 * btn / np.abs(btn).max() + .22 * wd / np.abs(wd).max()
    n = N(2.5); y = y[:n]; y[-N(.35):] *= np.cos(np.linspace(0, np.pi / 2, N(.35)))**2
    return finish(in_room(lp(y, 7000, 1), .15, .10, .02), seconds=2.52, tail_fade=.02, floor=-90), [hit], hit

# ================================================================= cord and plug
@sound
def plug_in():
    """tip finds the hole, brass runs on brass, the spring snaps over the tip's groove, the shoulder seats on the panel"""
    r = rng('plug'); d = .75; n = N(d)
    u = lambda z: z / np.abs(z).max()
    seat = L + .118
    pl = free_bar(.052, .0062, 100e9, 8500)       # solid brass plug, 52 mm: about 8 kHz, so mostly the jack frame is heard
    J = bank([1180, 1890, 2740, 3960, 5300], [.060, .050, .036, .024, .014], [.8, 1, .7, .4, .18], .2, split=.004)
    panel = bank([172, 268, 395, 560, 810], [.11, .09, .07, .05, .035], [.9, 1, .8, .55, .35], .3)
    slide = friction(speed(d, [(L + .012, .030, .110)]), 26e-6, r, .5, .4, 2, 1.)
    sl = fftconvolve(slide, J)[:n]
    ev = [(L, .22, .0007), (seat - .030, .42, .0004), (seat, 1, .00042), (seat + .0032, .30, .0004)]
    y = .86 * u(drive(forces(ev, d, r), J, d)) + .13 * u(sl) + .62 * u(drive(forces([(L, .12, .003), (seat - .030, .16, .002), (seat, 1, .0018)], d, r), panel, d)) \
        + .18 * u(drive(forces([(seat, 1, .003)], d, r), desk(.3, .6), d))
    return finish(in_room(lp(y, 8500, 1), .17, -.05, .4)), [L, seat - .030, seat], seat

@sound
def cord_slide():
    """cloth-covered cord drawn over the desk edge: weave every 1.6 mm, so a soft ridge tone that follows the speed"""
    r = rng('cord'); d = 1.10; n = N(d)
    v = speed(d, [(L, .40, .84), (L + .16, .07, .30)]) * np.exp(.10 * smooth_noise(n, 5, r))
    s = np.cumsum(v) / SR
    fr = friction(v, 30e-6, r, .5, .42, 12, 1.1)
    ridge = np.sin(2 * np.pi * s / .0016 + 2.4 * np.interp(s, np.linspace(0, s[-1], 110), r.standard_normal(110)))
    ridge = np.clip(ridge, 0, None)**2 * (v / v.max())
    cloth = paper_body(r, 260, 5500, 1300, 1.15, .007)
    u = lambda z: z / np.abs(z).max()
    y = u(fftconvolve(fr * (1 + .8 * np.interp(np.arange(n), np.arange(n), ridge)), cloth)[:n]) \
        + .10 * u(fftconvolve(ridge - lp(ridge, 40), desk(.2, .8))[:n]) + .16 * u(fftconvolve(lp(fr, 600, 1), desk(.2, .8))[:n])
    p = np.interp(np.arange(n) / SR, [0, L, 1.0, d], [-.4, -.4, .1, .1])
    return finish(in_room(pan(lp(y, 6500, 1), p), .16, tail=.35)), [L], L + .38

# ================================================================= things put down
@sound
def stamp():
    """wooden handled rubber stamp: long soft contact into paper and desk, a squeeze, the tacky lift"""
    r = rng('stamp'); d = .85
    u = lambda z: z / np.abs(z).max()
    th = drive(forces([(L, 1, .0030), (L + .011, .20, .004)], d, r), desk(.45, .5), d)
    handle = drive(forces([(L, 1, .0007), (L + .009, .3, .0009)], d, r), bank([690, 1240, 2050, 3100], [.035, .026, .016, .010], [1, .7, .4, .18], .12), d)
    pat = drive(forces([(L, 1, .0014)], d, r, .6), paper_body(r, 350, 5500, 1300, 1.1, .009), d)
    t = np.arange(N(d)) / SR; k = L + .205
    swell = np.exp(-.5 * ((t - k) / .012)**2)
    peel = fftconvolve(crackle(1500 * swell, r, 2.2, 5) * swell, paper_body(r, 400, 5000, 1300, 1., .008))[:N(d)]
    y = .80 * u(th) + .52 * u(handle) + .66 * u(pat) + .10 * u(peel)
    return finish(in_room(lp(y, 8000, 1), .17, -.04, .4)), [L, k], L

@sound
def mug_down():
    """stoneware, half full: the handle splits each ring mode in two; base edge first, then it settles"""
    r = rng('mug'); d = .8
    f = [1430, 1545, 2980, 3160, 4900]; T = [.19, .16, .10, .085, .045]; a = [1, .75, .6, .5, .25]
    M = bank(f, T, a, .3)
    ev = [(L, 1, .0006), (L + .034, .42, .0007), (L + .052, .20, .0007), (L + .062, .09, .0007)]
    u = lambda z: z / np.abs(z).max()
    y = .62 * u(drive(forces(ev, d, r), M, d)) + .80 * u(drive(forces([(t, q, c * 2.4) for t, q, c in ev], d, r), desk(.62, .42), d))
    return finish(in_room(lp(y, 8500, 1), .17, .15, .4)), [t for t, *_ in ev[:2]], L

@sound
def keys_down():
    """five brass keys on a ring dropped a few centimetres: each a free bar from about 2 kHz, muted as they pile up"""
    r = rng('keys'); d = .85; n = N(d)
    keys = [free_bar(q, .0021, 100e9, 8500) for q in (.050, .053, .057, .060, .064)]
    out = np.zeros((n, 2)); t0 = L; F = []
    ts = np.concatenate([[0], np.sort(r.gamma(1.3, .055, 24))]); ts = ts[ts < .30]
    for i, dt in enumerate(ts):
        k = keys[r.integers(0, 5)]; mute = np.exp(-dt / .16)
        a = (1. if i == 0 else r.uniform(.12, .62) * np.exp(-dt / .11))
        T = np.array([.17, .10, .05, .02]) * (.35 + .65 * mute)
        ir = bank(k * (1 + .006 * r.standard_normal(4)), T, np.array([.9, .8, .30, .08]) * r.uniform(.5, 1.1, 4), .22, split=.005)
        h = drive(forces([(0, a, r.uniform(.00022, .00040))], .01, r, .3), ir, .22)
        j = N(t0 + dt); m = min(n, j + len(h)); out[j:m] += pan(h, r.uniform(-.25, .3))[:m - j]
        F.append((t0 + dt, a, .0021))
    out /= np.abs(out).max()
    w = drive(forces(F, d, r), desk(.68, .6), d)
    y = .85 * lp(out, 7000, 1) + pan(.50 * w / np.abs(w).max(), .05)
    return finish(in_room(y, .17, tail=.4)), [L], L

@sound
def screw_turn():
    """brass screw driven its last half turn into oak: stick and slip, slower and tighter each time, driver blade ticks"""
    r = rng('screw'); d = 1.25; n = N(d); t = np.arange(n) / SR
    wood = desk(.5, .3)[:N(.3)]; block = bank([310, 520, 830, 1240, 1900, 2800], [.05, .04, .03, .022, .014, .009], [.6, .8, 1, .85, .6, .35], .1)
    ev, marks = [], []
    for g, (t0, T, f0, f1, amp) in enumerate([(L, .34, 150, 96, .75), (L + .52, .40, 118, 60, 1.0)]):
        marks.append(t0); x = t0 + .012
        ev.append((t0, .55, .0007))
        while x < t0 + T:
            s = (x - t0) / T; env = np.sin(np.pi * min(1, s * 1.05 + .02))**.7
            f = f0 + (f1 - f0) * s
            ev.append((x, amp * env * r.lognormal(0, .28) * .30, r.uniform(.0005, .0011)))
            x += max(.003, r.normal(1, .09) / f)
    marks.append(L + .93)
    ev.append((L + .93, .75, .0010))
    F = forces(ev, d, r, .4)
    u = lambda z: z / np.abs(z).max()
    fib = bp(r.standard_normal(n), 500, 2600, 1) * lp(np.abs(F), 60); 
    y = u(drive(F, block, d)) + .32 * u(drive(F, wood, d)) + .10 * u(fib) + .10 * u(drive(F, bank([2400, 3900], [.02, .014], [1, .5], .05), d))
    return finish(in_room(lp(y, 7000, 1), .17, .1, .35)), marks, L

@sound
def plate_down():
    """120 x 40 x 2 mm brass plate: one long edge, then the flat, then it rattles to rest and the wood damps it"""
    r = rng('plate'); d = .85; n = N(d)
    fb = free_bar(.12, .002, 100e9, 8500); ft = .002 / (.12 * .04) * np.sqrt(37e9 / 8500) * np.array([1, 2.08, 3.3])
    f = np.concatenate([fb, ft]); a = np.array([.5, 1, .55, .18, .75, .5, .2])
    gaps = [0, .058, .024, .014, .0085, .005, .003]; amps = [.62, 1, .42, .26, .15, .08, .04]
    ts = L + np.cumsum(gaps); y = np.zeros(n)
    for i, (t0, q) in enumerate(zip(ts, amps)):
        T = loss_t60(f, .0016, [18, 34, 46, 60, 75, 90, 100][i])
        h = drive(forces([(0, q, .00040)], .02, r, .3), bank(f, T, a * r.uniform(.7, 1.1, 7), .4, split=.003), .4)
        j = N(t0); m = min(n, j + len(h)); y[j:m] += h[:m - j]
    w = drive(forces([(t0, q, .0022) for t0, q in zip(ts, amps)], d, r), desk(.4, .6), d)
    y = .74 * y / np.abs(y).max() + .66 * w / np.abs(w).max()
    return finish(in_room(lp(y, 8500, 1), .17, -.12, .4)), [ts[0], ts[1]], ts[1]

# ================================================================= clock, sign, air
def clock(seed, tune, gap, amps):
    """escapement: unlock, impulse, drop. Three small knocks inside 15 ms, in a wooden case with a brass movement"""
    r = rng(seed); d = .28
    ev = [(L, amps[0], .0005), (L + gap, amps[1], .0005), (L + gap * 2.15, amps[2], .0005)]
    case = bank(np.array([385, 610, 905, 1390, 2050]) * tune, [.050, .040, .030, .020, .012], [.5, .9, 1, .8, .55], .12)
    mov = bank(np.array([2650, 3720, 5200]) * tune, [.030, .022, .012], [1, .7, .25], .06, split=.006)
    F = forces(ev, d, r); u = lambda z: z / np.abs(z).max()
    return u(drive(F, case, d)) + .30 * u(drive(F, mov, d))

@sound
def clock_tick():
    return finish(in_room(lp(clock('clk1', 1.0, .0052, (.45, 1, .55)), 6500, 1), .34, .3, .35)), [L], L + .0052

@sound
def clock_tock():
    return finish(in_room(lp(clock('clk1b', .90, .0064, (.35, 1, .42)), 6000, 1), .34, .3, .35)), [L], L + .0064

@sound
def sign_flip():
    """a pine board on a cord turns over (air, cord), slaps the door glass, rocks and comes to rest"""
    r = rng('sign'); d = 1.15; n = N(d); t = np.arange(n) / SR
    fb = free_bar(.28, .009, 10e9, 450); fc = free_bar(.18, .009, .9e9, 450)
    f = np.concatenate([fb[:3], fc[:3], [980, 1660]]); a = np.array([.8, .8, .35, .9, .7, .3, .55, .3])
    W = bank(f, loss_t60(f, .016, 22), a, .4)
    k = L + .30
    ev = [(k, 1, .0006), (k + .118, .46, .0007), (k + .192, .22, .0008), (k + .236, .10, .0008), (k + .262, .05, .0008)]
    u = lambda z: z / np.abs(z).max()
    v = np.exp(-.5 * ((t - L - .20) / .070)**2)
    air = bp(r.standard_normal(n), 180, 900, 1) * v
    cord = fftconvolve(friction(speed(d, [(L + .02, .06, .26)]), 60e-6, r, .5, .5, 6, 1.), paper_body(r, 250, 3500, 900, 1., .01))[:n]
    y = .95 * u(drive(forces(ev, d, r), W, d)) + .50 * u(drive(forces([(q, s, .0017) for q, s, _ in ev], d, r), glass(), d)) + .10 * u(air) + .07 * u(cord)
    return finish(in_room(lp(y, 8000, 1), .18, 0, .4)), [L + .02] + [e[0] for e in ev[:3]], k

@sound
def whoosh_soft():
    """air past the camera: no tone, one swell, brighter at the middle, moving left to right"""
    r = rng('whoosh'); d = 1.35; n = N(d); t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip((t - .02) / 1.28, 0, 1)**.85)**2.4
    w = r.standard_normal((n, 2)); w = np.stack([w[:, 0], .6 * w[:, 0] + .8 * w[:, 1]], 1)
    lo = bp(w, 110, 420, 1); mi = bp(w, 350, 1100, 1); hi = bp(w, 1000, 2600, 1)
    y = lo * e[:, None] + .75 * mi * (e**1.5)[:, None] + .28 * hi * (e**2.6)[:, None]
    y *= np.exp(.12 * smooth_noise(n, 6, r))[:, None]
    p = np.linspace(-.35, .35, n); y *= np.stack([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)], 1)
    return finish(in_room(lp(y, 4500, 2), .15, tail=.1), peak=-9, floor=-60), [.6], .6

# ================================================================= rooms (exact loops)
def wrap_room(x, wet=.5):
    """circular convolution with the room, so a loop's tail comes back in at the start"""
    n = len(x); H = np.fft.rfft(room_ir(), n, axis=0)
    return x + wet * np.fft.irfft(np.fft.rfft(x.mean(axis=1))[:, None] * H, n, axis=0)

def tick_track(sec, gain, r, muffle):
    y = np.zeros((N(sec), 2))
    for i in range(int(sec)):
        x = clock('clk1' if i % 2 == 0 else 'clk1b', 1.0 if i % 2 == 0 else .90, .0052 if i % 2 == 0 else .0064, (.45, 1, .55) if i % 2 == 0 else (.35, 1, .42))
        x = pan(x * db(.8 * r.standard_normal()), .35); j = N(i + .5 + (.0 if i % 2 == 0 else .012))
        y[j:j + len(x)] += x
    return lp(y, muffle, 2) * gain

def periodic(sec, parts, r):
    """slow random curve made of whole cycles per loop"""
    t = np.arange(N(sec)) / SR
    return sum(r.uniform(.4, 1) * np.sin(2 * np.pi * (k * t / sec + r.random())) for k in parts) / len(parts)**.5

@sound
def room_night():
    r = rng('night'); sec = 20.; t = np.arange(N(sec)) / SR
    air = loop_noise(sec, lambda f: 1 / (1 + (f / 90)**1.25) * (f > 25) / (1 + (f / 5000)**2), r)
    drift = 1 + .10 * periodic(sec, [1, 2, 3, 5], r)
    hum = np.zeros((N(sec), 2))
    for f, a in [(55, .55), (110, 1), (165, .30), (220, .34), (330, .10), (440, .05)]:   # building fan on A, in tune with the music
        for q, w in ((f, 1), (f + .05 * r.integers(2, 9), .45)):                        # multiples of 1/20 Hz so it loops
            ph = r.random(2) * 2 * np.pi
            hum += a * w * np.sin(2 * np.pi * q * t[:, None] + ph[0] + np.array([0, .5]) * ph[1] * .4)
    y = air * drift[:, None] + .16 * hum * (1 + .15 * periodic(sec, [2, 3, 7], r))[:, None]
    y = y / y.std() + wrap_room(tick_track(sec, 1., r, 3200), .8) * 2.6
    return loop_out(y, -40), [.5], 0.

@sound
def room_morning():
    r = rng('morning'); sec = 20.; t = np.arange(N(sec)) / SR
    air = loop_noise(sec, lambda f: 1 / (1 + (f / 160)**.95) * (f > 40) / (1 + (f / 7000)**2), r)
    street = loop_noise(sec, lambda f: np.exp(-.5 * (np.log2(np.maximum(f, 1) / 210) / 1.0)**2), r)
    tyre = loop_noise(sec, lambda f: np.exp(-.5 * (np.log2(np.maximum(f, 1) / 780) / .75)**2), r)
    def passing(c, w):       # a car going by, wrapped round the loop
        x = (t - c + sec / 2) % sec - sec / 2
        return 1 / (1 + (x / w)**2)
    cars = [(4.2, 1.5, .8), (10.8, 2.1, 1.), (16.9, 1.3, .6)]
    lvl = .35 + sum(a * passing(c, w) for c, w, a in cars)
    y = .55 * air * (1 + .08 * periodic(sec, [1, 2, 4], r))[:, None] + .60 * street * lvl[:, None] + .20 * tyre * (lvl**1.7)[:, None]
    y = y / y.std() + wrap_room(tick_track(sec, 1., r, 2800), .8) * 1.5
    return loop_out(y, -40), [], 0.

def loop_out(y, lufs):
    """filter as a circle (so the seam stays exact); level is set later by make.py"""
    n = len(y); f = np.fft.rfftfreq(n, 1 / SR)
    H = 1 / np.sqrt(1 + (28 / np.maximum(f, 1e-3))**6) / np.sqrt(1 + (f / 12000)**4); H[0] = 0
    return np.fft.irfft(np.fft.rfft(y, axis=0) * H[:, None], n, axis=0)

# ================================================================= music beds
def felt(f0, vel, dur, r, bright=1.0):
    """one felt-muted piano note: stiff-string partials, slow felt contact, two strings per note, two-stage decay"""
    t = np.arange(N(dur)) / SR; y = np.zeros(N(dur)); B = 3.2e-4 * (f0 / 220)**1.2
    for n in range(1, 15):
        f = n * f0 * np.sqrt(1 + B * n * n)
        if f > 5200: break
        a = abs(np.sin(n * np.pi / 7.6)) / n**1.05 / (1 + (f / (780 * bright))**2.0)
        t1 = 5.2 * (220 / f0)**.45 / (1 + .30 * n**1.15)
        det = .22 * r.uniform(.6, 1.3) * n**.5
        e1 = np.exp(-6.908 * t / t1); e2 = .20 * np.exp(-6.908 * t / (2.1 * t1))
        ph = r.uniform(-.3, .3)
        y += a * ((e1 + e2) * np.sin(2 * np.pi * f * t + ph) + (e1 * .7 + e2) * np.sin(2 * np.pi * (f + det) * t + ph))
    rise = 1 - np.exp(-t / .0045); y *= rise**1.5
    y /= np.abs(y).max()
    b = drive(forces([(0, 1, .006)], .05, r, .3), bank([92, 148, 236, 350, 520], [.10, .08, .06, .045, .03], [.7, 1, .8, .5, .3], .3), .3)
    y[:len(b)] += .10 * b / np.abs(b).max()
    y[:N(.09)] += .012 * bp(r.standard_normal(N(.09)), 300, 1800, 1) * np.exp(-np.arange(N(.09)) / SR / .018)
    return vel * y

def bowed(f0, dur, r, swell, bright=520):
    """a bowed bar: slow swell, odd-leaning partials, the bow's own unevenness"""
    n = N(dur); t = np.arange(n) / SR; y = np.zeros(n)
    fl = 1 + .0012 * smooth_noise(n, .7, r); ph = 2 * np.pi * np.cumsum(f0 * fl) / SR
    for k, a in [(1, 1), (2, .34), (3, .30), (4, .10), (5, .10), (6, .04)]:
        y += a / (1 + (k * f0 / bright)**2) * np.sin(k * ph + r.random() * 6.28) * np.exp(.14 * smooth_noise(n, 1.3, r))
    y += .03 * bp(r.standard_normal(n), 250, 1100, 1)
    e = np.interp(t, *swell); e = lp(e, 1.2, 1)
    return y / np.abs(y).max() * e

def bed(notes, drones, seed, bright, wet):
    r = rng(seed); d = 14.; x = np.zeros((N(d), 2))
    for t0, f, v, p in notes:
        h = pan(felt(f, v, min(7., d - t0), r, bright), p); i = N(t0 + .012 * r.standard_normal())
        j = min(len(x), i + len(h)); x[i:j] += h[:j - i]
    for f, g, sw, p in drones:
        x += pan(bowed(f, d, r, sw), p) * g
    x = in_room(x, wet, tail=0.)
    t = np.arange(len(x)) / SR
    x *= np.clip((13.96 - t) / 2.0, 0, 1)[:, None]**1.3
    return finish(x, peak=-9, floor=-90, seconds=14.0, top=7000)

@sound
def bed_night():
    """A, E and B only until late: open, no third, so it never argues with the ring or the end chord"""
    n = [(.30, 110, .48, -.15), (.34, 220, .30, -.05), (2.35, E4, .52, .18), (4.30, 246.94, .50, .05), (6.30, 164.81, .46, -.12), (6.34, E4, .22, .1),
         (8.35, A3, .52, .0), (10.30, 246.94, .36, .15), (11.40, 110, .32, -.12), (11.46, E4, .30, .15)]
    dr = [(110, .15, ([0, .8, 4, 7, 11, 14], [0, .4, 1, .55, .9, 0]), -.2), (164.81, .08, ([0, 2, 6, 9, 12, 14], [0, .1, .9, .5, .6, 0]), .25)]
    return bed(n, dr, 'bednight', .85, .42), [q[0] for q in n], .30

@sound
def bed_morning():
    """same piano with the window open: the third arrives, a little higher and lighter"""
    n = [(.30, A3, .56, -.12), (.33, E4, .34, .0), (2.10, Cs5, .42, .2), (3.95, B4, .36, .16), (5.60, E4, .42, .0), (7.50, 146.83, .42, -.18), (7.55, 369.99, .32, .1),
         (9.35, A4, .40, .16), (11.15, 110, .34, -.15), (11.19, 277.18, .32, -.02), (11.26, E4, .28, .12)]
    dr = [(A3, .08, ([0, 1.5, 5, 8, 12, 14], [0, .4, 1, .5, .8, 0]), .2)]
    return bed(n, dr, 'bedmorning', 1.25, .38), [q[0] for q in n], .30
