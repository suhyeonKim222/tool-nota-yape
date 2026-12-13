# $0 배포 가이드 및 사전 점검표

`tool-nota-yape`는 `docs/`가 웹 루트인 정적 웹 앱입니다. 빌드, `npm install`, 환경 변수 없이 기본 HTTPS 주소로 배포합니다.

## 배포 전 점검

- [ ] `node --test tests/*.test.mjs`와 `python3 scripts/verify_static.py`가 모두 통과하고 [수동 테스트](./TEST_GUIDE.md)가 Pass입니다.
- [ ] 커밋할 파일과 공개할 Git 이력에 `.env`, 토큰, API 키, 실제 전화번호, 고객 자료, 실제 Yape/Plin QR이 없습니다. `docs/assets/sample-qr.svg`는 데모용입니다.
- [ ] `git grep -l -E '/Users/[^/[:space:]]+/' HEAD -- .`에서 개인 절대 경로가 나오지 않습니다. 현재 `CHECKPOINTS.md`에 해당 경로가 있으므로 공개 전에 정리하고 기존 커밋의 공개 범위도 확인합니다.
- [ ] 커밋 후 `git status --porcelain` 출력이 비어 있습니다. `git ls-tree -r --name-only HEAD docs`에 `docs/index.html`, `docs/.nojekyll`, `docs/sw.js`, 매니페스트와 CSS·JS·이미지 파일이 포함됩니다. `docs/`의 리소스 경로는 상대 경로이며 외부 CDN·분석 스크립트와 `node_modules/`가 없습니다.

## 브랜치 병합 및 푸시

2026-12-13 확인 시 `auto/agent-work`에 아직 커밋되지 않은 배포 파일이 있고 원격이 설정되어 있지 않습니다. Git 메타데이터 쓰기 권한이 있는 환경에서 검토한 파일만 먼저 커밋하세요. 승인된 GitHub 저장소를 `git remote add origin <GitHub-저장소-URL>`로 등록한 뒤, 기존 원격이라면 `git fetch origin`으로 `main`의 변경을 확인하고 반영합니다.

```bash
git switch main && git merge --no-ff auto/agent-work &&
  node --test tests/*.test.mjs && python3 scripts/verify_static.py
git status --porcelain
```

병합 충돌이 해결되고 검사 통과와 빈 작업 트리 출력이 확인된 뒤 `git push -u origin main`을 실행합니다. `main` 직접 푸시가 제한되면 `git push -u origin auto/agent-work` 후 GitHub에서 `auto/agent-work` → `main` PR을 열어 병합합니다.

## 호스팅 선택

1. **GitHub Pages** · GitHub Free의 공개 저장소에서 **Settings → Pages → Deploy from a branch**를 선택하고 `main` / `/docs`를 저장합니다. 배포 완료 후 설정에 표시된 `https://<계정>.github.io/tool-nota-yape/`를 엽니다. [GitHub Pages 공식 문서](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
2. **Cloudflare Pages** · Free 플랜에서 **Workers & Pages → Pages → Import an existing Git repository**로 저장소를 연결합니다. 프로덕션 브랜치는 `main`, 프레임워크는 `None`, 루트 디렉터리는 저장소 루트, 빌드 명령은 빈칸, 출력 디렉터리는 `docs`로 설정합니다. 배포 완료 후 제공된 `*.pages.dev` 주소를 엽니다. [Git 연동](https://developers.cloudflare.com/pages/get-started/git-integration/) · [빌드 설정](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [무료 플랜 한도](https://developers.cloudflare.com/pages/platform/limits/)

## 배포 직후 확인

- [ ] 배포 화면의 커밋이 `main`의 배포 대상 커밋과 일치합니다. 제공된 HTTPS 주소를 새 브라우저 프로필에서 열어 CSS·JS·아이콘·QR 요청에 404가 없는지 확인합니다. `Probar con un ejemplo`으로 S/ 43.50과 PNG 출력을 확인하고 서비스 워커 활성화 후 오프라인으로 다시 엽니다.
