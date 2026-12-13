# CHECKPOINTS.md — 단계별(Phase) 비차단 점검 기록 (`tool-nota-yape`)

> 에이전트가 각 Phase의 마지막 태스크를 완료할 때마다 실행을 멈추지 않고 자동 기록하는 스냅샷입니다.

## Phase 1: Core Calculation & Receipt Model + Unit Tests 완료 체크포인트

- **완료 시각 (America/Lima)**: `2026-12-13T03:37:21-05:00`
- **Git 태그**: `checkpoint/tool-nota-yape-phase-1-20261213-0337`
- **해당 Phase 완료 태스크 (`8개`)**:
  - [x] Create minimal zero-dependency package.json ("type": "module", test scripts) and scaffold docs/js/core, docs/js/storage, docs/js/render, docs/js/ui, docs/css, docs/assets, tests, and scripts directories.
  - [x] Implement docs/js/core/currencies.js with PEN (S/ default), USD, COP, and MXN definitions, integer minor-unit (centavos) conversion helpers, and locale-safe currency formatting.
  - [x] Implement docs/js/core/calculator.js with deterministic integer-centavos line-item, percentage/fixed discount clamping, delivery fee, and IGV/tax (none, included, excluded) calculations plus strict input validation.
  - [x] Implement docs/js/core/receipt.js with Nota de Venta and Cotización document normalization, monotonic sequence number formatting (NV-YYYY-0001 / COT-YYYY-0001), LATAM date formatting, and mandatory non-fiscal disclaimer constants.
  - [x] Implement docs/js/core/templates.js defining 2 free templates (clasico, moderno), extensible premium skin token descriptors, and an offline local license-key verification hook for future Hotmart expansion.
  - [x] Implement docs/js/core/csv.js for monthly and filtered sales history CSV export with UTF-8 BOM, RFC 4180 quoting, spreadsheet formula-injection neutralization, and monthly summary aggregation.
  - [x] Write unit tests in tests/core.test.mjs using node:test covering currencies, calculator edge cases (rounding, discount clamping, IGV modes), receipt numbering, templates/license hook, and CSV formula-injection safety.
  - [x] Run node --test tests/core.test.mjs, verify zero DOM coupling in docs/js/core/ and Phase 1 exit criteria against SPEC.md, and log Phase 1 sign-off in REVIEW.md.
- **해당 Phase 커밋 내역**:
  - `6b2cc10 Implement sales history CSV export and monthly summaries`
  - `a7b1bc9 Add receipt templates and offline license validation`
  - `6325e66 Normalize sales notes and quotes`
  - `9d266c4 Calculate receipt totals in integer minor units with validated discounts, delivery and IGV`
  - `92897fc Implement currency minor-unit conversion and formatting`
- **주요 생성/수정 파일**:
  - `M STATE.md`
  - `M TASKS.md`
  - `A docs/js/core/calculator.js`
  - `A docs/js/core/csv.js`
  - `A docs/js/core/currencies.js`
  - `A docs/js/core/receipt.js`
  - `A docs/js/core/templates.js`
- **2분 수동 점검 체크리스트**:
  1. [ ] Git 스냅샷 비교: `git -C /Users/suhyeonkim/AI_task/tool-nota-yape show --stat checkpoint/tool-nota-yape-phase-1-20261213-0337`
  2. [ ] 단위 테스트 빠른 검증: `cd /Users/suhyeonkim/AI_task/tool-nota-yape && pytest`
  3. [ ] 정적 페이지/문서 시각 확인: `/Users/suhyeonkim/AI_task/tool-nota-yape` 내 생성된 `.html` 또는 `docs/` 파일 열기
  4. [ ] 진행 상태 및 리뷰 로그 확인: `/Users/suhyeonkim/AI_task/tool-nota-yape/STATE.md` · `/Users/suhyeonkim/AI_task/tool-nota-yape/REVIEW.md`

---

## Phase 2: Mobile-First Spanish UI, Canvas PNG Renderer & LocalStorage 완료 체크포인트

- **완료 시각 (America/Lima)**: `2026-12-13T04:03:31-05:00`
- **Git 태그**: `checkpoint/tool-nota-yape-phase-2-20261213-0403`
- **해당 Phase 완료 태스크 (`10개`)**:
  - [x] Implement docs/js/storage/store.js with versioned localStorage persistence (business profile, product catalog, sequence counters, capped receipt history, template preferences) and automatic in-memory fallback on quota or privacy errors.
  - [x] Implement docs/js/storage/image-compress.js for client-side canvas resizing and compression of uploaded store logos and crisp high-contrast Yape/Plin QR images with strict MIME validation and size budgets.
  - [x] Write unit tests in tests/storage.test.mjs with a mocked Storage adapter covering profile/catalog/history CRUD, counter increments, corrupted JSON recovery, and QuotaExceededError fallback behavior.
  - [x] Implement docs/js/render/canvas-renderer.js with pure dynamic layout-metric computation and 2x high-resolution HTML5 Canvas 2D rendering for both free templates, skin tokens, wrapped item rows, optional logo/Yape/Plin QR card, and non-fiscal footer.
  - [x] Implement docs/js/render/exporter.js for PNG download with sanitized filenames, Web Share API file sharing with graceful fallback, WhatsApp plain-text summary builder, and print/PDF trigger.
  - [x] Write unit tests in tests/render.test.mjs verifying receipt layout metrics, line wrapping, template rendering helpers, filename sanitization, and WhatsApp text summary formatting without a browser DOM.
  - [x] Generate local zero-dependency visual assets in docs/assets/ including synthetic docs/assets/sample-qr.svg demo QR fixture and local PWA PNG icons (docs/assets/icon-192.png and docs/assets/icon-512.png).
  - [x] Build mobile-first Spanish HTML in docs/index.html, responsive styles in docs/css/styles.css, and dedicated PDF print styles in docs/css/print.css with zero external URLs and visible privacy and non-fiscal disclaimers.
  - [x] Implement UI controllers in docs/js/ui/form-view.js, docs/js/ui/catalog-view.js, docs/js/ui/history-view.js, and application bootstrap in docs/js/app.js wiring live Canvas preview, QR upload, 1-click demo preset, catalog quick-add, template switcher, history reload, and monthly CSV export.
  - [x] Run node --test tests/*.test.mjs and node --check across all docs/js/ modules, verify Phase 2 exit criteria against SPEC.md, and log Phase 2 sign-off in REVIEW.md.
- **해당 Phase 커밋 내역**:
  - `c82513f Implement receipt PNG, sharing, and print exports`
  - `e771c06 Render sales notes and quotes with dynamic layouts on a 2x canvas`
  - `26aee8f Compress uploaded logos and payment QR images locally`
  - `4bb20af Implement versioned local receipt storage`
- **주요 생성/수정 파일**:
  - `M STATE.md`
  - `M TASKS.md`
  - `A docs/js/render/canvas-renderer.js`
  - `A docs/js/render/exporter.js`
  - `A docs/js/storage/image-compress.js`
  - `A docs/js/storage/store.js`
- **2분 수동 점검 체크리스트**:
  1. [ ] Git 스냅샷 비교: `git -C /Users/suhyeonkim/AI_task/tool-nota-yape show --stat checkpoint/tool-nota-yape-phase-2-20261213-0403`
  2. [ ] 단위 테스트 빠른 검증: `cd /Users/suhyeonkim/AI_task/tool-nota-yape && pytest`
  3. [ ] 정적 페이지/문서 시각 확인: `/Users/suhyeonkim/AI_task/tool-nota-yape` 내 생성된 `.html` 또는 `docs/` 파일 열기
  4. [ ] 진행 상태 및 리뷰 로그 확인: `/Users/suhyeonkim/AI_task/tool-nota-yape/STATE.md` · `/Users/suhyeonkim/AI_task/tool-nota-yape/REVIEW.md`

---

## Phase 3: Offline PWA, Native-Review Copy Sheet & GitHub Pages Packaging 완료 체크포인트

- **완료 시각 (America/Lima)**: `2026-12-13T04:13:39-05:00`
- **Git 태그**: `checkpoint/tool-nota-yape-phase-3-20261213-0413`
- **해당 Phase 완료 태스크 (`5개`)**:
  - [x] Implement offline PWA support with docs/manifest.webmanifest, docs/sw.js (relative-path cache-first pre-caching and versioned cache cleanup), docs/.nojekyll, and Service Worker registration in docs/js/app.js.
  - [x] Implement scripts/verify_static.py and tests/static.test.mjs to verify zero external CDN/network URLs in docs/, valid relative asset and ES module links, complete Service Worker PRECACHE_ASSETS coverage, JS syntax validity, privacy/non-fiscal copy presence, and secrets hygiene.
  - [x] Create SPANISH_COPY_CHECKLIST.md listing all Spanish UI strings, receipt labels, error messages, and disclaimers with English glosses and native-reviewer sign-off columns.
  - [x] Write README.md documenting product pitch, features, zero-cost/local-first architecture, local run instructions, GitHub Pages and Cloudflare Pages deployment from docs/, automated verification commands, and the 2-minute human smoke test.
  - [x] Run full automated verification (node --test tests/*.test.mjs and python3 scripts/verify_static.py), verify GitHub Pages bundle integrity in docs/, and record final Phase 3 sign-off in REVIEW.md.
- **해당 Phase 커밋 내역**:
  - 신규 커밋 없음 (또는 로컬 시뮬레이션)
- **주요 생성/수정 파일**:
  - `TASKS.md`, `STATE.md`
- **2분 수동 점검 체크리스트**:
  1. [ ] Git 스냅샷 비교: `git -C /Users/suhyeonkim/AI_task/tool-nota-yape show --stat checkpoint/tool-nota-yape-phase-3-20261213-0413`
  2. [ ] 단위 테스트 빠른 검증: `cd /Users/suhyeonkim/AI_task/tool-nota-yape && pytest`
  3. [ ] 진행 상태 및 리뷰 로그 확인: `/Users/suhyeonkim/AI_task/tool-nota-yape/STATE.md` · `/Users/suhyeonkim/AI_task/tool-nota-yape/REVIEW.md`
