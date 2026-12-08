import sys, random
import numpy as np
from PIL import Image, ImageFilter, ImageChops, ImageDraw
from scipy import ndimage
warped=Image.open(sys.argv[1]).convert('RGB'); W,H=warped.size
T=np.asarray(Image.open('geo/mask_smooth.png'))>127
def dil(M,px): return ndimage.distance_transform_edt(~M)<=px
def L(M): return Image.fromarray((M*255).astype('uint8'))
ys=np.where(T.any(1))[0]; south_y=ys.max()
out=Image.new('RGB',(W,H),(34,167,253))
# lagoon ring, none on the wild south coast
lag=dil(T,36)
yy,xx=np.mgrid[0:H,0:W]
cx=np.where(T.any(0))[0].mean()
nolag=(yy>south_y-150)&(xx>cx-250)
lag=lag&~(nolag&~dil(T,6))
out.paste((98,226,242),mask=L(lag).filter(ImageFilter.GaussianBlur(2)))
# reef: dashed white line on the lagoon's outer edge
edge=lag&~ndimage.binary_erosion(lag,iterations=5)
dash=((xx+yy)//16)%2==0
out.paste((255,255,255),mask=L(edge&dash))
# waves in open sea
d=ImageDraw.Draw(out); random.seed(7); far=dil(T,60)
for _ in range(110):
    x,y=random.randrange(10,W-40),random.randrange(10,H-20)
    if far[min(y+6,H-1),min(x+14,W-1)]: continue
    d.arc((x,y,x+28,y+14),200,340,fill=(255,255,255),width=4)
# surf foam on the south coast
foam=dil(T,7)&~T&nolag
out.paste((255,255,255),mask=L(foam))
# sand rim + outer plum line, then the painted island clipped to the true coast
out.paste((255,233,168),mask=L(T))
inner=ndimage.binary_erosion(T,iterations=9)
out.paste(warped,mask=L(inner).filter(ImageFilter.GaussianBlur(1.2)))
out.paste((58,31,77),mask=L(T&~ndimage.binary_erosion(T,iterations=4)))
out.save(sys.argv[2])
