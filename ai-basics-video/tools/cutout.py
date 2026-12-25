# white-background matte only; person pixels are not retouched
import sys,numpy as np
from PIL import Image
from scipy import ndimage as N
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); d=255-a.min(2)
lab,_=N.label(d<70); edge=set(lab[0])|set(lab[:300,0])|set(lab[:300,-1]); bg=np.isin(lab,[x for x in edge if x])
near=N.binary_dilation(bg,iterations=4); al=np.where(near,np.clip((d-45)/110,0,1),1.); al[bg]=np.clip((d[bg]-45)/110,0,1)
f=np.clip((a-(1-al[...,None])*255)/np.maximum(al[...,None],.15),0,255); f=np.where(al[...,None]<1,f,a)
# skin/clothes edge (below the hair): smooth anti-aliased mask, edge colour taken from just inside
l2,_=N.label(d<26); e2=(set(l2[200])|set(l2[200:300,0])|set(l2[200:300,-1]))-{0}; solid=N.binary_opening(~np.isin(l2,list(e2)),iterations=1); solid=N.binary_fill_holes(N.median_filter(solid.astype('uint8'),5)>0); m=N.gaussian_filter(solid.astype(float),1.0,mode='nearest'); sm=np.clip((m-.4)/.5,0,1)
idx=N.distance_transform_edt(~N.binary_erosion(solid,iterations=3,border_value=1),return_distances=False,return_indices=True); inner=a[idx[0],idx[1]]
band=~N.binary_erosion(solid,iterations=3,border_value=1); y=np.arange(len(a))[:,None]; w=np.clip((y-205)/25,0,1)*np.ones_like(d)
al=al*(1-w)+sm*w; g=np.where(band[...,None],N.gaussian_filter(inner,(1,1,0)),a); f=f*(1-w[...,None])+g*w[...,None]
Image.fromarray(np.dstack([f,al*255]).astype('uint8'),'RGBA').save(sys.argv[2])
