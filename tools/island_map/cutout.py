"""Cut the 9 landmark stickers out of a white-background sheet, in grid order."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
names=sys.argv[3].split(',')
im=Image.open(sys.argv[1]).convert('RGB'); A=np.asarray(im).astype(int)
nonwhite=(255*3-A.sum(-1))>45
blob=ndimage.binary_closing(nonwhite,iterations=6)
blob=ndimage.binary_fill_holes(blob)
lab,n=ndimage.label(blob)
sizes=ndimage.sum(blob,lab,range(1,n+1))
keep=np.argsort(sizes)[::-1][:len(names)]+1
objs=[]
for k in keep:
    ys,xs=np.where(lab==k); objs.append((ys.mean(),xs.mean(),k,ys.min(),ys.max(),xs.min(),xs.max()))
h=im.height; objs.sort(key=lambda o:(round(o[0]/(h/3.2)),o[1]))
for name,o in zip(names,objs):
    _,_,k,y0,y1,x0,x1=o
    m=ndimage.binary_dilation(lab==k,iterations=1)
    rgba=np.dstack([A,(m*255)]).astype('uint8')[y0:y1+1,x0:x1+1]
    Image.fromarray(rgba,'RGBA').save(f"{sys.argv[2]}/{name}.png"); print(name,x1-x0,y1-y0)
