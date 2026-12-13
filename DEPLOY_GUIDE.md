# $0 배포 가이드 및 사전 점검표

`tool-nota-yape`는 `docs/`를 웹 루트로 사용하는 정적 웹 앱입니다. 빌드, 패키지 설치, 환경 변수 없이 호스팅 서비스의 기본 HTTPS 주소를 사용합니다.

## 배포 전 점검

- [ ] Node.js 20+에서 `node --test tests/*.test.mjs`, Python 3에서 `python3 scripts/verify_static.py`가 통과합니다. [수동 테스트 가이드](./TEST_GUIDE.md)에서 A4 PDF 한 페이지, Safari 인쇄 취소, 오프라인 재실행을 포함한 모든 항목이 Pass입니다.
- [ ] 배포 후보의 파일과 푸시할 브랜치·태그의 이력에 `.env`, API 키, 토큰, 실제 전화번호, 고객 정보, 실제 결제 QR이 없습니다. `docs/assets/sample-qr.svg`는 합성 데모입니다.
- [ ] 개인 경로가 없습니다. 후보를 체크아웃한 뒤 `git grep -l -E '[/]Users/[^/[:space:]]+/' HEAD -- .`와 `git log -m --format='%h' -G'[/]Users/[^/[:space:]]+/' HEAD -- .`로 현재 파일과 이력을 확인합니다. 이 브랜치의 `CHECKPOINTS.md`와 과거 커밋에서 개인 경로가 확인됐으므로 공개 푸시 전 두 곳 모두 점검을 통과해야 합니다.
- [ ] `git status --porcelain` 출력이 비어 있습니다. `git ls-tree -r --name-only HEAD docs`에서 `index.html`, `.nojekyll`, `sw.js`, 매니페스트, CSS·JS·이미지가 커밋에 들어 있는지 확인합니다. `docs/`의 앱 리소스는 상대 경로를 쓰며 외부 CDN이나 분석 스크립트가 없습니다.

## 병합 및 푸시

1. `auto/agent-work`의 변경을 검토하고 배포할 파일을 커밋합니다. PDF 페이지 넘김 수정(`docs/css/print.css`, `docs/sw.js`)은 `64be781`에 들어 있습니다. 병합 후보에서도 인쇄 스타일의 `max-height: 250mm`와 서비스 워커 캐시 버전 갱신을 확인합니다.
2. 배포 대상 GitHub 저장소를 준비합니다. 이 로컬 저장소에는 원격이 등록되어 있지 않으므로 `git remote add origin <GitHub-저장소-URL>`로 연결합니다. 원격에 `main`이 있으면 `git fetch origin` 후 `git switch main && git merge origin/main`으로 원격 변경을 반영합니다. 충돌하면 해결하고 검사를 다시 실행합니다.
3. `git switch main && git merge --no-ff auto/agent-work`로 병합합니다. 병합한 `main`에서 위 점검을 모두 통과하면 `git push -u origin main`을 실행합니다. `main` 보호 규칙이 PR을 요구하는 저장소에서는 점검을 통과한 `auto/agent-work`를 `git push -u origin auto/agent-work`로 올려 `main` 대상 PR을 병합합니다.

## 무료 호스팅 선택

- **GitHub Pages** · GitHub Free 공개 저장소에서 **Settings → Pages → Deploy from a branch**를 선택합니다. 브랜치 `main`, 폴더 `/docs`를 선택해 저장합니다. 완료되면 표시된 기본 Pages 주소(일반적으로 `https://<계정>.github.io/tool-nota-yape/`)를 엽니다. [GitHub Pages 공식 문서](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- **Cloudflare Pages** · 무료 플랜에서 **Workers & Pages → Pages → Import an existing Git repository**로 연결합니다. 프로덕션 브랜치는 `main`, 프레임워크는 `None`, 루트는 저장소 루트, 빌드 명령은 빈칸, 출력 디렉터리는 `docs`로 설정합니다. 배포 후 발급된 `*.pages.dev` 주소를 엽니다. [Git 연동](https://developers.cloudflare.com/pages/get-started/git-integration/) · [빌드 설정](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [무료 플랜 한도](https://developers.cloudflare.com/pages/platform/limits/)

## 배포 직후 확인

- [ ] 호스팅 화면의 배포 커밋이 `main`의 대상 커밋과 일치합니다. 새 브라우저 프로필에서 HTTPS 주소를 열어 정적 리소스에 404가 없는지, `Probar con un ejemplo`에서 S/ 43.50과 QR이 보이는지, PNG 저장과 오프라인 새로고침이 되는지 확인합니다.
