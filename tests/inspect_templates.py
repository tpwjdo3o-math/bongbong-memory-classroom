"""Read-only check of supplied PDF renders. Requires Pillow, pypdf and zxing-cpp.
Run from the project root, after rendering the PDF to tmp/pdfs/template-N.png.
"""
import json
from pathlib import Path
from collections import Counter
from PIL import Image
from pypdf import PdfReader
import zxingcpp

root = Path(__file__).resolve().parents[1]
layout = json.loads((root / 'assets/scan-layout.json').read_text(encoding='utf-8'))
pdf = PdfReader(root / 'assets/coloring-templates.pdf')
assert len(pdf.pages) == len(layout['templates']) == 5
report = []
for index, template in enumerate(layout['templates'], 1):
    page = pdf.pages[index - 1]
    dimensions = [float(page.mediabox.width) * 25.4 / 72, float(page.mediabox.height) * 25.4 / 72]
    assert abs(dimensions[0] - 297) < 0.01 and abs(dimensions[1] - 210) < 0.01
    image = Image.open(root / f'tmp/pdfs/template-{index}.png').convert('RGB')
    decoded = zxingcpp.read_barcodes(image)
    expected = Counter({payload: 2 for payload in template['qr_payloads'].values()})
    assert Counter(result.text for result in decoded) == expected, [(result.text, str(result.position)) for result in decoded]
    errors = []
    for card in range(2):
        for corner, payload in template['qr_payloads'].items():
            matches = [result for result in decoded if result.text == payload and (result.position.top_left.x < image.width / 2) == (card == 0)]
            assert len(matches) == 1
            position = matches[0].position
            # These are flat PDF renders, so averaging corners is valid here.
            # Camera perspective requires intersecting diagonals, NOT this mean.
            cx = sum(p.x for p in [position.top_left, position.top_right, position.bottom_left, position.bottom_right]) / 4
            cy = sum(p.y for p in [position.top_left, position.top_right, position.bottom_left, position.bottom_right]) / 4
            actual = [cx * 297 / image.width - card * 148.5, cy * 210 / image.height]
            expected_center = layout['marker_center_xy_mm'][corner]
            error = max(abs(actual[i] - expected_center[i]) for i in range(2))
            assert error < 0.5, (payload, card, actual, expected_center)
            errors.append(error)
    # Same unedited pixels, 180 degrees rotated. No camera performance claim.
    rotated = zxingcpp.read_barcodes(image.transpose(Image.Transpose.ROTATE_180))
    assert Counter(result.text for result in rotated) == expected
    report.append({'page': index, 'template': template['id'], 'qr_count': len(decoded), 'size_mm': dimensions, 'max_center_error_mm': round(max(errors), 3), 'rotated_180': 'pass'})
print(json.dumps(report, ensure_ascii=False, indent=2))
