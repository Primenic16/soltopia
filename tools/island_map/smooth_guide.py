from PIL import Image, ImageFilter, ImageChops
m=Image.open('geo/mask.png').filter(ImageFilter.GaussianBlur(5)).point(lambda v:255 if v>127 else 0)
m.save('geo/mask_smooth.png')
outer=m.filter(ImageFilter.MaxFilter(11)); line=ImageChops.subtract(outer,m.filter(ImageFilter.MinFilter(3)))
im=Image.new('RGB',m.size,(34,167,253))
im.paste((140,210,100),mask=m); im.paste((58,31,77),mask=line)
im.save('geo/guide_smooth.png')
