# REVIEW.md — Verification & Quality Gate Log (`tool-nota-yape`)

## Quality Gate Checklist (Applied at Every Phase Review)
- [ ] **Zero-Cost & Zero External Dependencies**: No CDN links, external fonts, paid APIs, or `node_modules` dependencies.
- [ ] **Pure Logic Isolation**: `docs/js/core/` has zero DOM/browser global dependencies and passes `node --test`.
- [ ] **Financial & Numeric Accuracy**: Integer minor-unit (centavos) math eliminates IEEE-754 rounding drift; discounts clamp cleanly; IGV modes (`none`, `included`, `excluded`) match specification.
- [ ] **Privacy & Legal Compliance**: Visible Spanish privacy notice and non-fiscal disclaimer (`Documento no tributario`) in UI, PNG receipts, and print/PDF output.
- [ ] **Security & Secrets Hygiene**: CSV formula-injection neutralization verified; no secrets, tokens, or real personal QR codes committed.
- [ ] **Static & Offline Integrity**: Relative paths (`./...`) work on GitHub Pages subpaths; Service Worker pre-caches all `docs/` assets; `python3 scripts/verify_static.py` exits `0`.

---

## Phase Gate Status

| Phase | Gate Title | Status | Verified Commands | Notes |
| --- | --- | --- | --- | --- |
| Phase 1 | Core Calculation & Receipt Model + Unit Tests | `PENDING` | `node --test tests/core.test.mjs` | Awaiting Phase 1 implementation |
| Phase 2 | Mobile-First Spanish UI, Canvas PNG Renderer & LocalStorage | `PENDING` | `node --test tests/*.test.mjs`, `node --check` | Awaiting Phase 2 implementation |
| Phase 3 | Offline PWA, Native-Review Copy Sheet & GitHub Pages Packaging | `PENDING` | `node --test tests/*.test.mjs`, `python3 scripts/verify_static.py` | Awaiting Phase 3 implementation |

---

## Review Entries

_(No review entries yet. Append dated entries below upon completing each phase review or resolving defects.)_
