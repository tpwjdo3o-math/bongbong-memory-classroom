# 시각 자료 출처

## 화면 글꼴

Jua(주아체), Copyright 2018 The Jua Project Authors. SIL Open Font License 1.1에 따라 원본 TTF와 라이선스를 assets/fonts/에 함께 보관하고 자체 호스팅한다. [공식 배포](https://github.com/google/fonts/tree/main/ofl/jua), [라이선스](https://github.com/google/fonts/blob/main/ofl/jua/OFL.txt). 화면 제목·버튼·안내에 적용하며 스캔한 손글씨 이미지는 변경하지 않는다.

## 학생 캐릭터·도안

사용자 제공 PDF 5쪽만 사용했다. `BBH01`~`BBH05` mask 및 original PNG는 해당 PDF의 픽셀을 추출해 고정 alpha를 적용한 파생 자료다. 캐릭터를 생성형 모델로 다시 그리지 않았다. 원본 RGB를 보존하며 촬영 보정에는 통상적인 보간이 들어간다. 공개 재배포 허용 여부는 미확인이다.

## 교실 배경 및 책상

built-in image_gen 도구로 새로 만든 배경과 가구이며 학생 그림에는 사용하지 않았다.

- 배경: `assets/classroom-winter-v2.png`
- 책상·의자 한 세트: `assets/student-desk-v2.png` (투명 PNG, 25개를 코드에서 배치)

최종 배경 프롬프트:

> Use case: illustration-story. Asset type: production background for a warm Korean middle school festival classroom web exhibition. Create a beautiful polished 2D hand-painted storybook / cozy animation-game classroom interior, wide landscape 16:9, rich natural material textures, refined rounded shapes and gentle painted outlines, winter afternoon amber sunshine, beautiful soft shadows, NOT a website UI or flat geometric wireframe. Elevated frontal camera that shows the whole room. Top 32 percent is the back wall: a large EMPTY dark green chalkboard in the top center taking 48 percent of width, small wooden teacher podium below, classroom sliding entrance door on the far right, tall windows along the left wall showing soft snow and bare winter trees, cream curtains, a clock, restrained end-of-school-year decorations and tiny fairy lights. Bottom 65 percent must be EMPTY honey-colored wooden floor, a large clear stage on which we will programmatically place exactly 25 desks later; no student desks or chairs anywhere in the image. Keep center floor fully unobstructed. Peripheral shelves, books, plants only at far walls, lots of charming authentic Korean school details, warm cream/sage/wood/copper palette with gentle teal winter light. No people, animals, mascots, characters, text, lettering, watermark or UI. Make it feel like a lovingly illustrated complete animated classroom setting, not bland simple SVG.

최종 가구 프롬프트:

> Use case: illustration-story. Asset type: a single game furniture sprite, transparent background. One empty Korean middle-school student desk with its matching wooden chair sitting behind it, high three-quarter FRONT view looking down from about 30 degrees, almost symmetrical front view. Warm honey oak rectangular rounded desk top, graceful graphite gray tubular metal legs, wooden chair backrest peeking above rear desktop edge, chair seat and legs aligned in same perspective. Beautiful polished cozy hand-painted 2D animation game illustration, subtle wood grain, soft amber light from upper left, fine warm brown painted outlines, gentle self shading, soft contact shadow directly below, no harsh black outlines. Exactly ONE desk and ONE chair. Isolated entire object, tightly framed with minimal padding, all legs visible. No classroom, floor, props, text, characters, extra desks, watermark. Real transparent background, not white and not checkerboard.

## QR 코드 판독 라이브러리

[cozmo/jsQR](https://github.com/cozmo/jsQR), npm jsqr 1.4.0. Apache-2.0. 공식 npm 배포의 JS와 LICENSE를 vendor/에 함께 보관했다. [원본 라이선스](https://github.com/cozmo/jsQR/blob/master/LICENSE). QR는 제공 PDF에 있는 원본을 읽으며 마커 무늬를 새로 만들지 않았다.
