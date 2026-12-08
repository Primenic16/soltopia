import json, math, sys
from PIL import Image, ImageDraw
d=json.load(open(sys.argv[1]))
polys=d['features'][0]['geometry']['coordinates']
W,H=1024,1536
C=math.cos(math.radians(20.2))
keep=[]
for p in polys:
    r=p[0]; xs=[c[0] for c in r]; ys=[c[1] for c in r]
    if 57.2<min(xs) and max(xs)<57.95 and -20.6<min(ys) and max(ys)<-19.8: keep.append(r)
main=max(keep,key=len)
mx=[c[0] for c in main]; my=[c[1] for c in main]
lon0,lon1,lat0,lat1=min(mx),max(mx),min(my),max(my)
# fit main island to 86% width, centred
K=W*0.84/((lon1-lon0)*C)
cx=(lon0+lon1)/2; cy=(lat0+lat1)/2
def P(lon,lat): return (W/2+(lon-cx)*C*K, H/2-(lat-cy)*K)
json.dump({"K":K,"C":C,"cx":cx,"cy":cy,"W":W,"H":H},open('proj.json','w'))
im=Image.new('RGB',(W,H),(34,167,253)); dr=ImageDraw.Draw(im)
mask=Image.new('L',(W,H),0); dm=ImageDraw.Draw(mask)
for r in keep:
    pts=[P(*c) for c in r]
    if len(pts)<4: continue
    dr.polygon(pts,fill=(140,210,100),outline=(58,31,77),width=8); dm.polygon(pts,fill=255)
im.save('guide.png'); mask.save('mask.png')
print(K, len(keep), P(lon0,lat0), P(lon1,lat1))
