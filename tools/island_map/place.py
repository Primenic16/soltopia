"""Place landmark stickers on the true-coast island at their real coordinates.
(x, y) = real position from proj.json; dx, dy = small nudge where two landmarks would overlap."""
import json, sys
from PIL import Image, ImageFilter
base=Image.open(sys.argv[1]).convert('RGBA')
px=json.load(open('geo/landmarks_px.json'))
SPEC={ # name: (width px, nudge dx, dy)
 'pamplemousses':(128,0,0),
 'market':(118,-14,8),
 'citadelle':(104,46,-36),
 'albion':(98,10,-10),
 'trou_aux_cerfs':(128,0,0),
 'ferney':(136,0,0),
 'ile_aux_cerfs':(100,-8,0),
 'chamarel':(130,40,-34),
 'le_morne':(150,8,10),
}
placed={}
for name in sorted(SPEC,key=lambda n:px[n][1]+SPEC[n][2]):
    w,dx,dy=SPEC[name]
    st=Image.open(f'stickers/{name}.png'); h=round(st.height*w/st.width); st=st.resize((w,h),Image.LANCZOS)
    x,y=px[name][0]+dx,px[name][1]+dy
    left,top=round(x-w/2),round(y-h*0.6)
    sh=Image.new('RGBA',st.size,(43,26,61,0)); sh.putalpha(st.getchannel('A').point(lambda a:int(a*0.35)))
    sh=sh.filter(ImageFilter.GaussianBlur(4))
    base.alpha_composite(sh,(left+3,top+6)); base.alpha_composite(st,(left,top))
    placed[name]={'x':round(x/base.width,4),'y':round(y/base.height,4)}
base.convert('RGB').save(sys.argv[2])
json.dump(placed,open('geo/placed.json','w'),indent=1); print(placed)
