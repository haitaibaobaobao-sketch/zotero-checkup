# -*- coding: utf-8 -*-
from PIL import Image, ImageDraw

S = 96
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle([2, 2, S - 3, S - 3], radius=20, fill=(24, 49, 120, 255))
d.rounded_rectangle([2, 2, S - 3, S - 3], radius=20, outline=(94, 156, 255, 255), width=3)
# 白色对勾
d.line([(24, 50), (41, 68), (73, 30)], fill=(255, 255, 255, 255), width=11, joint="curve")
import os
img.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), "icon.png"))
print("icon ok")
