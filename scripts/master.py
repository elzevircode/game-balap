"""Build the CC BY engine loops and original foley. See public/credits.txt."""
import concurrent.futures
import json
from pathlib import Path
import sys
import subprocess
import urllib.request

import numpy as np
import scipy.signal as sig
from scipy.io import wavfile

SOURCE = "https://raw.githubusercontent.com/stuntrally/stuntrally3/b12b88724042e96af0f01d9af09f33dec1333df2/data/sounds/engines/"
BANKS = {"b-v8": 8, "su-low": 8, "v8f": 10, "su-mid": 8, "v12d": 10,
         "su-oe": 8, "tsp": 10, "su-sz": 8, "tsu": 9, "gv8": 7,
         "ct-v8": 7, "b-i6r": 8, "exh": 9}
RATE = 48000
folder = Path(sys.argv[1] if len(sys.argv)>1 else "build/engine-sim")
folder.mkdir(parents=True, exist_ok=True)
out = Path('public/audio')
rng = np.random.default_rng(2077)

def download(name):
    path = folder / (name+'.wav')
    if not path.exists():
        urllib.request.urlretrieve(SOURCE+path.name, path)

def band(x, hz, btype='lowpass'):
    return sig.sosfilt(sig.butter(3, hz, btype=btype, fs=RATE, output='sos'), x)

def normalize(x, rms=.19):
    return np.tanh(x * (rms / max(np.sqrt(np.mean(x*x)),1e-8)))

def loop(x):
    # Equal-power overlap, ending immediately before the first retained sample.
    n = min(4800, len(x)//5)
    phase = np.linspace(0, np.pi/2, n)
    x[-n:] = x[-n:]*np.cos(phase) + x[:n]*np.sin(phase)
    return x[n:]

def read(name):
    rate, x = wavfile.read(folder/(name+'.wav'))
    y = sig.resample_poly(x.astype(float)/32768, RATE, rate)
    return band(y, 29, 'highpass')

def export(name, x):
    data = (np.clip(x, -.999, .999)*32767).astype('<i2')
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(RATE),
        '-ac',str(x.ndim),'-i','pipe:0','-compression_level','8',str(out/(name+'.flac'))],
        input=data.tobytes(),check=True)

def render(bank):
    # One file per engine. Frame offsets avoid rounding errors at wrap points.
    audio, offsets = [], [0]
    for n in range(1,BANKS[bank]+1):
        x=read(f'{bank}-{n}')[:int(RATE*4.4)]
        body=band(x,195)
        bite=band(x,[950,4300],'bandpass')
        clip=loop(normalize(x + .3*body + .16*bite))
        audio.append(clip)
        offsets.append(offsets[-1]+len(clip))
    export(bank,np.concatenate(audio))
    return bank,offsets

with concurrent.futures.ThreadPoolExecutor(4) as pool:
    list(pool.map(download, [f'{b}-{n}' for b in BANKS for n in range(1,BANKS[b]+1)] + ['turbo2']))
    meta=dict(pool.map(render,BANKS))
Path('src/banks.json').write_text(json.dumps(meta,indent=2)+'\n')
export('spool',loop(normalize(read('turbo2'))))

def foley(name, seconds, shape, repeat=False):
    def channel():
        t=np.arange(round(seconds*RATE))/RATE
        x=shape(t,rng.normal(size=len(t)))
        if repeat:
            return loop(normalize(x))
        return normalize(x)*np.minimum(1,t*1800)*np.minimum(1,(seconds-t)*60)
    export(name,np.column_stack([channel(),channel()]))

foley('air',5,lambda t,x: band(x,840)+.09*band(x,4600),True)
foley('rubber',4,lambda t,x: band(x,[135,530],'bandpass')*(.84+.16*np.sin(2*np.pi*34*t))+.09*band(x,7200),True)
foley('dump',.58,lambda t,x:(band(x,6150)+.17*np.sin(2*np.pi*(2950*t-2070*t*t)))*np.exp(-8*t)*(1+.3*np.cos(88*t)))
foley('clunk',.18,lambda t,x:(np.sin(2*np.pi*207*t)+.91*band(x,3200))*np.exp(-49*t)+.51*x*np.exp(-170*abs(t-.063)))
for n in range(3):
    foley('pop'+str(n),.36+n*.06,lambda t,x:
        (band(x,2100)*3.2+np.sin(2*np.pi*((117+n*21)*t-125*t*t)))*np.exp(-(24-n*3)*t)
        +x*.53*np.exp(-125*abs(t-.064-.022*n)))
