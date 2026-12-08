import json
p=json.load(open('geo/proj.json'))
LM={ # lat, lon (real places)
 'pamplemousses':(-20.1047,57.5797),
 'citadelle':(-20.1625,57.5110),
 'trou_aux_cerfs':(-20.3156,57.5126),
 'albion':(-20.2087,57.3986),
 'le_morne':(-20.4540,57.3150),
 'chamarel':(-20.4405,57.3734),
 'ile_aux_cerfs':(-20.2720,57.8040),
 'market':(-20.1605,57.5020),
 'ferney':(-20.3690,57.6960),
 'flic_en_flac':(-20.2780,57.3690),
 'grand_baie':(-20.0120,57.5830),
}
def P(la,lo): return (p['W']/2+(lo-p['cx'])*p['C']*p['K'], p['H']/2-(la-p['cy'])*p['K'])
out={k:P(*v) for k,v in LM.items()}
json.dump(out,open('geo/landmarks_px.json','w'),indent=1)
for k,(x,y) in out.items(): print(f"{k:15s} {x:6.0f} {y:6.0f}  ({x/1024:.3f}, {y/1536:.3f})")
