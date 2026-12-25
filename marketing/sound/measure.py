"""Measurements and spectrogram sheets. `python measure.py` prints the table and writes sheets/."""
import sys, re, json, wave, subprocess, os
import numpy as np
from scipy import signal
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000

def read(path):
    w = wave.open(path); n = w.getnframes(); b = np.frombuffer(w.readframes(n), np.uint8).reshape(-1, 3)
    assert (w.getframerate(), w.getsampwidth(), w.getnchannels()) == (48000, 3, 2), path
    x = (b[:, 0].astype(np.int32) << 8 | b[:, 1].astype(np.int32) << 16 | b[:, 2].astype(np.int32) << 24) >> 8
    return x.reshape(-1, 2) / 2**23

def loud(path, pre='', pad=True):
    """ffmpeg ebur128: integrated, max momentary (400 ms), true peak. Padded so short files fill a window."""
    af = (pre + ',' if pre else '') + ('adelay=500|500,apad=pad_dur=0.6,' if pad else '') + 'ebur128=peak=true'
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', af, '-f', 'null', '-'], capture_output=True, text=True).stderr
    M = [float(v) for v in re.findall(r'M:\s*(-?[\d.]+|-inf|nan)', e) if v not in ('nan', '-inf')]
    tail = e[e.rfind('Summary'):]
    I = float(re.search(r'I:\s+(-?[\d.]+)', tail).group(1)); P = float(re.search(r'Peak:\s+(-?[\d.]+)', tail).group(1))
    return I, max(M) if M else -70., P

def fast(x, win=.125):
    """K-weighted level in the loudest 125 ms. The ear sums about this long, so clicks and tones compare fairly
    (the 400 ms of 'momentary' makes a click look 5 dB quieter than it sounds)."""
    a = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0)
    a = signal.lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], a, axis=0)
    c = np.concatenate([[0], np.cumsum((a**2).sum(axis=1)), ]); n = int(win * SR); c = np.concatenate([c, np.full(n, c[-1])])
    return -.691 + 10 * np.log10((c[n:] - c[:-n]).max() / n + 1e-15)

def envelope(x, ms=1.0):
    k = max(1, int(SR * ms / 1000)); e = (x**2).mean(axis=1); m = len(e) // k
    return e[:m * k].reshape(m, k).mean(axis=1), k / SR

def transient(x):
    """strongest rise: energy of the next 4 ms against the 8 ms before"""
    x = signal.sosfilt(signal.butter(2, 120, 'high', fs=SR, output='sos'), x, axis=0)
    c = np.concatenate([[0], np.cumsum((x**2).mean(axis=1))]); h = 24
    i = np.arange(384, len(x) - 192, h)
    f = (c[i + 192] - c[i]) / 192; b = (c[i] - c[i - 384]) / 384
    g = np.sqrt(f) - np.sqrt(b); j = i[np.argmax(g)]
    # first sample inside that window to pass 20 % of its peak
    s = np.abs(x[j - 48:j + 240]).max(axis=1); return (j - 48 + np.argmax(s > .2 * s.max())) / SR

def decay(x, start):
    """T60 from the backward-integrated energy after `start`, -5 to -30 dB"""
    e = (x[int(start * SR):]**2).mean(axis=1); s = np.cumsum(e[::-1])[::-1]; s = 10 * np.log10(s / s[0] + 1e-15)
    a, b = np.argmax(s < -5), np.argmax(s < -30)
    if b - a < 50: return float('nan'), 0
    t = np.arange(a, b) / SR; p = np.polyfit(t, s[a:b], 1); r = np.corrcoef(t, s[a:b])[0, 1]**2
    return -60 / p[0], r

def early(x, start):
    """decay as the ear first hears it: 0 to -10 dB of the backward energy, scaled to 60"""
    e = (x[int(start * SR):]**2).mean(axis=1); s = np.cumsum(e[::-1])[::-1]; s = 10 * np.log10(s / s[0] + 1e-15)
    return 6 * np.argmax(s < -10) / SR

def row(name, meta=None):
    path = f'{HERE}/wav/{name}.wav'; x = read(path); n = len(x)
    I, M, TP = loud(path); X = (np.abs(np.fft.rfft(x, axis=0))**2).sum(axis=1); f = np.fft.rfftfreq(n, 1 / SR)
    tr = transient(x) if not name.startswith(('room', 'bed')) else 0
    T, r2 = decay(x, tr)
    a = x[:480]; b = x[-480:]
    click = np.abs(np.diff(x, 2, axis=0)).max() / np.abs(x).max()
    Mp = loud(path, 'highpass=f=350:p=2,highpass=f=350:p=2')[1]
    return dict(name=name, sec=n / SR, peak=20 * np.log10(np.abs(x).max()), tp=TP, I=I, M=M, F=fast(x), cen=(f * X).sum() / X.sum(), t60=T, r2=r2, tr=tr, edt=early(x, tr),
                hf=100 * X[f > 12000].sum() / X.sum(), dc=20 * np.log10(np.abs(x.mean(axis=0)).max() + 1e-12), sil=(np.abs(a).max() == 0 and np.abs(b).max() == 0),
                phone=Mp - M, d2=click, lr=np.corrcoef(x.T)[0, 1])

def table(names):
    rows = [row(n) for n in names]
    print(f"{'name':17}{'sec':>6}{'peak':>7}{'TP':>6}{'I':>7}{'Mmax':>7}{'fast':>7}{'centr':>7}{'EDT':>6}{'T60':>6}{'fit':>5}{'trans':>7}{'>12k%':>7}{'DC':>6}{'edge0':>6}{'phone':>7}{'L/R':>6}")
    for r in rows:
        print(f"{r['name']:17}{r['sec']:6.2f}{r['peak']:7.2f}{r['tp']:6.1f}{r['I']:7.1f}{r['M']:7.1f}{r['F']:7.1f}{r['cen']:7.0f}{r['edt']:6.2f}{r['t60']:6.2f}{r['r2']:5.2f}{r['tr']:7.3f}{r['hf']:7.3f}{r['dc']:6.0f}{str(bool(r['sil'])):>6}{r['phone']:7.1f}{r['lr']:6.2f}")
    return rows

RAMP = np.array([[13, 20, 17], [30, 59, 46], [70, 110, 80], [176, 122, 20], [240, 182, 74], [255, 250, 235]], float)
def spec(x, w=600, h=250, marks=(), title='', lo=40, hi=20000, rng_db=80, fmax=None):
    m = x.mean(axis=1); dur = len(m) / SR; nf = 2048 if dur < 4 else 4096; hop = max(1, len(m) // (w * 2))
    p = np.pad(m, nf // 2); win = np.hanning(nf if dur > 1.6 else 1024); L = len(win)
    idx = np.arange(0, len(m), hop) + nf // 2 - L // 2
    Z = np.abs(np.fft.rfft(np.stack([p[i:i + L] * win for i in idx if i + L <= len(p)]), nf * 2))**2
    f = np.fft.rfftfreq(nf * 2, 1 / SR); yy = np.exp(np.linspace(np.log(hi), np.log(lo), h))
    D = 10 * np.log10(Z + 1e-14); D = np.stack([np.interp(yy, f, d) for d in D], 1); D = np.clip((D - D.max()) / rng_db + 1, 0, 1)
    xi = np.linspace(0, D.shape[1] - 1, w).astype(int); D = D[:, xi]
    k = D * (len(RAMP) - 1); i = np.minimum(k.astype(int), len(RAMP) - 2); C = RAMP[i] + (RAMP[i + 1] - RAMP[i]) * (k - i)[..., None]
    wh = 70; im = Image.new('RGB', (w + 46, h + wh + 34), (243, 238, 226)); im.paste(Image.fromarray(C.astype(np.uint8)), (46, wh + 18)); d = ImageDraw.Draw(im); ft = ImageFont.load_default(11)
    seg = np.array_split(m, w); pk = np.abs(m).max()
    for i, s in enumerate(seg):
        d.line([(46 + i, 18 + wh / 2 - s.max() / pk * wh / 2.1), (46 + i, 18 + wh / 2 - s.min() / pk * wh / 2.1)], fill=(30, 59, 46))
    d.text((4, 2), title, fill=(30, 59, 46), font=ImageFont.load_default(13))
    for q in (50, 100, 200, 500, 1000, 2000, 5000, 10000):
        y = wh + 18 + h * np.log(hi / q) / np.log(hi / lo); d.text((2, y - 6), f'{q}' if q < 1000 else f'{q // 1000}k', fill=(30, 59, 46), font=ft); d.line([(42, y), (46, y)], fill=(30, 59, 46))
    st = next(s for s in (.05, .1, .2, .5, 1, 2, 5) if dur / s <= 10)
    for t in np.arange(0, dur, st):
        X = 46 + t / dur * w; d.line([(X, wh + 18 + h), (X, wh + 22 + h)], fill=(30, 59, 46)); d.text((X - 6, wh + 21 + h), f'{t:.2g}', fill=(30, 59, 46), font=ft)
    for t in marks:
        X = 46 + t / dur * w; d.line([(X, 18), (X, wh + 18)], fill=(200, 60, 30))
    return im

def sheets(names, meta, per=6, prefix='sheet'):
    os.makedirs(f'{HERE}/sheets', exist_ok=True); out = []
    for k in range(0, len(names), per):
        ims = [spec(read(f'{HERE}/wav/{n}.wav'), marks=[meta[n]['transient_at']] if n in meta else [], title=n) for n in names[k:k + per]]
        w, h = ims[0].size; S = Image.new('RGB', (w * 3 + 20, (h + 8) * -(-len(ims) // 3)), (243, 238, 226))
        for i, im in enumerate(ims): S.paste(im, ((i % 3) * (w + 10), (i // 3) * (h + 8)))
        p = f'{HERE}/sheets/{prefix}{k // per + 1}.png'; S.save(p); out.append(p)
    return out

if __name__ == '__main__':
    meta = json.load(open(f'{HERE}/sfx.json')); names = sys.argv[1:] or list(meta)
    table(names)
    if not sys.argv[1:]: print('\n'.join(sheets(names, meta)))
