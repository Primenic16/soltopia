"""Radial warp: bend the painted island so its coast lands exactly on the true Mauritius coast."""
import sys, math
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
art=Image.open(sys.argv[1]).convert('RGB').resize((1024,1536))
A=np.asarray(art).astype(int); r,g,b=A[...,0],A[...,1],A[...,2]
water=((b>r+40)&(b>=g-10)) | ((r>215)&(g>215)&(b>215))
land=ndimage.binary_opening(~water,iterations=3)
lab,n=ndimage.label(land); sizes=ndimage.sum(land,lab,range(1,n+1)); P=lab==(1+np.argmax(sizes))
P=ndimage.binary_fill_holes(ndimage.binary_closing(P,iterations=4))
T=np.asarray(Image.open('geo/mask_smooth.png'))>127
H,W=T.shape
cp=np.array(ndimage.center_of_mass(P)); ct=np.array(ndimage.center_of_mass(T))
N=720
def radius(M,c):
    R=np.zeros(N)
    for i in range(N):
        a=2*math.pi*i/N; dy,dx=math.sin(a),math.cos(a)
        rr=np.arange(0,1400,1.0); ys=(c[0]+dy*rr).astype(int); xs=(c[1]+dx*rr).astype(int)
        ok=(ys>=0)&(ys<H)&(xs>=0)&(xs<W); ys,xs,rr=ys[ok],xs[ok],rr[ok]
        inside=M[ys,xs]; R[i]=rr[inside].max() if inside.any() else 1
    return R
Pi=ndimage.binary_erosion(P,iterations=16); Ti=ndimage.binary_erosion(T,iterations=9)
Rp=radius(Pi,cp); Rt=radius(Ti,ct)
ratio=Rp/Rt
ratio=ndimage.gaussian_filter1d(ratio,5,mode='wrap')
yy,xx=np.mgrid[0:H,0:W].astype(float)
dy=yy-ct[0]; dx=xx-ct[1]; ang=np.arctan2(dy,dx)%(2*math.pi); idx=(ang/(2*math.pi)*N).astype(int)%N
rt=np.hypot(dy,dx)/Rt[idx]
m=np.median(ratio); t=np.clip((rt-0.35)/0.6,0,1); t=t*t*(3-2*t)
k=m+(ratio[idx]-m)*t
sy=cp[0]+dy*k; sx=cp[1]+dx*k
out=np.stack([ndimage.map_coordinates(A[...,c].astype(float),[sy,sx],order=1,mode='nearest') for c in range(3)],-1)
Image.fromarray(out.clip(0,255).astype('uint8')).save(sys.argv[2])
np.save('warp_params.npy',np.array([*cp,*ct]))
np.save('warp_ratio.npy',ratio)
# IoU check: warp painted mask
Pm=ndimage.map_coordinates(P.astype(float),[sy,sx],order=0)>0.5
print('IoU',round((Pm&T).sum()/(Pm|T).sum(),3))
