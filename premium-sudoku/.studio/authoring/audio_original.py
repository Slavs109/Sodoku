"""Original non-derivative 48s chamber-study underscore + procedural fireplace ambience.
Sound generator was unavailable. Original composition, deterministic local DSP only.
"""
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.io.wavfile import write
import subprocess,tempfile
from pathlib import Path
out=Path(__file__).resolve().parents[2]/'app/src/main/assets/audio';out.mkdir(exist_ok=True,parents=True)
sr=22050;dur=48;N=sr*dur
rng=np.random.default_rng(1129)
audio=np.zeros((N,2),np.float64)
def add_note(note,start,length,amp,pan=.5,kind='plucked'):
    t=np.arange(round(length*sr))/sr
    f=440*2**((note-69)/12)
    if kind=='plucked':
        signal=(np.sin(2*np.pi*f*t)+.19*np.sin(2*np.pi*f*2.001*t)*np.exp(-t*1.5)+.09*np.sin(2*np.pi*f*3.002*t)*np.exp(-t*3))*np.minimum(1,t/.018)*np.exp(-t*1.55)
        signal*=np.minimum(1,(length-t)/.15)
    else:
        envelope=np.minimum(1,t/1.8)*np.minimum(1,(length-t)/2.4)
        signal=(np.sin(2*np.pi*f*t)+.19*np.sin(2*np.pi*f*1.001*t)+.08*np.sin(4*np.pi*f*t))*envelope
    idx=(np.arange(len(t))+round(start*sr))%N
    audio[idx,0]+=amp*signal*np.cos(pan*np.pi/2);audio[idx,1]+=amp*signal*np.sin(pan*np.pi/2)
# Original unobtrusive progression, no borrowed melodic passages.
chords=[[45,52,59,64],[43,50,57,62],[48,55,62,65],[47,54,59,64],[45,52,60,64],[41,48,55,60],[43,50,57,62],[47,54,62,66]]
melody=[[69,76,74],[67,71],[72,76,77],[71,74],[72,69,76],[65,72],[67,74,71],[66,71]]
for j,chord in enumerate(chords):
    for i,note in enumerate(chord):
        add_note(note,6*j+i*.16,7.3,.026, .24+i*.17,'pad')
        add_note(note+12,6*j+.18+i*.48,3.1,.035,.2+i*.19)
    for i,note in enumerate(melody[j]):
        add_note(note,6*j+2.45+i*1.05,3.0,.055,.33+i*.16)
# Circular soft echoes, no discontinuous reverb tail.
audio+=.20*np.roll(audio,round(.23*sr),axis=0)[:,::-1]+.12*np.roll(audio,round(.44*sr),axis=0)
audio*=.78
# Original quiet fireplace: filtered noise bed and non-musical soft random crackles.
n=rng.normal(0,1,N)
fire=.035*gaussian_filter1d(n,1.8)+.035*gaussian_filter1d(n,14)
for start in rng.integers(0,N,130):
    L=int(rng.uniform(.02,.14)*sr);t=np.arange(L)/sr
    env=np.minimum(1,t/.003)*np.exp(-t/rng.uniform(.008,.03));weather=rng.normal(size=L)*env
    fire[(start+np.arange(L))%N]+=.033*weather
fire=np.stack([fire,.92*np.roll(fire,19)],axis=1)
for name,data in [('music',audio),('fireplace',fire)]:
    assert np.max(np.abs(data))<1
    with tempfile.TemporaryDirectory() as folder:
        raw=Path(folder)/'source.wav';write(raw,sr,(np.clip(data,-1,1)*32767).astype(np.int16))
        subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(raw),'-c:a','libvorbis','-q:a','4',str(out/(name+'.ogg'))],check=True)
    print(name,'seconds',len(data)/sr,'peak',round(float(np.max(np.abs(data))),5))
