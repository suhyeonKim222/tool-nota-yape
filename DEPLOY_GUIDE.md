# $0 배포 가이드 및 사전 점검표

`tool-nota-yape`는 `docs/`가 웹 루트인 정적 웹 앱입니다. 빌드, `npm install`, 환경 변수 없이 기본 HTTPS 주소로 배포합니다.

## 배포 전 점검

- [ ] `node --test tests/*.test.mjs`와 `python3 scripts/verify_static.py`가 통과하고, Safari 인쇄 취소를 포함한 [수동 테스트](./TEST_GUIDE.md)가 Pass입니다.
- [ ] 공개할 파일과 Git 이력에 `.env`, API 키, 토큰, 실제 전화번호, 고객 정보, 실제 Yape/Plin QR이 없습니다. `docs/assets/sample-qr.svg`는 데모용입니다.
- [ ] 개인 절대 경로를 검사합니다. `git grep -l -E '[/]Users/[^/[:space:]]+/' HEAD -- .`는 배포 후보 커밋의 파일명을, `git log --format='%h' -G'[/]Users/[^/[:space:]]+/' HEAD -- .`는 후보에서 도달할 수 있는 관련 커밋을 표시합니다. 현재 `CHECKPOINTS.md`와 이력에 개인 경로가 있으므로 공개 푸시 전에 둘 다 점검하고 정리합니다.
- [ ] `git status --porcelain` 출력이 비어 있습니다. `git ls-tree -r --name-only HEAD docs`로 `index.html`, `.nojekyll`, 서비스 워커, 매니페스트, CSS·JS·이미지의 포함을 확인합니다. `docs/`의 리소스는 상대 경로를 쓰며 외부 CDN, 분석 스크립트, `node_modules/`가 없습니다.

## 브랜치 병합 및 푸시

2026-12-13 기준 `docs/`는 `auto/agent-work`에 커밋되어 있습니다. 작업 트리에 `TASKS.md` 변경과 미추적 `FEEDBACK.md`가 있고 원격은 설정되어 있지 않습니다. 배포할 변경을 검토해 필요한 파일만 커밋하고 작업 트리를 정리합니다. 배포 대상 GitHub 저장소를 `git remote add origin <GitHub-저장소-URL>`로 등록합니다. 원격에 `main`이 있다면 `git fetch origin` 후 원격 변경을 로컬 `main`에 먼저 반영합니다.

```bash
git switch main && git merge --no-ff auto/agent-work &&
  node --test tests/*.test.mjs && python3 scripts/verify_static.py
git status --porcelain
```

병합한 `main`에서 사전 점검을 모두 통과한 뒤 `git push -u origin main`을 실행합니다. `main` 직접 푸시가 제한되면 동일한 공개 점검을 거쳐 `git push -u origin auto/agent-work`를 실행하고, GitHub에서 `auto/agent-work` → `main` PR을 열어 검사 후 병합합니다.

## 호스팅 선택

1. **GitHub Pages** · GitHub Free의 공개 저장소에서 **Settings → Pages → Deploy from a branch**를 선택하고 `main` / `/docs`를 저장합니다. 배포 완료 후 설정에 표시된 `https://<계정>.github.io/tool-nota-yape/`를 엽니다. [GitHub Pages 공식 문서](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
2. **Cloudflare Pages** · Free 플랜에서 **Workers & Pages → Pages → Import an existing Git repository**로 저장소를 연결합니다. 프로덕션 브랜치는 `main`, 프레임워크는 `None`, 루트 디렉터리는 저장소 루트, 빌드 명령은 빈칸, 출력 디렉터리는 `docs`로 설정합니다. 배포 완료 후 제공된 `*.pages.dev` 주소를 엽니다. [Git 연동](https://developers.cloudflare.com/pages/get-started/git-integration/) · [빌드 설정](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [무료 플랜 한도](https://developers.cloudflare.com/pages/platform/limits/)

## 배포 직후 확인

- [ ] 배포 화면의 커밋이 `main`의 배포 대상 커밋과 일치합니다. 제공된 HTTPS 주소를 새 브라우저 프로필에서 열어 CSS·JS·아이콘·QR 요청에 404가 없는지 확인합니다. `Probar con un ejemplo`으로 S/ 43.50과 PNG 출력을 확인하고 서비스 워커 활성화 후 오프라인으로 다시 엽니다.
