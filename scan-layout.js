// One source of truth: the user-supplied JSON. No marker patterns are invented here.
export const CORNERS = ['TL', 'TR', 'BL', 'BR'];
export function validateLayout(layout) {
  const fail = message => { throw new Error(message); };
  if (layout.layout_version !== 'half-a4-v2' || layout.marker_type !== 'QR Code (not ArUco)') fail('지원하지 않는 도안 규격입니다.');
  const [width, height] = layout.page_mm;
  if (width !== 148.5 || height !== 210 || layout.cards_per_sheet !== 2 || layout.cut_line_x_mm !== width) fail('A4 2분할 크기를 확인하세요.');
  if (layout.print_page_mm[0] !== width * 2 || layout.print_page_mm[1] !== height) fail('인쇄 페이지 크기가 맞지 않습니다.');
  for (const name of ['character_rect_mm','speech_bubble_rect_mm','speech_text_rect_mm']) {
    const [x,y,w,h] = layout[name];
    if (![x,y,w,h].every(Number.isFinite) || x < 0 || y < 0 || w <= 0 || h <= 0 || x+w > width || y+h > height) fail(`${name} 영역이 카드 밖에 있습니다.`);
  }
  const ids = new Set();
  for (const template of layout.templates) {
    if (ids.has(template.id)) fail('중복 도안 ID입니다.');
    ids.add(template.id);
    for (const corner of CORNERS) if (template.qr_payloads[corner] !== `${template.id}-${corner}`) fail('QR 식별 정보가 맞지 않습니다.');
  }
  for (const corner of CORNERS) {
    const [x,y] = layout.marker_outer_xy_mm[corner];
    const [cx,cy] = layout.marker_center_xy_mm[corner];
    const size = layout.marker_outer_size_mm;
    if (x < 0 || y < 0 || x + size > width || y + size > height || cx !== x+size/2 || cy !== y+size/2) fail('QR 중심 좌표가 맞지 않습니다.');
  }
  return layout;
}

// Accept only one cut card: a full A4 sheet has two of each corner and is rejected.
export function matchQrSet(payloads, layout) {
  if (payloads.length !== 4 || new Set(payloads).size !== 4) throw new Error('반으로 자른 카드 한 장의 서로 다른 QR 4개가 필요합니다.');
  const template = layout.templates.find(item => CORNERS.every(corner => payloads.includes(item.qr_payloads[corner])));
  if (!template) throw new Error('도안 번호가 섞였거나 등록되지 않은 QR입니다.');
  return template;
}

// Rectangles are [x, y, width, height], never right/bottom coordinates.
export function rectPixels(rect, pxPerMm = 8) {
  if (!Number.isFinite(pxPerMm) || pxPerMm <= 0) throw new Error('해상도가 올바르지 않습니다.');
  return rect.map(value => Math.round(value * pxPerMm));
}
