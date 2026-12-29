# 공개 웹 미리보기 배포

2026-12-29, 사용자가 저장소 이름·Public 공개 범위·제공 PDF 및 이미지 포함과 GitHub Pages 배포를 확인했다.

- 저장소: https://github.com/tpwjdo3o-math/bongbong-memory-classroom
- 웹주소: https://tpwjdo3o-math.github.io/bongbong-memory-classroom/
- GitHub Pages: main 브랜치, 루트(/), HTTPS 강제 적용.
- 최초 소스 커밋: d0460f9.
- 게시 파일: 코드·원본 도안 PDF·규격 JSON·마스크·배경 및 가구·라이선스·운영 문서. tmp/의 촬영 검사 파일, 설치 패키지, RGBA 픽셀 파일과 비밀 설정은 제외했다.
- 사전 확인: Git/gh 버전, tpwjdo3o-math 인증, 대상 저장소 유무, 제작자 Footer, 민감한 인증 키 패턴 검사, 빌드 및 문법 검사. 전시·기하·실제 QR 27개 테스트 통과.

현재 배포는 **시제품 미리보기**다. Firebase 연결, 태블릿 2대와 TV 동기화, 카메라 자동 촬영, 관리자 인증은 미구현이다. 작품은 이 브라우저의 메모리에서만 처리하며 새로고침하면 사라진다. 실제 색칠 사진의 전체 흐름·모바일 터치·최종 레이어 검수는 검증 기록의 제한 사항을 따른다.

변경 반영: 원본 소스 수정 후 `node build.mjs`, 적절한 테스트, Footer 확인, Git 커밋·main 푸시 순으로 진행한다. Pages 게시 완료를 확인한 뒤 정상 웹주소를 열어 검증한다. 클라이언트나 서버의 비밀 키 및 학생 개인정보를 커밋하지 않는다.
