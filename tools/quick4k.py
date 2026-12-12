"""Quick 4K check of one female style: black on fair | blonde on ebony."""
import sys
import render_4k as r4
from PIL import Image
st = sys.argv[1]; g = sys.argv[2] if len(sys.argv) > 2 else 'female'
O = Image.new('RGBA', (1720, 1020))
for i, (sk, hc) in enumerate((('fair', 'black'), ('ebony', 'blonde'))):
    O.alpha_composite(r4.figure(g, 'athletic', sk, st, hc).crop((420, 160, 1280, 1180)), (i * 860, 0))
O.save('/private/tmp/claude-501/s/194307120483/scratchpad/chk.png')
