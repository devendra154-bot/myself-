# white-background matte only; person pixels are not retouched
import sys,numpy as np
from PIL import Image
from scipy import ndimage as N
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); d=255-a.min(2)
lab,_=N.label(d<70); edge=set(lab[0])|set(lab[:300,0])|set(lab[:300,-1]); bg=np.isin(lab,[x for x in edge if x])
near=N.binary_dilation(bg,iterations=4); al=np.where(near,np.clip((d-45)/110,0,1),1.); al[bg]=np.clip((d[bg]-45)/110,0,1)
f=np.clip((a-(1-al[...,None])*255)/np.maximum(al[...,None],.15),0,255); f=np.where(al[...,None]<1,f,a)
Image.fromarray(np.dstack([f,al*255]).astype('uint8'),'RGBA').save(sys.argv[2])
