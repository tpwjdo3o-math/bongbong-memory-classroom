from pathlib import Path
import json
from PIL import Image
root=Path(__file__).resolve().parents[1]
for i in range(1,6):
    page=Image.open(root/f'assets/template-{i}.png').convert('RGBA')
    for suffix,image in [('card',page.crop((0,0,page.width//2,page.height))),('rotated',page.crop((0,0,page.width//2,page.height)).transpose(Image.Transpose.ROTATE_180)),('sheet',page)]:
        base=root/f'tmp/pdfs/qr-{i}-{suffix}'
        base.with_suffix('.rgba').write_bytes(image.tobytes())
        base.with_suffix('.json').write_text(json.dumps({'width':image.width,'height':image.height}),encoding='utf-8')
