# Procedurally generates assets/sounds/simmer.wav (brown noise + bubbles, seamless 16 s loop).
# Own work, released CC0. Run from the repo root: python3 scripts/generate-simmer.py
import numpy as np, wave
sr=22050; dur=16; n=sr*dur
rng=np.random.default_rng(7)
w=rng.standard_normal(n+sr)
# brown-ish noise: leaky integrator
b=np.zeros_like(w); acc=0.0
for i in range(len(w)):
    acc=acc*0.995+w[i]*0.05; b[i]=acc
b=b-np.convolve(b,np.ones(400)/400,'same')*0.0
# gentle lowpass (moving average)
b=np.convolve(b,np.ones(6)/6,'same')
b/=np.max(np.abs(b))
# slow swell
t=np.arange(len(b))/sr
b*=0.55+0.15*np.sin(2*np.pi*t/7.0)
# bubbles
bub=np.zeros_like(b)
for _ in range(int(dur*4)):
    s=rng.integers(0,len(b)-sr//4)
    f0=rng.uniform(350,900); L=int(sr*rng.uniform(0.03,0.08))
    tt=np.arange(L)/sr
    f=f0*(1+tt*6)
    env=np.exp(-tt*rng.uniform(40,80))
    bub[s:s+L]+=np.sin(2*np.pi*np.cumsum(f)/sr)*env*rng.uniform(0.08,0.25)
x=0.6*b+bub
# seamless loop: crossfade the extra second into the start
fade=sr
x_main=x[:n].copy()
tail=x[n:n+fade]
r=np.linspace(0,1,fade)
x_main[:fade]=x_main[:fade]*r+tail*(1-r)
x_main/=np.max(np.abs(x_main))
x_main*=0.5
pcm=(x_main*32767).astype('<i2')
with wave.open('assets/sounds/simmer.wav','wb') as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr); f.writeframes(pcm.tobytes())
print(len(pcm))
