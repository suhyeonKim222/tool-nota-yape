# TASKS.md — Implementation Backlog (`tool-nota-yape`)

All tasks are atomic, self-verifiable in a single CLI session, and ordered by dependency.

## Phase 1: Core Calculation & Receipt Model + Unit Tests

- [x] [phase:1][tier:L1][role:arch] Create minimal zero-dependency package.json ("type": "module", test scripts) and scaffold docs/js/core, docs/js/storage, docs/js/render, docs/js/ui, docs/css, docs/assets, tests, and scripts directories.
- [x] [phase:1][tier:L2][role:impl] Implement docs/js/core/currencies.js with PEN (S/ default), USD, COP, and MXN definitions, integer minor-unit (centavos) conversion helpers, and locale-safe currency formatting.
- [x] [phase:1][tier:L3][role:impl] Implement docs/js/core/calculator.js with deterministic integer-centavos line-item, percentage/fixed discount clamping, delivery fee, and IGV/tax (none, included, excluded) calculations plus strict input validation.
- [x] [phase:1][tier:L2][role:impl] Implement docs/js/core/receipt.js with Nota de Venta and Cotización document normalization, monotonic sequence number formatting (NV-YYYY-0001 / COT-YYYY-0001), LATAM date formatting, and mandatory non-fiscal disclaimer constants.
- [x] [phase:1][tier:L2][role:impl] Implement docs/js/core/templates.js defining 2 free templates (clasico, moderno), extensible premium skin token descriptors, and an offline local license-key verification hook for future Hotmart expansion.
- [x] [phase:1][tier:L2][role:impl] Implement docs/js/core/csv.js for monthly and filtered sales history CSV export with UTF-8 BOM, RFC 4180 quoting, spreadsheet formula-injection neutralization, and monthly summary aggregation.
- [x] [phase:1][tier:L2][role:test] Write unit tests in tests/core.test.mjs using node:test covering currencies, calculator edge cases (rounding, discount clamping, IGV modes), receipt numbering, templates/license hook, and CSV formula-injection safety.
- [x] [phase:1][tier:L2][role:review] Run node --test tests/core.test.mjs, verify zero DOM coupling in docs/js/core/ and Phase 1 exit criteria against SPEC.md, and log Phase 1 sign-off in REVIEW.md.

## Phase 2: Mobile-First Spanish UI, Canvas PNG Renderer & LocalStorage

- [x] [phase:2][tier:L2][role:impl] Implement docs/js/storage/store.js with versioned localStorage persistence (business profile, product catalog, sequence counters, capped receipt history, template preferences) and automatic in-memory fallback on quota or privacy errors.
- [x] [phase:2][tier:L2][role:impl] Implement docs/js/storage/image-compress.js for client-side canvas resizing and compression of uploaded store logos and crisp high-contrast Yape/Plin QR images with strict MIME validation and size budgets.
- [x] [phase:2][tier:L2][role:test] Write unit tests in tests/storage.test.mjs with a mocked Storage adapter covering profile/catalog/history CRUD, counter increments, corrupted JSON recovery, and QuotaExceededError fallback behavior.
- [x] [phase:2][tier:L3][role:impl] Implement docs/js/render/canvas-renderer.js with pure dynamic layout-metric computation and 2x high-resolution HTML5 Canvas 2D rendering for both free templates, skin tokens, wrapped item rows, optional logo/Yape/Plin QR card, and non-fiscal footer.
- [x] [phase:2][tier:L2][role:impl] Implement docs/js/render/exporter.js for PNG download with sanitized filenames, Web Share API file sharing with graceful fallback, WhatsApp plain-text summary builder, and print/PDF trigger.
- [x] [phase:2][tier:L2][role:test] Write unit tests in tests/render.test.mjs verifying receipt layout metrics, line wrapping, template rendering helpers, filename sanitization, and WhatsApp text summary formatting without a browser DOM.
- [x] [phase:2][tier:L1][role:impl] Generate local zero-dependency visual assets in docs/assets/ including synthetic docs/assets/sample-qr.svg demo QR fixture and local PWA PNG icons (docs/assets/icon-192.png and docs/assets/icon-512.png).
- [x] [phase:2][tier:L2][role:impl] Build mobile-first Spanish HTML in docs/index.html, responsive styles in docs/css/styles.css, and dedicated PDF print styles in docs/css/print.css with zero external URLs and visible privacy and non-fiscal disclaimers.
- [x] [phase:2][tier:L2][role:impl] Implement UI controllers in docs/js/ui/form-view.js, docs/js/ui/catalog-view.js, docs/js/ui/history-view.js, and application bootstrap in docs/js/app.js wiring live Canvas preview, QR upload, 1-click demo preset, catalog quick-add, template switcher, history reload, and monthly CSV export.
- [x] [phase:2][tier:L2][role:review] Run node --test tests/*.test.mjs and node --check across all docs/js/ modules, verify Phase 2 exit criteria against SPEC.md, and log Phase 2 sign-off in REVIEW.md.

## Phase 3: Offline PWA, Native-Review Copy Sheet & GitHub Pages Packaging

- [x] [phase:3][tier:L2][role:impl] Implement offline PWA support with docs/manifest.webmanifest, docs/sw.js (relative-path cache-first pre-caching and versioned cache cleanup), docs/.nojekyll, and Service Worker registration in docs/js/app.js.
- [x] [phase:3][tier:L2][role:test] Implement scripts/verify_static.py and tests/static.test.mjs to verify zero external CDN/network URLs in docs/, valid relative asset and ES module links, complete Service Worker PRECACHE_ASSETS coverage, JS syntax validity, privacy/non-fiscal copy presence, and secrets hygiene.
- [x] [phase:3][tier:L1][role:docs] Create SPANISH_COPY_CHECKLIST.md listing all Spanish UI strings, receipt labels, error messages, and disclaimers with English glosses and native-reviewer sign-off columns.
- [x] [phase:3][tier:L1][role:docs] Write README.md documenting product pitch, features, zero-cost/local-first architecture, local run instructions, GitHub Pages and Cloudflare Pages deployment from docs/, automated verification commands, and the 2-minute human smoke test.
- [x] [phase:3][tier:L2][role:review] Run full automated verification (node --test tests/*.test.mjs and python3 scripts/verify_static.py), verify GitHub Pages bundle integrity in docs/, and record final Phase 3 sign-off in REVIEW.md.

## Revision / QA Fixes
- [ ] [phase:fix][tier:L2][role:fix] Address QA feedback (fb-20261213-130600 in FEEDBACK.md): 원인 불명의 버그 : pdf 저장을 선택할 경우, 맥북 기준 인쇄화면이 나오는데, 이를 취소하면 사파리 전체가 새로고침됨.
- [ ] [phase:fix][tier:L2][role:fix] Address QA feedback (fb-20261213-130735 in FEEDBACK.md): pdf 생성시 한페이지안에 다 들어가면 좋을 것 같은데, 현재 아래쪽 아주 짧은 한줄때문에 2페이지로 구성됨.
