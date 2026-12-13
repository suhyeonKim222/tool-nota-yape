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
