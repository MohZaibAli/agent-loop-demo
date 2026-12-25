"""Shared physics for the WillContact sounds: one desk, one room, one wooden bar.

Everything that is struck is a bank of decaying modes driven by a contact force of finite length
(short contact = bright, long contact = dull). Everything that slides samples a rough surface by
position, so its brightness follows its speed the way real friction does.
"""
import zlib, functools
import numpy as np
from scipy import signal
from scipy.signal import fftconvolve

SR = 48000
LEAD = 0.020      # every one-shot starts its first event 20 ms into the file (10 ms true silence, 5 ms fade)

def rng(name):
    return np.random.default_rng(zlib.crc32(name.encode()))

def db(x):
    return 10 ** (x / 20)

def N(t):
    return int(round(t * SR))

# ---------------------------------------------------------------- filters
def lp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, 'low', fs=SR, output='sos'), x, axis=0)

def hp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, 'high', fs=SR, output='sos'), x, axis=0)

def bp(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0)

def smooth_noise(n, fc, r):
    """slow random curve, unit variance"""
    pad = int(2 * SR / fc)
    x = lp(r.standard_normal(n + pad), fc)[pad:]
    return x / (x.std() + 1e-12)

# ---------------------------------------------------------------- struck things
def bank(freqs, t60s, amps, dur, r=None, split=0.0, jitter=0.0):
    """impulse response of a set of modes; `split` makes each a detuned pair (beating)"""
    t = np.arange(N(dur)) / SR
    out = np.zeros_like(t)
    for f, d, a in zip(freqs, t60s, amps):
        if f > 0.45 * SR:
            continue
        if r is not None and jitter:
            f = f * (1 + jitter * r.standard_normal())
            a = a * db(1.2 * r.standard_normal())
        alpha = 6.908 / d
        n = min(len(t), N(d * 1.6) + 8)
        tt = t[:n]
        e = np.exp(-alpha * tt)
        if split:
            s = split if np.isscalar(split) else split
            f2 = f * (1 + s)
            out[:n] += a * e * (0.72 * np.sin(2 * np.pi * f * tt) + 0.28 * np.sin(2 * np.pi * f2 * tt))
        else:
            out[:n] += a * e * np.sin(2 * np.pi * f * tt)
    return out

def forces(events, dur, r=None, rough=0.25):
    """contact forces: (time, impulse, contact length). A raised cosine with a little roughness."""
    os_ = 4
    x = np.zeros(N(dur) * os_)
    for t0, a, tc in events:
        n = max(4, int(round(tc * SR * os_)))
        p = np.hanning(n + 2)[1:-1]
        if r is not None and rough:
            m = r.standard_normal(n)
            m = signal.lfilter([0.35], [1, -0.65], m)
            p = p * np.clip(1 + rough * m, 0, None)
        p = p / p.sum() * a
        i = int(round(t0 * SR * os_))
        j = min(len(x), i + n)
        if j > i:
            x[i:j] += p[:j - i]
    return signal.resample_poly(x, 1, os_) * os_

def drive(force, ir, dur):
    y = fftconvolve(force, ir)[:N(dur)]
    return np.pad(y, (0, N(dur) - len(y)))

def loss_t60(f, eta, extra=0.0):
    """decay time from a material loss factor: alpha = pi f eta (+ losses to the supports)"""
    return 6.908 / (np.pi * np.asarray(f, float) * eta + extra)

@functools.lru_cache(None)
def plate(a, b, h, rho, Ex, Ey, G, eta0, eta1, support, fmax, x, y, fc, seed):
    """thin simply supported orthotropic plate hit at (x, y) as fractions of its size"""
    Dx, Dy, Dk = Ex * h**3 / 12, Ey * h**3 / 12, G * h**3 / 12
    H = 0.35 * Dy + 2 * Dk
    r = rng(seed)
    F, T, A = [], [], []
    for m in range(1, 90):
        for n in range(1, 90):
            f = np.pi / 2 / np.sqrt(rho * h) * np.sqrt(Dx * (m / a)**4 + 2 * H * (m / a)**2 * (n / b)**2 + Dy * (n / b)**4)
            if f > fmax:
                break
            f *= 1 + 0.01 * r.standard_normal()
            shape = np.sin(m * np.pi * x) * np.sin(n * np.pi * y)
            rad = min(1.0, (f / fc))**1.4 * (1 / (1 + (f / 4500)**2))
            F.append(f); A.append(shape * rad * r.choice([-1, 1]) * r.uniform(.6, 1))
            T.append(float(loss_t60(f, eta0 + eta1 * f / 3000, support)))
    ir = bank(F, T, A, 0.8)
    return ir / np.sqrt(np.sum(ir**2)), np.array(F), np.array(T)

def desk(x=0.42, y=0.55):
    """1.5 x 0.7 m oak top, 30 mm. The same desk under every object."""
    return plate(1.5, .7, .03, 700, 12e9, 1.1e9, .9e9, .034, .02, 22, 7000, x, y, 520, 'desk')[0]

def glass(x=0.5, y=0.45):
    """shop door pane, 0.7 x 1.6 m, 6 mm, in rubber seals"""
    return plate(.7, 1.6, .006, 2500, 70e9, 70e9, 29e9, .012, .006, 26, 7000, x, y, 2000, 'glass')[0]

def free_bar(L, h, E, rho):
    """first bending modes of a free uniform bar: 1 : 2.756 : 5.404 : 8.933"""
    f1 = 1.028 * h / L**2 * np.sqrt(E / rho)
    return f1 * np.array([1, 2.756, 5.404, 8.933])

def cantilever(L, radius, E, rho):
    """steel spike clamped at one end: 1 : 6.267 : 17.55 : 34.39 : 56.8"""
    lam = np.array([1.8751, 4.6941, 7.8548, 10.9955, 14.1372])
    return lam**2 / (2 * np.pi * L**2) * (radius / 2) * np.sqrt(E / rho)

def clack(f_lo, f_hi, n, t60_1k, r, slope=-3.0, dur=0.3, p=0.7):
    """small damped housing (plastic, bakelite, card): irregular dense modes"""
    f = np.exp(np.sort(r.uniform(np.log(f_lo), np.log(f_hi), n)))
    a = (f / f_lo) ** (slope / 6.02) * r.uniform(.4, 1, n) * r.choice([-1, 1], n)
    ir = bank(f, t60_1k * (1000 / f)**p, a, dur)
    return ir / np.sqrt(np.sum(ir**2))

# ---------------------------------------------------------------- sliding things
def minjerk(T):
    """hand-like speed profile, unit area over T seconds"""
    s = np.arange(N(T)) / N(T)
    return 30 * s**2 * (1 - s)**2 / T

def speed(dur, strokes):
    """strokes: (start, length_m, seconds)"""
    v = np.zeros(N(dur))
    for t0, L, T in strokes:
        p = L * minjerk(T); i = N(t0)
        v[i:i + len(p)] += p[:max(0, len(v) - i)]
    return v

def friction(v, grain, r, heavy=0.6, load=0.35, load_mm=3.0, power=1.0):
    """asperities met while moving at v (m/s). grain in metres. Heavier tails = more grit."""
    s = np.cumsum(v) / SR
    n = int(s[-1] / grain) + 8
    g = r.standard_normal(n)
    tex = g * np.exp(heavy * r.standard_normal(n))
    k = max(3, int(load_mm * 1e-3 / grain))
    slow = signal.lfilter([1 / k], [1, -(1 - 1 / k)], r.standard_normal(n + 6 * k))[6 * k:]
    slow = slow / (slow.std() + 1e-9)
    tex = np.tanh(tex / 2.6) * 2.6 * np.exp(load * slow)      # no single grain may own the peak
    x = np.interp(s / grain, np.arange(n), tex)
    vm = v.max()
    return x * (v / vm) ** power

def paper_body(r, lo=450, hi=7500, centre=1900, width=1.1, t60=0.007, n=140):
    """a sheet is a very lossy plate: many short modes, strongest near `centre`"""
    f = np.exp(np.sort(r.uniform(np.log(lo), np.log(hi), n)))
    a = np.exp(-0.5 * (np.log2(f / centre) / width)**2) * r.uniform(.3, 1, n) * r.choice([-1, 1], n)
    ir = bank(f, t60 * (1500 / f)**.5, a, .06)
    return ir / np.sqrt(np.sum(ir**2))

def crackle(rate, r, tail=1.6, cap=12):
    """buckling / fibre breaks: random impulses, `rate` per second (curve), power-law sizes"""
    hits = r.random(len(rate)) < rate / SR
    x = np.zeros(len(rate))
    k = hits.sum()
    x[hits] = np.minimum((1 - r.random(k)) ** (-1 / tail), cap) * r.choice([-1, 1], k)
    return x

# ---------------------------------------------------------------- the room
@functools.lru_cache(None)
def room_ir():
    """4.6 x 3.8 x 2.6 m furnished office. Image sources to order 4, then a dark diffuse tail.
    Direct sound left out. Returned stereo, two spaced ears about 1 m from the desk."""
    dims = np.array([4.6, 3.8, 2.6]); src = np.array([2.35, 1.25, .80])
    ears = [np.array([2.12, 2.2, 1.28]), np.array([2.42, 2.25, 1.28])]
    c = 343.; dur = .6; r = rng('room')
    out = np.zeros((N(dur), 2))
    d0 = np.mean([np.linalg.norm(src - e) for e in ears])
    for ch, ear in enumerate(ears):
        orders = {k: np.zeros(N(dur)) for k in range(1, 5)}
        for nx in range(-2, 3):
            for ny in range(-2, 3):
                for nz in range(-2, 3):
                    for q in np.ndindex(2, 2, 2):
                        o = abs(nx - q[0]) + abs(nx) + abs(ny - q[1]) + abs(ny) + abs(nz - q[2]) + abs(nz)
                        if not 1 <= o <= 4:
                            continue
                        p = (1 - 2 * np.array(q)) * src + 2 * np.array([nx, ny, nz]) * dims
                        d = np.linalg.norm(p - ear)
                        t = (d - d0) / c * SR * (1 + .004 * r.standard_normal())
                        i = int(t); fr = t - i
                        g = (d0 / d) * .72**o
                        if 0 <= i < N(dur) - 1:
                            orders[o][i] += g * (1 - fr); orders[o][i + 1] += g * fr
        for o, x in orders.items():
            out[:, ch] += lp(x, 6500 / (1 + .55 * o), 1)
    # diffuse tail, shorter at high frequency
    t = np.arange(N(dur)) / SR
    tail = np.zeros((N(dur), 2))
    for lo, hi, rt, g in [(90, 300, .42, .9), (300, 900, .40, 1.), (900, 2500, .33, .75), (2500, 6000, .24, .4), (6000, 11000, .16, .12)]:
        w = bp(r.standard_normal((N(dur), 2)), lo, hi)
        w /= w.std(axis=0)
        tail += g * w * np.exp(-6.908 * t / rt)[:, None]
    rise = np.clip((t - .006) / .022, 0, 1)**1.5
    tail *= rise[:, None]
    tail *= .55 * np.sqrt(np.sum(out**2) / np.sum(tail**2))
    ir = out + tail
    ir *= np.clip((dur - t) / .1, 0, 1)[:, None]
    ir = hp(ir, 110, 1)
    return ir / np.sqrt(np.sum(ir**2) / 2)

def pan(x, p=0.0):
    """constant power, p from -1 to 1 (number or curve), plus the small arrival difference"""
    p = np.broadcast_to(p, x.shape)
    th = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(th), x * np.sin(th)], 1) * np.sqrt(2)

def in_room(x, wet=0.30, p=0.0, tail=0.5, far=1.0):
    """dry sound on the desk + the shared room. wet = room energy relative to the dry sound."""
    if x.ndim == 1:
        x = pan(x, p)
    x = np.vstack([x, np.zeros((N(tail), 2))])
    mono = x.mean(axis=1)
    w = np.stack([fftconvolve(mono, room_ir()[:, c])[:len(x)] for c in (0, 1)], 1)
    return far * x + wet * w

def true_peak(x):
    return np.abs(signal.resample_poly(x, 4, 1, axis=0)).max()

def finish(x, peak=-3.0, floor=-74, seconds=None, top=13500, low=38, tail_fade=.005):
    """microphone curve, no DC, trim to where it has died away, true silence and 5 ms fades at both ends"""
    x = hp(lp(x, top, 2), low, 2)
    env = np.abs(x).max(axis=1)
    live = np.nonzero(env > env.max() * db(floor))[0]
    end = min(len(x), live[-1] + N(.005))
    if seconds:
        end = min(end, N(seconds) - N(.010))
    x = x[:end].copy()
    a = N(.010); f = N(.005)
    x[:a] = 0
    x[a:a + f] *= (.5 - .5 * np.cos(np.pi * np.arange(f) / f))[:, None]
    g = max(f, N(tail_fade))
    x[-g:] *= (.5 + .5 * np.cos(np.pi * (np.arange(g) + 1) / g))[:, None]
    x = np.vstack([x, np.zeros((N(.010), 2))])
    return x / true_peak(x) * db(peak - .1)

def loop_noise(seconds, shape, r, ch=2):
    """noise that is exactly periodic in `seconds`: random phases, amplitude shape(f)"""
    n = N(seconds); f = np.fft.rfftfreq(n, 1 / SR)
    out = []
    for _ in range(ch):
        z = (r.standard_normal(len(f)) + 1j * r.standard_normal(len(f))) * shape(f)
        z[0] = 0
        out.append(np.fft.irfft(z, n))
    y = np.stack(out, 1)
    return y / y.std()
