"""4K board of all 10 female faces: black on fair, blonde on ebony (lead / owner check 2026-12-13)."""
import sys
from PIL import Image, ImageDraw
import render_4k as r4
F = ['low_ponytail', 'sleek_bob', 'long_waves', 'curly_afro', 'box_braids', 'pixie', 'space_buns',
     'curtain_bang_shag', 'side_braid', 'short_coils_fade']
g = sys.argv[2] if len(sys.argv) > 2 else 'female'
if g == 'male':
    F = ['textured_short', 'buzz', 'curly_top_fade', 'shoulder_locs', 'man_bun', 'side_part', 'afro',
         'slicked_back', 'long_wavy_surfer', 'mohawk_lite']
box = (420, 160, 1280, 1180) if g == 'female' else (420, 100, 1280, 1120)
W, H = box[2] - box[0], box[3] - box[1]
B = Image.new('RGBA', (W * 5, H * 4), 'white')
for j, (sk, hc) in enumerate((('fair', 'black'), ('ebony', 'blonde'))):
    for i, s in enumerate(F):
        t = r4.figure(g, 'athletic', sk, s, hc).crop(box)
        ImageDraw.Draw(t).text((12, 8), s, fill=(60, 30, 80, 255))
        B.alpha_composite(t, ((i % 5) * W, (j * 2 + i // 5) * H))
B.save(sys.argv[1])
B.resize((B.width // 3, B.height // 3)).save('/private/tmp/claude-501/s/194307120483/scratchpad/chk.png')
