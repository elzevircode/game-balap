"""Second garage master. Requires the engine-sim WAVs cached by master.py.
Each preset layers recorded simulation loops, modulated firing pulses, and
off-axis reflections. These are sound designs, not recordings of the named cars.
"""
from pathlib import Path
import json
import sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import scipy.signal as dsp
from scipy.io import wavfile
import subprocess

folder = Path(sys.argv[1] if len(sys.argv) > 1 else "build/engine-sim")
out = Path("public/audio")
rate = 48000
# voice, base, firing pulses per two revolutions, number of bands, pipe resonance, reflection time (ms)
profiles = [
    ('sting','gv8',8,7,153,17), ('pony','b-v8',8,8,122,27),
    ('ten','v12d',10,9,332,15), ('bavaria','b-i6r',6,8,308,19),
    ('muscle','gv8',8,7,93,34), ('sport','ct-v8',8,7,167,25),
    ('midship','su-mid',6,8,361,12), ('rotor','v8f',4,9,584,10),
    ('boxer','su-sz',4,8,165,30), ('rosso','v8f',8,9,401,14),
    ('roadster','b-i6r',6,6,121,38), ('blue','tsp',6,8,273,13),
    ('ev','tsu',14,9,710,9), ('trail','su-oe',4,7,103,24),
    ('rover','ct-v8',8,7,136,32), ('sky','b-i6r',6,8,359,20),
    ('cobra','gv8',8,7,82,43), ('mazda','su-oe',4,8,268,16),
    ('classic','su-mid',4,8,197,29), ('rally','su-sz',4,8,224,23)
]

def norm(x):
    return x / max(1e-6, np.sqrt(np.mean(x*x)))

def render(profile):
    name, base, cylinders, count, resonance, delay = profile
    rng = np.random.default_rng(resonance)
    parts, offsets = [], [0]
    for n in range(1,count+1):
        sr, data = wavfile.read(folder / f'{base}-{n}.wav')
        raw = norm(dsp.resample_poly(data.astype(float), rate, sr))
        overlap = 4800
        size = round(rate*4.22) + overlap
        t = np.arange(size)/rate
        src = np.resize(raw, size)
        rotor = n*1000/120 * (1+0.0029*np.sin(t*11+delay)+0.002*np.sin(t*17+resonance))
        angle = np.cumsum(rotor * (2*np.pi/rate))
        phase = angle*cylinders + .11*np.sin(angle*2)
        pulses = sum((1/k**.96)*np.sin(k*phase + k*.35) for k in range(1,9))
        pulses *= 1+.14*np.cos(angle)+.07*np.sin(angle*3)
        b,a = dsp.iirpeak(resonance,1.35,fs=rate)
        pipe = norm(dsp.lfilter(b,a,src))
        if name == 'ev':
            signal = .76*np.sin(phase)+.4*np.sin(phase*2.01)+.23*np.sin(phase*.5)+.12*pipe
        else:
            signal = .78*src + .42*pipe + (.25+.046*n)*pulses + .19*np.sin(angle*2)
        hiss = dsp.sosfilt(dsp.butter(2, [650,3800],fs=rate,btype='bandpass',output='sos'),rng.normal(size=size))
        def side(sign):
            room = np.roll(signal,round(rate*.001*(delay+sign*2.3)))
            x = np.tanh(.2*norm(signal + .24*room + sign*.033*n*hiss))
            q = np.linspace(0,np.pi/2,overlap)
            x[-overlap:] = x[-overlap:]*np.cos(q) + x[:overlap]*np.sin(q)
            return x[overlap:]
        clip = np.column_stack([side(1),side(-1)])
        parts.append(clip)
        offsets.append(offsets[-1]+len(clip))
    pcm = (np.clip(np.concatenate(parts),-.999,.999)*32767).astype('<i2')
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(rate),'-ac','2',
                    '-i','pipe:0','-compression_level','8',str(out/(name+'.flac'))],
                   input=pcm.tobytes(), check=True)
    return name, offsets

meta = json.loads(Path("src/banks.json").read_text())
with ThreadPoolExecutor(3) as pool:
    meta.update(dict(pool.map(render, profiles)))
Path("src/banks.json").write_text(json.dumps(meta,indent=2)+'\n')
Path("src/stereo.json").write_text(json.dumps([p[0] for p in profiles],indent=2)+'\n')
web = Path("web-audio")
web.mkdir(exist_ok=True)
for name,*_ in profiles:
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(out/(name+'.flac')),
                    '-c:a','libvorbis','-q:a','5',str(web/(name+'.ogg'))], check=True)
