"""Place landmark stickers on the true-coast island at their real coordinates.
(x, y) = real position from proj.json; dx, dy = small nudge where two landmarks would overlap."""
import json, sys
from PIL import Image, ImageFilter
base=Image.open(sys.argv[1]).convert('RGBA')
px=json.load(open('geo/landmarks_px.json'))
SPEC={ # name: (width px, nudge dx, dy)
 'pamplemousses':(136,0,0),
 'market':(126,-16,8),
 'citadelle':(112,50,-40),
 'albion':(100,8,-12),
 'trou_aux_cerfs':(134,0,0),
 'ferney':(138,0,0),
 'ile_aux_cerfs':(104,-10,0),
 'chamarel':(132,44,-36),
 'le_morne':(150,10,10),
}
placed={}
for name in sorted(SPEC,key=lambda n:px[n][1]+SPEC[n][2]):
    w,dx,dy=SPEC[name]
    st=Image.open(f'icons/{name}.png'); h=round(st.height*w/st.width); st=st.resize((w,h),Image.LANCZOS)
    x,y=px[name][0]+dx,px[name][1]+dy
    left,top=round(x-w/2),round(y-h*0.6)
    pad=12
    a=Image.new('L',(st.width+2*pad,st.height+2*pad),0); a.paste(st.getchannel('A').point(lambda v:int(v*0.35)),(pad,pad))
    sh=Image.new('RGBA',a.size,(43,26,61,0)); sh.putalpha(a.filter(ImageFilter.GaussianBlur(4)))
    base.alpha_composite(sh,(left+3-pad,top+6-pad)); base.alpha_composite(st,(left,top))
    placed[name]={'x':round(x/base.width,4),'y':round(y/base.height,4)}
base.convert('RGB').save(sys.argv[2])
json.dump(placed,open('geo/placed.json','w'),indent=1); print(placed)
