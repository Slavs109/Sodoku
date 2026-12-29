"""Original deterministic walnut/leather fine texture synthesis. No source images."""
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
from pathlib import Path
out=Path(__file__).resolve().parents[2]/'app/src/main/assets/art'
out.mkdir(exist_ok=True,parents=True)
rng=np.random.default_rng(20261229)
n=1024
y,x=np.mgrid[0:n,0:n].astype(float)/n
# Fine hardwood grain bends naturally around two elongated knots. Grain follows the short axis.
warp=x + .035*np.sin(y*10.5)+.009*np.sin(y*40+x*9)+.013*np.sin(y*22.8)
for ox,oy,s in [(0.25,.3,.075),(.79,.71,.05)]:
    dx=x-ox; dy=(y-oy)*.32
    warp+=.06*np.exp(-(dx*dx+dy*dy)/s**2)*np.tanh(dx/s)
grain=(np.sin(warp*520+17*np.sin(warp*26))*.5+.5)**6
rings=(np.sin(warp*160+1.8*np.sin(warp*15))*.5+.5)**4
noise=rng.normal(size=(n,n))
micro=gaussian_filter(noise,(2.2,.62))
broad=gaussian_filter(rng.normal(size=(n,n)),(35,2.0));broad/=max(broad.std(),1e-5)
value=7*broad - grain*10 - rings*7 + micro*2.6 + noise*.6
rgb=np.stack([np.clip(base+value*k,0,255) for base,k in [(63,1),(35,.75),(23,.54)]],axis=-1)
Image.fromarray(rgb.astype('uint8'),'RGB').save(out/'walnut.webp',quality=90)
n=768
noise=rng.normal(size=(n,n))
cloud=gaussian_filter(noise,1.0)
cloud/=cloud.std()
rough=gaussian_filter(rng.normal(size=(n,n)),14);rough/=rough.std()
p=(cloud*1.7+rough*.65)
rgb=np.stack([np.clip(c+p,0,255) for c in [241,226,194]],axis=-1)
Image.fromarray(rgb.astype('uint8'),'RGB').save(out/'ivory.webp',quality=88)
# Dark leather bound notebook and stone-like paper speckle, original.
