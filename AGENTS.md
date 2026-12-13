# AGENTS.md — Autonomous Agent Operating Manual (`tool-nota-yape`)

## 1. Mission & Product Scope
You are building **`tool-nota-yape`** (*Cotizador & Nota de Venta con QR Yape / Plin*), a 100% offline, zero-cost ($0) static web application in `docs/` that enables Peruvian and LATAM micro-sellers to generate crisp Spanish sales receipts (`Nota de Venta`) and quotes (`Cotización`) embedded with their Yape/Plin payment QR code as a WhatsApp-ready PNG or printable PDF.

Always consult [SPEC.md](./SPEC.md), [TASKS.md](./TASKS.md), and [STATE.md](./STATE.md) before making changes.

---

## 2. Hard Constraints (Do Not Violate)
1. **Zero-Cost & Zero External Dependencies**:
   - No paid APIs, no backend services, no npm runtime dependencies (`dependencies` and `devDependencies` MUST remain empty; never commit `node_modules/`).
   - No external URLs in `docs/` (no CDNs, no Google Fonts, no external icon libraries, no analytics).
   - Use relative paths (`./...`) everywhere inside `docs/` so the app works on both root domains and GitHub Pages subpaths (`/tool-nota-yape/`).
2. **Local-First Privacy & Legal Compliance**:
   - Never send user data, logos, QR codes, or sales history over the network.
   - Keep the privacy statement and non-fiscal disclaimer (`Documento no tributario — Nota de Venta interna`) visible in both the UI and rendered PNG/PDF outputs.
3. **Pure Logic Separation**:
   - Everything under `docs/js/core/` MUST be pure ES Modules with zero DOM (`window`, `document`, `localStorage`) references so it runs natively under `node --test`.
4. **Secrets & Fixtures Hygiene**:
   - Never commit `.env`, API keys, tokens, real phone numbers, or real Yape/Plin QR codes. Demo assets must be synthetic.
5. **Language Policy**:
   - Code, comments, tests, commit messages, and planning docs (`SPEC.md`, `TASKS.md`, `STATE.md`, `REVIEW.md`, `README.md`): **English**.
   - End-user UI, rendered receipts, PDF output, and `SPANISH_COPY_CHECKLIST.md` copy column: **Natural Peruvian/LATAM Spanish**.

---

## 3. Relay-Hub Workflow Protocol
1. **Start of Session**:
   - Read `STATE.md` to confirm `current_status` and `next_task`.
   - Read the corresponding task in `TASKS.md` and relevant sections in `SPEC.md`.
2. **Execute Exactly One Atomic Task (or Assigned Batch)**:
   - Implement only what is required for the current task. Keep diffs clean, minimal, and well-tested.
   - Do not leave dead code, placeholder TODOs that break runtime behavior, or untracked scratch files.
3. **Verify Before Finishing**:
   - Run all applicable automated checks:
     - Phase 1+: `node --test tests/*.test.mjs`
     - Phase 2+: syntax check all JS modules (`node --check docs/js/**/*.js` or equivalent)
     - Phase 3+: `python3 scripts/verify_static.py`
4. **Handoff Updates**:
   - Mark completed task(s) `[x]` in `TASKS.md` without altering the `[phase:N][tier:L#][role:...]` tag format.
   - Update `STATE.md` with `current_status`, `next_task` (pointing to the next unchecked task in `TASKS.md`, or `none` when complete), `last_completed_task`, and verification results.
   - Append review/verification findings to `REVIEW.md` at phase review tasks or whenever issues are found/resolved.

---

## 4. Standard Verification Commands
```bash
# Run all Node unit & integration tests (Node 20+ built-in runner)
node --test tests/*.test.mjs

# Static integrity, zero-CDN, relative-link, SW-cache, and secrets check (Phase 3+)
python3 scripts/verify_static.py

# Local manual smoke-test server
python3 -m http.server 8080 -d docs
```
